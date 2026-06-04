# Résumeur de texte — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-page bilingual (fr/en) text tool in one `index.html` file with Summarize (Claude Haiku), Translate (MyMemory API), and Copy actions.

**Architecture:** One `index.html` file containing inline `<style>` and `<script>`. No build step, no dependencies, no backend. The JS is structured as a set of pure functions sharing a small set of module-level variables (`lang`, `resultText`). Because there is no test runner, each task is verified by opening `index.html` in a browser and manually confirming the listed behaviors.

**Tech Stack:** HTML5, CSS3, vanilla JS (ES2020), Claude Haiku API (`api.anthropic.com/v1/messages`), MyMemory REST API (`api.mymemory.translated.net`)

---

## File Structure

| File | Role |
|------|------|
| `index.html` | The entire app — HTML, CSS, JS in one file |

---

### Task 1: HTML skeleton + CSS

**Files:**
- Create: `index.html`

- [ ] **Step 1: Create `index.html` with full HTML structure and CSS**

```html
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Résumeur de texte</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #f5f5f7;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 40px 16px;
    }

    header {
      width: 100%;
      max-width: 680px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24px;
    }

    h1 {
      font-size: 1.5rem;
      font-weight: 600;
      color: #1d1d1f;
    }

    .lang-switch {
      display: flex;
      background: #e5e5ea;
      border-radius: 20px;
      padding: 3px;
      gap: 2px;
    }

    .lang-switch button {
      border: none;
      background: transparent;
      border-radius: 16px;
      padding: 4px 14px;
      font-size: 0.85rem;
      font-weight: 500;
      cursor: pointer;
      color: #6e6e73;
      transition: all 0.15s;
    }

    .lang-switch button.active {
      background: white;
      color: #1d1d1f;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }

    .card {
      width: 100%;
      max-width: 680px;
      background: white;
      border-radius: 16px;
      box-shadow: 0 2px 20px rgba(0,0,0,0.08);
      padding: 28px;
    }

    textarea {
      width: 100%;
      height: 200px;
      border: 1.5px solid #d1d1d6;
      border-radius: 10px;
      padding: 12px;
      font-size: 0.95rem;
      font-family: inherit;
      resize: vertical;
      outline: none;
      color: #1d1d1f;
      transition: border-color 0.15s;
    }

    textarea:focus { border-color: #5856d6; }

    .buttons {
      display: flex;
      gap: 12px;
      margin-top: 16px;
    }

    .buttons button {
      flex: 1;
      padding: 10px 16px;
      border: none;
      border-radius: 10px;
      font-size: 0.9rem;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.15s;
    }

    .btn-primary { background: #5856d6; color: white; }
    .btn-primary:hover:not(:disabled) { background: #4a48c4; }

    .btn-secondary { background: #f2f2f7; color: #3c3c43; }
    .btn-secondary:hover:not(:disabled) { background: #e5e5ea; }

    .buttons button:disabled { opacity: 0.45; cursor: not-allowed; }

    .result {
      margin-top: 20px;
      padding: 16px;
      border-radius: 10px;
      background: #f2f2f7;
      font-size: 0.95rem;
      line-height: 1.6;
      color: #1d1d1f;
      display: none;
    }

    .result.visible { display: block; }
    .result.error { background: #fff2f2; color: #c0001a; }

    .spinner {
      display: inline-block;
      width: 14px;
      height: 14px;
      border: 2px solid rgba(88,86,214,0.2);
      border-top-color: #5856d6;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
      vertical-align: middle;
      margin-right: 6px;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>

  <header>
    <h1 id="title">Résumeur de texte</h1>
    <div class="lang-switch">
      <button id="btn-fr" class="active" onclick="setLang('fr')">FR</button>
      <button id="btn-en" onclick="setLang('en')">EN</button>
    </div>
  </header>

  <div class="card">
    <textarea id="input" placeholder="Collez votre texte ici..."></textarea>
    <div class="buttons">
      <button class="btn-primary"   id="btn-summarize"  onclick="summarize()">Résumer</button>
      <button class="btn-secondary" id="btn-copy"       onclick="copyResult()" disabled>Copier</button>
      <button class="btn-secondary" id="btn-translate"  onclick="translate()">→ EN</button>
    </div>
    <div id="result" class="result"></div>
  </div>

  <script>
    // JS will be added in later tasks
  </script>
</body>
</html>
```

- [ ] **Step 2: Open `index.html` in a browser and verify**

