'use strict';
/* Keyword Extraction: a three-chapter book.
   I Keyword manual · II Drills (the 15 quiz stems, manual open on the left page), each answer on the page after its drill.
   Pages are measured to the window, so a spread never scrolls. Pages turn by button, arrow key,
   corner click, or by dragging the page itself. */

const main = document.querySelector('#main');
const reference = document.querySelector('#reference');
const contents = document.querySelector('#contents');
const STORE = 'keyword-book-v2';
const RECORD = `${STORE}:`;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let state = load();
let view = 'cover';
let layout = null;   // { mode, pw, ph, fs, pages, spreads, folios }
let at = 0;          // current spread
let turn = null;     // active turn controller

function readRecord(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function writeRecord(key, value) {
  try { localStorage.setItem(RECORD + key, JSON.stringify(value)); } catch { /* Work stays on the page. */ }
}

function setWorkValue(map, id, value) {
  if (value) map[id] = value; else delete map[id];
}

function applyWorkRecord(work, key, value) {
  const [kind, id] = key.split(':');
  if (kind === 'field') setWorkValue(work.fields, id, value);
  else if (kind === 'mark') setWorkValue(work.marks, id, value);
  else if (kind === 'keywords') {
    setWorkValue(work.fields, `${id}-keys`, value?.text);
    setWorkValue(work.keysOwn, id, value?.own);
  } else return null;
  return id.split('-')[0];
}

function syncKeywordValue(work, drill) {
  if (!work.keysOwn[drill]) {
    setWorkValue(work.fields, `${drill}-keys`, markedWords(drill, work.marks).join(', '));
  }
}

function load() {
  // Keep the old snapshot as a fallback. A false mark or empty field in a new record clears its legacy value.
  const legacy = readRecord(STORE) || {};
  const location = readRecord(RECORD + 'position') || legacy;
  const work = {
    fields: legacy.fields || {},
    marks: legacy.marks || {},
    keysOwn: legacy.keysOwn || {},
    anchor: location.anchor || '',
    position: location.position || null,
    toured: readRecord(RECORD + 'toured') ?? Boolean(legacy.toured)
  };
  const updated = new Set();
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key?.startsWith(RECORD)) continue;
      const record = key.slice(RECORD.length);
      const drill = applyWorkRecord(work, record, readRecord(key));
      if (drill && !record.startsWith('field:')) updated.add(drill);
    }
  } catch { /* The book still works in memory. */ }
  updated.forEach(drill => syncKeywordValue(work, drill));
  return work;
}

function save() {
  writeRecord('position', { anchor: state.anchor, position: state.position });
}

