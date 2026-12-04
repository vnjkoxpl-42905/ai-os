'use strict';
/* Keyword Extraction: a three-chapter book.
   I Keyword manual · II Drills (the 15 quiz stems, manual open on the left page) · III Answer key.
   Pages are measured to the window, so a spread never scrolls. Pages turn by button, arrow key,
   corner click, or by dragging the page itself. */

const main = document.querySelector('#main');
const reference = document.querySelector('#reference');
const STORE = 'keyword-book-v2';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let state = load();
let view = 'cover';
let layout = null;   // { mode, pw, ph, fs, pages, spreads, folios }
let at = 0;          // current spread
let turn = null;     // active turn controller

function load() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { saved = {}; }
  return { fields: saved.fields || {}, marks: saved.marks || {}, anchor: saved.anchor || '' };
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private mode: work stays on the page */ }
}

function escapeHtml(value) {
  const node = document.createElement('span');
  node.textContent = value ?? '';
  return node.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

/* ---------- Content ---------- */

const steps = reference.querySelector('.reference-steps').innerHTML;
const trap = reference.querySelector('.manual-trap').innerHTML;
const roman = ['I', 'II', 'III'];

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
  return `Stem ${n}${n === 15 ? '<span class="bonus">Bonus</span>' : ''}`;
}

const stepItems = steps.split(/(?<=<\/li>)/).map(s => s.trim()).filter(Boolean);
const source = '<a class="manual-source" href="../Keyword%20%28analysis%29%20Manual.pdf" target="_blank" rel="noopener">Open the source PDF</a>';

function manualPage(compact, mode = 'spread') {
  const lede = mode === 'spread'
    ? 'Seven steps for reading an abstract answer choice. They stay open on the left page while you work the drills.'
    : 'Seven steps for reading an abstract answer choice. Use them on every drill. The Manual button brings them back.';
  return {
    chapter: 'manual', section: 'Keyword manual', fit: true, cls: compact ? 'manual-page compact' : 'manual-page',
    anchors: compact ? [] : ['manual'],
    body: `${compact ? '<p class="chapter-mark">Keep this open</p>' : '<p class="chapter-mark">Chapter I</p>'}
      <h2 class="${compact ? 'page-title' : 'chapter-title'}">Keyword manual</h2>
      ${compact ? '' : `<p class="lede">${lede}</p>`}
      <ol class="reference-steps">${steps}</ol>
      <p class="manual-trap">${trap}</p>
      ${compact ? '' : source}`
  };
}

/* A very short window cannot hold all seven steps on one page: run them over two, like print. */
function manualPages(mode, m) {
  const whole = fitPage(manualPage(false, mode), m);
  if (!whole.overflow) return [whole];
  const first = manualPage(false, mode);
  const split = 4;
  const opening = first.body.slice(0, first.body.indexOf('<ol'));
  return [
    fitPage({ ...first, body: `${opening}<ol class="reference-steps">${stepItems.slice(0, split).join('')}</ol>` }, m),
    fitPage({ ...first, anchors: [], body: `<p class="ak-cont">Keyword manual, continued</p>
      <ol class="reference-steps" style="counter-reset:r ${split}">${stepItems.slice(split).join('')}</ol>
      <p class="manual-trap">${trap}</p>${source}` }, m)
  ];
}

function guidePage(mode) {
  const where = mode === 'spread' ? 'on the facing page' : 'in Chapter I';
  return {
    chapter: 'manual', section: 'How this book works', fit: true, cls: 'guide-page', anchors: ['contents'],
    body: `<p class="chapter-mark">Before you begin</p>
      <h2 class="page-title">How this book works</h2>
      <ol class="how-steps">
        <li><span><strong>Learn the manual.</strong> The seven steps ${where} are how you read an abstract answer choice.</span></li>
        <li><span><strong>Work the drills.</strong> For each of the 15 stems, find the key words, translate the stem into plain English, and list what must be true in the argument. ${mode === 'spread' ? 'The manual stays open on the left.' : 'The Manual button opens the steps.'} Write on paper or in the lines.</span></li>
        <li><span><strong>Check the answer key.</strong> Every stem links to its answer, and every answer links back to its stem.</span></li>
      </ol>
      <h3 class="contents-title">Contents</h3>
      <div class="toc">
        <button type="button" data-goto="manual"><span class="toc-num">I</span><span class="toc-name">Keyword manual</span><span class="leader"></span><span class="toc-page">§manual§</span></button>
        <button type="button" data-goto="drills"><span class="toc-num">II</span><span class="toc-name">Drills</span><span class="leader"></span><span class="toc-page">§drills§</span></button>
        <button type="button" data-goto="key"><span class="toc-num">III</span><span class="toc-name">Answer key</span><span class="leader"></span><span class="toc-page">§key§</span></button>
      </div>
      <p class="turn-hint">Turn the page with Next, the arrow keys, or by dragging a page corner.</p>`
  };
}

