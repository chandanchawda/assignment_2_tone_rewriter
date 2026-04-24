# 🎨 Tone Rewriter — AI Chrome Plugin

A Chrome Extension powered by **Google Gemini Flash 2.0** that rewrites any selected text in a different tone — professional, casual, friendly, assertive, diplomatic, humorous, empathetic, or concise.

---

## What It Does

Select any text on any webpage → right-click → pick a tone → get an instant AI rewrite.

Perfect for:
- Softening a harsh email before sending
- Making a casual message sound professional
- Rewriting a complaint to be more diplomatic
- Making boring text funnier
- Cutting down wordy paragraphs to be concise

---

## 8 Tones Available

| Tone | Icon | What It Does |
|---|---|---|
| Professional | 💼 | Formal, polished, workplace-ready |
| Casual | 😎 | Relaxed, everyday conversational |
| Friendly | 🤝 | Warm, approachable, inviting |
| Assertive | 💪 | Confident, direct, decisive |
| Diplomatic | 🕊️ | Tactful, soft, sensitive |
| Humorous | 😄 | Witty, playful, lighthearted |
| Empathetic | 💛 | Compassionate, caring, supportive |
| Concise | ✂️ | Short, sharp, no fluff |

---

## 3 Ways to Use It

### Way 1: Right-Click Context Menu
1. Select text on any webpage
2. Right-click → click **"🎨 Rewrite Tone"**
3. A floating panel appears → pick a tone
4. See the rewrite → Copy or Replace

### Way 2: Keyboard Shortcut
1. Select text on any webpage
2. Press **Alt + T**
3. Pick a tone from the floating panel

### Way 3: Popup Quick Rewrite
1. Click the extension icon in the toolbar
2. Type or paste text in the text box
3. Select a tone chip
4. Click **Rewrite**

---

## Setup Instructions

### Step 1: Get a Free Gemini API Key
1. Go to [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey)
2. Sign in with Google → click **Create API Key**
3. Copy the key

### Step 2: Install the Extension
1. Open Chrome → go to `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `tone-rewriter/` folder

### Step 3: Add Your API Key
1. Click the extension icon in the toolbar
2. Paste your Gemini API key → click **Save**
3. You're ready to go!

---

## File Structure

```
tone-rewriter/
├── manifest.json       # Chrome Extension Manifest V3
├── background.js       # Service worker — Gemini API calls + context menu
├── content.js          # Injected script — floating tone picker on any page
├── content.css         # Styles for the floating picker/result panels
├── popup.html          # Extension popup UI
├── popup.css           # Popup styling
├── popup.js            # Popup logic
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

---

## How It Works (Technical)

1. **content.js** listens for right-click (via background.js context menu) or Alt+T
2. Shows a floating tone picker panel near the selected text
3. User picks a tone → content.js sends a message to **background.js**
4. **background.js** calls the **Gemini Flash 2.0 API** with the text + tone prompt
5. Response comes back → content.js shows the rewrite in a floating result panel
6. User can **Copy**, **Replace** the original text, or **Try Another Tone**

---

## Tech Stack

- **LLM**: Google Gemini 2.0 Flash (free API)
- **Platform**: Chrome Extension Manifest V3
- **UI**: Vanilla HTML/CSS/JS (no frameworks)
- **Communication**: Chrome message passing (content ↔ background)
