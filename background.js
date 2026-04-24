// ============================================================
// Tone Rewriter — Background Service Worker
// Handles: context menu, Gemini API calls, message passing
// ============================================================

// Create context menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "tone-rewrite",
    title: "🎨 Rewrite Tone",
    contexts: ["selection"]
  });
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "tone-rewrite" && info.selectionText) {
    // Send selected text to content script to show the tone picker
    chrome.tabs.sendMessage(tab.id, {
      action: "showTonePicker",
      text: info.selectionText
    });
  }
});

// ============================================================
// GEMINI API CALL
// ============================================================

const TONE_PROMPTS = {
  professional: "Rewrite the following text in a professional, formal business tone. Keep the core meaning but make it polished and appropriate for workplace communication. Only return the rewritten text, nothing else.",
  casual: "Rewrite the following text in a casual, relaxed, everyday conversational tone. Make it sound like you're chatting with a friend. Only return the rewritten text, nothing else.",
  friendly: "Rewrite the following text in a warm, friendly, approachable tone. Make it feel kind and inviting while keeping the same meaning. Only return the rewritten text, nothing else.",
  assertive: "Rewrite the following text in a confident, assertive, direct tone. Make it sound decisive and strong without being aggressive. Only return the rewritten text, nothing else.",
  diplomatic: "Rewrite the following text in a diplomatic, tactful tone. Soften any harsh edges while preserving the core message. Make it suitable for sensitive conversations. Only return the rewritten text, nothing else.",
  humorous: "Rewrite the following text with humor and wit. Add a playful, lighthearted spin while keeping the original meaning intact. Only return the rewritten text, nothing else.",
  empathetic: "Rewrite the following text with deep empathy and emotional sensitivity. Make it feel understanding, compassionate, and supportive. Only return the rewritten text, nothing else.",
  concise: "Rewrite the following text to be as concise and brief as possible. Remove all fluff and keep only the essential message. Only return the rewritten text, nothing else."
};

async function callGemini(text, tone, apiKey) {
  const prompt = TONE_PROMPTS[tone] || TONE_PROMPTS.professional;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{
        parts: [{ text: `${prompt}\n\nOriginal text:\n"${text}"` }]
      }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024
      }
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${err}`);
  }

  const data = await response.json();

  if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
    throw new Error("No response from Gemini");
  }

  return data.candidates[0].content.parts[0].text;
}

// ============================================================
// MESSAGE HANDLER — receives requests from content script / popup
// ============================================================

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "rewriteTone") {
    const { text, tone, apiKey } = request;

    callGemini(text, tone, apiKey)
      .then(result => sendResponse({ success: true, result }))
      .catch(err => sendResponse({ success: false, error: err.message }));

    return true; // Keep channel open for async response
  }

  if (request.action === "getApiKey") {
    chrome.storage.local.get("geminiKey", (data) => {
      sendResponse({ apiKey: data.geminiKey || "" });
    });
    return true;
  }

  if (request.action === "saveApiKey") {
    chrome.storage.local.set({ geminiKey: request.apiKey }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});