function escapeHtml(value) {
  const node = document.createElement('span');
  node.textContent = value ?? '';
  return node.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

/* Typographer's quotes for display (2026-12-04). The answer key's wording is unchanged; only its
   straight quote marks and apostrophes render as curly ones, matching the Manual. */
function curly(s) {
  return s.replace(/(^|[\s(\[{“‘—–-])"/g, '$1“').replace(/"/g, '”')
    .replace(/(^|[\s(\[{“—–-])'/g, '$1‘').replace(/'/g, '’');
}
function curlyAll(value) {
  if (typeof value === 'string') return curly(value);
  if (Array.isArray(value)) return value.map(curlyAll);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, curlyAll(v)]));
  return value;
}
/* The answer key points back to other stems as "example 4" and "the example listed above"; this book
   calls them drills (Joshua approved, 2026-12-05). Only the displayed text changes; answer-key.js keeps
   the original wording. */
function drillRefs(s) {
  return s.replace(/\b(similar to|identical to|Same as) example (\d+)\b/g, '$1 Drill $2')
    .replace('the example listed above', 'the gold-medal example in Drill 8');
}
function drillRefsAll(value) {
  if (typeof value === 'string') return drillRefs(value);
  if (Array.isArray(value)) return value.map(drillRefsAll);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, drillRefsAll(v)]));
  return value;
}
ANSWER_KEY.forEach((entry, i) => { ANSWER_KEY[i] = curlyAll(drillRefsAll(entry)); });
DRILL.items.forEach(item => { item.prompt = curly(item.prompt); item.keywords = item.keywords.map(curly); });

/* ---------- Content ---------- */

/* The Keyword Manual, word for word from "Keyword (analysis) Manual.pdf". Bold matches the PDF. */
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
const roman = ['I', 'II', 'III'];
const SOURCE = '<a class="manual-source" href="manual.html" target="_blank" rel="noopener">Open the full manual</a>';

function manualSteps(from = 0, to = MANUAL.length) {
  // The numeral stands in for "Step N:" on screen; the words stay exactly as the PDF has them.
  return MANUAL.slice(from, to).map((text, i) => {
    const n = from + i + 1;
    // Steps 3 to 5 are the three checks inside step 2 (noun, verb, adjective/adverb), set as one tight group.
    const sub = n >= 3 && n <= 5 ? ` sub${n === 3 ? ' sub-first' : ''}${n === 5 ? ' sub-last' : ''}` : '';
    return `<div class="mstep${sub}" data-step="${n}"><span class="mnum" aria-hidden="true">${n}</span><p><span class="sr-only">Step ${n}: </span>${text}</p></div>`;
  }).join('');
}
function manualText(from, to, withTrap = true) {
  return `<div class="manual-text">${manualSteps(from, to)}${withTrap ? `<aside class="trap"><p class="trap-label">The trap to watch for</p><p>${TRAP}</p></aside>` : ''}</div>`;
}

/* The drill fields, each tied to the manual step it practises. */
/* Labels follow the Keyword Extraction Quiz answer key: key words, the translation, and what must be
   true. (A fourth line, "What the keywords mean on the LSAT", was dropped on 2026-12-02: the key has no
   such part, so most stems showed "No special LSAT meaning here". Text a student typed there stays saved.) */
const FIELDS = [
  { id: 'keys', label: 'Keywords', steps: [1], ref: 'Step 1', rows: 6 },
  { id: 'means', label: 'Translation', steps: [2, 6], ref: 'Steps 2 and 6', rows: 6 },
  { id: 'must', label: 'What must be true for it to be right', steps: [3, 4, 5], ref: 'Steps 3 to 5', rows: 8 }
];

/* A cross-reference such as "Same LSAT meaning as illustrate from stem 1" is not a definition. */
const crossRef = note => /\bstem \d+\b/i.test(note || '');
function borrowedNote(note) {
  const stem = Number(/stem (\d+)/i.exec(note)?.[1]);
  const source = ANSWER_KEY[stem - 1]?.terms || [];
  const named = source.find(t => new RegExp(`\\b${t.word.split(' ')[0].slice(0, 5)}`, 'i').test(note));
  return named && !crossRef(named.note) ? named.note : '';
}

function keyMarks(item) {
  const symbols = /[.*+?^${}()|[\]\\]/g;
  const words = [...item.keywords].sort((a, b) => b.length - a.length).map(w => w.replace(symbols, '\\$&'));
  const pattern = new RegExp(`(${words.join('|')})`, 'gi');
  return item.prompt.split(pattern).map((part, i) => i % 2 ? `<mark class="key">${escapeHtml(part)}</mark>` : escapeHtml(part)).join('');
}

function underlined(text, target) {
  const at = target ? text.indexOf(target) : -1;
  if (at === -1) return escapeHtml(text);
  return `${escapeHtml(text.slice(0, at))}<u>${escapeHtml(target)}</u>${escapeHtml(text.slice(at + target.length))}`;
}

function stemLabel(n) {
  return `Drill ${n}${n === 15 ? '<span class="bonus"> · Bonus</span>' : ''}`;
}

/* A drill holds work once a line has text or a word is underlined (2026-12-03). */
function hasStarted(n) {
  return FIELDS.some(f => state.fields[`${n}-${f.id}`]?.trim()) || Object.keys(state.marks).some(k => k.startsWith(`${n}-`));
}

function hasWrittenAttempt(n) {
  return FIELDS.some(f => f.id !== 'keys' && state.fields[`${n}-${f.id}`]?.trim());
}

/* Drill 1 is an example (Joshua, 2026-12-03): its pages show each line already done, from
   the answer key, so the student sees what a finished drill looks like before practising. The
   other fourteen are practice. The example is never counted, gated or listed in the recap. */
const EXAMPLE = 1;
const isPractice = n => Number(n) !== EXAMPLE;
const practiceItems = () => DRILL.items.filter(item => isPractice(item.number));

/* The example's answer choice, with its keywords already underlined. The hidden copy keeps the
   plain sentence for screen readers. */
function exampleStem(item) {
  return `<p class="stem example-stem"><span class="sr-only">${escapeHtml(item.prompt)}</span><span aria-hidden="true">${keyMarks(item)}</span></p>`;
}
/* The model pairs each keyword with its meaning before translating the full choice. */
function exampleSteps(item) {
  const key = ANSWER_KEY[DRILL.items.indexOf(item)];
  // Plain-language glosses from Answer Key Extraction.pdf, page 1, in the choice's word order.
  const definitions = [
    ['illustrate', 'Show by example.'],
    ['general principle', 'A rule about what we should or shouldn’t do in many cases.'],
    ['presupposes', 'Requires. The argument can’t work unless this is true.']
  ];
  const keywords = `<dl class="ex-keywords">${definitions.map(([word, meaning]) =>
    `<div><dt>${escapeHtml(word)}</dt><dd>${escapeHtml(meaning)}</dd></div>`).join('')}</dl>`;
  const step = (i, f, html) => `<li class="ex-step"><span class="ex-n" aria-hidden="true">${i}</span>
      <div class="ex-body"><div class="field-top"><p class="field-label">${f.label}</p>
        <button type="button" class="step-ref" data-action="reference" data-steps="${f.steps.join(',')}">${f.ref}</button></div>
      <div class="ex-answer">${html}</div></div>
    </li>`;
  return `<ol class="ex-steps">
      ${step(1, { ...FIELDS[0], steps: [1, 2], ref: 'Steps 1 and 2' }, keywords)}
      ${step(2, FIELDS[1], `<p>${escapeHtml(key.answer)}</p>`)}
      ${step(3, FIELDS[2], key.requirements.map((line, i) => `<p class="ak-req"><span class="ak-req-n">${i + 1}.</span>${escapeHtml(line)}</p>`).join(''))}
    </ol>`;
}
const exampleSection = 'Example 1';
/* The example opens like Chapter I (Joshua, 2026-12-03): a dark page holding only "Example 1", in
   the script italic, centred. The page facing it holds the whole example: the answer choice with its
   keywords underlined, then the three lines filled in. On a phone the title is its own screen. */
function exampleTitlePage(item) {
  return {
    chapter: 'drills', section: exampleSection, fit: true, cls: 'example-cover-page', anchors: [`drill-${item.number}`],
    body: `<h3 class="ex-title">Example ${item.number}</h3>`
  };
}
function exampleBodyPage(item, single = false) {
  return {
    chapter: 'drills', section: exampleSection, fit: single ? 1 : true,
    cls: `drill-page example-page${single ? ' writing-page' : ''}`, anchors: [`example-body-${item.number}`],
    body: `<section class="drill" data-example="${item.number}" aria-label="Example ${item.number}">
        ${exampleStem(item)}
        ${exampleSteps(item)}
      </section>`
  };
}

/* Chapter I is set like the full manual (manual.html, 2026-12-02): a dark title page on the left,
   and on the right the seven steps in three phases, each named with what it is for, then the trap.
   The words of every step and of the trap are exactly as the PDF has them. */
const PHASES = [
  { name: 'Find', note: 'Pull out the words', steps: [1, 2] },
  { name: 'Test', note: 'Check each word against the stimulus', steps: [3, 4, 5] },
  { name: 'Match', note: 'Put the answer back together', steps: [6, 7] }
];
const TRAP_HTML = `<aside class="trap"><p class="trap-label">The trap to watch for</p><p>${TRAP}</p></aside>`;
function manualPhases(phases = PHASES, withTrap = true) {
  return `<div class="manual-text phased">${phases.map(ph => `<section class="mphase">
      <h3 class="mphase-name"><b>${ph.name}</b><span>${ph.note}</span></h3>
      <div class="mphase-steps">${ph.steps.map(n => `<div class="mstep" data-step="${n}"><span class="mnum" aria-hidden="true">${n}</span><p><span class="sr-only">Step ${n}: </span>${MANUAL[n - 1]}</p></div>`).join('')}</div>
    </section>`).join('')}${withTrap ? TRAP_HTML : ''}</div>`;
}

/* The left page of Chapter I: the title, what the manual is for, and how the book works. */
function manualCoverPage() {
  return {
    chapter: 'manual', section: 'Keyword Manual', fit: true, cls: 'manual-cover-page', anchors: ['contents'],
    body: `<div class="mcover-top">
        <p class="mcover-kicker">Logical Reasoning · Chapter I</p>
        <h2 class="mcover-title chapter-title">The Keyword <em>Manual</em></h2>
        <p class="mcover-lede">Seven steps for reading an answer choice word by word, and checking it against the stimulus.</p>
      </div>
      <div class="mcover-guide">
        <h3 class="mcover-guide-title">How this book works</h3>
        <ol class="how-steps">
          <li><span><strong>Read the Keyword Manual.</strong> Seven steps for working out what an abstract answer choice says.</span></li>
          <li><span><strong>Do the drills.</strong> See Example 1, then try the ${practiceItems().length} practice drills.</span></li>
          <li><span><strong>Turn the page to check.</strong> The answer and its full breakdown follow each drill, next to what you wrote.</span></li>
        </ol>
      </div>`
  };
}

function manualPage() {
  return {
    chapter: 'manual', section: 'Keyword Manual', fit: true, cls: 'manual-page', anchors: ['manual'], foot: SOURCE,
    body: manualPhases()
  };
}

/* The steps stay on one page whenever the type can ease to 84%. Otherwise they split between phases
   (Find and Test, then Match and the trap), and a very small screen scrolls inside the page. */
function manualPages(m) {
  const whole = fitPage(manualPage(), m, 0.8);
  if (!whole.overflow) return [whole];
  const first = manualPage();
  const pageA = { ...first, foot: '', body: manualPhases(PHASES.slice(0, 2), false) };
  const pageB = { ...first, cls: 'manual-page manual-cont', anchors: [], body: manualPhases(PHASES.slice(2)) };
  const a = fitPage(pageA, m, 0.84);
  const b = fitPage(pageB, m, 0.84);
  if (!a.overflow && !b.overflow) return [a, b];
  const scroll = p => ({ ...p, cls: `${p.cls} scroll-page`, fit: leastFit(m, 0.9) });
  return [scroll(pageA), scroll(pageB)];
}

/* The Chapter II opener keeps full-size type: when the drill index does not fit beside the
   instructions, the index takes the next page, so the manual facing it is never pulled smaller. */
function openerPages(m, spread = false) {
  // On a spread Chapter II opens on a spread of its own: the instructions left, the drill index right.
  if (!spread) {
    const whole = fitPage(drillsOpener('all'), m, 0.9);
    if (!whole.overflow) return [whole];
  }
  return ['intro', 'index'].map(part => scrollIfOverflow(fitPage(drillsOpener(part), m)));
}

function drillsOpener(part = 'all') {
  const index = `<h3 class="index-title" id="drill-index-title">Go to a drill</h3>
      <p class="index-count" data-progress>14 of 14 started</p>
      <nav class="drill-index" aria-labelledby="drill-index-title">${DRILL.items.map(item => isPractice(item.number)
        ? `<button type="button" data-goto="drill-${item.number}" data-index="${item.number}" aria-label="Drill ${item.number}">${item.number}</button>`
        : `<button type="button" data-goto="drill-${item.number}" aria-label="Example ${item.number}">${item.number}</button>`).join('')}</nav>`;
  if (part === 'index') {
    return { chapter: 'drills', section: 'Drills', fit: true, cls: 'drill-page opener-page index-page', anchors: [], body: index };
  }
  return {
    chapter: 'drills', section: 'Drills', fit: true, cls: 'drill-page opener-page', anchors: ['drills'],
    body: `<p class="chapter-mark">Chapter II</p>
      <h2 class="chapter-title">Drills</h2>
      <p class="lede">Each drill is one abstract answer choice. Work it with the Keyword Manual.</p>
      <ol class="how-steps">
        <li><span><strong>Extract the keywords.</strong> Tap words in the answer choice to underline them, then list them.</span></li>
        <li><span><strong>Translate it.</strong> Say what the whole answer choice means in plain words, using what the keywords mean on the LSAT.</span></li>
        <li><span><strong>Say what must be true for it to be right.</strong> List what the stimulus would have to contain for this answer choice to be correct.</span></li>
      </ol>
      <p class="opener-note">Start with Example 1. After you try a drill, turn the page to compare your answer with the key. Tap a step beside a writing field to read it.</p>
      <button type="button" class="outline small" data-action="reference">Open the Keyword Manual</button>
      ${part === 'all' ? index : ''}`
  };
}

/* Each field opens with room for real sentences and grows a line at a time as the student writes. */
function field(f, n, compact = false) {
  const rows = compact ? 1 : f.rows;
  return `<div class="field field-${f.id}">
      <div class="field-top"><label class="field-label" for="f-${n}-${f.id}">${f.label}</label>
        <button type="button" class="step-ref" data-action="reference" data-steps="${f.steps.join(',')}">${f.ref}</button></div>
      <textarea id="f-${n}-${f.id}" data-field="${n}-${f.id}" rows="${rows}" spellcheck="false"></textarea>
    </div>`;
}

const stemSection = n => `Drill ${n}${n === 15 ? ' · Bonus' : ''}`;
/* Keep the drill's number above the answer choice on both layouts. */
const drillOf = n => `<p class="drill-of">${stemSection(n)}</p>`;

function stemWords(item) {
  const n = item.number;
  // The gap between two words is its own span, so a marked phrase underlines as one unbroken line.
  const words = item.prompt.split(' ').map((word, i) =>
    `${i ? `<span class="gap" data-gap="${n}-${i}" aria-hidden="true"> </span>` : ''}<button type="button" class="word" tabindex="${i ? -1 : 0}" aria-pressed="false" data-mark="${n}-${i}">${escapeHtml(word)}</button>`).join('');
  return `<p class="stem"><span class="sr-only">${escapeHtml(item.prompt)}</span><span class="stem-words" role="group" aria-label="Underline the keywords">${words}</span></p>`;
}

/* One page: the answer choice above the writing lines (a phone shows one page at a time).
   The page scrolls when the writing runs long, so the type never shrinks to make room. */
function drillPage(item) {
  const n = item.number;
  return {
    chapter: 'drills', section: stemSection(n), fit: 1, cls: 'drill-page phone-drill-page writing-page', anchors: [`drill-${n}`],
    body: `<section class="drill" data-stem="${n}" aria-label="Drill ${n}">
        ${drillOf(n)}
        ${stemWords(item)}
        <p class="question-note phone-note">Tap a word to underline it. Each word you underline is added to your keywords.</p>
        <div class="fields">${FIELDS.map(f => field(f, n, true)).join('')}</div>
      </section>`
  };
}

/* A spread: the answer choice alone on the left page, the writing lines on the right. */
function questionPage(item) {
  const n = item.number;
  return {
    chapter: 'drills', section: stemSection(n), fit: true, cls: 'drill-page question-page', anchors: [`drill-${n}`],
    body: `<section class="drill" data-stem="${n}" aria-label="Drill ${n}">
        ${drillOf(n)}
        ${stemWords(item)}
        <p class="question-note">Select a word to underline it. Each word you underline is added to your keywords below.</p>
        <div class="fields">${field(FIELDS[0], n)}</div>
      </section>`
  };
}
/* The writing page has the right-hand page to itself. It scrolls inside the page when the writing
   runs long, while the answer choice stays in view on the left. */
function sheetPage(item) {
  const n = item.number;
  return {
    chapter: 'drills', section: stemSection(n), fit: 1, cls: 'drill-page sheet-page writing-page', anchors: [],
    body: `<section class="drill" data-stem="${n}" aria-label="Your answer to drill ${n}">
        <div class="fields">${FIELDS.slice(1).map(f => field(f, n)).join('')}</div>
      </section>`
  };
}

const readingMarker = id => id ? ` data-reading-block="${id}"` : '';

/* "You wrote" beside "The key", one row per drill field. The student's text is filled in at paint time. */
function compare(n, fieldId, keyHtml, readingId) {
  const f = FIELDS.find(x => x.id === fieldId);
  return `<div class="cmp"${readingMarker(readingId)}>
      <p class="cmp-label">${f.label}</p>
      <div class="cmp-row">
        <div class="cmp-yours"><p class="cmp-who">Yours</p>${echo(n, fieldId)}</div>
        <div class="cmp-key"><p class="cmp-who">Key</p>${keyHtml}</div>
      </div>
    </div>`;
}
function echoText(n, id) {
  const text = state.fields[`${n}-${id}`] || '';
  return !text && id === 'keys' ? markedWords(n).join(', ') : text;
}
function echo(n, id) {
  return `<p class="cmp-text is-empty" data-echo="${n}-${id}">Nothing written yet.</p>`;
}

/* The answer pages for one drill (2026-12-02).
   First page: the check. The stem with its keywords marked, then what the student wrote beside the
   key for each of the three drill fields, then how to judge it.
   Next page: the full breakdown, read the way the original answer key reads it: the reasoning in
   order, each keyword's definition where the key explains it, then the example and what it shows.
   The breakdown always starts on a fresh page, so it is never half a page tucked under the check. */
function answerBlocks(item, index, mode = 'spread', whole = true) {
  const n = item.number;
  const key = ANSWER_KEY[index];
  const phone = mode === 'single';
  const marker = id => readingMarker(phone ? id : '');
  const label = (value, id) => ({ keep: true, html: `<h4 class="ak-label"${marker(id)}>${value}</h4>` });
  const text = (value, id) => ({ text: value, readingId: phone ? id : '' });
  const compareField = (id, keyHtml) => compare(n, id, keyHtml, phone ? id : '');
  // The example has nothing to check. Its answer starts with the full breakdown.
  const example = !isPractice(n);
  const check = example ? null : {
    keep: true, anchor: `ans-${n}`,
    html: `<div class="ak-head"><h3 class="ak-no">Answer · ${stemLabel(n)}</h3>
      <button type="button" class="see-answer" data-goto="drill-${n}">Back to the drill</button></div>
      <p class="ak-stem"${marker('choice')}>${keyMarks(item)}</p>
      ${compareField('keys', `<p class="cmp-keys">${item.keywords.map(k => `<span class="kw" data-kw="${escapeHtml(k)}">${escapeHtml(k)}</span>`).join(', ')}</p><p class="cmp-miss" data-miss="${n}" hidden></p>`)}
      ${compareField('means', `<p class="cmp-serif">${escapeHtml(key.answer)}</p>`)}
      ${compareField('must', key.requirements.map((line, i) => `<p class="ak-req"><span class="ak-req-n">${i + 1}.</span>${escapeHtml(line)}</p>`).join(''))}
      <p class="ak-verdict"${marker('verdict')}>Yours is right when it means the same thing as the key. The words do not have to match.</p>`
  };

  const breakdownAnchor = example ? `ans-${n}` : `breakdown-${n}`;
  const breakdown = [{
    keep: true, breakBefore: !example, anchor: breakdownAnchor,
    html: `<h3 class="ak-title"${marker('breakdown-title')}>The full breakdown</h3>`
  }];
  // A note that only points back to another stem is replaced by that stem's own definition.
  const defs = key.terms.map(t => ({ word: t.word, note: crossRef(t.note) ? borrowedNote(t.note) || t.meaning : t.note || t.meaning }))
    .filter(t => t.note);
  const defBlocks = () => defs.map((t, i) => ({ html: `<p class="ak-def"${marker(`definition-${i + 1}`)}><strong>${escapeHtml(t.word)}:</strong> ${escapeHtml(t.note)}</p>` }));
  // Where the key itself stops to define its terms ("Now certain words have specific meanings…",
  // "Here is another key term…"), the definitions follow that sentence, as they do in the original.
  const at = key.steps.findIndex(step => /specific meaning|key term|memorize/i.test(step));
  key.steps.forEach((step, i) => {
    breakdown.push(text(step, `step-${i + 1}`));
    if (i === at) breakdown.push(...defBlocks());
  });
  if (at === -1 && defs.length) {
    breakdown.push(label('The keywords, defined', 'definitions'));
    breakdown.push(...defBlocks());
  }
  breakdown.push(label('Example', 'example-title'));
  if (key.lead && !/^here is an example:?$/i.test(key.lead.trim())) breakdown.push({ ...text(key.lead, 'example-lead'), keep: true });
  breakdown.push({ keep: true, html: `<blockquote class="ak-example"${marker('example')}>${key.example.map(line => `<p>${underlined(line, key.underline)}</p>`).join('')}</blockquote>` });
  key.analysis.forEach((line, i) => breakdown.push(text(line, `analysis-${i + 1}`)));
  // On a spread the breakdown is kept on one page as well, easing its type a little if it must.
  const parts = whole ? [{ ...breakdown[0], html: breakdown.map(blockHtml).join('') }] : breakdown;
  return check ? [check, ...parts] : parts;
}

/* On a single page, the entire check and its breakdown each get their own reading view. */
function phoneAnswerPages(item, index) {
  const n = item.number;
  const practice = isPractice(n);
  const [first, second] = answerBlocks(item, index, 'single');
  const check = practice ? first : null;
  const breakdown = second || first;
  const label = practice ? `Drill ${n}` : `Example ${n}`;
  const back = practice ? `drill-${n}` : `example-body-${n}`;
  const breakdownHead = `<div class="ak-head"><p class="ak-no">${practice ? stemLabel(n) : label}</p>
    <button type="button" class="see-answer" data-goto="${back}">Back to the ${practice ? 'drill' : 'example'}</button></div>`;
  const page = (part, title, cls, heading = '') => ({
    chapter: 'drills', section: `${title} · ${label}`, cls: `key-page phone-key-page ${cls} scroll-page`,
    anchors: [part.anchor], body: heading + part.html
  });
  const review = page(breakdown, 'Full breakdown', 'phone-breakdown-page', breakdownHead);
  return check ? [page(check, 'Answer', 'phone-check-page'), review] : [review];
}

/* The closing page is a recap (2026-12-03): how many drills hold work, the ones not started first,
   then every started drill. Each number turns to its drill. The list is filled in at paint time, like
   "You wrote", so the page never has to be laid out again as the student works. */
function endPage() {
  return {
    chapter: 'drills', section: 'Drills', cls: 'end-page', anchors: ['end'],
    body: `<div class="end-body"><p class="chapter-mark">End of the book</p>
      <div class="recap" data-recap>${recapHtml(practiceItems().slice(1).map(i => i.number), [practiceItems()[0].number])}</div>
      <div class="actions"><button type="button" class="primary" data-action="cover">Close the book</button></div></div>`
  };
}
function recapGroup(title, numbers) {
  if (!numbers.length) return '';
  return `<h3 class="index-title">${title}</h3>
    <nav class="drill-index recap-index" aria-label="${title}">${numbers.map(n =>
      `<button type="button" data-goto="drill-${n}" data-index="${n}" aria-label="Drill ${n}">${n}</button>`).join('')}</nav>`;
}
/* The page is laid out with the tallest recap (thirteen not started, one started), so the real one,
   filled in at paint time, never runs past the page. */
function recapHtml(unstarted, started) {
  const total = unstarted.length + started.length;
  const title = started.length === total ? 'You started every drill.'
    : started.length ? `You started ${started.length} of ${total} drills.` : 'You have not started a drill yet.';
  const lede = unstarted.length
    ? 'Select a number to start a drill or return to one you started.'
    : 'Turn back to any drill to compare your answer with the key again.';
  return `<h2 class="page-title">${title}</h2><p class="lede">${lede}</p>
    ${recapGroup('Not started', unstarted)}${recapGroup('Started', started)}`;
}
function paintRecap(root) {
  const all = practiceItems().map(item => item.number);
  root.innerHTML = recapHtml(all.filter(n => !hasStarted(n)), all.filter(hasStarted));
}

/* ---------- Measuring and pagination ---------- */

function geometry() {
  const W = innerWidth;
  const H = innerHeight;
  const bar = W < 600 ? 48 : 54;
  // From 900px the page buttons sit in the top bar (drill.css), so they take no height.
  const nav = W < 600 ? 56 : W < 900 ? 52 : 0;
  const availH = Math.max(1, H - bar - nav - (W < 600 ? 12 : 16));
  const availW = W - (W < 600 ? 16 : 24);
  const spread = W >= 880 && availH >= 440;
  const ph = Math.min(availH, 1000);
  // The book takes the width a wide screen offers, up to a 1,480px spread. Text keeps a readable
  // measure inside the wider page (see .page-body in type.css), so the extra width is margin and room.
  const pw = spread ? Math.min(availW / 2, 820) : Math.min(availW, 600);
  const fs = spread ? Math.max(13, Math.min(17.5, pw / 31, ph / 42)) : Math.max(14, Math.min(17, pw / 26, ph / 34));
  return { mode: spread ? 'spread' : 'single', pw: Math.floor(pw), ph: Math.floor(ph), fs };
}

function measurer(g) {
  const host = document.createElement('div');
  host.className = `book measure ${g.mode}`;
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `--pw:${g.pw}px;--ph:${g.ph}px;--fs:${g.fs}px;position:fixed;left:-20000px;top:0;visibility:hidden;`;
  host.innerHTML = `<div class="slot right">${frame({ section: 'Measure', folio: '000', body: '', cls: '' }, 'right')}</div>`;
  document.body.append(host);
  const page = host.querySelector('.page');
  const body = host.querySelector('.page-body');
  const foot = host.querySelector('.page-foot');
  return {
    page, body, fs: g.fs,
    // The footer is measured with what the live page puts in it (the manual's link is 44px tall).
    setClass(cls, footHtml = '') { page.className = `page right ${cls}`; foot.innerHTML = `${footHtml}<span class="folio">000</span>`; },
    // A few pixels of slack, so a page filled to the last pixel still fits after fonts settle.
    fits: () => {
      if (body.scrollHeight > body.clientHeight + 0.5) return false;
      const last = body.lastElementChild;
      if (!last) return true;
      const bottom = last.getBoundingClientRect().bottom - body.getBoundingClientRect().top;
      return bottom <= body.clientHeight - 6;
    },
    destroy: () => host.remove()
  };
}

const placeholder = html => html.replace(/§[\w-]+§/g, '00');

function blockHtml(b) {
  return b.text !== undefined ? `<p class="ak-p"${readingMarker(b.readingId)}>${escapeHtml(b.text)}</p>` : b.html;
}

function paginate(blocks, m, cls, chapter, section) {
  m.setClass(cls);
  const pages = [];
  let current = [];
  const start = () => { m.body.innerHTML = ''; current = []; };
  const add = b => { m.body.insertAdjacentHTML('beforeend', placeholder(blockHtml(b))); return m.body.lastElementChild; };
  const flush = () => {
    if (current.length) {
      pages.push({ chapter, section, cls, blocks: current, anchors: current.map(b => b.anchor).filter(Boolean) });
    }
    start();
  };
  const queue = [...blocks];
  start();
  while (queue.length) {
    const b = queue.shift();
    // Each answer starts on a fresh page, so no page holds the end of one stem and the start of another.
    if (b.breakBefore && current.length) flush();
    const el = add(b);
    if (m.fits()) { current.push(b); continue; }
    el.remove();
    // Fit a lone block after pagination if it is too tall for an empty spread page.
    if (!current.length) { add(b); current.push(b); flush(); continue; }
    // Keep a heading with what follows it.
    const carry = [];
    // Leave one block behind so the same leading blocks are never carried forward forever.
    while (current.length > 1 && current[current.length - 1].keep) carry.unshift(current.pop());
    flush();
    queue.unshift(...carry, b);
  }
  flush();
  return pages.map(p => ({ ...p, body: p.blocks.map(blockHtml).join('') }));
}

/* Page text never eases below 13px (2026-12-05). On a short screen the floors alone took body text
   to about 10px and small labels under 9px; a page that cannot fit at 13px scrolls instead. */
const MIN_TYPE = 13;
const leastFit = (m, floor) => Math.min(1, Math.max(floor, Math.ceil((MIN_TYPE / m.fs) * 100) / 100));

function fitPage(p, m, floor = 0.72) {
  floor = leastFit(m, floor);
  m.setClass(p.cls, p.foot);
  m.page.style.setProperty('--fit', 1);
  m.body.innerHTML = placeholder(p.body);
  let fit = 1;
  while (!m.fits() && fit > floor + 0.001) {
    // Never step past the floor: a 0.9 floor stops at 0.9, not 0.88.
    fit = Math.max(floor, Math.round((fit - 0.04) * 100) / 100);
    m.page.style.setProperty('--fit', fit);
  }
  const overflow = !m.fits();
  m.page.style.removeProperty('--fit');
  return { ...p, fit, overflow };
}

function scrollIfOverflow(page) {
  return page.overflow ? { ...page, cls: `${page.cls} scroll-page` } : page;
}

/* Laying out the book measures every page, which takes a few hundred milliseconds. The layout
   depends only on the window size, so it is kept per size and built ahead of time while the cover
   shows; otherwise "Open the book" would freeze for that long before the cover moves. */
const built = new Map();
function build() {
  const g = geometry();
  const key = JSON.stringify(g);
  if (!built.has(key)) { buildFor(g); built.set(key, layout); }
  layout = built.get(key);
}
// A font that arrives late changes every measurement, so the kept layouts are thrown away.
document.fonts.addEventListener('loadingdone', () => { built.clear(); prebuild(); });
addEventListener('resize', () => prebuild());
function prebuild() {
  if (view !== 'cover' || built.has(JSON.stringify(geometry()))) return;
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 250 }) : f => setTimeout(f, 50);
  document.fonts.ready.then(() => idle(() => { if (view === 'cover') build(); }));
}
function buildFor(g) {
  const m = measurer(g);
  const cover = scrollIfOverflow(fitPage(manualCoverPage(), m));
  const manual = manualPages(m);
  const opener = openerPages(m, g.mode === 'spread');
  // A spread gives each drill two pages: the answer choice, then the writing lines. Writing pages
  // are never shrunk: they scroll inside the page instead.
  const drills = DRILL.items.map(item => {
    if (!isPractice(item.number)) {
      return g.mode === 'spread'
        ? [fitPage(exampleTitlePage(item), m), scrollIfOverflow(fitPage(exampleBodyPage(item), m, 0.84))]
        : [fitPage(exampleTitlePage(item), m), exampleBodyPage(item, true)];
    }
    return g.mode === 'spread'
      ? [scrollIfOverflow(fitPage(questionPage(item), m, 0.9)), sheetPage(item)]
      : [drillPage(item)];
  });
  // Each answer page eases its type (to 84% on a spread) before anything moves to another page. A
  // breakdown too long even then flows on, paragraph by paragraph. A single page scrolls instead.
  const answerPages = (item, i, whole) => paginate(answerBlocks(item, i, 'spread', whole), m, 'key-page', 'drills', 'Answer')
    // The overflow flag is kept even when the type cannot ease (MIN_TYPE), so the page still flows on or scrolls.
    .map(page => { const f = fitPage({ ...page, fit: true }, m, 0.84); return f.fit < 1 ? f : { ...page, overflow: f.overflow }; });
  const answers = DRILL.items.map((item, i) => {
    const practice = isPractice(item.number);
    let pages = g.mode === 'single' ? phoneAnswerPages(item, i) : answerPages(item, i, true);
    if (g.mode === 'spread' && pages.some(p => p.overflow)) pages = answerPages(item, i, false);
    if (!practice) return pages;
    return pages.map(page => ({
      ...page,
      answerFor: Number(item.number),
      // Student writing is filled in after pagination. Keep the check readable at any length.
      cls: g.mode === 'spread' && (page.overflow || page.anchors.includes(`ans-${item.number}`))
        ? `${page.cls} scroll-page` : page.cls
    }));
  });
  // The recap eases its type if the tallest recap would run past a small page.
  const closing = fitPage(endPage(), m, 0.8);
  const end = g.mode === 'single' ? { ...closing, cls: `${closing.cls} scroll-page` } : scrollIfOverflow(closing);
  m.destroy();

  const blank = () => ({ chapter: 'drills', section: '', cls: 'blank-page', body: '', anchors: [] });
  let spreads;
  if (g.mode === 'spread') {
    // Like a printed workbook: every drill opens a spread (the answer choice on the left, the writing lines
    // on the right), and its answer starts overleaf, so it is only ever seen by turning the page.
    // A blank right-hand page fills in where an answer ends on a left page.
    const pages = [cover, ...manual, ...opener];
    drills.forEach((drill, i) => {
      if (pages.length % 2 === 1) pages.push(blank());
      pages.push(...drill, ...answers[i]);
    });
    if (pages.length % 2 === 1) pages.push(blank());
    pages.push(end);
    if (pages.length % 2) pages.push(blank());
    spreads = [];
    for (let i = 0; i < pages.length; i += 2) spreads.push([pages[i], pages[i + 1]]);
  } else {
    const pages = [cover, ...manual, ...opener];
    drills.forEach((drill, i) => pages.push(...drill, ...answers[i]));
    pages.push(end);
    spreads = pages.map(page => [page]);
  }
  // Facing pages are one composition: both are set at the scale of the smaller one.
  if (g.mode === 'spread') {
    spreads = spreads.map(pair => {
      const live = pair.filter(p => p && !p.cls?.includes('blank'));
      const scale = Math.min(...live.map(p => (typeof p.fit === 'number' ? p.fit : 1)));
      return scale < 1 ? pair.map(p => (p && live.includes(p) ? { ...p, fit: scale } : p)) : pair;
    });
  }
  // Number every page in reading order and index where each anchor lands.
  const folios = {};
  let folio = 0;
  spreads = spreads.map((pair, index) => pair.map(page => {
    folio += 1;
    page.anchors?.forEach(a => { if (!(a in folios)) folios[a] = { folio, spread: index }; });
    return { ...page, folio };
  }));
  layout = { ...g, spreads, folios, pageCount: folio };
}

