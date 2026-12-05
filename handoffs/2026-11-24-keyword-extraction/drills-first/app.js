/* Keyword Extraction, drills first (prototype, 2026-12-05).
   Three places: the drills home, one screen per drill, and the Keyword Manual one tap away.
   No page numbers and no page turns: a drill is checked in place, under the student's own writing.
   The answer key (answer-key.js) and drill data (drill-data.js) were carried over from the chapter book (kept in chapter-book-v3-2026-12-05);
   only their display changes here, never their wording. */

'use strict';

/* ---------- Saved work ---------- */

// Its own record, so this prototype never mixes with work saved in the chapter book.
const STORE = 'keyword-drills-first-v1';
const blank = () => ({ fields: {}, marks: {}, keysOwn: {}, checked: {}, last: 0 });

/* Work saved in the chapter book (2026-12-05). On the first open, before this workbook has a record of
   its own, the book's answers, underlines and own keyword lists are copied in, read the way the book's
   load() reads them: its old snapshot first, then each newer per-drill record on top. The book's
   records are only read, never changed or removed. Drills a student never checked start "In progress". */
const BOOK = 'keyword-book-v2';
function readJson(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
function fromBook() {
  const legacy = readJson(BOOK) || {};
  const work = { ...blank(), fields: { ...(legacy.fields || {}) }, marks: { ...(legacy.marks || {}) }, keysOwn: { ...(legacy.keysOwn || {}) } };
  const put = (map, id, value) => { if (value) map[id] = value; else delete map[id]; };
  const touched = new Set();
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (!key?.startsWith(`${BOOK}:`)) continue;
    const [kind, id] = key.slice(BOOK.length + 1).split(':');
    const value = readJson(key);
    if (kind === 'field') put(work.fields, id, value);
    else if (kind === 'mark') { put(work.marks, id, value); touched.add(id.split('-')[0]); }
    else if (kind === 'keywords') { put(work.fields, `${id}-keys`, value?.text); put(work.keysOwn, id, value?.own); touched.add(id); }
  }
  const held = Object.values(work.fields).some(v => String(v).trim()) || Object.values(work.marks).some(Boolean);
  return held ? { work, touched } : null;
}
let state = (() => {
  try {
    const own = localStorage.getItem(STORE);
    if (own) return { ...blank(), ...JSON.parse(own) };
    const book = fromBook();
    if (book) {
      // Keyword lists the book filled from underlining are rebuilt from the same underlines below.
      book.work.imported = new Date().toISOString().slice(0, 10);
      book.work.rebuildKeys = [...book.touched];
      return book.work;
    }
  } catch { /* Start empty; the page still works. */ }
  return blank();
})();
let saveOk = true;
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); saveOk = true; } catch { saveOk = false; }
}

/* ---------- Display text (shared with the chapter book) ---------- */