function field(label, id, rows) {
  return `<label class="field"><span class="field-label">${label}</span><textarea data-field="${id}" rows="${rows}" spellcheck="false"></textarea></label>`;
}

function drillBlocks() {
  const intro = {
    anchor: 'drills', html: `<header class="chapter-open"><p class="chapter-mark">Chapter II</p><h2 class="chapter-title">Drills</h2>
      <p class="lede">Each stem is an abstract Role answer choice. For each one:</p>
      <ol class="drill-steps">
        <li>Underline the key words in the stem. Tap a word to underline it.</li>
        <li>Translate it into one plain-English sentence.</li>
        <li>List what must be true in the stimulus for this answer to be right.</li>
      </ol></header>`
  };
  const stems = DRILL.items.map(item => {
    const n = item.number;
    const words = item.prompt.split(' ').map((word, i) =>
      `<button type="button" class="word" tabindex="-1" data-mark="${n}-${i}">${escapeHtml(word)}</button>`).join(' ');
    return {
      anchor: `drill-${n}`, html: `<section class="drill" aria-label="Stem ${n}">
        <div class="drill-head"><h3 class="stem-no">${stemLabel(n)}</h3>
          <button type="button" class="see-answer" data-goto="ans-${n}">See answer, p. §ans-${n}§</button></div>
        <p class="stem"><span class="sr-only">${escapeHtml(item.prompt)}</span><span aria-hidden="true">${words}</span></p>
        <div class="fields">
          ${field('Key words', `${n}-keys`, 1)}
          ${field('Translation', `${n}-translation`, 2)}
          ${field('What must be true', `${n}-must`, 2)}
        </div>
      </section>`
    };
  });
  return [intro, ...stems];
}

function keyBlocks() {
  const blocks = [{
    anchor: 'key', html: `<header class="chapter-open"><p class="chapter-mark">Chapter III</p><h2 class="chapter-title">Answer key</h2>
      <p class="lede">Score one point per stem when your translation matches the key’s meaning.</p></header>`
  }];
  DRILL.items.forEach((item, index) => {
    const n = item.number;
    const key = ANSWER_KEY[index];
    const entry = n;
    const label = (text) => ({ entry, keep: true, html: `<h4 class="ak-label">${text}</h4>` });
    const text = (value, cls = 'ak-p') => ({ entry, split: true, text: value, cls });
    blocks.push({
      entry, head: true, keep: true, anchor: `ans-${n}`,
      html: `<div class="ak-head"><h3 class="ak-no">${stemLabel(n)}</h3>
        <button type="button" class="see-answer" data-goto="drill-${n}">Back to the stem, p. §drill-${n}§</button></div>
        <p class="ak-stem">${keyMarks(item)}</p>`
    });
    blocks.push({ entry, html: `<div class="ak-means"><p class="ak-means-label">What it means</p><p>${escapeHtml(key.answer)}</p></div>` });
    if (key.terms.length) {
      blocks.push(label('Key LSAT words'));
      key.terms.forEach(term => blocks.push({ entry, html: `<p class="ak-term"><strong>${escapeHtml(term.word)}</strong> ${escapeHtml(term.note)}</p>` }));
    }
    blocks.push(label('Step by step'));
    key.steps.forEach(step => blocks.push(text(step)));
    blocks.push(label('What must be true for this answer to be right'));
    key.requirements.forEach((line, i) => blocks.push({ entry, html: `<p class="ak-req"><span class="ak-req-n">${['i', 'ii', 'iii', 'iv', 'v', 'vi'][i]}.</span>${escapeHtml(line)}</p>` }));
    blocks.push(label('Worked example'));
    if (key.lead && !/^here is an example:?$/i.test(key.lead.trim())) blocks.push({ ...text(key.lead), keep: true });
    blocks.push({ entry, html: `<blockquote class="ak-example">${key.example.map(line => `<p>${underlined(line, key.underline)}</p>`).join('')}</blockquote>` });
    key.analysis.forEach(line => blocks.push(text(line)));
  });
  return blocks;
}