/* ---------- Rendering ---------- */

function resolve(html) {
  return html.replace(/§([\w-]+)§/g, (_, a) => layout?.folios[a]?.folio ?? '');
}

function frame(p, side) {
  const blank = p.cls?.includes('blank');
  const scrollable = /(?:^| )(?:scroll-page|writing-page)(?: |$)/.test(p.cls || '');
  const corner = blank ? '' : side === 'left'
    ? '<button type="button" class="corner corner-prev" data-action="prev" tabindex="-1" aria-hidden="true"></button>'
    : '<button type="button" class="corner corner-next" data-action="next" tabindex="-1" aria-hidden="true"></button>';
  return `<article class="page ${side} ${p.cls || ''}" ${p.fit ? `style="--fit:${p.fit}"` : ''} aria-label="Page ${p.folio}">
    <header class="running-head">${blank || /manual-(page|cover-page)|opener-page|key-page|end-page/.test(p.cls || '') || /^(Drill|Example) \d/.test(p.section || '') ? '' : `<span class="running-section">${p.section}</span>`}</header>
    <div class="page-body"${scrollable ? ` tabindex="0" role="region" aria-label="${escapeHtml(p.section)}"` : ''}>${p.body}</div>
    <footer class="page-foot">${blank ? '' : `${p.foot || ''}<span class="folio">${p.folio}</span>`}</footer>
    ${corner}
  </article>`;
}

