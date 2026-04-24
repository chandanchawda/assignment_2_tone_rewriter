// ============================================================
// Tone Rewriter — Content Script
// Shows a floating tone picker near selected text on any page.
// Sends rewrite request to background, displays result inline.
// ============================================================

let pickerEl = null;
let resultEl = null;

const TONES = [
  { id: "professional", label: "Professional", icon: "💼", desc: "Formal & polished" },
  { id: "casual", label: "Casual", icon: "😎", desc: "Relaxed & everyday" },
  { id: "friendly", label: "Friendly", icon: "🤝", desc: "Warm & approachable" },
  { id: "assertive", label: "Assertive", icon: "💪", desc: "Confident & direct" },
  { id: "diplomatic", label: "Diplomatic", icon: "🕊️", desc: "Tactful & soft" },
  { id: "humorous", label: "Humorous", icon: "😄", desc: "Witty & playful" },
  { id: "empathetic", label: "Empathetic", icon: "💛", desc: "Caring & supportive" },
  { id: "concise", label: "Concise", icon: "✂️", desc: "Short & sharp" },
];

// ============================================================
// Listen for messages from background script
// ============================================================

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "showTonePicker") {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      showPicker(request.text, rect);
    }
  }
});

// Also show picker on keyboard shortcut: select text + press Alt+T
document.addEventListener("keydown", (e) => {
  if (e.altKey && e.key === "t") {
    const selection = window.getSelection();
    const text = selection.toString().trim();
    if (text) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      showPicker(text, rect);
    }
  }
});

// ============================================================
// PICKER UI
// ============================================================

function showPicker(text, rect) {
  removePicker();
  removeResult();

  pickerEl = document.createElement("div");
  pickerEl.id = "tone-rewriter-picker";

  // Header
  const header = document.createElement("div");
  header.className = "tr-header";
  header.innerHTML = `
    <span class="tr-logo">🎨 Tone Rewriter</span>
    <button class="tr-close" title="Close">✕</button>
  `;
  pickerEl.appendChild(header);

  header.querySelector(".tr-close").addEventListener("click", removePicker);

  // Original text preview
  const preview = document.createElement("div");
  preview.className = "tr-preview";
  preview.textContent = text.length > 120 ? text.substring(0, 120) + "..." : text;
  pickerEl.appendChild(preview);

  // Tone grid
  const grid = document.createElement("div");
  grid.className = "tr-grid";

  TONES.forEach(tone => {
    const btn = document.createElement("button");
    btn.className = "tr-tone-btn";
    btn.innerHTML = `
      <span class="tr-tone-icon">${tone.icon}</span>
      <span class="tr-tone-label">${tone.label}</span>
    `;
    btn.title = tone.desc;
    btn.addEventListener("click", () => handleToneClick(text, tone.id, rect));
    grid.appendChild(btn);
  });

  pickerEl.appendChild(grid);

  // Position near selection
  const top = rect.bottom + window.scrollY + 8;
  let left = rect.left + window.scrollX;
  // Keep within viewport
  if (left + 320 > window.innerWidth + window.scrollX) {
    left = window.innerWidth + window.scrollX - 330;
  }
  if (left < 10) left = 10;

  pickerEl.style.top = top + "px";
  pickerEl.style.left = left + "px";

  document.body.appendChild(pickerEl);
}

async function handleToneClick(text, toneId, rect) {
  // Show loading state
  const grid = pickerEl.querySelector(".tr-grid");
  grid.innerHTML = `
    <div class="tr-loading">
      <div class="tr-spinner"></div>
      <span>Rewriting in <strong>${toneId}</strong> tone...</span>
    </div>
  `;

  // Get API key
  const keyData = await new Promise(resolve => {
    chrome.runtime.sendMessage({ action: "getApiKey" }, resolve);
  });

  if (!keyData.apiKey) {
    grid.innerHTML = `
      <div class="tr-error">
        <span>⚠️ No API key set!</span>
        <span class="tr-error-hint">Click the extension icon to add your Gemini API key.</span>
      </div>
    `;
    return;
  }

  // Call Gemini via background script
  const response = await new Promise(resolve => {
    chrome.runtime.sendMessage({
      action: "rewriteTone",
      text: text,
      tone: toneId,
      apiKey: keyData.apiKey
    }, resolve);
  });

  removePicker();

  if (response.success) {
    showResult(text, response.result, toneId, rect);
  } else {
    showResult(text, `Error: ${response.error}`, toneId, rect, true);
  }
}