function endPage() {
  return {
    chapter: 'key', section: 'Answer key', cls: 'end-page', anchors: ['end'],
    body: `<div class="end-body"><p class="chapter-mark">End of the book</p>
      <h2 class="page-title">You have reached the last page.</h2>
      <p class="lede">Go back to any stem you want to redo, or close the book.</p>
      <div class="actions"><button type="button" class="outline" data-goto="drills">Back to the drills</button>
      <button type="button" class="outline" data-goto="contents">Contents</button>
      <button type="button" class="primary" data-action="cover">Close the book</button></div></div>`
  };
}

/* ---------- Measuring and pagination ---------- */

function geometry() {
  const W = innerWidth;
  const H = innerHeight;
  const bar = W < 600 ? 48 : 54;
  const nav = W < 600 ? 60 : 64;
  const availH = Math.max(320, H - bar - nav - (W < 600 ? 12 : 28));
  const availW = W - (W < 600 ? 16 : 48);
  const spread = W >= 880 && availH >= 440;
  let ph = Math.min(availH, 1000);
  let pw = spread ? Math.min(availW / 2, ph * 0.8) : Math.min(availW, 600);
  if (spread && pw < 380) return { ...singleGeometry(availW, availH), spread: false };
  const fs = Math.max(13, Math.min(17.5, pw / 31, ph / 42));
  return { mode: spread ? 'spread' : 'single', pw: Math.floor(pw), ph: Math.floor(ph), fs };
}
function singleGeometry(availW, availH) {
  const pw = Math.min(availW, 600);
  return { mode: 'single', pw: Math.floor(pw), ph: Math.floor(availH), fs: Math.max(13, Math.min(17, pw / 31, availH / 42)) };
}

function measurer(g) {
  const host = document.createElement('div');
  host.className = `book measure ${g.mode}`;
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `--pw:${g.pw}px;--ph:${g.ph}px;--fs:${g.fs}px;position:fixed;left:-20000px;top:0;visibility:hidden;`;
  host.innerHTML = `<div class="slot right">${frame({ section: 'Measure', folio: '000', body: '', cls: '' }, 'right', g.mode)}</div>`;
  document.body.append(host);
  const page = host.querySelector('.page');
  const body = host.querySelector('.page-body');
  return {
    page, body,
    setClass(cls) { page.className = `page right ${cls}`; },
    fits: () => body.scrollHeight <= body.clientHeight + 0.5,
    destroy: () => host.remove()
  };
}

const placeholder = html => html.replace(/§[\w-]+§/g, '00');

function blockHtml(b) {
  return b.text !== undefined ? `<p class="${b.cls}">${escapeHtml(b.text)}</p>` : b.html;
}

function paginate(blocks, m, cls, chapter, section) {
  m.setClass(cls);
  const pages = [];
  let current = [];
  let lastEntry = null;
  const start = () => { m.body.innerHTML = ''; current = []; };
  const add = b => { m.body.insertAdjacentHTML('beforeend', placeholder(blockHtml(b))); return m.body.lastElementChild; };
  const flush = () => {
    if (current.length) {
      pages.push({ chapter, section, cls, blocks: current, anchors: current.map(b => b.anchor).filter(Boolean) });
      lastEntry = current[current.length - 1].entry ?? null;
    }
    start();
  };
  const queue = [...blocks];
  start();
  while (queue.length) {
    const b = queue.shift();
    if (!current.length && b.entry && b.entry === lastEntry && !b.head && !b.cont) {
      const cont = { entry: b.entry, cont: true, html: `<p class="ak-cont">Stem ${b.entry}, continued</p>` };
      add(cont); current.push(cont);
    }
    const el = add(b);
    if (m.fits()) { current.push(b); continue; }
    el.remove();
    // Split a long paragraph at a word boundary, the way a printed page breaks.
    if (b.split) {
      const words = b.text.split(' ');
      let lo = 0, hi = words.length - 1;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        const probe = add({ text: words.slice(0, mid).join(' '), cls: b.cls });
        const ok = m.fits();
        probe.remove();
        if (ok) lo = mid; else hi = mid - 1;
      }
      if (lo >= 5 && words.length - lo >= 3) {
        const head = { ...b, text: words.slice(0, lo).join(' '), anchor: b.anchor };
        add(head); current.push(head);
        flush();
        queue.unshift({ ...b, text: words.slice(lo).join(' '), cls: `${b.cls} cont`, anchor: undefined });
        continue;
      }
    }
    if (!current.filter(x => !x.cont).length) { add(b); current.push(b); flush(); continue; }
    // Keep a heading with what follows it.
    const carry = [];
    while (current.length > 1 && current[current.length - 1].keep) carry.unshift(current.pop());
    flush();
    queue.unshift(...carry.filter(x => !x.cont), b);
  }
  flush();
  return pages.map(p => ({ ...p, body: p.blocks.map(blockHtml).join('') }));
}