function pageMarkup(p, side) {
  return p ? resolve(frame(p, side)) : '';
}

/* A field is as tall as its writing, in whole ruled lines, and never shorter than its starting rows. */
function grow(t, editing = false) {
  const scroller = t.closest('.writing-page .page-body');
  const top = scroller?.scrollTop;
  const fieldTop = t.scrollTop;
  const height = t.clientHeight;
  const caretAtEnd = editing && document.activeElement === t
    && t.selectionStart === t.value.length && t.selectionEnd === t.value.length;
  t.style.height = 'auto';
  const want = t.scrollHeight;
  t.style.height = `${want}px`;
  if (scroller && scroller.scrollTop !== top) scroller.scrollTop = top;
  // Keep the next line in view when writing at the end of a field that grew.
  if (scroller && caretAtEnd && t.clientHeight > height) {
    const below = t.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom + 4;
    if (below > 0) scroller.scrollTop += below;
  }
  t.classList.remove('capped');
  // The question page does not scroll. Its keyword list takes the rest of the page in whole ruled
  // lines, and a list longer than that scrolls inside the box.
  const body = t.closest('.question-page .page-body');
  if (!body || !body.clientHeight) return;
  const over = body.scrollHeight - body.clientHeight;
  const line = parseFloat(getComputedStyle(t).lineHeight) || 32;
  // scrollHeight never reads below the box, so free space is measured from the box to the page
  // foot, leaving 10px for the focus ring.
  const k = body.getBoundingClientRect().height / body.offsetHeight || 1;
  const room = over > 0 ? -over
    : (body.getBoundingClientRect().bottom - t.getBoundingClientRect().bottom) / k - parseFloat(getComputedStyle(body).paddingBottom) - 10;
  const h = Math.max(line * 2, Math.floor((want + room) / line) * line);
  t.style.height = `${h}px`;
  if (h < want) {
    t.classList.add('capped');
    t.scrollTop = caretAtEnd ? t.scrollHeight : fieldTop;
  }
}

