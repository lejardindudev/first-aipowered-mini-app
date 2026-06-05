import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = 7891;

// --- static file server ---
const server = http.createServer((req, res) => {
  const file = path.join(DIR, req.url === '/' ? 'index.html' : req.url);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    const ext = path.extname(file);
    const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css' }[ext] || 'text/plain';
    res.writeHead(200, { 'Content-Type': mime });
    res.end(data);
  });
});

await new Promise(r => server.listen(PORT, r));
const BASE = `http://localhost:${PORT}`;

const browser = await chromium.launch({ headless: false, slowMo: 400 });
const ctx    = await browser.newContext();
const page   = await ctx.newPage();

const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(e.message));

const SS = (name) => page.screenshot({ path: path.join(DIR, `ss-${name}.png`), fullPage: true });

let pass = 0, fail = 0;
function ok(label)   { console.log(`  ✅ ${label}`); pass++; }
function ko(label, got) { console.log(`  ❌ ${label}\n     got: ${got}`); fail++; }

// ── helpers ──────────────────────────────────────────────────────────────────
const title      = () => page.textContent('#title');
const placeholder= () => page.getAttribute('#input', 'placeholder');
const btnText    = (id) => page.textContent(id);
const isDisabled = (id) => page.isDisabled(id);
const resultText = () => page.textContent('#result');
const resultClass= () => page.getAttribute('#result', 'class');
const waitResult = () => page.waitForFunction(
  () => !document.getElementById('result').innerHTML.includes('spinner'),
  { timeout: 15000 }
);

// ── navigate ─────────────────────────────────────────────────────────────────
await page.goto(BASE);
await page.waitForLoadState('networkidle');

console.log('\n=== Résumeur de texte — verification ===\n');

// 1. Page loads in FR
const t1 = await title();
const p1 = await placeholder();
const d1 = await isDisabled('#btn-copy');
const fr_active = await page.$eval('#btn-fr', b => b.classList.contains('active'));
if (t1 === 'Résumeur de texte' && p1.includes('Collez') && d1 && fr_active)
  ok('1. Page loads in FR — title, placeholder, FR pill active, Copier disabled');
else ko('1. Page loads in FR', `title="${t1}" placeholder="${p1}" disabled=${d1} fr_active=${fr_active}`);

await SS('1-initial-fr');

// 2. Switch to EN
await page.click('#btn-en');
await page.waitForTimeout(200);
const t2 = await title();
const p2 = await placeholder();
const sum2 = await btnText('#btn-summarize');
const tr2  = await btnText('#btn-translate');
const en_active = await page.$eval('#btn-en', b => b.classList.contains('active'));
if (t2 === 'Text Summarizer' && p2.includes('Paste') && sum2 === 'Summarize' && tr2 === '→ FR' && en_active)
  ok('2. Switch to EN — all labels in English, EN pill active');
else ko('2. Switch to EN', `title="${t2}" sum="${sum2}" tr="${tr2}" en_active=${en_active}`);

await SS('2-switched-en');

// 3. Switch back to FR
await page.click('#btn-fr');
await page.waitForTimeout(200);
const t3   = await title();
const sum3 = await btnText('#btn-summarize');
if (t3 === 'Résumeur de texte' && sum3 === 'Résumer')
  ok('3. Switch back to FR');
else ko('3. Switch back to FR', `title="${t3}" sum="${sum3}"`);

// 4. Empty textarea → Résumer → error
await page.fill('#input', '');
await page.click('#btn-summarize');
await page.waitForTimeout(300);
const r4 = await resultText();
const c4 = await resultClass();
if (c4.includes('error') && r4.includes('Veuillez entrer du texte'))
  ok('4. Empty textarea + Résumer → red error (FR)');
else ko('4. Empty textarea + Résumer', `class="${c4}" text="${r4}"`);