function fitPage(p, m) {
  m.setClass(p.cls);
  m.page.style.setProperty('--fit', 1);
  m.body.innerHTML = placeholder(p.body);
  let fit = 1;
  while (!m.fits() && fit > 0.72) {
    fit = Math.round((fit - 0.04) * 100) / 100;
    m.page.style.setProperty('--fit', fit);
  }
  const overflow = !m.fits();
  m.page.style.removeProperty('--fit');
  return { ...p, fit, overflow };
}

function build() {
  const g = geometry();
  const m = measurer(g);
  let manual = g.mode === 'spread' ? [fitPage(manualPage(false, 'spread'), m)] : manualPages('single', m);
  if (g.mode === 'spread' && manual[0].overflow) {
    // Short window: the intro line repeats the facing page, so it goes first.
    const page = manualPage(false, 'spread');
    manual = [fitPage({ ...page, body: page.body.replace(/<p class="lede">.*?<\/p>/s, '') }, m)];
  }
  const guide = fitPage(guidePage(g.mode), m);
  const compact = g.mode === 'spread' ? fitPage(manualPage(true), m) : null;
  const drills = paginate(drillBlocks(), m, 'drill-page', 'drills', 'Drills');
  const key = paginate(keyBlocks(), m, 'key-page', 'key', 'Answer key');
  const end = endPage();
  m.destroy();

  let spreads;
  if (g.mode === 'spread') {
    const blank = { chapter: 'key', section: 'Answer key', cls: 'blank-page', body: '', anchors: [] };
    const keyPages = [...key, end];
    if (keyPages.length % 2) keyPages.splice(keyPages.length - 1, 0, blank);
    spreads = [[manual[0], guide], ...drills.map(page => [compact, page])];
    for (let i = 0; i < keyPages.length; i += 2) spreads.push([keyPages[i], keyPages[i + 1]]);
  } else {
    spreads = [...manual, guide, ...drills, ...key, end].map(page => [page]);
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

function frame(p, side, mode) {
  const manualButton = mode === 'single' && p.chapter === 'drills'
    ? '<button type="button" class="manual-pop" data-action="reference">Manual</button>' : '';
  const head = side === 'left'
    ? `<span class="running-title">Keyword Extraction</span><span class="running-section">${p.section}</span>`
    : `<span class="running-section">${p.section}</span>${manualButton || '<span class="running-title">Keyword Extraction</span>'}`;
  const corner = p.cls?.includes('blank') ? '' : side === 'left'
    ? '<button type="button" class="corner corner-prev" data-action="prev" tabindex="-1" aria-hidden="true"></button>'
    : '<button type="button" class="corner corner-next" data-action="next" tabindex="-1" aria-hidden="true"></button>';
  return `<article class="page ${side} ${p.cls || ''}" ${p.fit ? `style="--fit:${p.fit}"` : ''} aria-label="Page ${p.folio}">
    <header class="running-head">${head}</header>
    <div class="page-body">${p.body}</div>
    <footer class="page-foot"><span class="folio">${p.folio}</span></footer>
    ${corner}
  </article>`;
}

function pageMarkup(p, side) {
  return p ? resolve(frame(p, side, layout.mode)) : '';
}

function hydrate(root) {
  root.querySelectorAll('textarea[data-field]').forEach(t => { t.value = state.fields[t.dataset.field] || ''; });
  root.querySelectorAll('[data-mark]').forEach(w => w.classList.toggle('is-marked', Boolean(state.marks[w.dataset.mark])));
  if (!root.closest?.('.leaf') && !root.classList?.contains('leaf')) {
    root.querySelectorAll('.corner-prev').forEach(c => { c.hidden = at === 0; });
    root.querySelectorAll('.corner-next').forEach(c => { c.hidden = at === layout.spreads.length - 1; });
  }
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

function chrome() {
  const pair = layout.spreads[at];
  const chapter = spreadChapter(at);
  main.querySelectorAll('[data-tab]').forEach(t => {
    if (t.dataset.tab === chapter) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
  });
  const folios = pair.map(p => p.folio);
  const label = folios.length > 1 ? `Pages ${folios[0]}–${folios[1]}` : `Page ${folios[0]}`;
  main.querySelector('.bar-count').textContent = `${label} of ${layout.pageCount}`;
  main.querySelector('[data-action="prev"].nav-button').disabled = at === 0;
  main.querySelector('[data-action="next"].nav-button').disabled = at === layout.spreads.length - 1;
  main.querySelector('.live').textContent = `${label}. ${pair.map(p => p.section).filter((s, i, a) => a.indexOf(s) === i).join(', ')}.`;
  hydrate(main.querySelector('.book'));
  const anchors = pair.flatMap(p => p.anchors || []);
  state.anchor = anchors[anchors.length - 1] || anchors[0] || state.anchor;
  save();
}

function bookView() {
  const { mode, pw, ph, fs } = layout;
  const tabs = [['manual', 'Keyword manual', 'manual'], ['drills', 'Drills', 'drills'], ['key', 'Answer key', 'key']]
    .map(([id, name, goto], i) => `<button type="button" class="tab" data-tab="${id}" data-goto="${goto}"><span class="tab-num">${roman[i]}</span><span class="tab-name">${name}</span></button>`).join('');
  return `<div class="book-view">
    <header class="book-bar">
      <button type="button" class="bar-cover" data-action="cover" aria-label="Close the book"><span class="monogram" aria-hidden="true">LU</span><span class="bar-brand">LSAT <b>U</b></span></button>
      <nav class="tabs" aria-label="Chapters">${tabs}</nav>
      <span class="bar-count"></span>
    </header>
    <div class="book-stage">
      <div class="book ${mode}" tabindex="-1" aria-label="Keyword Extraction book" style="--pw:${pw}px;--ph:${ph}px;--fs:${fs}px">
        ${sides().map(side => `<div class="slot ${side}"></div>`).join('')}
      </div>
    </div>
    <footer class="book-nav">
      <button type="button" class="outline nav-button" data-action="prev">Back</button>
      <p class="nav-hint" aria-hidden="true">Arrow keys or drag the page</p>
      <button type="button" class="primary nav-button" data-action="next">Next page</button>
    </footer>
    <p class="live sr-only" aria-live="polite"></p>
  </div>`;
}

function paint() {
  const pair = layout.spreads[at];
  if (layout.mode === 'spread') { setSlot('left', pair[0]); setSlot('right', pair[1]); }
  else setSlot('right', pair[0]);
  chrome();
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
      <p class="cover-contents">I Keyword manual · II Drills · III Answer key</p>
      <div class="cover-actions"><button type="button" class="primary" data-action="open">Open the book</button></div>
    </div>
  </section>`;
}

function render() {
  document.body.dataset.view = view;
  if (view === 'cover') {
    main.innerHTML = coverView();
    return;
  }
  build();
  const target = layout.folios[state.anchor];
  at = target ? target.spread : Math.min(at, layout.spreads.length - 1);
  main.innerHTML = bookView();
  paint();
}

/* ---------- Turning pages ---------- */

const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function faceMarkup(page, side) {
  const html = pageMarkup(page, side);
  return html || '<article class="page blank-page"></article>';
}

/* Builds the lifting leaf. dir 1 = forward, -1 = back. Returns a controller driven by progress 0..1. */
function beginTurn(dir, to) {
  if (turn || to < 0 || to >= layout.spreads.length || to === at) return null;
  const bookEl = main.querySelector('.book');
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
  hydrate(leaf);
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
        paint();
        focusAfterTurn();
      });
    },
    cancel() {
      animateTo(0, () => {
        finish();
        paint();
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

function goSpread(to) {
  if (!layout || turn) return;
  to = Math.max(0, Math.min(layout.spreads.length - 1, to));
  if (to === at) return;
  if (reduced()) { at = to; paint(); focusAfterTurn(); return; }
  const controller = beginTurn(to > at ? 1 : -1, to);
  controller?.complete();
}

function goAnchor(anchor) {
  const target = layout.folios[anchor];
  if (target) goSpread(target.spread);
}

/* Drag the page: the edge follows the pointer, release past halfway (or flick) to turn. */
let drag = null;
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
    let dir = dx < 0 ? 1 : -1;
    if (spread && drag.side === 'right' && dir < 0) { drag = null; return; }
    if (spread && drag.side === 'left' && dir > 0) { drag = null; return; }
    const controller = beginTurn(dir, at + dir);
    if (!controller) { drag = null; return; }
    drag.started = true;
    drag.dir = dir;
    // Capture on the book, which is never replaced mid-turn, so a release anywhere still lands.
    try { main.querySelector('.book').setPointerCapture(event.pointerId); } catch { /* capture is optional */ }
  }
  const bookRect = main.querySelector('.book').getBoundingClientRect();
  const pw = layout.pw;
  let p;
  if (layout.mode === 'spread') {
    const spine = bookRect.left + pw;
    const edge = drag.dir > 0 ? event.clientX - spine : spine - event.clientX;
    p = Math.acos(Math.max(-1, Math.min(1, edge / pw))) / Math.PI;
  } else {
    p = drag.dir > 0 ? -dx / pw : dx / pw;
  }
  turn?.set(p);
  event.preventDefault();
});
function endDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const wasDrag = drag.started;
  const flick = drag.dir && Math.sign(-drag.vx) === drag.dir && Math.abs(drag.vx) > 0.45;
  drag = null;
  if (!wasDrag || !turn) return;
  if (turn.progress > 0.5 || flick) turn.complete(); else turn.cancel();
  suppressClick = true;
  setTimeout(() => { suppressClick = false; }, 0);
}
let suppressClick = false;
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', event => {
  if (drag?.started && turn) turn.cancel();
  drag = null;
});

/* ---------- Events ---------- */

function openBook() {
  const board = main.querySelector('.cover-board');
  const go = () => {
    view = 'book';
    state.anchor = 'manual';
    at = 0;
    render();
    main.querySelector('.book')?.focus({ preventScroll: true });
  };
  if (reduced() || !board) { go(); return; }
  board.classList.add('is-opening');
  board.addEventListener('animationend', go, { once: true });
  setTimeout(() => { if (view === 'cover') go(); }, 900);
}

document.addEventListener('click', event => {
  if (suppressClick) { event.preventDefault(); return; }
  const control = event.target.closest('button');
  if (!control || control.disabled) return;
  if (control.classList.contains('word')) {
    const id = control.dataset.mark;
    state.marks[id] = !state.marks[id];
    if (!state.marks[id]) delete state.marks[id];
    control.classList.toggle('is-marked', Boolean(state.marks[id]));
    save();
    return;
  }
  if (control.dataset.goto) { goAnchor(control.dataset.goto); return; }
  switch (control.dataset.action) {
    case 'open': openBook(); break;
    case 'next': goSpread(at + 1); break;
    case 'prev': goSpread(at - 1); break;
    case 'reference': reference.showModal(); break;
    case 'cover':
      view = 'cover';
      render();
      main.querySelector('#cover-title')?.focus({ preventScroll: true });
      break;
  }
});

document.addEventListener('keydown', event => {
  if (view !== 'book' || reference.open) return;
  if (event.target.closest?.('textarea, input, select, [contenteditable]')) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const keys = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 };
  if (event.key in keys) { event.preventDefault(); goSpread(at + keys[event.key]); }
  else if (event.key === 'Home') { event.preventDefault(); goSpread(0); }
  else if (event.key === 'End') { event.preventDefault(); goSpread(layout.spreads.length - 1); }
});

main.addEventListener('input', event => {
  const id = event.target.dataset?.field;
  if (!id) return;
  if (event.target.value) state.fields[id] = event.target.value; else delete state.fields[id];
  save();
});

let resizeTimer;
addEventListener('resize', () => {
  if (view !== 'book') return;
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (turn) return;
    const focused = document.activeElement?.dataset?.field;
    render();
    if (focused) main.querySelector(`[data-field="${focused}"]`)?.focus({ preventScroll: true });
  }, 160);
});

if (document.fonts?.ready) document.fonts.ready.then(() => { if (view === 'book') render(); });
render();