Expected:
- Grey background, white card centered, max-width ~680px
- Textarea visible, 3 buttons in a row (indigo / grey / grey)
- FR|EN pill switch top-right
- Copier button appears faded (disabled)
- No JS errors in console

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "feat: HTML skeleton and CSS"
```

---

### Task 2: i18n system + language switch

**Files:**
- Modify: `index.html` — replace the empty `<script>` block

- [ ] **Step 1: Replace the empty `<script>` block with the i18n object and `setLang()`**

```html
<script>
  const API_KEY = 'YOUR_CLAUDE_API_KEY';

  const i18n = {
    fr: {
      title:           'Résumeur de texte',
      placeholder:     'Collez votre texte ici...',
      summarize:       'Résumer',
      copy:            'Copier',
      copied:          'Copié !',
      translateTo:     '→ EN',
      emptyError:      'Veuillez entrer du texte.',
      apiError:        'Une erreur est survenue, réessaie.',
      translationError:'Erreur de traduction, réessaie.',
      quotaError:      "Quota de traduction épuisé pour aujourd'hui. Réessaie demain.",
      loading:         'Chargement...',
      claudePrompt:    'Résume ce texte en français de façon concise :\n\n',
      langpair:        'fr|en',
    },
    en: {
      title:           'Text Summarizer',
      placeholder:     'Paste your text here...',
      summarize:       'Summarize',
      copy:            'Copy',
      copied:          'Copied!',
      translateTo:     '→ FR',
      emptyError:      'Please enter some text.',
      apiError:        'An error occurred, please try again.',
      translationError:'Translation error, please try again.',
      quotaError:      'Daily translation quota reached. Try again tomorrow.',
      loading:         'Loading...',
      claudePrompt:    'Summarize this text concisely:\n\n',
      langpair:        'en|fr',
    },
  };

  let lang = 'fr';
  let resultText = '';

  function setLang(newLang) {
    lang = newLang;
    const t = i18n[lang];
    document.getElementById('title').textContent         = t.title;
    document.getElementById('input').placeholder         = t.placeholder;
    document.getElementById('btn-summarize').textContent = t.summarize;
    document.getElementById('btn-translate').textContent = t.translateTo;
    document.getElementById('btn-fr').classList.toggle('active', lang === 'fr');
    document.getElementById('btn-en').classList.toggle('active', lang === 'en');
    document.documentElement.lang = lang;

    const copyBtn = document.getElementById('btn-copy');
    if (copyBtn.textContent !== t.copied) copyBtn.textContent = t.copy;
  }

  setLang('fr');
</script>
```

- [ ] **Step 2: Verify in browser**

Expected:
- Click EN → title becomes "Text Summarizer", placeholder "Paste your text here...", Résumer → Summarize, → EN becomes → FR, EN pill is active
- Click FR → all labels revert to French
- No JS errors in console

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "feat: i18n system and language switch"
```

---

### Task 3: State management helper

**Files:**
- Modify: `index.html` — add `setState()` after `setLang()`, before `setLang('fr')`

- [ ] **Step 1: Add `setState()` before the final `setLang('fr')` call**

```js
function setState(state, message = '') {
  const resultEl  = document.getElementById('result');
  const allBtns   = document.querySelectorAll('.buttons button');
  const copyBtn   = document.getElementById('btn-copy');

  if (state === 'loading') {
    allBtns.forEach(b => { b.disabled = true; });
    resultEl.className   = 'result visible';
    resultEl.innerHTML   = `<span class="spinner"></span>${i18n[lang].loading}`;

  } else if (state === 'success') {
    allBtns.forEach(b => { b.disabled = false; });
    copyBtn.disabled     = false;
    resultEl.className   = 'result visible';
    resultEl.textContent = message;
    resultText           = message;

  } else if (state === 'error') {
    allBtns.forEach(b => { b.disabled = false; });
    copyBtn.disabled     = true;
    resultEl.className   = 'result visible error';
    resultEl.textContent = message;

  } else { // idle
    allBtns.forEach(b => { b.disabled = false; });
    copyBtn.disabled     = true;
    resultEl.className   = 'result';
    resultText           = '';
  }
}
```

- [ ] **Step 2: Verify in browser console**

Open DevTools console and run:
```js
setState('loading')
// Expected: spinner appears, all buttons disabled

setState('success', 'Ceci est un résumé de test.')
// Expected: result zone shows text, Copier becomes active

setState('error', 'Une erreur est survenue, réessaie.')
// Expected: result zone red background, Copier stays disabled

setState('idle')
// Expected: result zone hidden, Copier disabled
```

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "feat: state management helper"
```

---

### Task 4: Summarize function (Claude Haiku)

**Files:**
- Modify: `index.html` — add `summarize()` after `setState()`

- [ ] **Step 1: Add `summarize()` after the `setState()` function**

```js
async function summarize() {
  const text = document.getElementById('input').value.trim();
  if (!text) { setState('error', i18n[lang].emptyError); return; }

  setState('loading');
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key':                              API_KEY,
        'anthropic-version':                      '2023-06-01',
        'content-type':                           'application/json',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model:      'claude-haiku-4-5-20251001',
        max_tokens: 1024,
        messages:   [{ role: 'user', content: i18n[lang].claudePrompt + text }],
      }),
    });

    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    setState('success', data.content[0].text);
  } catch {
    setState('error', i18n[lang].apiError);
  }
}
```

- [ ] **Step 2: Set your real Claude API key**

In `index.html`, replace:
```js
const API_KEY = 'YOUR_CLAUDE_API_KEY';
```
with your actual key.

- [ ] **Step 3: Verify in browser**

1. Paste a paragraph of text into the textarea
2. Click Résumer
3. Expected: spinner appears, then a concise summary appears in the result zone
4. Switch to EN, paste an English text, click Summarize
5. Expected: summary returned in English
6. Clear the textarea, click Résumer → expected: red error "Veuillez entrer du texte."

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "feat: summarize with Claude Haiku"
```