/* Underlined words fill in the keyword list until the student types their own. */
function syncKeys(n) {
  if (state.keysOwn[n]) return;
  const id = `${n}-keys`;
  syncKeywordValue(state, n);
  const list = state.fields[id] || '';
  main.querySelectorAll(`textarea[data-field="${id}"]`).forEach(t => { t.value = list; grow(t); t.scrollTop = t.scrollHeight; });
}

let workSyncFrame = 0;
addEventListener('storage', event => {
  if (!event.key?.startsWith(RECORD)) return;
  const key = event.key.slice(RECORD.length);
  const value = readRecord(event.key);
  if (key === 'toured') {
    state.toured = Boolean(value);
    return;
  }
  const drill = applyWorkRecord(state, key, value);
  if (!drill) return;
  if (!key.startsWith('field:')) syncKeywordValue(state, drill);
  if (view !== 'book' || workSyncFrame) return;
  workSyncFrame = requestAnimationFrame(() => {
    workSyncFrame = 0;
    const book = main.querySelector('.book');
    if (book) hydrate(book);
  });
});

function hydrate(root) {
  root.querySelectorAll('textarea[data-field]').forEach(t => {
    const [n, id] = t.dataset.field.split('-');
    // Words underlined before the keyword list existed still fill it in.
    const value = state.fields[t.dataset.field] || (id === 'keys' && !state.keysOwn[n] ? markedWords(n).join(', ') : '');
    if (t.value !== value || !t.style.height) {
      t.value = value;
      grow(t);
    }
  });
  paintMarks(root);
  root.querySelectorAll('[data-echo]').forEach(e => {
    const [n, id] = e.dataset.echo.split('-');
    const text = echoText(n, id);
    e.textContent = text || 'Nothing written yet.';
    e.classList.toggle('is-empty', !text);
  });
  root.querySelectorAll('[data-miss]').forEach(note => paintMissed(note));
  if (!root.closest?.('.leaf') && !root.classList?.contains('leaf')) {
    root.querySelectorAll('.corner-prev').forEach(c => { c.hidden = at === 0; });
    root.querySelectorAll('.corner-next').forEach(c => { c.hidden = at === layout.spreads.length - 1; });
  }
}

/* A keyword in the key counts as found when every word of it shares its first five letters with a
   word the student wrote ("illustration" finds "illustrate"). Nothing is marked before they write. */