function escapeHtml(value) {
  const node = document.createElement('span');
  node.textContent = value ?? '';
  return node.innerHTML.replaceAll('"', '&quot;');
}
// Curly quotes for display; the key's wording is unchanged.
function curly(s) {
  return s.replace(/(^|[\s(\[{“‘—–-])"/g, '$1“').replace(/"/g, '”')
    .replace(/(^|[\s(\[{“—–-])'/g, '$1‘').replace(/'/g, '’');
}
// The key calls other stems "example N"; the workbook calls them drills (Joshua, 2026-12-05).
function drillRefs(s) {
  return s.replace(/\b(similar to|identical to|Same as) example (\d+)\b/g, '$1 Drill $2')
    .replace('the example listed above', 'the gold-medal example in Drill 8');
}
function deep(value, fn) {
  if (typeof value === 'string') return fn(value);
  if (Array.isArray(value)) return value.map(v => deep(v, fn));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deep(v, fn)]));
  return value;
}
const KEY = ANSWER_KEY.map(entry => deep(entry, s => curly(drillRefs(s))));
const ITEMS = DRILL.items.map(item => ({ ...item, prompt: curly(item.prompt), keywords: item.keywords.map(curly) }));

/* ---------- Content ---------- */

// The Keyword Manual, word for word from "Keyword (analysis) Manual.pdf". Bold matches the PDF.
const MANUAL = [
  'Read the answer choice over, <b>extract any keywords</b> that stand out to you.',
  '<b>Think what these keywords mean in a LSAT specific setting.</b>',
  'If it’s a <b>noun</b>, ask yourself, does this concept appear in the stimulus?',
  'If it’s a <b>verb</b>, ask yourself, does the author do this in the argument?',
  'If it’s an <b>adjective/adverb</b>, does it correctly describe the tone or strength of the author’s argument?',
  'Read the answer choice again and see if you can <b>match up what the answer is describing with the stimulus’ structure.</b>',
  'Don’t be afraid to go back and forth between the answer choice and the stimulus, the more you practice this skill, the easier it will be.'
];
const TRAP = 'Lastly, a common trick employed by the authors of the test is to have an almost perfect answer with a glaring error, usually due to one single word placed right next to the correct answer, which is worded vaguely. This is a trap to be aware of during practice.';
const PHASES = [
  { name: 'Find', note: 'Pull out the words', steps: [1, 2] },
  { name: 'Test', note: 'Check each word against the stimulus', steps: [3, 4, 5] },
  { name: 'Match', note: 'Put the answer back together', steps: [6, 7] }
];

const FIELDS = [
  { id: 'keys', label: 'Keywords', steps: [1], ref: 'Step 1', rows: 2 },
  { id: 'means', label: 'Translation', steps: [2, 6], ref: 'Steps 2 and 6', rows: 3 },
  { id: 'must', label: 'What must be true for it to be right', steps: [3, 4, 5], ref: 'Steps 3 to 5', rows: 4 }
];

const EXAMPLE = 1;
const isPractice = n => n !== EXAMPLE;
const PRACTICE = ITEMS.filter(i => isPractice(i.number)).map(i => i.number);
const itemOf = n => ITEMS.find(i => i.number === n);
const keyOf = n => KEY[ITEMS.findIndex(i => i.number === n)];
const touch = matchMedia('(pointer: coarse)').matches;
const verb = touch ? 'Tap' : 'Select';

/* ---------- Progress ---------- */

const hasWritten = n => ['means', 'must'].some(id => state.fields[`${n}-${id}`]?.trim());
const hasStarted = n => FIELDS.some(f => state.fields[`${n}-${f.id}`]?.trim()) || Object.keys(state.marks).some(k => k.startsWith(`${n}-`) && state.marks[k]);
function status(n) {
  if (!isPractice(n)) return state.checked[n] ? 'read' : 'unread';
  if (state.checked[n]) return 'checked';
  return hasStarted(n) ? 'progress' : 'new';
}
const STATUS_TEXT = { checked: 'Checked', progress: 'In progress', new: 'Not started', read: 'Read', unread: 'Read this first' };
// Where "Continue" goes: the drill last opened if it is not checked yet, else the next unchecked drill.
function nextUp() {
  if (!state.checked[EXAMPLE] && !PRACTICE.some(hasStarted)) return EXAMPLE;
  if (state.last && isPractice(state.last) && !state.checked[state.last]) return state.last;
  const after = PRACTICE.filter(n => n > (state.last || 0) && !state.checked[n]);
  return after[0] ?? PRACTICE.find(n => !state.checked[n]) ?? 0;
}
const labelOf = n => isPractice(n) ? `Drill ${n}` : `Example ${n}`;

/* ---------- Keywords from underlining ---------- */

function markedWords(n) {
  const words = itemOf(n).prompt.split(' ');
  const phrases = [];
  let run = [];
  words.forEach((w, i) => {
    if (state.marks[`${n}-${i}`]) run.push(w.replace(/[.,:;”’]+$/, '').replace(/^[“‘]/, ''));
    else if (run.length) { phrases.push(run.join(' ')); run = []; }
  });
  if (run.length) phrases.push(run.join(' '));
  return phrases;
}
function syncKeys(n) {
  if (state.keysOwn[n]) return;
  state.fields[`${n}-keys`] = markedWords(n).join(', ');
  const t = main.querySelector(`[data-field="${n}-keys"]`);
  if (t) { t.value = state.fields[`${n}-keys`]; grow(t); }
}
const wordsOf = s => s.toLowerCase().replace(/[’']/g, '').split(/[^a-z]+/).filter(Boolean);
const keywordFound = (keyword, written) =>
  wordsOf(keyword).every(k => written.some(w => w.startsWith(k.slice(0, Math.min(5, k.length)))));

/* ---------- Rendering ---------- */

const main = document.getElementById('main');
const manual = document.getElementById('manual');
const scrim = document.querySelector('.scrim');

function stemWords(item) {
  const n = item.number;
  const words = item.prompt.split(' ').map((word, i) =>
    `${i ? '<span class="gap" aria-hidden="true"> </span>' : ''}<button type="button" class="word${state.marks[`${n}-${i}`] ? ' is-marked' : ''}" aria-pressed="${Boolean(state.marks[`${n}-${i}`])}" data-mark="${n}-${i}">${escapeHtml(word)}</button>`).join('');
  return `<p class="choice"><span class="sr-only">${escapeHtml(item.prompt)}</span><span class="choice-words" role="group" aria-label="Words in the answer choice. ${verb} a word to underline it.">${words}</span></p>`;
}
function keyMarks(item) {
  const symbols = /[.*+?^${}()|[\]\\]/g;
  const words = [...item.keywords].sort((a, b) => b.length - a.length).map(w => w.replace(symbols, '\\$&'));
  const pattern = new RegExp(`(${words.join('|')})`, 'gi');
  return item.prompt.split(pattern).map((part, i) => i % 2 ? `<mark class="key">${escapeHtml(part)}</mark>` : escapeHtml(part)).join('');
}
function stepButton(steps, ref) {
  return `<button type="button" class="step-ref" data-action="manual" data-steps="${steps.join(',')}">${ref}</button>`;
}
function field(f, n) {
  const value = state.fields[`${n}-${f.id}`] || '';
  return `<div class="field field-${f.id}">
      <div class="field-top"><label for="f-${n}-${f.id}">${f.label}</label>${stepButton(f.steps, f.ref)}</div>
      <textarea id="f-${n}-${f.id}" data-field="${n}-${f.id}" rows="${f.rows}" spellcheck="false">${escapeHtml(value)}</textarea>
    </div>`;
}

function home() {
  document.title = 'Keyword Extraction | LSAT U';
  const up = nextUp();
  const checked = PRACTICE.filter(n => state.checked[n]).length;
  const started = PRACTICE.some(hasStarted) || state.checked[EXAMPLE];
  const primary = up === 0
    ? `<a class="primary" href="#/drill/${PRACTICE[0]}">Review your drills</a>`
    : `<a class="primary" href="#/drill/${up}">${!started ? 'Start with Example 1' : `Continue ${labelOf(up)}`}</a>`;
  const row = item => {
    const n = item.number;
    const s = status(n);
    return `<li class="row is-${s}">
        <a href="#/drill/${n}">
          <span class="row-no">${n}</span>
          <span class="row-text"><span class="row-name">${labelOf(n)}${n === 15 ? ' <span class="tag">Bonus</span>' : ''}</span>
            <span class="row-choice">${escapeHtml(item.prompt)}</span></span>
          <span class="row-status"><span class="dot" aria-hidden="true"></span>${STATUS_TEXT[s]}</span>
        </a>
      </li>`;
  };
  main.innerHTML = `<section class="home">
      <p class="kicker">Logical Reasoning</p>
      <h1 tabindex="-1">Keyword Extraction</h1>
      <p class="lede">Read an abstract answer choice word by word, say what it means, then check it against the key.</p>
      <div class="home-actions">
        ${primary}
        <button type="button" class="secondary" data-action="manual">Read the Keyword Manual</button>
      </div>
      <p class="progress" aria-live="polite">${checked ? `${checked} of ${PRACTICE.length} drills checked` : `${PRACTICE.length} practice drills`}</p>
      <ol class="rows" aria-label="Drills">${ITEMS.map(row).join('')}</ol>
      ${saveOk ? '' : '<p class="warn">This browser is not saving your work. It will be lost when you close the page.</p>'}
    </section>`;
}

function exampleScreen(item) {
  const key = keyOf(item.number);
  // Plain-language glosses from Answer Key Extraction.pdf, page 1, in the choice's word order.
  const glosses = [
    ['illustrate', 'Show by example.'],
    ['general principle', 'A rule about what we should or shouldn’t do in many cases.'],
    ['presupposes', 'Requires. The argument can’t work unless this is true.']
  ];
  return `<p class="crumb"><a href="#/">All drills</a></p>
    <h1 tabindex="-1">Example 1</h1>
    <p class="lede">A finished drill. Read it before you try Drill 2.</p>
    <p class="choice is-example">${keyMarks(item)}</p>
    <ol class="done-steps">
      <li><div class="field-top"><p class="label">Keywords and what they mean</p>${stepButton([1, 2], 'Steps 1 and 2')}</div>
        <dl class="glosses">${glosses.map(([w, m]) => `<div><dt>${escapeHtml(w)}</dt><dd>${escapeHtml(m)}</dd></div>`).join('')}</dl></li>
      <li><div class="field-top"><p class="label">Translation</p>${stepButton([2, 6], 'Steps 2 and 6')}</div>
        <p class="done">${escapeHtml(key.answer)}</p></li>
      <li><div class="field-top"><p class="label">What must be true for it to be right</p>${stepButton([3, 4, 5], 'Steps 3 to 5')}</div>
        ${key.requirements.map((r, i) => `<p class="req"><span>${i + 1}.</span>${escapeHtml(r)}</p>`).join('')}</li>
    </ol>
    ${breakdown(item.number, false)}
    <div class="after">
      <a class="primary" href="#/drill/${PRACTICE[0]}" data-done="${item.number}">Start Drill ${PRACTICE[0]}</a>
    </div>`;
}

function breakdown(n, closed = true) {
  const key = keyOf(n);
  const crossRef = note => /\bstem \d+\b/i.test(note || '');
  const defs = key.terms.map(t => ({ word: t.word, note: crossRef(t.note) ? t.meaning : t.note || t.meaning })).filter(t => t.note);
  const defHtml = defs.map(t => `<p class="def"><strong>${escapeHtml(t.word)}:</strong> ${escapeHtml(t.note)}</p>`).join('');
  const at = key.steps.findIndex(step => /specific meaning|key term|memorize/i.test(step));
  let body = key.steps.map((s, i) => `<p>${escapeHtml(s)}</p>${i === at ? defHtml : ''}`).join('');
  if (at === -1 && defHtml) body += `<h3 class="sub">The keywords, defined</h3>${defHtml}`;
  const underline = line => {
    const i = key.underline ? line.indexOf(key.underline) : -1;
    return i === -1 ? escapeHtml(line) : `${escapeHtml(line.slice(0, i))}<u>${escapeHtml(key.underline)}</u>${escapeHtml(line.slice(i + key.underline.length))}`;
  };
  body += `<h3 class="sub">Example</h3>`;
  if (key.lead && !/^here is an example:?$/i.test(key.lead.trim())) body += `<p>${escapeHtml(key.lead)}</p>`;
  body += `<blockquote>${key.example.map(l => `<p>${underline(l)}</p>`).join('')}</blockquote>`;
  body += key.analysis.map(l => `<p>${escapeHtml(l)}</p>`).join('');
  return `<details class="breakdown"${closed ? '' : ' open'}>
      <summary><span>The full breakdown</span><span class="summary-hint">The reasoning, the keywords defined, and an example</span></summary>
      <div class="breakdown-body">${body}</div>
    </details>`;
}

function checkHtml(item) {
  const n = item.number;
  const key = keyOf(n);
  const row = (id, label, keyHtml, extra = '') => `<div class="cmp">
      <p class="cmp-label">${label}</p>
      <div class="cmp-yours"><p class="who">Yours</p><p class="yours" data-echo="${n}-${id}"></p></div>
      <div class="cmp-key"><p class="who">Key</p>${keyHtml}${extra}</div>
    </div>`;
  return `<section class="check" aria-labelledby="check-title-${n}">
      <h2 id="check-title-${n}" tabindex="-1">Check your answer</h2>
      <p class="verdict">Yours is right when it means the same thing as the key. The words do not have to match.</p>
      ${row('keys', 'Keywords', `<p class="keys">${item.keywords.map(k => `<span class="kw" data-kw="${escapeHtml(k)}">${escapeHtml(k)}</span>`).join(', ')}</p>`, `<p class="miss" data-miss="${n}" hidden></p>`)}
      ${row('means', 'Translation', `<p class="key-serif">${escapeHtml(key.answer)}</p>`)}
      ${row('must', 'What must be true for it to be right', key.requirements.map((r, i) => `<p class="req"><span>${i + 1}.</span>${escapeHtml(r)}</p>`).join(''))}
      ${breakdown(n)}
    </section>`;
}

function nextLink(n) {
  const later = PRACTICE.find(x => x > n && !state.checked[x]) ?? PRACTICE.find(x => x > n);
  return later
    ? `<a class="primary" href="#/drill/${later}">Next: Drill ${later}</a><a class="secondary" href="#/">All drills</a>`
    : `<a class="primary" href="#/">All drills</a>`;
}

function drillScreen(n) {
  const item = itemOf(n);
  if (!item) { location.hash = '#/'; return; }
  state.last = n; save();
  document.title = `${labelOf(n)} | Keyword Extraction`;
  if (!isPractice(n)) {
    main.innerHTML = `<article class="drill">${exampleScreen(item)}</article>`;
    return;
  }
  const checked = state.checked[n];
  main.innerHTML = `<article class="drill" data-n="${n}">
      <p class="crumb"><a href="#/">All drills</a><span aria-hidden="true">/</span><span>${n - 1} of ${PRACTICE.length}</span></p>
      <h1 tabindex="-1">Drill ${n}${n === 15 ? ' <span class="tag">Bonus</span>' : ''}</h1>
      ${stemWords(item)}
      <p class="hint">${verb} the words that carry the meaning. They go into your keywords.</p>
      <div class="fields">${FIELDS.map(f => field(f, n)).join('')}</div>
      <div class="actions" data-actions>
        ${checked ? '' : `<button type="button" class="primary" data-action="check">Check my answer</button>`}
        <p class="nudge" data-nudge hidden>Write a translation or what must be true first. Checking is how this sticks.
          <button type="button" class="text" data-action="reveal">Show the key anyway</button></p>
      </div>
      <div data-check>${checked ? checkHtml(item) : ''}</div>
      <div class="after" data-after${checked ? '' : ' hidden'}>${nextLink(n)}</div>
    </article>`;
  main.querySelectorAll('textarea').forEach(grow);
  if (checked) paintCheck(n);
}

function paintCheck(n) {
  main.querySelectorAll('[data-echo]').forEach(p => {
    const id = p.dataset.echo.split('-')[1];
    const text = state.fields[p.dataset.echo] || '';
    p.textContent = text || 'Nothing written yet.';
    p.classList.toggle('is-empty', !text);
  });
  const note = main.querySelector(`[data-miss="${n}"]`);
  if (!note) return;
  const written = wordsOf(state.fields[`${n}-keys`] || '');
  const missed = [];
  main.querySelectorAll('.kw').forEach(kw => {
    const miss = written.length > 0 && !keywordFound(kw.dataset.kw, written);
    kw.classList.toggle('is-missed', miss);
    if (miss) missed.push(kw.dataset.kw);
  });
  note.hidden = !missed.length;
  note.textContent = missed.length
    ? `Not in yours: ${missed.join(', ')}. Read the choice again for ${missed.length > 1 ? 'these words' : 'this word'} (Steps 1 and 2).`
    : '';
}

function reveal(n) {
  state.checked[n] = true; save();
  const item = itemOf(n);
  main.querySelector('[data-actions]').innerHTML = '';
  main.querySelector('[data-check]').innerHTML = checkHtml(item);
  main.querySelector('[data-after]').hidden = false;
  paintCheck(n);
  const title = main.querySelector('.check h2');
  title.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  title.focus({ preventScroll: true });
}

/* A field is as tall as its writing and never shorter than its starting rows. */
function grow(t) {
  t.style.height = 'auto';
  t.style.height = `${t.scrollHeight + 2}px`;
}

/* ---------- The Keyword Manual ---------- */

function manualHtml(focus = []) {
  return `<div class="phases${focus.length ? ' has-focus' : ''}">${PHASES.map(ph => `<section class="phase">
      <h3><b>${ph.name}</b><span>${ph.note}</span></h3>
      ${ph.steps.map(n => `<div class="mstep${focus.includes(n) ? ' is-focus' : ''}" data-step="${n}"><span class="mnum" aria-hidden="true">${n}</span><p><span class="sr-only">Step ${n}: </span>${MANUAL[n - 1]}</p></div>`).join('')}
    </section>`).join('')}
    <aside class="trap"><p class="trap-label">The trap to watch for</p><p>${TRAP}</p></aside>
    <a class="source" href="manual.html" target="_blank" rel="noopener">Open the full manual</a></div>`;
}
const wide = () => matchMedia('(min-width: 1100px)').matches;
let lastOpener = null;
function openManual(steps = [], opener = null) {
  lastOpener = opener;
  manual.querySelector('.manual-body').innerHTML = manualHtml(steps);
  // On a phone the sheet keeps the answer choice in sight at its top.
  const n = Number(main.querySelector('.drill')?.dataset.n);
  const context = manual.querySelector('[data-manual-context]');
  context.hidden = !n || wide();
  if (n) context.textContent = `Drill ${n}: ${itemOf(n).prompt}`;
  manual.hidden = false;
  document.body.classList.add('manual-open');
  scrim.hidden = wide();
  document.querySelector('.manual-toggle').setAttribute('aria-expanded', 'true');
  const first = manual.querySelector('.mstep.is-focus');
  if (first) first.scrollIntoView({ block: 'nearest' });
  if (!wide()) manual.querySelector('.close').focus();
}
function closeManual() {
  manual.hidden = true;
  scrim.hidden = true;
  document.body.classList.remove('manual-open');
  document.querySelector('.manual-toggle').setAttribute('aria-expanded', 'false');
  lastOpener?.focus?.({ preventScroll: true });
  lastOpener = null;
}

/* ---------- Routing ---------- */

function route() {
  const m = /^#\/drill\/(\d+)$/.exec(location.hash);
  if (m) drillScreen(Number(m[1])); else home();
  document.querySelectorAll('[data-nav="home"]').forEach(a => a.toggleAttribute('aria-current', !m));
  window.scrollTo(0, 0);
  main.querySelector('h1')?.focus({ preventScroll: true });
  if (!wide()) closeManual();
}
addEventListener('hashchange', route);

/* ---------- Events ---------- */

document.addEventListener('click', event => {
  const word = event.target.closest('[data-mark]');
  if (word) {
    const id = word.dataset.mark;
    state.marks[id] = !state.marks[id];
    word.classList.toggle('is-marked', state.marks[id]);
    word.setAttribute('aria-pressed', String(state.marks[id]));
    syncKeys(Number(id.split('-')[0]));
    save();
    return;
  }
  const done = event.target.closest('[data-done]');
  if (done) { state.checked[done.dataset.done] = true; save(); }
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  const n = Number(main.querySelector('.drill')?.dataset.n);
  if (action === 'manual') {
    const button = event.target.closest('[data-action]');
    const steps = (button.dataset.steps || '').split(',').filter(Boolean).map(Number);
    if (!manual.hidden && !steps.length && button.classList.contains('manual-toggle')) closeManual();
    else openManual(steps, button);
  } else if (action === 'manual-close') closeManual();
  else if (action === 'check') {
    if (hasWritten(n)) reveal(n);
    else {
      const nudge = main.querySelector('[data-nudge]');
      nudge.hidden = false;
      // The note is what the student needs to read, so it is brought into view; the cursor waits in Translation.
      nudge.scrollIntoView({ block: 'nearest' });
      main.querySelector(`[data-field="${n}-means"]`).focus({ preventScroll: true });
    }
  } else if (action === 'reveal') reveal(n);
});

document.addEventListener('input', event => {
  const t = event.target.closest('textarea[data-field]');
  if (!t) return;
  const [n, id] = t.dataset.field.split('-');
  state.fields[t.dataset.field] = t.value;
  if (id === 'keys') state.keysOwn[n] = t.value.trim() !== '';
  grow(t);
  if (hasWritten(Number(n))) main.querySelector('[data-nudge]')?.setAttribute('hidden', '');
  if (state.checked[n]) paintCheck(Number(n));
  save();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !manual.hidden) closeManual();
});
addEventListener('resize', () => { if (!manual.hidden) scrim.hidden = wide(); });

// Finish a first-open import from the chapter book: an underlined list the student did not type
// themselves is rebuilt from the underlines, as the book did when it loaded. Then it is saved once.
if (state.rebuildKeys) {
  state.rebuildKeys.forEach(n => {
    if (!state.keysOwn[n] && itemOf(Number(n))) state.fields[`${n}-keys`] = markedWords(Number(n)).join(', ');
  });
  delete state.rebuildKeys;
  save();
}

// The Manual opens beside the drill on a wide screen, so it starts open there.
if (wide() && localStorage.getItem(`${STORE}:manual`) !== 'closed') openManual();
manual.addEventListener('click', e => { if (e.target.closest('.close')) try { localStorage.setItem(`${STORE}:manual`, 'closed'); } catch {} });
document.querySelector('.manual-toggle').addEventListener('click', () => { try { localStorage.setItem(`${STORE}:manual`, manual.hidden ? 'open' : 'closed'); } catch {} });
route();