// ============================================================
// RESULT UI
// ============================================================

function showResult(original, rewritten, tone, rect, isError = false) {
  removeResult();

  resultEl = document.createElement("div");
  resultEl.id = "tone-rewriter-result";

  const toneData = TONES.find(t => t.id === tone);

  resultEl.innerHTML = `
    <div class="tr-header">
      <span class="tr-logo">${toneData.icon} ${toneData.label} Tone</span>
      <button class="tr-close" title="Close">✕</button>
    </div>
    ${isError ? `
      <div class="tr-error">${rewritten}</div>
    ` : `
      <div class="tr-result-box">
        <div class="tr-result-label">Original</div>
        <div class="tr-original-text">${escapeHtml(original)}</div>
      </div>
      <div class="tr-result-box tr-rewritten">
        <div class="tr-result-label">Rewritten</div>
        <div class="tr-rewritten-text">${escapeHtml(rewritten)}</div>
      </div>
      <div class="tr-actions">
        <button class="tr-btn tr-copy-btn">📋 Copy</button>
        <button class="tr-btn tr-replace-btn">✅ Replace Original</button>
        <button class="tr-btn tr-retry-btn">🔄 Try Another Tone</button>
      </div>
    `}
  `;

  // Position
  const top = rect.bottom + window.scrollY + 8;
  let left = rect.left + window.scrollX;
  if (left + 380 > window.innerWidth + window.scrollX) {
    left = window.innerWidth + window.scrollX - 390;
  }
  if (left < 10) left = 10;

  resultEl.style.top = top + "px";
  resultEl.style.left = left + "px";

  document.body.appendChild(resultEl);

  // Event handlers
  resultEl.querySelector(".tr-close").addEventListener("click", removeResult);

  if (!isError) {
    resultEl.querySelector(".tr-copy-btn").addEventListener("click", () => {
      navigator.clipboard.writeText(rewritten);
      const btn = resultEl.querySelector(".tr-copy-btn");
      btn.textContent = "✓ Copied!";
      setTimeout(() => { btn.textContent = "📋 Copy"; }, 1500);
    });

    resultEl.querySelector(".tr-replace-btn").addEventListener("click", () => {
      // Try to replace the selected text in editable fields
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === "TEXTAREA" || activeEl.tagName === "INPUT" || activeEl.isContentEditable)) {
        document.execCommand("insertText", false, rewritten);
      } else {
        // Fallback: copy to clipboard
        navigator.clipboard.writeText(rewritten);
        const btn = resultEl.querySelector(".tr-replace-btn");
        btn.textContent = "📋 Copied instead!";
        setTimeout(() => { btn.textContent = "✅ Replace Original"; }, 1500);
      }
      removeResult();
    });

    resultEl.querySelector(".tr-retry-btn").addEventListener("click", () => {
      removeResult();
      showPicker(original, rect);
    });
  }
}

// ============================================================
// CLEANUP
// ============================================================

function removePicker() {
  if (pickerEl) {
    pickerEl.remove();
    pickerEl = null;
  }
}

function removeResult() {
  if (resultEl) {
    resultEl.remove();
    resultEl = null;
  }
}

// Close on click outside
document.addEventListener("click", (e) => {
  if (pickerEl && !pickerEl.contains(e.target)) {
    removePicker();
  }
  if (resultEl && !resultEl.contains(e.target)) {
    removeResult();
  }
});

// Close on Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    removePicker();
    removeResult();
  }
});

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
