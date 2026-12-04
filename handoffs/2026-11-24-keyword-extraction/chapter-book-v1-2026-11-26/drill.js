'use strict';

const main = document.querySelector('#main');
const reference = document.querySelector('#reference');
const homeButton = document.querySelector('[data-action="home"]');
const practiceQuestion = 'How would you rewrite this choice in plain English?';
const TOTAL = 14;
let view = 'cover';
let number = 1;
let answerSide = false;
let responses = new Map();

const roman = ['i', 'ii', 'iii', 'iv'];

function escapeHtml(value) {
  const node = document.createElement('span');
  node.textContent = value ?? '';
  return node.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function button(label, action, kind = 'primary', disabled = false) {
  return `<button type="button" class="${kind}" data-action="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
}

function response(n = number) {
  if (!responses.has(n)) {
    responses.set(n, { letter: '', wroteRewrite: false, revealed: false, bankRevealed: false, draft: '' });
  }
  return responses.get(n);
}

function checkedCount() {
  return DRILL.items.slice(1).filter(item => responses.get(item.number)?.revealed).length;
}

function firstUnseen() {
  return DRILL.items.slice(1).find(item => !responses.get(item.number)?.revealed);
}

function opening(text, words = 9) {
  const parts = text.split(/\s+/);
  return parts.length > words ? `${parts.slice(0, words).join(' ')}…` : text;
}

/* Marks: underline whole phrases in running text (walkthrough, passages). */
function highlight(text, terms) {
  const symbols = /[.*+?^${}()|[\]\\]/g;
  const escapedTerms = terms.map(term => term.replace(symbols, '\\$&'));
  const pattern = new RegExp(`(${escapedTerms.join('|')})`, 'gi');
  return text.split(pattern).map((part, index) => index % 2 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part)).join('');
}

/* Numbered marks: each breakdown phrase gets a number; its words are marked in the original choice. */
function keyRanges(item, phrases) {
  const lower = item.prompt.toLowerCase();
  const ranges = [];
  const add = (fragment, n) => {
    const at = lower.indexOf(fragment.toLowerCase());
    if (at === -1 || !fragment.trim()) return false;
    ranges.push([at, at + fragment.length, n]);
    return true;
  };
  phrases.forEach(([phrase], index) => {
    phrase.split(/\s*…\s*/).forEach(fragment => {
      if (add(fragment, index + 1)) return;
      item.keywords.filter(word => fragment.toLowerCase().includes(word.toLowerCase())).forEach(word => add(word, index + 1));
    });
  });
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const clean = [];
  for (const range of ranges) {
    if (!clean.length || range[0] >= clean[clean.length - 1][1]) clean.push(range);
  }
  return clean;
}

function markedChoice(item, phrases) {
  const ranges = keyRanges(item, phrases);
  let cursor = 0;
  let html = '';
  const shown = new Set();
  let order = 0;
  for (const [start, end, n] of ranges) {
    html += escapeHtml(item.prompt.slice(cursor, start));
    const tag = shown.has(n) ? '' : `<sup class="key-number" aria-hidden="true">${n}</sup>`;
    shown.add(n);
    const tail = item.prompt.slice(end).match(/^[.,;:?!’']*/)[0];
    // Long phrases may wrap; only the last word stays on a line with its number and punctuation.
    const words = item.prompt.slice(start, end);
    const split = words.lastIndexOf(' ') + 1;
    const mark = text => `<mark class="key" data-key="${n}" style="--i:${order}">${escapeHtml(text)}</mark>`;
    html += `${split ? mark(words.slice(0, split)) : ''}<span class="key-group">${mark(words.slice(split))}${tag}${escapeHtml(tail)}</span>`;
    order++;
    cursor = end + tail.length;
  }
  return html + escapeHtml(item.prompt.slice(cursor));
}

function passageText(text, target) {
  return `<p class="passage-copy">${highlight(text, [target])}</p>`;
}

function passage(item) {
  const source = item.bank;
  const name = source ? 'Read the argument' : 'Read the teaching example';
  const text = source?.stimulus ?? item.example.stimulus;
  const target = source?.target ?? item.example.underline;
  return `<section class="passage" aria-labelledby="passage-title-${item.number}">
    <div class="section-head"><h2 id="passage-title-${item.number}">${name}</h2>${source ? `<span class="source-id">${source.qid}</span>` : ''}</div>
    ${passageText(text, target)}
    <p class="passage-key"><span class="swatch" aria-hidden="true"></span>The marked statement is the one the question asks about.</p>
  </section>`;
}

/* The keyword manual: the left-hand page of the open book on wide screens, a sheet on narrow ones. */
function manualPage() {
  const steps = reference.querySelector('.reference-steps').innerHTML;
  const trap = reference.querySelector('.manual-trap').innerHTML;
  return `<aside class="leaf manual-page" aria-labelledby="manual-title">
    <header class="running-head"><span class="running-title">Keyword Extraction</span></header>
    <div class="manual-body">
      <p class="chapter-mark">Keep this open</p>
      <h2 id="manual-title">Keyword manual</h2>
      <ol class="reference-steps">${steps}</ol>
      <p class="manual-trap">${trap}</p>
      <a class="manual-source" href="../Keyword%20%28analysis%29%20Manual.pdf" target="_blank" rel="noopener">Open the source PDF</a>
    </div>
  </aside>`;
}

function manualButton() {
  return `<button type="button" class="picker-trigger manual-trigger" data-action="reference" aria-label="Keyword manual"><span class="manual-word">Keyword manual</span><span class="manual-short" aria-hidden="true">Manual</span></button>`;
}

function pickerButton() {
  const label = view === 'item' && number > 1 ? `Practice ${number - 1} of ${TOTAL}` : 'Contents';
  return `<button type="button" class="picker-trigger" data-action="contents">
    <span class="picker-icon" aria-hidden="true"></span>${label}
  </button>`;
}

function contentsList() {
  const current = view === 'item' ? number : null;
  return DRILL.items.map(item => {
    const n = item.number;
    const done = n > 1 && responses.get(n)?.revealed;
    const label = n === 1 ? 'Start here' : `Practice ${n - 1}`;
    return `<button type="button" class="picker-item${n === 1 ? ' picker-start' : ''}" data-pick="${n}" aria-label="${n === 1 ? 'Start here, page iii' : label}${done ? ', answer viewed' : ''}" ${n === current ? 'aria-current="step"' : ''}>
      <span class="picker-number" aria-hidden="true">${n === 1 ? '' : n - 1}</span>
      <span class="picker-line" aria-hidden="true"><span class="picker-title">${n === 1 ? 'Start here' : escapeHtml(opening(item.prompt))}</span><span class="leader"></span></span>
      <span class="picker-mark" aria-hidden="true">${done ? '✓' : n === 1 ? roman[2] : (n - 1) * 2 - 1}</span>
    </button>`;
  }).join('') + `<button type="button" class="picker-item picker-recap" data-action="finish">
      <span class="picker-number" aria-hidden="true"></span>
      <span class="picker-line"><span class="picker-title">Practice recap</span><span class="leader" aria-hidden="true"></span></span>
      <span class="picker-mark" aria-hidden="true">${TOTAL * 2 + 1}</span>
    </button>`;
}

/* The opening spread: how the book works on the left, Contents on the right. */
function frontView() {
  const seen = checkedCount();
  const next = firstUnseen();
  const resume = seen && next ? button(`Continue with practice ${next.number - 1}`, `item-${next.number}`, 'primary') : '';
  return `<section class="front" aria-label="Opening pages">
    <div class="spread-pair">
      <article class="leaf front-leaf how-page" aria-labelledby="front-title">
        <header class="running-head"><span class="running-title">Keyword Extraction</span></header>
        <div class="page-body">
          <p class="chapter-mark">Before you begin</p>
          <h1 id="front-title" tabindex="-1">How this book works</h1>
          <ol class="how-steps">
            <li><span><strong>Read the answer choice.</strong> Each page gives you one LSAT answer choice.</span></li>
            <li><span><strong>Explain it in your own words.</strong> Write on paper or in the box. Use as many sentences as you need.</span></li>
            <li><span><strong>Turn the page.</strong> The back shows the answer, the words that carry the meaning and an example, so you can see what you kept and what you lost.</span></li>
          </ol>
          <p class="how-next">Begin with the example on the next page. Then work through the 14 practice choices in order, or pick one from the contents.</p>
          <div class="actions">${resume}${button('Start here', 'start', resume ? 'outline' : 'primary')}</div>
        </div>
        <footer class="page-foot"><span class="folio" aria-hidden="true">i</span></footer>
      </article>
      <article class="leaf front-leaf contents-page" aria-labelledby="contents-title">
        <header class="running-head"><span class="running-title">Keyword Extraction</span></header>
        <div class="page-body">
          <h2 id="contents-title" tabindex="-1">Contents</h2>
          <p class="picker-progress">${seen} of ${TOTAL} answers viewed</p>
          <div class="picker-grid" role="group" aria-label="Start here and practice choices">${contentsList()}</div>
        </div>
        <footer class="page-foot"><span class="folio" aria-hidden="true">ii</span></footer>
      </article>
    </div>
  </section>`;
}

function requirements(item) {
  return `<ol class="criteria">${item.requirements.map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ol>`;
}

function writeFirst(entry, answerAction) {
  return button('Show answer', answerAction);
}

/* Every screen after the cover is one page of the same book. */
function bookPage({ section, folio, body, kind = '', turn = '', prompt = '', contents = false, manual = false }) {
  return `<div class="spread ${kind}${manual ? ' book-open' : ''}">
    ${manual ? manualPage() : ''}
    <div class="leaf work-page">
      <header class="running-head">
        <span class="running-title">Keyword Extraction</span>
        ${contents ? `<span class="head-tools">${manual ? manualButton() : ''}${pickerButton()}</span>` : `<span class="running-section">${section}</span>`}
      </header>
      ${body}
      <footer class="page-foot">
        <span class="folio" aria-hidden="true">${folio}</span>
      </footer>
      ${turningLeaf(turn, prompt)}
    </div>
  </div>`;
}

function rewriteField(entry) {
  return `<div class="rewrite-area">
    <p class="paper-instruction">Explain what this choice says, in your own words. Use as many sentences as you need. Write on paper or type it below.</p>
    <label class="rewrite-label" for="rewrite-draft">Your rewrite</label>
    <textarea id="rewrite-draft" rows="5" placeholder="Start writing here">${'\n'}${escapeHtml(entry.draft)}</textarea>
  </div>`;
}

function place(item) {
  return item.number === 1 ? 'Start here' : `Practice ${item.number - 1} of ${TOTAL}`;
}

function numeral(item, reverse = false) {
  const label = item.number === 1 ? 'Start here' : 'Practice';
  const figure = item.number === 1 ? '' : item.number - 1;
  return `<p class="exercise-number${reverse ? ' reverse' : ''}${item.number === 1 ? ' start' : ''}" aria-hidden="true"><span>${label}</span>${figure}</p>`;
}

function worksheet(item, entry) {
  return `<section class="page-body practice-exercise" aria-labelledby="work-title">
    ${numeral(item)}
    <h1 id="work-title" tabindex="-1" aria-label="${place(item)}. ${practiceQuestion}">${practiceQuestion}</h1>
    <p class="answer-choice">${escapeHtml(item.prompt)}</p>
    ${rewriteField(entry)}
    <div class="actions page-actions">${writeFirst(entry, 'reveal')}</div>
  </section>`;
}

function studentQuestion(prompt) {
  const match = prompt.match(/^Which one of the following most accurately (?:describes|expresses) the role played in (.+?) by (.+)\?$/);
  if (match) return `Which one of the following best describes what ${match[2]} does in ${match[1]}?`;
  const alternative = prompt.match(/^(.+?) plays which one of the following roles in (.+)\?$/);
  if (!alternative) return prompt;
  const statement = alternative[1][0].toLowerCase() + alternative[1].slice(1);
  return `Which one of the following best describes what ${statement} does in ${alternative[2]}?`;
}

function officialQuestion(item, entry) {
  const bank = item.bank;
  const guiding = item.number === 1;
  const choices = Object.entries(bank.choices).map(([letter, text]) => {
    const selected = entry.letter === letter;
    const featured = bank.featured === letter;
    const correct = entry.bankRevealed && bank.credited === letter;
    const wrong = entry.bankRevealed && selected && !correct;
    const badge = [featured ? 'Choice you rewrote' : '', correct ? 'Correct answer' : '', wrong ? 'Your answer' : ''].filter(Boolean).join(' · ');
    const content = `<span class="letter">${letter}</span><span>${badge ? `<span class="badge">${badge}</span>` : ''}${escapeHtml(text)}</span>`;
    const markers = `${featured ? 'data-featured' : ''} ${correct ? 'data-correct' : ''} ${wrong ? 'data-wrong' : ''}`;
    if (guiding) return `<div class="choice" role="listitem" ${markers}>${content}</div>`;
    return `<button type="button" class="choice" role="radio" aria-checked="${selected}" tabindex="${selected || (!entry.letter && letter === 'A') ? 0 : -1}" data-letter="${letter}" ${markers} ${entry.bankRevealed ? 'disabled' : ''}>${content}</button>`;
  }).join('');
  let action = '';
  if (!entry.bankRevealed) {
    action = button('Show answer', 'reveal-bank', 'primary', !guiding && !entry.letter);
  }
  return `<section class="question" aria-labelledby="question-title">
    <h2 id="question-title" tabindex="-1">Which choice fits?</h2>
    <p class="question-wording">${escapeHtml(studentQuestion(bank.prompt))}</p>
    ${guiding && !entry.bankRevealed ? '<p class="helper">Decide which choice fits before you show the answer.</p>' : ''}
    <div class="choices" role="${guiding ? 'list' : 'radiogroup'}" aria-labelledby="question-title">${choices}</div>
    ${action ? `<div class="actions">${action}</div>` : ''}
  </section>`;
}

function bankResult(item, entry) {
  const bank = item.bank;
  const correct = bank?.credited === entry.letter;
  const title = `Correct answer ${bank.credited}`;
  const status = entry.letter ? `<p class="selection-status" ${correct ? '' : 'data-wrong'}>You chose ${entry.letter}.${correct ? ' Correct.' : ''}</p>` : '';
  return `<section class="feedback" aria-labelledby="bank-result-title">
    <h2 id="bank-result-title" tabindex="-1">${title}</h2>
    ${status}<div class="feedback-grid">
    <div><h3>Why ${bank.credited} fits</h3><p>${escapeHtml(bank.creditedWhy)}</p></div>
    <div><h3>${bank.featured === bank.credited ? 'How the choice matches the argument' : `Why ${bank.featured} doesn’t fit`}</h3><p>${escapeHtml(bank.featuredWhy)}</p></div>
    </div>
  </section>`;
}

function originalQuestion(item, entry) {
  return `<details class="original-question" ${entry.bankRevealed ? 'open' : ''}>
    <summary><span class="summary-title">Try the full LSAT question</span><span class="source-id">${item.bank.qid}</span></summary>
    ${item.repeat ? `<p class="note">This is the same LSAT question as in practice ${item.repeat - 1}, with a different answer choice.</p>` : ''}
    ${passage(item)}
    ${officialQuestion(item, entry)}
    ${entry.bankRevealed ? bankResult(item, entry) : ''}
  </details>`;
}

function keyMarks(item) {
  let order = 0;
  const symbols = /[.*+?^${}()|[\]\\]/g;
  const words = [...item.keywords].sort((a, b) => b.length - a.length).map(w => w.replace(symbols, '\\$&'));
  const pattern = new RegExp(`(${words.join('|')})`, 'gi');
  return item.prompt.split(pattern).map((part, i) => i % 2 ? `<mark class="key" style="--i:${order++}">${escapeHtml(part)}</mark>` : escapeHtml(part)).join('');
}

function comparison(item, entry, level = 'h2') {
  const key = ANSWER_KEY[item.number - 1];
  return `<div class="comparison">
    <div class="original"><${level}>Original choice</${level}><p>${keyMarks(item)}</p></div>
    <div class="rewrites${entry.draft.trim() ? ' has-draft' : ''}">
      ${entry.draft.trim() ? `<div class="draft-comparison"><${level}>Your rewrite</${level}><p>${escapeHtml(entry.draft)}</p></div>` : ''}
      <div class="sample"><${level}>Answer</${level}><p>${escapeHtml(key.answer)}</p></div>
    </div>
  </div>
  <p class="comparison-note">Compare meanings. Your wording can differ if the same ideas are still there.</p>`;
}

function underlined(text, target) {
  const at = target ? text.indexOf(target) : -1;
  if (at === -1) return escapeHtml(text);
  return `${escapeHtml(text.slice(0, at))}<u>${escapeHtml(target)}</u>${escapeHtml(text.slice(at + target.length))}`;
}

function explanation(item) {
  const key = ANSWER_KEY[item.number - 1];
  const lesson = BREAKDOWNS[item.number - 1];
  const paragraphs = key.steps.map(step => `<p>${escapeHtml(step)}</p>`);
  const boxes = key.terms.map(term => `<p class="term-box"><strong>${escapeHtml(term.word)}</strong>: ${escapeHtml(term.note)}</p>`).join('');
  // As in the PDF, the word boxes follow the opening paragraphs (two for the first choice, one otherwise).
  if (boxes) paragraphs.splice(Math.min(item.number === 1 ? 2 : 1, paragraphs.length), 0, boxes);
  return `<div class="answer-explanation">
    <section class="reasoning" aria-label="Explanation">${paragraphs.join('')}</section>
    <section class="must-be-true"><h2>What must be true for this answer to be right</h2>
      <ul>${key.requirements.map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
    </section>
    <section class="example" aria-label="Example">
      <p class="example-lead">${escapeHtml(key.lead)}</p>
      <blockquote>${key.example.map(line => `<p>${underlined(line, key.underline)}</p>`).join('')}</blockquote>
      ${key.analysis.map(line => `<p>${escapeHtml(line)}</p>`).join('')}
    </section>
    ${lesson.contrast ? `<p class="reference-contrast">${escapeHtml(lesson.contrast)}</p>` : ''}
  </div>`;
}

function feedback(item, entry) {
  const next = item.number === 1 ? 'Start practice' : item.number === 15 ? 'Finish practice' : 'Next choice';
  return `<section class="page-body practice-answer" id="feedback" aria-labelledby="feedback-title">
    ${numeral(item, true)}
    <h1 id="feedback-title" tabindex="-1">Compare your rewrite</h1>
    ${comparison(item, entry)}
    ${explanation(item)}
    ${item.bank ? originalQuestion(item, entry) : ''}
    <div class="actions page-actions">
      ${button('Back to question', 'question-side', 'outline')}
      ${button(next, 'next')}
    </div>
  </section>`;
}

function historical() {
  const bank = DRILL.historical;
  const choices = Object.entries(bank.choices).map(([letter, text]) =>
    `<div class="historical-choice" ${letter === bank.credited ? 'data-correct' : ''} ${letter === bank.featured ? 'data-featured' : ''}>
      <span class="letter">${letter}</span><span>${letter === bank.credited ? '<span class="badge">Correct answer</span>' : ''}${escapeHtml(text)}</span>
    </div>`
  ).join('');
  return `<details id="historical" class="original-question"><summary><span class="summary-title">Review the LSAT question related to Practice 13 (reveals Practice 14’s answer)</span></summary>
    <p class="note">In Practice 13, you rewrote a choice that describes the main conclusion. Choice C below describes a claim that supports the main conclusion. This is the same LSAT question you can try in Practice 14.</p>
    <p class="source-id">${bank.qid}</p>
    ${passageText(bank.stimulus, bank.target)}
    <p class="question-wording">${escapeHtml(studentQuestion(bank.prompt))}</p>
    <div class="choices">${choices}</div>
    <p><strong>Correct answer ${bank.credited}.</strong> ${escapeHtml(bank.creditedWhy)}</p>
    <p><strong>Why choice ${bank.featured} doesn’t fit.</strong> ${escapeHtml(bank.featuredWhy)}</p>
  </details>`;
}

function recapList() {
  return `<ol class="recap-list">${DRILL.items.slice(1).map(item => {
    const done = responses.get(item.number)?.revealed;
    return `<li ${done ? 'data-done' : ''}><span class="recap-number">${item.number - 1}</span><span class="recap-choice">${escapeHtml(opening(item.prompt, 12))}</span><span class="recap-state">${done ? 'Sample viewed' : 'Not yet'}</span></li>`;
  }).join('')}</ol>`;
}

function turningLeaf(direction, prompt) {
  if (!direction || matchMedia('(prefers-reduced-motion: reduce)').matches) return '';
  return `<div class="page-turn" data-direction="${direction}" aria-hidden="true">
    <div class="turn-sheet">${prompt ? `<div class="turn-print"><span>${practiceQuestion}</span><p>${escapeHtml(prompt)}</p></div>` : ''}</div>
  </div>`;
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
      ${button('Open the book', 'open', 'primary')}
    </div>
  </section>`;
}

function render(turn) {
  document.body.dataset.view = view;
  if (view === 'cover') homeButton?.setAttribute('aria-current', 'page');
  else homeButton?.removeAttribute('aria-current');
  if (view === 'cover') {
    main.innerHTML = coverView();
    return;
  }
  if (view === 'front') {
    main.innerHTML = frontView();
    return;
  }
  if (view === 'finish') {
    const count = checkedCount();
    const remaining = firstUnseen();
    const body = `<section class="page-body finish-content" aria-labelledby="finish-title">
      <p class="chapter-mark">End of practice</p>
      <h1 id="finish-title" tabindex="-1">${count === TOTAL ? 'Practice complete' : 'Practice recap'}</h1>
      <h2 class="finish-count"><span class="count-figure">${count}</span> of ${TOTAL} answers viewed</h2>
      <p>${remaining ? 'Continue with the first sample you haven’t seen, or choose a practice prompt to review.' : 'Choose a practice prompt to compare your rewrite with the sample again.'}</p>
      <div class="actions">${remaining ? button(`Go to practice ${remaining.number - 1}`, `item-${remaining.number}`) : button('Review practice 1', 'item-2')}
        ${pickerButton()}</div>
      ${recapList()}
      ${responses.get(15)?.revealed ? historical() : ''}
      <div class="start-over">${button('Start over', 'reset', 'text-button')}<span>Clears your rewrites and progress.</span></div>
    </section>`;
    main.innerHTML = bookPage({ section: 'Recap', folio: TOTAL * 2 + 1, body, kind: 'finish-spread' });
    return;
  }
  const item = DRILL.items[number - 1];
  const entry = response();
  const practice = number - 1;
  const body = answerSide ? feedback(item, entry) : worksheet(item, entry);
  main.innerHTML = bookPage({
    contents: true,
    section: '',
    folio: number === 1 ? roman[answerSide ? 3 : 2] : practice * 2 - (answerSide ? 0 : 1),
    body,
    kind: `practice-spread ${answerSide ? 'is-answer' : 'is-question'}`,
    manual: true,
    turn,
    prompt: answerSide && turn === 'forward' ? item.prompt : ''
  });
}

function paintAndFocus(selector, top = false, turn) {
  render(turn);
  if (top) window.scrollTo(0, 0);
  const heading = main.querySelector(selector);
  heading?.focus({ preventScroll: true });
  if (!top) heading?.closest('section')?.scrollIntoView({ block: 'start' });
}

function goTo(itemNumber, turn) {
  number = itemNumber;
  answerSide = false;
  view = 'item';
  paintAndFocus('h1', true, turn);
}

function choose(letter) {
  const entry = response();
  if (entry.bankRevealed || number === 1) return;
  entry.letter = letter;
  main.querySelectorAll('[data-letter]').forEach(choice => {
    const selected = choice.dataset.letter === letter;
    choice.setAttribute('aria-checked', String(selected));
    choice.tabIndex = selected ? 0 : -1;
  });
  main.querySelector('[data-action="reveal-bank"]').disabled = false;
}

document.addEventListener('click', event => {
  const control = event.target.closest('button');
  if (!control || control.disabled) return;
  const { action, pick, letter } = control.dataset;
  if (pick) {
    goTo(Number(pick));
    return;
  }
  if (letter) choose(letter);
  if (!action) return;
  if (action.startsWith('item-')) {
    goTo(Number(action.slice(5)));
    return;
  }
  switch (action) {
    case 'open':
      view = 'front';
      paintAndFocus('#front-title', true);
      break;
    case 'contents':
      view = 'front';
      render();
      document.querySelector('#contents-title').focus({ preventScroll: true });
      document.querySelector('.contents-page').scrollIntoView({ block: 'start' });
      break;
    case 'reference':
      reference.showModal();
      break;
    case 'home':
      view = 'cover';
      paintAndFocus('#cover-title', true);
      break;
    case 'start':
      goTo(1);
      break;
    case 'reveal': {
      const entry = response();
      entry.wroteRewrite = true;
      entry.revealed = true;
      answerSide = true;
      paintAndFocus('#feedback-title', true, 'forward');
      break;
    }
    case 'question-side':
      answerSide = false;
      paintAndFocus('#work-title', true, 'back');
      break;
    case 'reveal-bank': {
      const entry = response();
      if (number !== 1 && !entry.letter) return;
      entry.bankRevealed = true;
      paintAndFocus('#bank-result-title');
      break;
    }
    case 'next':
      if (number < 15) {
        goTo(number + 1, 'forward');
        break;
      }
      view = 'finish';
      paintAndFocus('h1', true);
      break;
    case 'finish':
      view = 'finish';
      paintAndFocus('h1', true);
      break;
    case 'reset':
      if (!window.confirm('Start over and clear your rewrites and progress?')) break;
      responses = new Map();
      number = 1;
      view = 'cover';
      paintAndFocus('#cover-title', true);
      break;
  }
});

function saveDraft(event) {
  if (event.target.id === 'rewrite-draft') response().draft = event.target.value;
}

main.addEventListener('input', saveDraft);
main.addEventListener('compositionend', saveDraft);

main.addEventListener('keydown', event => {
  const order = ['A', 'B', 'C', 'D', 'E'];
  const current = order.indexOf(event.target.dataset.letter);
  if (current === -1 || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const increment = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1;
  const letter = order[(current + order.length + increment) % order.length];
  choose(letter);
  main.querySelector(`[data-letter="${letter}"]`).focus();
});

render();