---

### Task 5: Translate function (MyMemory)

**Files:**
- Modify: `index.html` — add `translate()` after `summarize()`

- [ ] **Step 1: Add `translate()` after the `summarize()` function**

```js
async function translate() {
  const text = document.getElementById('input').value.trim();
  if (!text) { setState('error', i18n[lang].emptyError); return; }

  setState('loading');
  try {
    const langpair = i18n[lang].langpair;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langpair}`;
    const res  = await fetch(url);
    const data = await res.json();

    const translated = data.responseData?.translatedText ?? '';

    if (
      data.responseStatus === 429 ||
      translated.toUpperCase().includes('YOU USED ALL AVAILABLE FREE TRANSLATIONS')
    ) {
      setState('error', i18n[lang].quotaError);
      return;
    }

    if (data.responseStatus !== 200) {
      setState('error', i18n[lang].translationError);
      return;
    }

    setState('success', translated);
  } catch {
    setState('error', i18n[lang].translationError);
  }
}
```

- [ ] **Step 2: Verify in browser**

1. UI in FR (switch on FR): paste a short French sentence, click → EN
   Expected: English translation in result zone
2. UI in EN (switch on EN): paste a short English sentence, click → FR
   Expected: French translation in result zone
3. Clear textarea, click → EN → expected: red error "Veuillez entrer du texte."

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "feat: translate with MyMemory API"
```

---

### Task 6: Copy function + clipboard guard

**Files:**
- Modify: `index.html` — add `copyResult()` and clipboard guard after `translate()`

- [ ] **Step 1: Add `copyResult()` and clipboard availability guard after `translate()`**

```js
function copyResult() {
  if (!resultText) return;

  navigator.clipboard.writeText(resultText).then(() => {
    const copyBtn = document.getElementById('btn-copy');
    copyBtn.textContent = i18n[lang].copied;
    setTimeout(() => { copyBtn.textContent = i18n[lang].copy; }, 1500);
  });
}

// Hide Copy button if Clipboard API is unavailable (e.g. plain HTTP context)
if (!navigator.clipboard) {
  document.getElementById('btn-copy').style.display = 'none';
}
```

- [ ] **Step 2: Verify in browser**

1. Get a result (summarize or translate something)
2. Click Copier → button label changes to "Copié !" for 1.5 s then back to "Copier"
3. Paste somewhere to confirm clipboard content matches the result text
4. Switch to EN, get a result, click Copy → label changes to "Copied!" then back to "Copy"

- [ ] **Step 3: Commit**

```bash
git add index.html
git commit -m "feat: copy result to clipboard"
```

---

### Task 7: Full integration test + final commit

**Files:**
- Modify: `index.html` (no code changes — test only, then one cleanup commit if needed)

- [ ] **Step 1: Run through the full happy path**

Open `index.html` in browser. Work through this checklist:

| # | Action | Expected |
|---|--------|----------|
| 1 | Page loads in FR | Title "Résumeur de texte", FR pill active, Copier disabled |
| 2 | Switch to EN | All labels in English, EN pill active |
| 3 | Switch back to FR | All labels in French |
| 4 | Paste French text, click Résumer | Spinner → French summary in result zone |
| 5 | Click Copier | "Copié !" for 1.5 s; clipboard contains summary |
| 6 | Click → EN | Spinner → English translation of the pasted text |
| 7 | Switch to EN, paste English text, click Summarize | English summary |
| 8 | Click → FR | French translation |
| 9 | Clear textarea, click Summarize | Red error "Please enter some text." |
| 10 | Clear textarea, click → FR | Red error "Please enter some text." |

- [ ] **Step 2: Verify error states**

| # | Action | Expected |
|---|--------|----------|
| 11 | Set `API_KEY = 'invalid'`, click Summarize with text | Red error "An error occurred, please try again." |
| 12 | Restore correct API key | Summarize works again |

- [ ] **Step 3: Final commit**

```bash
git add index.html
git commit -m "feat: complete résumeur de texte app"
```
