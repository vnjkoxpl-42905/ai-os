'use strict';

const main = document.querySelector('#main');
const reference = document.querySelector('#reference');
const picker = document.querySelector('#item-picker');
const homeButton = document.querySelector('[data-action="home"]');
let pickerOpener;
const practiceQuestion = 'How would you rewrite this choice in plain English?';
const cover = main.innerHTML;
let view = 'cover';
let number = 1;
let guideStep = 0;
let answerSide = false;
let responses = new Map();

const guideTerms = [
  ['Illustrate', 'Give a particular example. Look for a case that shows the rule in action.'],
  ['General principle', 'A rule that applies across cases. Look for a rule broad enough to include the example.'],
  ['Presupposes', 'Requires. Ask whether the argument’s reasoning needs that rule to hold.']
];

function escapeHtml(value) {
  const node = document.createElement('span');
  node.textContent = value ?? '';
  return node.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function button(label, action, kind = 'primary', disabled = false) {
  return `<button type="button" class="${kind}" data-action="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
}

function response() {
  if (!responses.has(number)) {
    responses.set(number, { letter: '', wroteRewrite: false, revealed: false, bankRevealed: false, draft: '' });
  }
  return responses.get(number);
}

function checkedCount() {
  return DRILL.items.slice(1).filter(item => responses.get(item.number)?.revealed).length;
}

function highlight(text, terms) {
  const symbols = /[.*+?^${}()|[\]\\]/g;
  const escapedTerms = terms.map(term => term.replace(symbols, '\\$&'));
  const pattern = new RegExp(`(${escapedTerms.join('|')})`, 'gi');
  return text.split(pattern).map((part, index) => index % 2 ? `<mark>${escapeHtml(part)}</mark>` : escapeHtml(part)).join('');
}

function passageText(text, target) {
  return `<p class="passage-copy">${highlight(text, [target])}</p>
    <p class="target-label"><span><strong>Marked statement</strong><br>${escapeHtml(target)}</span></p>`;
}

function passage(item) {
  const source = item.bank;
  const name = source ? 'Read the argument' : 'Read the teaching example';
  const text = source?.stimulus ?? item.example.stimulus;
  const target = source?.target ?? item.example.underline;
  return `<section class="panel passage" aria-labelledby="passage-title">
    <div class="panel-title"><h2 id="passage-title">${name}</h2>${source ? `<span class="source-id">${source.qid}</span>` : ''}</div>
    ${passageText(text, target)}
  </section>`;
}

function pickerButton() {
  const label = view === 'item' && number > 1 ? `Practice ${number - 1} of 14` : 'Browse practice';
  return `<button type="button" class="picker-trigger" data-action="picker" aria-haspopup="dialog" aria-controls="item-picker">
    ${label}<span class="picker-icon" aria-hidden="true"></span>
  </button>`;
}

function openPicker(opener) {
  pickerOpener = opener;
  const current = view === 'item' ? number : null;
  const grid = picker.querySelector('.picker-grid');
  picker.querySelector('.picker-progress').textContent = `${checkedCount()} of 14 sample rewrites viewed`;
  grid.innerHTML = DRILL.items.map(item => {
    const n = item.number;
    const done = n > 1 && responses.get(n)?.revealed;
    const label = n === 1 ? 'Walkthrough' : `Practice ${n - 1}`;
    return `<button type="button" class="picker-item" data-pick="${n}" aria-label="${label}${done ? ', sample viewed' : ''}" ${n === current ? 'aria-current="step"' : ''}>
      ${n === 1 ? '<span aria-hidden="true">Walkthrough</span>' : `<span class="picker-number" aria-hidden="true">${n - 1}</span>`}
      ${done ? '<span class="picker-check" aria-hidden="true">✓</span>' : ''}
    </button>`;
  }).join('');
  picker.showModal();
  grid.querySelector(`[data-pick="${current ?? 1}"]`).focus();
}

function dismissPicker(event) {
  event.preventDefault();
  picker.close();
  if (pickerOpener?.isConnected) pickerOpener.focus();
  pickerOpener = undefined;
}

picker.addEventListener('cancel', dismissPicker);
picker.addEventListener('submit', dismissPicker);

function requirements(item) {
  return `<ul class="criteria">${item.requirements.map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul>`;
}

function writeFirst(entry, answerAction) {
  return entry.wroteRewrite
    ? button('Show answer', answerAction)
    : button('I’ve written my rewrite', 'confirm-rewrite');
}

function guide(item, entry) {
  const stages = ['Read', 'Keywords', 'Compare', 'Test'];
  const track = stages.map((label, i) => `<li ${i === guideStep ? 'aria-current="step"' : ''}>${label}</li>`).join('');
  const title = ['Read choice E', 'Find the keywords', 'Compare your rewrite', 'Test the choice'][guideStep];
  let content = '<p>Each choice describes what a statement does in an argument. Which words in choice E tell you what the statement does?</p>';
  if (guideStep === 1) {
    content = `<dl class="guide-terms">${guideTerms.map(([term, meaning]) => `<div><dt>${term}</dt><dd>${meaning}</dd></div>`).join('')}</dl>
      ${rewriteField(entry, true)}`;
  }
  if (guideStep === 2) {
    content = comparison(item, entry, 'h3') + explanation(item, 'h3');
  }
  if (guideStep === 3) {
    content = `<p>Read the argument below. Does the marked statement do what choice E says it does? Here’s what you would need to find.</p>${requirements(item)}`;
  }
  const next = [
    () => button('Show the keywords', 'guide-next'),
    () => writeFirst(entry, 'guide-next'),
    () => button('Test the choice', 'guide-next')
  ][guideStep];
  return `<section class="panel working" aria-labelledby="work-title">
    <ol class="guide-progress" aria-label="Walkthrough steps">${track}</ol>
    <h2 id="work-title" tabindex="-1">${title}</h2>
    ${guideStep === 2 ? '' : `<p class="prompt">${guideStep ? highlight(item.prompt, item.keywords) : escapeHtml(item.prompt)}</p>`}
    <div class="guide-step">${content}</div>
    <div class="actions">${next ? next() : ''}
      ${guideStep ? button('Back a step', 'guide-back', 'outline') : ''}</div>
  </section>`;
}

function rewriteField(entry, guiding = false) {
  return `<div class="rewrite-area">
    <p class="paper-instruction">Write one plain-English sentence on paper or type it below.${guiding ? ' Use the keywords to keep the meaning.' : ''}</p>
    <div class="rewrite-label"><label for="rewrite-draft">Your rewrite</label><span>Optional</span></div>
    <textarea id="rewrite-draft" rows="2">${'\n'}${escapeHtml(entry.draft)}</textarea>
  </div>`;
}

function worksheet(item, entry) {
  return `<section class="book-page practice-exercise" aria-labelledby="work-title">
    <div class="front-reading">
      <h1 id="work-title" tabindex="-1" aria-label="Practice ${item.number - 1} of 14. ${practiceQuestion}">${practiceQuestion}</h1>
      <p class="answer-choice">${escapeHtml(item.prompt)}</p>
    </div>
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
  return `<section class="panel question" aria-labelledby="question-title">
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
  return `<section class="panel feedback" aria-labelledby="bank-result-title">
    <h2 id="bank-result-title" tabindex="-1">${title}</h2>
    ${status}<div class="feedback-grid">
    <div><h3>Why ${bank.credited} fits</h3><p>${escapeHtml(bank.creditedWhy)}</p></div>
    <div><h3>${bank.featured === bank.credited ? 'How the choice matches the argument' : `Why ${bank.featured} doesn’t fit`}</h3><p>${escapeHtml(bank.featuredWhy)}</p></div>
    </div>
    ${item.number === 1 ? `<div class="actions walkthrough-finish">${button('Start practice', 'next')}</div>` : ''}
  </section>`;
}

function originalQuestion(item, entry) {
  return `<details class="original-question" ${entry.bankRevealed ? 'open' : ''}>
    <summary>Try the full LSAT question</summary>
    ${item.repeat ? `<p class="note">This is the same LSAT question as in practice ${item.repeat - 1}, with a different answer choice.</p>` : ''}
    ${passage(item)}
    ${officialQuestion(item, entry)}
    ${entry.bankRevealed ? bankResult(item, entry) : ''}
  </details>`;
}

function comparison(item, entry, level = 'h2') {
  return `<div class="comparison">
    <div><${level}>Original choice</${level}><p>${escapeHtml(item.prompt)}</p></div>
    <div><${level}>Sample rewrite</${level}><p>${escapeHtml(item.translation)}</p></div>
  </div>
  ${entry.draft.trim() ? `<div class="draft-comparison"><${level}>Your rewrite</${level}><p>${escapeHtml(entry.draft)}</p></div>` : ''}
  <p class="comparison-note">Compare meanings. Your wording can differ if the same ideas are still there.</p>`;
}

function explanation(item, level = 'h2') {
  const lesson = BREAKDOWNS[item.number - 1];
  const phrases = lesson.phrases.map(([phrase, meaning]) =>
    `<div><dt>${escapeHtml(phrase)}</dt><dd>${escapeHtml(meaning)}</dd></div>`
  ).join('');
  return `<div class="answer-explanation">
    <section><${level}>Break down the choice</${level}><dl class="phrase-list">${phrases}</dl></section>
    <section><${level}>What to look for</${level}>${requirements(item)}</section>
    <section class="worked-example"><${level}>Worked example</${level}>
      <blockquote>${escapeHtml(lesson.example)}</blockquote>
      <p>${escapeHtml(lesson.reasoning)}</p>
    </section>
    ${lesson.contrast ? `<p class="reference-contrast">${escapeHtml(lesson.contrast)}</p>` : ''}
  </div>`;
}

function feedback(item, entry) {
  const next = item.number === 15 ? 'Finish practice' : 'Next choice';
  return `<section class="book-page practice-answer" id="feedback" aria-labelledby="feedback-title">
    <h1 id="feedback-title" tabindex="-1">Compare your rewrite</h1>
    ${comparison(item, entry)}
    ${explanation(item)}
    <div class="actions page-actions">
      ${button('Back to question', 'question-side', 'outline')}
      ${button(next, 'next')}
    </div>
    ${item.bank ? originalQuestion(item, entry) : ''}
  </section>`;
}

function historical() {
  const bank = DRILL.historical;
  const choices = Object.entries(bank.choices).map(([letter, text]) =>
    `<div class="historical-choice" ${letter === bank.credited ? 'data-correct' : ''} ${letter === bank.featured ? 'data-featured' : ''}>
      <span class="letter">${letter}</span><span>${letter === bank.credited ? '<span class="badge">Correct answer</span>' : ''}${escapeHtml(text)}</span>
    </div>`
  ).join('');
  return `<details id="historical"><summary>Review the LSAT question related to Practice 13 (reveals Practice 14’s answer)</summary>
    <p class="note">In Practice 13, you rewrote choice C below: a claim that has its own support and supports the main conclusion. This is the same LSAT question you can try in Practice 14.</p>
    <p class="source-id">${bank.qid}</p>
    ${passageText(bank.stimulus, bank.target)}
    <p class="question-wording">${escapeHtml(studentQuestion(bank.prompt))}</p>
    <div class="choices">${choices}</div>
    <p><strong>Correct answer ${bank.credited}.</strong> ${escapeHtml(bank.creditedWhy)}</p>
    <p><strong>Why choice ${bank.featured} doesn’t fit.</strong> ${escapeHtml(bank.featuredWhy)}</p>
  </details>`;
}

function turningLeaf(direction, prompt) {
  if (!direction || matchMedia('(prefers-reduced-motion: reduce)').matches) return '';
  return `<div class="page-turn" data-direction="${direction}" aria-hidden="true">
    <div class="turn-sheet">${prompt ? `<div class="turn-print"><span>${practiceQuestion}</span><p>${escapeHtml(prompt)}</p></div>` : ''}</div>
  </div>`;
}

function render(turn) {
  if (view === 'cover') homeButton.setAttribute('aria-current', 'page');
  else homeButton.removeAttribute('aria-current');
  if (view === 'cover') {
    main.innerHTML = cover;
    return;
  }
  if (view === 'finish') {
    const count = checkedCount();
    const remaining = DRILL.items.slice(1).find(item => !responses.get(item.number)?.revealed);
    main.innerHTML = `<div class="workspace finished">
      <header class="page-head"><div><p class="kicker">Keyword Extraction</p><h1 tabindex="-1">${count === 14 ? 'Practice complete' : 'Practice recap'}</h1></div></header>
      <section class="panel finish-content">
        <h2>${count} of 14 sample rewrites viewed</h2>
        <p>${remaining ? 'Continue with the first sample you haven’t seen, or choose a practice prompt to review.' : 'Choose a practice prompt to compare your rewrite with the sample again.'}</p>
        <div class="actions">${remaining ? button(`Go to practice ${remaining.number - 1}`, `item-${remaining.number}`) : button('Review practice 1', 'item-2')}
        ${button('Start over', 'reset', 'outline')}</div>
        ${pickerButton()}
        ${responses.get(15)?.revealed ? historical() : ''}
      </section>
    </div>`;
    return;
  }
  const item = DRILL.items[number - 1];
  const entry = response();
  const guiding = number === 1;
  main.innerHTML = `<div class="workspace ${guiding ? '' : 'practice-workspace'}" data-item="${number}">
    ${guiding ? `<header class="page-head">
      <div><p class="kicker">Keyword Extraction</p>
        <h1 tabindex="-1">Guided walkthrough</h1></div>
      ${pickerButton()}
    </header>
    ` : `<header class="practice-head">
      <span>Keyword practice</span>
      ${pickerButton()}
    </header>`}
    <div class="stage${guiding ? '' : ' book-binding'}">
      ${guiding ? guide(item, entry) : answerSide ? feedback(item, entry) : worksheet(item, entry)}
      ${guiding ? '' : turningLeaf(turn, answerSide && turn === 'forward' ? item.prompt : '')}
      ${guiding && guideStep >= 3 ? passage(item) + officialQuestion(item, entry) : ''}
      ${guiding && guideStep >= 3 && entry.bankRevealed ? bankResult(item, entry) : ''}
    </div>
    <div class="workspace-footer">
      <div>${button('Practice recap', 'finish', 'text-button')}${button('Start over', 'reset', 'text-button')}</div>
    </div>
  </div>`;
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
    pickerOpener = undefined;
    picker.close();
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
    case 'picker':
      openPicker(control);
      break;
    case 'reference':
      reference.showModal();
      break;
    case 'home':
      view = 'cover';
      paintAndFocus('#cover-title', true);
      break;
    case 'start':
      guideStep = 0;
      goTo(1);
      break;
    case 'guide-next':
      guideStep++;
      paintAndFocus('#work-title');
      break;
    case 'confirm-rewrite':
      response().wroteRewrite = true;
      control.outerHTML = writeFirst(response(), number === 1 ? 'guide-next' : 'reveal');
      main.querySelector(number === 1 ? '[data-action="guide-next"]' : '[data-action="reveal"]').focus();
      break;
    case 'guide-back':
      guideStep--;
      paintAndFocus('#work-title');
      break;
    case 'reveal': {
      const entry = response();
      if (!entry.wroteRewrite) return;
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
        goTo(number + 1, number > 1 ? 'forward' : undefined);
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
      guideStep = 0;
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
  const order = ['A','B','C','D','E'];
  const current = order.indexOf(event.target.dataset.letter);
  if (current === -1 || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  const increment = ['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 1;
  const letter = order[(current + order.length + increment) % order.length];
  choose(letter);
  main.querySelector(`[data-letter="${letter}"]`).focus();
});