const wordsOf = s => s.toLowerCase().replace(/[’']/g, '').split(/[^a-z]+/).filter(Boolean);
function keywordFound(keyword, written) {
  return wordsOf(keyword).every(k => written.some(w => w.startsWith(k.slice(0, Math.min(5, k.length)))));
}
function paintMissed(note) {
  const n = note.dataset.miss;
  const written = wordsOf(echoText(n, 'keys'));
  const missed = [];
  note.parentElement.querySelectorAll('.kw').forEach(kw => {
    const miss = written.length > 0 && !keywordFound(kw.dataset.kw, written);
    kw.classList.toggle('is-missed', miss);
    if (miss) missed.push(kw.dataset.kw);
  });
  note.hidden = !missed.length;
  note.textContent = missed.length
    ? `Not in yours: ${missed.join(', ')}. Read the choice again for ${missed.length > 1 ? 'these words' : 'this word'} (Steps 1 and 2).`
    : '';
}

function paintMarks(root) {
  root.querySelectorAll('[data-mark]').forEach(w => {
    const on = Boolean(state.marks[w.dataset.mark]);
    w.classList.toggle('is-marked', on);
    w.setAttribute('aria-pressed', String(on));
  });
  root.querySelectorAll('[data-recap]').forEach(paintRecap);
  // A drill in the index is marked once it has been started.
  root.querySelectorAll('[data-index]').forEach(b => {
    const n = b.dataset.index;
    const started = hasStarted(n);
    b.classList.toggle('has-work', started);
    b.setAttribute('aria-label', `Drill ${n}, ${started ? 'started' : 'not started'}`);
  });
  const startedCount = practiceItems().filter(item => hasStarted(item.number)).length;
  root.querySelectorAll('[data-progress]').forEach(p => {
    p.textContent = startedCount ? `${startedCount} of ${practiceItems().length} started` : 'None started yet';
  });
  // A gap joins the underline only when the words on both sides of it are marked.
  root.querySelectorAll('[data-gap]').forEach(gap => {
    const [n, i] = gap.dataset.gap.split('-').map(Number);
    gap.classList.toggle('is-marked', Boolean(state.marks[`${n}-${i - 1}`] && state.marks[`${n}-${i}`]));
  });
}

function markedWords(n, marks = state.marks) {
  const item = DRILL.items.find(x => String(x.number) === String(n));
  if (!item) return [];
  const words = item.prompt.split(' ');
  const phrases = [];
  let run = [];
  words.forEach((w, i) => {
    if (marks[`${n}-${i}`]) run.push(w.replace(/[.,:;]+$/, ''));
    else if (run.length) { phrases.push(run.join(' ')); run = []; }
  });
  if (run.length) phrases.push(run.join(' '));
  return phrases;
}

function setSlot(side, page) {
  const slot = main.querySelector(`.slot.${side}`);
  slot.innerHTML = pageMarkup(page, side);
  hydrate(slot);
}

function sides() {
  return layout.mode === 'spread' ? ['left', 'right'] : ['right'];
}

function spreadChapter(i) {
  const pair = layout.spreads[i];
  return (pair[1] || pair[0]).chapter;
}

function spreadAnchors(index) {
  return layout.spreads[index].flatMap(page => page.anchors || []);
}

function readingBody() {
  return main.querySelector('.book.single .slot .page-body');
}

function readingEdge(body) {
  const heading = body.closest('.phone-key-page') && body.querySelector('.ak-head');
  return heading ? heading.getBoundingClientRect().bottom : body.getBoundingClientRect().top;
}

function readingLocation(preferred = state.anchor) {
  let index = at;
  let anchors = spreadAnchors(index);
  while (index > 0 && !anchors.length) anchors = spreadAnchors(--index);
  const anchor = anchors.includes(preferred) ? preferred : anchors[0] || 'contents';
  const body = readingBody();
  const savedScroll = !body && at === index && state.position?.anchor === anchor ? state.position : null;
  const top = body ? body.scrollTop : savedScroll?.top || 0;
  const position = { anchor, offset: at - index, mode: layout.mode, top };
  if (top > 0) {
    if (body) {
      const edge = readingEdge(body);
      const marker = Array.from(body.querySelectorAll('[data-reading-block]'))
        .findLast(block => block.getBoundingClientRect().top <= edge + 1);
      if (marker) {
        position.block = marker.dataset.readingBlock;
        position.blockOffset = Math.max(0, edge - marker.getBoundingClientRect().top);
      }
    } else if (savedScroll.block) {
      position.block = savedScroll.block;
      position.blockOffset = savedScroll.blockOffset;
    }
  }
  return position;
}

function readingSpread(position) {
  const destination = layout.folios[position?.anchor || state.anchor];
  if (!destination) return 0;
  let index = destination.spread;
  if (position?.mode === layout.mode) {
    const end = Math.min(index + (position.offset || 0), layout.spreads.length - 1);
    while (index < end && !spreadAnchors(index + 1).length) index++;
  }
  return index;
}

function restoreReadingScroll(position) {
  const body = readingBody();
  if (!body || !position?.top || readingLocation(position.anchor).anchor !== position.anchor) return;
  const marker = position.block && body.querySelector(`[data-reading-block="${CSS.escape(position.block)}"]`);
  body.scrollTop = marker
    ? body.scrollTop + marker.getBoundingClientRect().top - readingEdge(body) + (position.blockOffset || 0)
    : position.top;
}

let readingSaveTimer;
function rememberReadingPosition(preferred) {
  clearTimeout(readingSaveTimer);
  readingSaveTimer = undefined;
  if (view !== 'book' || turn || tour) return;
  state.position = readingLocation(preferred);
  state.anchor = state.position.anchor;
  save();
}

main.addEventListener('scroll', event => {
  if (turn || tour || event.target !== readingBody()) return;
  clearTimeout(readingSaveTimer);
  readingSaveTimer = setTimeout(rememberReadingPosition, 120);
}, true);
addEventListener('pagehide', () => { if (readingSaveTimer) rememberReadingPosition(); });

function chrome() {
  const pair = layout.spreads[at];
  const chapter = spreadChapter(at);
  main.querySelectorAll('[data-tab]').forEach(t => {
    if (t.dataset.tab === chapter) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
  });
  const folios = pair.map(p => p.folio);
  const label = folios.length > 1 ? `Pages ${folios[0]}–${folios[1]}` : `Page ${folios[0]}`;
  main.querySelector('[data-action="prev"].nav-button').disabled = at === 0;
  main.querySelector('[data-action="next"].nav-button').disabled = at === layout.spreads.length - 1;
  main.querySelector('.live').textContent = `${label}. ${pair.map(p => p.section).filter((s, i, a) => a.indexOf(s) === i).join(', ')}.`;
}

function bookView() {
  const { mode, pw, ph, fs } = layout;
  const tabs = [['manual', 'Keyword Manual', 'manual'], ['drills', 'Drills and answers', 'drills']]
    // The manual tab opens the manual over the book, so closing it leaves the student on their page.
    .map(([id, name, goto], i) => `<button type="button" class="tab" data-tab="${id}" aria-label="${roman[i]} ${name}" ${id === 'manual' ? 'data-action="reference" aria-haspopup="dialog"' : `data-goto="${goto}"`}><span class="tab-num">${roman[i]}</span><span class="tab-name">${name}</span><span class="tab-short" aria-hidden="true">${id === 'manual' ? 'Manual' : 'Drills'}</span></button>`).join('');
  return `<div class="book-view">
    <header class="book-bar">
      <button type="button" class="bar-cover" data-action="cover" aria-label="Close the book"><span class="monogram" aria-hidden="true">LU</span><span class="bar-brand">LSAT <b>U</b></span></button>
      <nav class="tabs" aria-label="Chapters"><button type="button" class="tab tab-contents" data-action="contents" aria-haspopup="dialog" aria-label="Contents"><span class="tab-icon" aria-hidden="true"></span><span class="tab-name">Contents</span><span class="tab-short" aria-hidden="true">Contents</span></button>${tabs}</nav>
      <div class="bar-tools"></div>
    </header>
    <div class="book-stage">
      <div class="book ${mode}" tabindex="-1" aria-label="Keyword Extraction book" style="--pw:${pw}px;--ph:${ph}px;--fs:${fs}px">
        ${sides().map(side => `<div class="slot ${side}"></div>`).join('')}
      </div>
    </div>
    <footer class="book-nav">
      <button type="button" class="outline nav-button" data-action="prev">Back</button>
      <button type="button" class="primary nav-button" data-action="next">Next page</button>
    </footer>
    <p class="live sr-only" aria-live="polite"></p>
  </div>`;
}

function paint(position) {
  const pair = layout.spreads[at];
  if (layout.mode === 'spread') { setSlot('left', pair[0]); setSlot('right', pair[1]); }
  else setSlot('right', pair[0]);
  chrome();
  restoreReadingScroll(position);
  rememberReadingPosition(position?.anchor);
}

function coverView() {
  return `<section class="cover" id="cover" aria-labelledby="cover-title">
    <div class="cover-board">
      <div class="cover-frame">
        <p class="cover-subject">Logical Reasoning</p>
        <h1 id="cover-title" tabindex="-1"><span>Keyword</span> <span>Extraction</span></h1>
        <p class="cover-rule" aria-hidden="true"></p>
        <p class="cover-imprint" aria-hidden="true"><span class="cover-mark">LU</span>LSAT U</p>
      </div>
      <span class="ribbon" aria-hidden="true"></span>
    </div>
    <div class="cover-desk">
      <div class="cover-actions"><button type="button" class="primary" data-action="open">Open the book</button></div>
    </div>
  </section>`;
}

function render(position = state.position) {
  document.body.dataset.view = view;
  if (view === 'cover') {
    main.innerHTML = coverView();
    prebuild();
    return;
  }
  build();
  at = readingSpread(position);
  main.innerHTML = bookView();
  paint(position);
}

/* ---------- Turning pages ---------- */

const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function faceMarkup(page, side) {
  const html = pageMarkup(page, side);
  return html || '<article class="page blank-page"></article>';
}

/* Builds the lifting leaf. dir 1 = forward, -1 = back. Returns a controller driven by progress 0..1. */
function beginTurn(dir, to, anchor) {
  if (turn || to < 0 || to >= layout.spreads.length || to === at) return null;
  const bookEl = main.querySelector('.book');
  const previous = readingLocation();
  const from = layout.spreads[at];
  const next = layout.spreads[to];
  const spread = layout.mode === 'spread';
  const leaf = document.createElement('div');
  leaf.className = `leaf ${dir > 0 ? 'forward' : 'back'}`;
  leaf.setAttribute('aria-hidden', 'true');
  leaf.inert = true;
  let front, back;
  if (spread) {
    front = dir > 0 ? faceMarkup(from[1], 'right') : faceMarkup(from[0], 'left');
    back = dir > 0 ? faceMarkup(next[0], 'left') : faceMarkup(next[1], 'right');
  } else {
    front = dir > 0 ? faceMarkup(from[0], 'right') : faceMarkup(next[0], 'right');
    back = '<article class="page blank-page"></article>';
  }
  leaf.innerHTML = `<div class="face front">${front}<span class="shade"></span></div><div class="face back">${back}<span class="shade"></span></div>`;
  leaf.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  // The page that the leaf uncovers goes down first.
  const under = document.createElement('span');
  under.className = 'under-shade';
  if (spread) {
    if (dir > 0) setSlot('right', next[1]); else setSlot('left', next[0]);
    main.querySelector(`.slot.${dir > 0 ? 'right' : 'left'}`).append(under);
  } else if (dir > 0) {
    setSlot('right', next[0]);
    main.querySelector('.slot.right').append(under);
  }
  bookEl.append(leaf);
  hydrate(leaf);
  if (!spread && dir > 0) leaf.querySelector('.front .page-body').scrollTop = previous.top;
  bookEl.classList.add('is-turning');
  const frontShade = leaf.querySelector('.front .shade');
  const backShade = leaf.querySelector('.back .shade');
  let progress = 0;
  const set = p => {
    progress = Math.max(0, Math.min(1, p));
    if (spread) {
      const angle = 180 * progress * (dir > 0 ? -1 : 1);
      leaf.style.transform = `rotateY(${angle}deg)`;
      frontShade.style.opacity = (progress * 0.55).toFixed(3);
      backShade.style.opacity = ((1 - progress) * 0.45).toFixed(3);
      under.style.opacity = ((1 - progress) * 0.9).toFixed(3);
    } else {
      // One page: the top sheet lifts off to the left (forward) or settles back on (back).
      const lift = dir > 0 ? progress : 1 - progress;
      leaf.style.transform = `rotateY(${-100 * lift}deg)`;
      leaf.style.opacity = (1 - Math.max(0, lift - 0.55) / 0.45).toFixed(3);
      frontShade.style.opacity = (lift * 0.5).toFixed(3);
      under.style.opacity = ((1 - lift) * 0.9).toFixed(3);
    }
  };
  set(0);
  const finish = () => {
    leaf.remove(); under.remove();
    bookEl.classList.remove('is-turning');
    turn = null;
  };
  const animateTo = (target, done) => {
    const startP = progress;
    const span = Math.abs(target - startP);
    if (reduced() || span === 0) { set(target); done(); return; }
    const duration = (spread ? 720 : 480) * Math.max(0.35, span);
    const t0 = performance.now();
    const step = now => {
      const t = Math.min(1, (now - t0) / duration);
      set(startP + (target - startP) * ease(t));
      if (t < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  };
  turn = {
    dir, to, leaf, set,
    get progress() { return progress; },
    complete() {
      animateTo(1, () => {
        at = to;
        finish();
        paint({ anchor });
        focusAfterTurn();
      });
    },
    cancel() {
      animateTo(0, () => {
        finish();
        paint(previous);
      });
    }
  };
  return turn;
}

function focusAfterTurn() {
  const active = document.activeElement;
  if (active && main.contains(active) && active !== document.body && active.isConnected) return;
  main.querySelector('.book')?.focus({ preventScroll: true });
}

/* A mark starts a drill. A written translation or requirement is enough to advance with Next. */
const revealed = new Set();
function unopenedAnswer(to) {
  const n = layout.spreads[to]?.find(page => page.answerFor)?.answerFor;
  return n && !revealed.has(n) && !hasWrittenAttempt(n) ? n : 0;
}

function backwardDestination(to) {
  const n = unopenedAnswer(to);
  return n ? layout.folios[`drill-${n}`].spread : to;
}

function gateFor(to) {
  if (to !== at + 1) return 0;
  const n = unopenedAnswer(to);
  return n && layout.folios[`drill-${n}`].spread === at ? n : 0;
}
function showGate(n) {
  let gate = main.querySelector('.reveal-gate');
  if (!gate) {
    const host = [...main.querySelectorAll(`.slot .drill[data-stem="${n}"] .fields`)].pop();
    if (!host) return false;
    gate = document.createElement('div');
    gate.className = 'reveal-gate';
    gate.innerHTML = `<p role="status">Try writing a translation or what must be true. Then turn the page to check it against the key.</p>
      <button type="button" class="text-button" data-action="reveal" data-n="${n}">Show the key anyway</button>`;
    // Above the fields, not below them (2026-12-05): below the 14-row fields, "Show the key anyway"
    // fell under the bottom of a 1280×800 page.
    host.before(gate);
  }
  /* The note asks for an attempt, so the cursor goes where the attempt is written (2026-12-04):
     the first empty written field (Keywords does not count, as in hasWrittenAttempt), or the first
     written field. That field is scrolled into view last, so showing the note never pushes it off
     the page. */
  const fields = [...gate.nextElementSibling.querySelectorAll('textarea:not([data-field$="-keys"])')];
  const field = fields.find(f => !f.value.trim()) || fields[0];
  gate.scrollIntoView({ block: 'nearest' });
  if (field) {
    field.scrollIntoView({ block: 'nearest' });
    field.focus({ preventScroll: true });
  } else gate.querySelector('button').focus({ preventScroll: true });
  return true;
}

function goSpread(to, anchor) {
  if (!layout || turn) return;
  to = Math.max(0, Math.min(layout.spreads.length - 1, to));
  if (to < at) {
    const destination = backwardDestination(to);
    if (destination !== to) { to = destination; anchor = undefined; }
  }
  if (to === at) {
    if (anchor && anchor !== state.anchor) rememberReadingPosition(anchor);
    return;
  }
  const gated = gateFor(to);
  if (gated && showGate(gated)) return;
  if (reduced()) { at = to; paint({ anchor }); focusAfterTurn(); return; }
  const controller = beginTurn(to > at ? 1 : -1, to, anchor);
  controller?.complete();
}

function goAnchor(anchor) {
  const target = layout.folios[anchor];
  if (target) goSpread(target.spread, anchor);
}

/* Drag across words to underline a phrase in one stroke. The first word sets whether the sweep marks or clears. */
let sweep = null;
main.addEventListener('pointerdown', event => {
  const word = event.target.closest('.word');
  if (!word || event.button !== 0) return;
  sweep = { on: !state.marks[word.dataset.mark], start: word.dataset.mark, words: new Set(), moved: false, id: event.pointerId };
  try { word.releasePointerCapture?.(event.pointerId); } catch { /* not captured */ }
});
addEventListener('pointermove', event => {
  if (!sweep || event.pointerId !== sweep.id) return;
  const word = document.elementFromPoint(event.clientX, event.clientY)?.closest?.('.word');
  if (!word) return;
  const [n0, i0] = sweep.start.split('-').map(Number);
  const [n1, i1] = word.dataset.mark.split('-').map(Number);
  if (n0 !== n1 || (i0 === i1 && !sweep.moved)) return;
  sweep.moved = true;
  for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i += 1) {
    const id = `${n0}-${i}`;
    setWorkValue(state.marks, id, sweep.on);
    sweep.words.add(id);
  }
  syncKeys(n0);
  paintMarks(main);
  event.preventDefault();
});
const endSweep = () => {
  if (!sweep) return;
  if (sweep.moved) {
    for (const id of sweep.words) {
      setWorkValue(state.marks, id, sweep.on);
      writeRecord(`mark:${id}`, sweep.on);
    }
    syncKeys(sweep.start.split('-')[0]);
    paintMarks(main);
  }
  setTimeout(() => { sweep = null; }, 0);
};
addEventListener('pointerup', endSweep);
addEventListener('pointercancel', endSweep);

/* Drag the page: the edge follows the pointer, release past halfway (or flick) to turn. */
let drag = null;
function dragProgress(gesture, x) {
  const width = layout.pw;
  if (layout.mode === 'single') return gesture.dir * (gesture.x - x) / width;
  const spine = main.querySelector('.book').getBoundingClientRect().left + width;
  const edge = gesture.dir * (x - spine);
  return Math.acos(Math.max(-1, Math.min(1, edge / width))) / Math.PI;
}

main.addEventListener('pointerdown', event => {
  if (view !== 'book' || turn || event.button !== 0) return;
  const bookEl = event.target.closest('.book');
  if (!bookEl) return;
  if (event.target.closest('textarea, a, button:not(.corner), label')) return;
  const slot = event.target.closest('.slot');
  drag = { x: event.clientX, y: event.clientY, t: performance.now(), side: slot?.classList.contains('left') ? 'left' : 'right', started: false, id: event.pointerId, corner: Boolean(event.target.closest('.corner')), lastX: event.clientX, lastT: performance.now(), vx: 0 };
});
addEventListener('pointermove', event => {
  if (!drag || event.pointerId !== drag.id) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  const now = performance.now();
  drag.vx = (event.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
  drag.lastX = event.clientX; drag.lastT = now;
  if (!drag.started) {
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
    const spread = layout.mode === 'spread';
    const dir = dx < 0 ? 1 : -1;
    if (spread && drag.side === 'right' && dir < 0) { drag = null; return; }
    if (spread && drag.side === 'left' && dir > 0) { drag = null; return; }
    const to = dir < 0 ? backwardDestination(at + dir) : at + dir;
    drag.gated = gateFor(to);
    if (!drag.gated && !beginTurn(dir, to)) { drag = null; return; }
    drag.started = true;
    drag.dir = dir;
    // Capture on the book, which is never replaced mid-turn, so a release anywhere still lands.
    try { main.querySelector('.book').setPointerCapture(event.pointerId); } catch { /* capture is optional */ }
  }
  if (!drag.gated) turn?.set(dragProgress(drag, event.clientX));
  event.preventDefault();
});
function endDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const gesture = drag;
  drag = null;
  if (!gesture.started) return;
  const flick = Math.sign(-gesture.vx) === gesture.dir && Math.abs(gesture.vx) > 0.45;
  if (gesture.gated) {
    if (dragProgress(gesture, event.clientX) > 0.5 || flick) showGate(gesture.gated);
  } else if (turn) {
    if (turn.progress > 0.5 || flick) turn.complete(); else turn.cancel();
  }
  suppressClick = true;
  setTimeout(() => { suppressClick = false; }, 0);
}
let suppressClick = false;
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', event => {
  if (drag?.started && turn) turn.cancel();
  drag = null;
});

/* ---------- Contents: every chapter, drill and answer, with its page (Joshua, 2026-12-03) ---------- */

/* Built when it opens, from the current layout, so the page numbers always match the book on screen.
   The line for the page the student is on is marked. */
function openContents() {
  if (turn || contents.open) return;
  const page = a => layout.folios[a]?.folio;
  const anchor = readingLocation().anchor;
  const here = anchor === 'manual' ? 'contents'
    : anchor === 'example-body-1' ? 'drill-1'
      : anchor.replace(/^breakdown-/, 'ans-');
  const current = a => a === here ? ' aria-current="location"' : '';
  /* Page numbers show only on the two-page book (2026-12-04). The phone lays out one page at a time,
     so its numbers would differ from the desktop's; there the lines are titles only. */
  const numbered = layout.mode === 'spread';
  const spoken = a => numbered ? `, page ${page(a)}` : '';
  const line = (a, label, cls = '') => page(a) ? `<button type="button" class="toc-line ${cls}" data-goto="${a}" aria-label="${label}${spoken(a)}"${current(a)}><span class="toc-name">${label}</span>${numbered ? `<span class="toc-dots" aria-hidden="true"></span><span class="toc-page">${page(a)}</span>` : ''}</button>` : '';
  const answer = n => {
    const a = `ans-${n}`;
    const label = isPractice(n) ? `Answer to drill ${n}` : `Breakdown for Example ${n}`;
    const word = isPractice(n) ? 'Answer' : 'Breakdown';
    return page(a) ? `<button type="button" class="toc-answer" data-goto="${a}" data-answer="${n}" aria-label="${label}${spoken(a)}"${current(a)}>${word}${numbered ? ` <span class="toc-page">${page(a)}</span>` : ''}</button>` : '';
  };
  const drills = DRILL.items.map(item => {
    const n = item.number;
    const name = isPractice(n) ? `Drill ${n}${n === 15 ? ' · Bonus' : ''}` : `Example ${n}`;
    return `<div class="toc-row">${line(`drill-${n}`, name)}${answer(n)}</div>`;
  }).join('');
  contents.querySelector('.contents-list').innerHTML = `
    <p class="toc-chapter"><span class="toc-num">I</span>Keyword Manual</p>
    <div class="toc-row">${line('contents', 'The seven steps')}</div>
    <p class="toc-chapter"><span class="toc-num">II</span>Drills and answers</p>
    <div class="toc-row">${line('drills', 'How the drills work')}</div>
    ${drills}
    <div class="toc-row toc-end">${line('end', 'End of the book')}</div>`;
  contents.showModal();
  const active = contents.querySelector('[aria-current]') || contents.querySelector('.toc-line');
  active?.focus({ preventScroll: true });
  active?.scrollIntoView({ block: 'center' });
}

/* ---------- The Keyword Manual sheet ---------- */

reference.querySelector('.manual-sheet-text').innerHTML = manualPhases();
function openManual(steps) {
  const wanted = (steps || '').split(',').filter(Boolean);
  reference.querySelectorAll('.mstep[data-step]').forEach(p => p.classList.toggle('is-focus', wanted.includes(p.dataset.step)));
  reference.querySelector('.manual-text').classList.toggle('has-focus', wanted.length > 0);
  const consecutive = wanted.length > 2 && wanted.every((step, i) => Number(step) === Number(wanted[0]) + i);
  const stepList = consecutive ? `${wanted[0]} to ${wanted.at(-1)}` : new Intl.ListFormat('en', { type: 'conjunction' }).format(wanted);
  const named = wanted.length > 1 ? `Steps ${stepList} are` : `Step ${wanted[0]} is`;
  reference.querySelector('.sheet-lead').textContent = wanted.length
    ? `${named} marked below.`
    : 'The seven steps, word for word from the original manual.';
  reference.showModal();
  if (wanted.length) reference.querySelector('.mstep.is-focus')?.scrollIntoView({ block: 'center' });
  else reference.querySelector('.manual-sheet-text').scrollTop = 0;
}

/* ---------- Tour: one part of the book at a time, highlighted ---------- */

const TOUR = [
  {
    sel: '.slot .mcover-title', goto: 'contents', title: 'Start here',
    text: 'Read the Keyword Manual, then look at Example 1.'
  },
  {
    sel: '.slot .drill[data-stem="2"] .stem', goto: 'drill-2', title: 'Try a drill',
    text: 'After Example 1, the drills are yours. Select a word to underline it, then write what the choice means and when it would be right.'
  },
  {
    sel: '.book-nav [data-action="next"]', goto: 'drill-2', title: 'Check your answer',
    text: 'Select Next page to compare what you wrote with the key.'
  }
];
let tour = null;

function startTour() {
  if (view !== 'book' || turn) return;
  tour?.el.remove();
  const el = document.createElement('div');
  el.className = 'tour';
  el.innerHTML = `<div class="tour-spot"></div>
    <div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">
      <div aria-live="polite" aria-atomic="true">
        <p class="tour-step"></p>
        <h2 id="tour-title" class="tour-title"></h2>
        <p id="tour-text" class="tour-text"></p>
      </div>
      <div class="tour-actions">
        <button type="button" class="text-button" data-tour-act="skip" aria-label="Skip the tour">Skip</button>
        <button type="button" class="outline small" data-tour-act="back" hidden>Back</button>
        <button type="button" class="primary small" data-tour-act="next">Next</button>
      </div>
    </div>`;
  // Everything behind the tour is out of reach until it ends, so focus stays on the card.
  [...document.body.children].forEach(child => { child.inert = true; });
  document.body.append(el);
  tour = { el, i: 0, home: readingLocation() };
  el.addEventListener('click', event => {
    const act = event.target.closest('[data-tour-act]')?.dataset.tourAct;
    if (act === 'skip') endTour();
    else if (act === 'back') showTourStep(tour.i - 1);
    else if (act === 'next') tour.i === TOUR.length - 1 ? endTour() : showTourStep(tour.i + 1);
  });
  showTourStep(0);
}

function showTourStep(i) {
  if (!tour || i < 0 || i >= TOUR.length) return;
  tour.i = i;
  const stop = TOUR[i];
  const target = layout.folios[stop.goto]?.spread;
  if (target !== undefined && target !== at) { at = target; paint(); }
  const card = tour.el.querySelector('.tour-card');
  card.querySelector('.tour-step').textContent = `Step ${i + 1} of ${TOUR.length}`;
  card.querySelector('.tour-title').textContent = stop.title;
  card.querySelector('.tour-text').textContent = stop.text;
  card.querySelector('[data-tour-act="back"]').hidden = i === 0;
  card.querySelector('[data-tour-act="next"]').textContent = i === TOUR.length - 1 ? 'Start reading' : 'Next';
  placeTour();
  card.querySelector('[data-tour-act="next"]').focus({ preventScroll: true });
}

function placeTour() {
  if (!tour) return;
  const node = document.querySelector(TOUR[tour.i].sel);
  const spot = tour.el.querySelector('.tour-spot');
  const card = tour.el.querySelector('.tour-card');
  if (!node) { spot.style.opacity = 0; return; }
  // A part further down a scrolling writing page is brought into view inside that page first.
  const scroller = node.closest('.page-body');
  if (scroller && scroller.scrollHeight > scroller.clientHeight) node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  const r = node.getBoundingClientRect();
  const pad = 8;
  Object.assign(spot.style, { opacity: 1, left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
  const cw = Math.min(card.offsetWidth || 360, innerWidth - 24);
  const ch = card.offsetHeight;
  const below = r.bottom + pad + 14;
  const above = r.top - pad - 14 - ch;
  let top, left = Math.max(12, Math.min(innerWidth - cw - 12, r.left + r.width / 2 - cw / 2));
  if (below + ch <= innerHeight - 12) top = below;
  else if (above >= 12) top = above;
  else {
    // No room above or below: sit beside the highlighted part, on whichever side has more room.
    top = Math.max(12, Math.min(innerHeight - ch - 12, r.top + r.height / 2 - ch / 2));
    const right = r.right + pad + 14;
    const leftSide = r.left - pad - 14 - cw;
    if (right + cw <= innerWidth - 12) left = right;
    else if (leftSide >= 12) left = leftSide;
    else top = Math.max(12, innerHeight - ch - 12);
  }
  // Whatever the layout, the card itself stays on screen.
  top = Math.max(12, Math.min(innerHeight - ch - 12, top));
  Object.assign(card.style, { top: `${top}px`, left: `${left}px` });
}

function endTour() {
  if (!tour) return;
  const home = tour.home;
  tour.el.remove();
  tour = null;
  [...document.body.children].forEach(child => { child.inert = false; });
  state.toured = true;
  writeRecord('toured', true);
  at = readingSpread(home);
  paint(home);
  main.querySelector('.book')?.focus({ preventScroll: true });
}

function tourKey(event) {
  if (event.key === 'Tab') {
    // Tab wraps around the card's own controls.
    const stops = [...tour.el.querySelectorAll('button:not([hidden])')];
    const i = stops.indexOf(document.activeElement);
    event.preventDefault();
    stops[(i + (event.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
    return;
  }
  if (event.key === 'Escape') { event.preventDefault(); endTour(); }
  else if (event.key === 'ArrowRight') { event.preventDefault(); tour.i === TOUR.length - 1 ? endTour() : showTourStep(tour.i + 1); }
  else if (event.key === 'ArrowLeft') { event.preventDefault(); showTourStep(tour.i - 1); }
}

/* ---------- Events ---------- */

function openBook() {
  const board = main.querySelector('.cover-board');
  const go = (animated = false) => {
    view = 'book';
    // A returning student opens where they left off; a first visit opens on page 1.
    if (!state.toured || !state.anchor) {
      state.anchor = 'contents';
      state.position = null;
    }
    at = 0;
    render();
    if (animated) return;
    main.querySelector('.book')?.focus({ preventScroll: true });
    if (!state.toured) startTour();
  };
  if (reduced() || !board || opening) { if (!opening) go(); return; }
  opening = true;
  // The open book is laid out underneath first, so nothing jumps: the cover lifts off the desk,
  // settles onto the book's right-hand page, then swings open on the spine to show page 1.
  const from = board.getBoundingClientRect();
  const face = board.cloneNode(true);
  face.querySelector('.ribbon')?.remove();
  face.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  go(true);
  const bookEl = main.querySelector('.book');
  const view0 = main.querySelector('.book-view');
  const r = bookEl.getBoundingClientRect();
  const spread = layout.mode === 'spread';
  const to = spread ? { x: r.left + layout.pw, y: r.top, w: layout.pw, h: layout.ph } : { x: r.left, y: r.top, w: r.width, h: r.height };
  const fly = document.createElement('div');
  fly.className = 'cover-fly';
  fly.setAttribute('aria-hidden', 'true');
  fly.innerHTML = `<div class="cover-fly-front cover"></div><div class="cover-fly-back"></div>`;
  // The cover's inside crossfades into the left page, so it takes that page's colour: a cream
  // inside fading into the dark Chapter I title page left the page washed out mid-fade.
  if (bookEl.querySelector('.slot.left .manual-cover-page')) fly.classList.add('is-dark-inside');
  face.classList.remove('is-opening');
  face.style.cssText = 'width:100%;height:100%;aspect-ratio:auto;margin:0;';
  fly.firstElementChild.append(face);
  Object.assign(fly.style, { left: `${to.x}px`, top: `${to.y}px`, width: `${to.w}px`, height: `${to.h}px` });
  document.body.append(fly);
  // While the cover is closed, the pages underneath stay hidden.
  const slots = [...bookEl.querySelectorAll('.slot')];
  const chromeEls = [...view0.querySelectorAll('.book-bar, .book-nav')];
  slots.forEach(s => { s.style.opacity = '0'; });
  chromeEls.forEach(c => { c.style.opacity = '0'; });
  bookEl.style.opacity = '0';
  const move = `translate(${from.left - to.x}px, ${from.top - to.y}px) scale(${from.width / to.w}, ${from.height / to.h})`;
  const settle = fly.animate([{ transform: move }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(0.22, 0.8, 0.24, 1)', fill: 'forwards' });
  settle.finished.then(() => {
    // The open spread appears only as the cover starts to lift.
    bookEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }).finished.then(() => { bookEl.style.opacity = ''; });
    bookEl.style.opacity = '1';
    // On a spread the left page stays hidden until the cover lands on it, then takes over from the
    // cover's inside in one crossfade. Showing it earlier made page 1 appear beside the closed cover,
    // vanish under the swinging cover, then fade in again.
    slots.filter(s => !(spread && s.classList.contains('left'))).forEach(s => s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: spread ? 0 : 120, fill: 'forwards' }).finished.then(() => { s.style.opacity = ''; }));
    // Opacity never goes on the fly itself: it would flatten the 3D and show the cover's front mirrored.
    const swing = [{ transform: 'perspective(2400px) rotateY(0deg)' }, { transform: `perspective(2400px) rotateY(${spread ? -180 : -100}deg)` }];
    const open = fly.animate(swing, { duration: spread ? 900 : 680, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)', fill: 'forwards' });
    if (!spread) [...fly.children].forEach(face => face.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 680, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)', fill: 'forwards' }));
    chromeEls.forEach(c => c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 380, fill: 'forwards' }).finished.then(() => { c.style.opacity = ''; }));
    return open.finished;
  }).then(() => {
    if (!spread) return null;
    const left = slots.filter(s => s.classList.contains('left'));
    left.forEach(s => s.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).finished.then(() => { s.style.opacity = ''; }));
    return fly.lastElementChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished;
  })
    .finally(() => {
      fly.remove();
      opening = false;
      main.querySelector('.book')?.focus({ preventScroll: true });
      if (!state.toured) startTour();
    });
}
let opening = false;

document.addEventListener('click', event => {
  if (suppressClick) { event.preventDefault(); return; }
  const control = event.target.closest('button');
  if (!control || control.disabled) return;
  if (control.classList.contains('word')) {
    if (sweep?.moved) return;
    const id = control.dataset.mark;
    const on = !state.marks[id];
    setWorkValue(state.marks, id, on);
    writeRecord(`mark:${id}`, on);
    syncKeys(id.split('-')[0]);
    paintMarks(main);
    return;
  }
  if (control.closest('#contents') && control.dataset.goto) {
    // Choosing an answer from the contents is choosing to see the key: no try-first note.
    if (control.dataset.answer) revealed.add(Number(control.dataset.answer));
    contents.close();
  }
  if (control.dataset.goto) { goAnchor(control.dataset.goto); return; }
  switch (control.dataset.action) {
    case 'open': openBook(); break;
    case 'next': goSpread(at + 1); break;
    case 'prev': goSpread(at - 1); break;
    case 'reference': openManual(control.dataset.steps); break;
    case 'contents': openContents(); break;
    case 'reveal':
      revealed.add(Number(control.dataset.n));
      main.querySelector('.reveal-gate')?.remove();
      goSpread(at + 1);
      break;
    case 'tour': startTour(); break;
    case 'cover':
      if (turn) break;
      rememberReadingPosition();
      view = 'cover';
      render();
      main.querySelector('#cover-title')?.focus({ preventScroll: true });
      break;
  }
});

/* The stem is one stop for Tab. Arrow keys move between its words; Space or Enter underlines one. */
function wordKey(event) {
  const word = event.target;
  const words = [...word.closest('.stem-words').querySelectorAll('.word')];
  const i = words.indexOf(word);
  const moves = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: words.length - 1 };
  if (!(event.key in moves)) return false;
  event.preventDefault();
  const next = words[Math.max(0, Math.min(words.length - 1, moves[event.key]))];
  words.forEach(w => { w.tabIndex = w === next ? 0 : -1; });
  next.focus();
  return true;
}
main.addEventListener('focusin', event => {
  const word = event.target.closest?.('.word');
  if (word) word.closest('.stem-words').querySelectorAll('.word').forEach(w => { w.tabIndex = w === word ? 0 : -1; });
});

document.addEventListener('keydown', event => {
  if (view !== 'book' || reference.open || contents.open) return;
  if (tour) { tourKey(event); return; }
  if (event.target.closest?.('.word') && wordKey(event)) return;
  if (event.target.closest?.('textarea, input, select, [contenteditable]')) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const body = event.target.closest?.('.scroll-page .page-body, .writing-page .page-body');
  if (body && body.scrollHeight > body.clientHeight + 1) {
    const scroll = { PageDown: body.clientHeight * 0.9, PageUp: -body.clientHeight * 0.9, Home: -body.scrollHeight, End: body.scrollHeight };
    if (event.key in scroll) {
      event.preventDefault();
      body.scrollTop += scroll[event.key];
      return;
    }
  }
  const keys = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 };
  if (event.key in keys) { event.preventDefault(); goSpread(at + keys[event.key]); }
  else if (event.key === 'Home') { event.preventDefault(); goSpread(0); }
  else if (event.key === 'End') { event.preventDefault(); goSpread(layout.spreads.length - 1); }
});

