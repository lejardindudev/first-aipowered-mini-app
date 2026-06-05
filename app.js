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
    queryLimitError: 'Texte trop long. Maximum 500 caractères pour la traduction.',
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
    queryLimitError: 'Text too long. Maximum 500 characters for translation.',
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

  document.getElementById('btn-copy').title = t.copy;
}

function setState(state, message = '') {
  const resultEl  = document.getElementById('result');
  const textEl    = document.getElementById('result-text');
  const allBtns   = document.querySelectorAll('.buttons button');
  const copyBtn   = document.getElementById('btn-copy');

  if (state === 'loading') {
    allBtns.forEach(b => { b.disabled = true; });
    copyBtn.disabled  = true;
    resultEl.className = 'result visible';
    textEl.innerHTML  = `<span class="spinner"></span>${i18n[lang].loading}`;

  } else if (state === 'success') {
    allBtns.forEach(b => { b.disabled = false; });
    copyBtn.disabled  = false;
    resultEl.className = 'result visible';
    textEl.textContent = message;
    resultText         = message;

  } else if (state === 'error') {
    allBtns.forEach(b => { b.disabled = false; });
    copyBtn.disabled  = true;
    resultEl.className = 'result visible error';
    textEl.textContent = message;

  } else { // idle
    allBtns.forEach(b => { b.disabled = false; });
    copyBtn.disabled  = true;
    resultEl.className = 'result';
    textEl.textContent = '';
    resultText         = '';
  }
}

async function summarize() {
  const text = document.getElementById('input').value.trim();
  if (!text) { setState('error', i18n[lang].emptyError); return; }

  setState('loading');
  try {
    const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type':  'application/json',
      },
      body: JSON.stringify({
        model:      'mistral-small-latest',
        max_tokens: 1024,
        messages:   [{ role: 'user', content: i18n[lang].claudePrompt + text }],
      }),
    });

    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    setState('success', data.choices[0].message.content);
  } catch {
    setState('error', i18n[lang].apiError);
  }
}

async function translateText() {
  const text = document.getElementById('input').value.trim();
  if (!text) { setState('error', i18n[lang].emptyError); return; }

  setState('loading');
  try {
    const langpair = i18n[lang].langpair;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${langpair}`;
    const res  = await fetch(url);
    const data = await res.json();

    const translated = data.responseData?.translatedText ?? '';

    if (translated.toUpperCase().includes('QUERY LENGTH LIMIT EXCEEDED')) {
      setState('error', i18n[lang].queryLimitError);
      return;
    }

    if (
      Number(data.responseStatus) === 429 ||
      translated.toUpperCase().includes('YOU USED ALL AVAILABLE FREE TRANSLATIONS')
    ) {
      setState('error', i18n[lang].quotaError);
      return;
    }

    if (Number(data.responseStatus) !== 200) {
      setState('error', i18n[lang].translationError);
      return;
    }

    setState('success', translated);
  } catch (err) {
    console.error('[translate] caught error:', err);
    setState('error', i18n[lang].translationError);
  }
}

function copyResult() {
  if (!resultText) return;

  navigator.clipboard.writeText(resultText).then(() => {
    const copyBtn = document.getElementById('btn-copy');
    copyBtn.textContent = '✓';
    copyBtn.title       = i18n[lang].copied;
    setTimeout(() => {
      copyBtn.textContent = '📋';
      copyBtn.title       = i18n[lang].copy;
    }, 1500);
  });
}

// Hide Copy button if Clipboard API is unavailable (e.g. plain HTTP context)
if (!navigator.clipboard) {
  document.getElementById('btn-copy').style.display = 'none';
}

setLang('fr');