// 5. Paste French text → Résumer → summary
const TEXT_FR = "La photosynthèse est le processus par lequel les plantes utilisent la lumière solaire, l'eau et le dioxyde de carbone pour produire de l'oxygène et de l'énergie sous forme de sucre.";
await page.fill('#input', TEXT_FR);
await page.click('#btn-summarize');
await SS('5-summarize-loading');
console.log('  ⏳ Waiting for Mistral response…');
try {
  await waitResult();
  const r5 = await resultText();
  const c5 = await resultClass();
  if (c5.includes('visible') && !c5.includes('error') && r5.length > 10)
    ok(`5. Résumer → French summary: "${r5.slice(0, 80)}…"`);
  else ko('5. Résumer → summary', `class="${c5}" text="${r5.slice(0, 120)}"`);
} catch {
  ko('5. Résumer → summary', 'timeout waiting for result');
}
await SS('5-summarize-result');

// 6. Translate FR → EN
await page.fill('#input', TEXT_FR);
await page.click('#btn-translate');
await SS('6-translate-loading');
console.log('  ⏳ Waiting for MyMemory response…');
try {
  await waitResult();
  const r6 = await resultText();
  const c6 = await resultClass();
  if (c6.includes('visible') && !c6.includes('error') && r6.length > 10)
    ok(`6. Translate → EN: "${r6.slice(0, 80)}…"`);
  else ko('6. Translate → EN', `class="${c6}" text="${r6.slice(0, 120)}"`);
} catch {
  ko('6. Translate → EN', 'timeout waiting for result');
}
await SS('6-translate-result');

// 7. Copy button
const d7 = await isDisabled('#btn-copy');
if (!d7) {
  await page.click('#btn-copy');
  await page.waitForTimeout(300);
  const lbl7 = await btnText('#btn-copy');
  if (lbl7 === 'Copié !')
    ok('7. Copier → "Copié !"');
  else ko('7. Copier label', `got "${lbl7}"`);
  await page.waitForTimeout(1600);
  const lbl7b = await btnText('#btn-copy');
  if (lbl7b === 'Copier')
    ok('7b. Copier label reverts after 1.5s');
  else ko('7b. Copier label revert', `got "${lbl7b}"`);
} else {
  ko('7. Copy button', 'still disabled after translate result');
}
await SS('7-copy-result');

// 8. Empty → translate error
await page.fill('#input', '');
await page.click('#btn-translate');
await page.waitForTimeout(300);
const r8 = await resultText();
const c8 = await resultClass();
if (c8.includes('error') && r8.includes('Veuillez entrer du texte'))
  ok('8. Empty + → EN → red error (FR)');
else ko('8. Empty + → EN', `class="${c8}" text="${r8}"`);

// 9. Switch to EN — empty errors in English
await page.click('#btn-en');
await page.waitForTimeout(200);
await page.fill('#input', '');
await page.click('#btn-summarize');
await page.waitForTimeout(300);
const r9 = await resultText();
if (r9.includes('Please enter some text'))
  ok('9. EN empty + Summarize → English error');
else ko('9. EN empty + Summarize', `"${r9}"`);

// 10. EN text → Summarize
const TEXT_EN = "Photosynthesis is the process by which plants use sunlight, water, and carbon dioxide to produce oxygen and energy in the form of sugar.";
await page.fill('#input', TEXT_EN);
await page.click('#btn-summarize');
console.log('  ⏳ Waiting for Mistral response (EN)…');
try {
  await waitResult();
  const r10 = await resultText();
  const c10 = await resultClass();
  if (c10.includes('visible') && !c10.includes('error') && r10.length > 10)
    ok(`10. EN Summarize → English summary: "${r10.slice(0, 80)}…"`);
  else ko('10. EN Summarize', `class="${c10}" text="${r10.slice(0, 120)}"`);
} catch {
  ko('10. EN Summarize', 'timeout');
}
await SS('10-en-summary');

// ── summary ───────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(50)}`);
console.log(`PASS: ${pass}   FAIL: ${fail}`);
if (errors.length) {
  console.log(`\nJS console errors:`);
  errors.forEach(e => console.log(`  ⚠️  ${e}`));
} else {
  console.log('No JS console errors.');
}
console.log(`\nVerdict: ${fail === 0 ? '✅ PASS' : '❌ FAIL'}`);
console.log(`Screenshots: ss-*.png in project root`);

await browser.close();
server.close();