main.addEventListener('input', event => {
  const id = event.target.dataset?.field;
  if (!id) return;
  const text = event.target.value;
  setWorkValue(state.fields, id, text);
  // A keyword list the student has typed is theirs; clearing it hands it back to the underlining.
  const [n, fieldId] = id.split('-');
  if (fieldId === 'keys') {
    const own = Boolean(text && text !== markedWords(n).join(', '));
    setWorkValue(state.keysOwn, n, own);
    writeRecord(`keywords:${n}`, { text, own });
  } else writeRecord(`field:${id}`, text);
  grow(event.target, true);
  if (hasWrittenAttempt(n)) main.querySelector('.reveal-gate')?.remove();
});

let resizeTimer;
addEventListener('resize', () => {
  if (view !== 'book') return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (turn) return;
    if (tour) {
      render({ anchor: TOUR[tour.i].goto });
      placeTour();
      return;
    }
    const focused = document.activeElement?.dataset?.field;
    render(readingLocation());
    if (focused) main.querySelector(`[data-field="${focused}"]`)?.focus({ preventScroll: true });
  }, 160);
});

if (document.fonts?.ready) document.fonts.ready.then(() => {
  if (view === 'book' && !opening && !turn && !tour) render(readingLocation());
});
render();

/* The cover itself opens the book, like lifting a real cover. */
main.addEventListener('click', event => {
  if (view === 'cover' && event.target.closest('.cover-board')) openBook();
});
