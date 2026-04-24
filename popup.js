// ============================================================
// Tone Rewriter — Popup Script
// Handles: API key management, quick rewrite in popup
// ============================================================

const apiKeyInput = document.getElementById("apiKeyInput");
const saveKeyBtn = document.getElementById("saveKeyBtn");
const inputText = document.getElementById("inputText");
const toneChips = document.getElementById("toneChips");
const rewriteBtn = document.getElementById("rewriteBtn");
const resultBox = document.getElementById("resultBox");
const resultText = document.getElementById("resultText");
const copyResult = document.getElementById("copyResult");

let selectedTone = "professional";

// ============================================================
// 1. API Key
// ============================================================

// Load saved key
chrome.runtime.sendMessage({ action: "getApiKey" }, (response) => {
  if (response.apiKey) {
    apiKeyInput.value = response.apiKey;
  }
});

saveKeyBtn.addEventListener("click", () => {
  const key = apiKeyInput.value.trim();
  if (key) {
    chrome.runtime.sendMessage({ action: "saveApiKey", apiKey: key }, () => {
      saveKeyBtn.textContent = "Saved ✓";
      setTimeout(() => { saveKeyBtn.textContent = "Save"; }, 1500);
    });
  }
});

// ============================================================
// 2. Tone Selection
// ============================================================

toneChips.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;

  toneChips.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
  chip.classList.add("active");
  selectedTone = chip.dataset.tone;
});

// ============================================================
// 3. Rewrite
// ============================================================

// Enable/disable button
inputText.addEventListener("input", () => {
  rewriteBtn.disabled = !inputText.value.trim();
});

rewriteBtn.addEventListener("click", async () => {
  const text = inputText.value.trim();
  if (!text) return;

  // Get API key
  const keyResponse = await new Promise(resolve => {
    chrome.runtime.sendMessage({ action: "getApiKey" }, resolve);
  });

  if (!keyResponse.apiKey) {
    alert("Please save your Gemini API key first!");
    return;
  }

  // Loading state
  rewriteBtn.textContent = "Rewriting...";
  rewriteBtn.classList.add("loading");
  resultBox.classList.add("hidden");

  // Call Gemini
  const response = await new Promise(resolve => {
    chrome.runtime.sendMessage({
      action: "rewriteTone",
      text: text,
      tone: selectedTone,
      apiKey: keyResponse.apiKey
    }, resolve);
  });

  rewriteBtn.textContent = "Rewrite";
  rewriteBtn.classList.remove("loading");

  if (response.success) {
    resultText.textContent = response.result;
    resultBox.classList.remove("hidden");
  } else {
    resultText.textContent = "Error: " + response.error;
    resultBox.classList.remove("hidden");
  }
});

// ============================================================
// 4. Copy Result
// ============================================================

copyResult.addEventListener("click", () => {
  navigator.clipboard.writeText(resultText.textContent);
  copyResult.textContent = "✓ Copied!";
  setTimeout(() => { copyResult.textContent = "📋 Copy"; }, 1500);
});
