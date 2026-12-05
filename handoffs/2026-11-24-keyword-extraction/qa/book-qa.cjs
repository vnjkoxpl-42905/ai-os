// QA for the three-chapter Keyword Extraction book.
// Run: node handoffs/2026-11-24-keyword-extraction/qa/book-qa.cjs   (server on 127.0.0.1:8137)
// Pass --regressions to run the focused review checks without screenshots.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('C:/Users/Joshu/dev/agent-browser/node_modules/playwright');

const URL = 'http://127.0.0.1:8137/chapter-book-v3-2026-12-05/';
const SHOTS = path.join(__dirname, 'shots');
const PDF_STEMS = [
  "It is used to illustrate the general principle that the argument presupposes",
  "It is an illustration of a premise that is used to support the argument's conclusion",
  "It is used to counter a consideration that might be taken to undermine the argument's conclusion",
  "It makes an observation that, according to the argument, is insufficient to justify the claim that the argument concludes is false",
  "It describes a phenomenon for which the argument's conclusion is offered as an explanation",
  "It is a general principle whose validity the argument questions",
  "It denies a claim that the argument takes to be assumed in the reasoning it rejects",
  "It is a claim for which no justification is provided but that is required to establish the argument's main conclusion",
  "It is a claim for which justification is provided and that, if true, establishes the truth of the argument's main conclusion",
  "It is what the author's argument purports to explain",
  "It is a hypothesis that the argument attempts to undermine by calling into question the sufficiency of the evidence",
  "It is the conclusion of the argument as a whole but is not the only explicitly stated conclusion of the argument",
  "It is a statement that the argument is intended to support but is not the conclusion of the argument as a whole",
  "It is a statement for which some evidence is provided and that itself is offered as support for the conclusion of the argument as a whole",
  "It is the conclusion of the argument as a whole and is supported by another statement for which support is offered"
];
const SIZES = [[1440, 900], [1536, 674], [1366, 768], [1440, 620], [1280, 720], [1280, 600], [1024, 768], [768, 1024], [390, 844], [320, 568]];
const only = process.argv[2];
const onlyRegressions = only === '--regressions';
const cdp = process.env.BOOK_QA_CDP_URL;

let failures = 0;
const check = async (label, fn) => {
  try { await fn(); console.log('  ok  ', label); }
  catch (e) { failures++; console.log('  FAIL', label, '-', e.message.split('\n')[0]); }
};

async function reviewRegressions(browser) {
  const longAnswer = Array.from({ length: 30 }, (_, i) => `Line ${i + 1} of a student translation.`).join('\n');
  const withBook = async (width, height, run) => {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    try {
      const page = await ctx.newPage();
      page.setDefaultTimeout(5000);
      await page.goto(URL);
      await page.evaluate(() => document.fonts.ready);
      await page.getByRole('button', { name: 'Open the book', exact: true }).click();
      await run(page);
    } finally {
      await ctx.close();
    }
  };
  const skipTour = page => page.getByRole('button', { name: 'Skip the tour' }).click();
  const go = async (page, anchor) => {
    await page.getByRole('button', { name: 'Contents', exact: true }).click();
    await page.locator(`#contents [data-goto="${anchor}"]`).click();
  };
  const folios = page => page.locator('.slot .folio').allTextContents();
  const readable = body => body.evaluate(el =>
    el.scrollHeight <= el.clientHeight + 1 || getComputedStyle(el).overflowY === 'auto');
  const typeNewLineAtBottom = async (page, area) => {
    const height = await area.evaluate(el => {
      el.focus({ preventScroll: true });
      el.setSelectionRange(el.value.length, el.value.length);
      const body = el.closest('.page-body');
      body.scrollTop += el.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom;
      return el.clientHeight;
    });
    await page.keyboard.press('Enter');
    assert.ok(await area.evaluate((el, oldHeight) => {
      const body = el.closest('.page-body');
      return el.clientHeight > oldHeight && el.getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom + 1;
    }, height), 'the new line was clipped below the writing area');
  };
  const backToUnattempted = async page => {
    await go(page, 'drill-3');
    await page.locator('.book-nav [data-action="prev"]').click();
    assert.ok(await page.locator('.slot .drill[data-stem="2"] .stem').count(), 'Back missed Drill 2');
    assert.equal(await page.locator('.slot .key-page').count(), 0, 'Back revealed an unattempted answer');
  };

  console.log('\nreview regressions');
  await check('desktop Back skips an unattempted key and a long written answer can scroll to the whole key', () =>
    withBook(1280, 600, async page => {
      await skipTour(page);
      await backToUnattempted(page);
      const keywords = page.locator('.slot textarea[data-field="2-keys"]');
      await keywords.fill(longAnswer);
      const fieldTop = await keywords.evaluate(el => {
        el.setSelectionRange(el.value.length, el.value.length);
        el.scrollTop = el.scrollHeight;
        return el.scrollTop;
      });
      assert.ok(fieldTop > 0, 'the keyword fixture did not cap');
      await page.keyboard.insertText('x');
      assert.ok(await keywords.evaluate(el => el.scrollTop > 0), 'typing reset the capped Keywords field');
      const area = page.locator('.slot textarea[data-field="2-means"]');
      await area.fill(longAnswer + '\n' + 'x'.repeat(260));
      await typeNewLineAtBottom(page, area);
      await page.locator('.book-nav [data-action="next"]').click();
      const body = page.locator('.slot .key-page .page-body:has(.cmp-key)');
      const before = await folios(page);
      assert.ok(await body.evaluate(el => el.scrollHeight > el.clientHeight), 'fixture did not overflow');
      assert.ok(await body.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'an unbroken response was clipped horizontally');
      await body.focus();
      await page.keyboard.press('End');
      await page.waitForFunction(() => {
        const body = document.activeElement;
        if (!body?.matches('.key-page .page-body')) return false;
        const lastKey = [...body.querySelectorAll('.cmp-key')].at(-1)?.getBoundingClientRect();
        const bounds = body.getBoundingClientRect();
        return body.scrollTop > 0 && lastKey && lastKey.top >= bounds.top && lastKey.bottom <= bounds.bottom + 1;
      });
      assert.deepEqual(await folios(page), before, 'End left the Check page');
    }));

  await check('phone Back skips the key and writing position survives Contents, another keystroke and reopen', () =>
    withBook(390, 844, async page => {
      await skipTour(page);
      await backToUnattempted(page);
      const area = page.locator('.slot textarea[data-field="2-means"]');
      const body = page.locator('.slot .phone-drill-page .page-body');
      await area.fill(longAnswer);
      await area.evaluate(el => {
        el.focus({ preventScroll: true });
        el.setSelectionRange(el.value.length, el.value.length);
      });
      const bottom = await body.evaluate(el => {
        el.scrollTop = el.scrollHeight;
        return el.scrollTop;
      });
      const scroll = () => body.evaluate(el => el.scrollTop);
      const near = (actual, expected, reason) => assert.ok(Math.abs(actual - expected) <= 3, reason);
      assert.ok(bottom > 100, 'fixture did not make a long page');
      await page.keyboard.insertText('x');
      assert.equal(await area.inputValue(), longAnswer + 'x');
      near(await scroll(), bottom, 'typing moved the page');
      await page.getByRole('button', { name: 'Contents', exact: true }).click();
      near(await scroll(), bottom, 'opening Contents moved the page');
      await page.keyboard.press('Escape');
      await page.reload();
      await page.getByRole('button', { name: 'Open the book', exact: true }).click();
      assert.equal(await area.inputValue(), longAnswer + 'x', 'the saved translation did not reopen');
      near(await scroll(), bottom, 'reopening moved the page');
      await typeNewLineAtBottom(page, area);
    }));

  await check('keyboard PageDown scrolls the small-phone Example 1 page', () => withBook(320, 568, async page => {
    await skipTour(page);
    await go(page, 'drill-1');
    await page.locator('.book-nav [data-action="next"]').click();
    const body = page.locator('.slot .example-page.writing-page .page-body');
    assert.ok(await body.evaluate(el => el.scrollHeight > el.clientHeight), 'fixture did not overflow');
    const before = await folios(page);
    await body.focus();
    await page.keyboard.press('PageDown');
    await page.waitForFunction(() => document.activeElement?.matches('.example-page .page-body') && document.activeElement.scrollTop > 0);
    assert.deepEqual(await folios(page), before, 'PageDown skipped the example');
  }));

  await check('resizing during the walkthrough refits the book and short landscape keeps the whole page', () =>
    withBook(1440, 900, async page => {
      const pageFit = () => page.waitForFunction(() => {
        const book = document.querySelector('.book')?.getBoundingClientRect();
        const stage = document.querySelector('.book-stage')?.getBoundingClientRect();
        return book && stage && book.top >= stage.top - 1 && book.bottom <= stage.bottom + 1;
      });
      await page.locator('.book.spread').waitFor();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('.book.single').waitFor();
      assert.equal(await page.locator('.tour h2').textContent(), 'Start here');
      await skipTour(page);
      assert.deepEqual(await folios(page), ['1']);
      await page.setViewportSize({ width: 667, height: 375 });
      await pageFit();
      assert.equal((await folios(page))[0], '1', 'resizing moved the reading position');
      await page.locator('.tab[data-tab="drills"]').click();
      const intro = page.locator('.slot .opener-page .page-body').filter({ hasText: 'Open the Keyword Manual' });
      await intro.waitFor();
      assert.ok(await readable(intro), 'short landscape clipped the Chapter II instructions');
      await page.setViewportSize({ width: 900, height: 510 });
      await page.locator('.book.spread').waitFor();
      await go(page, 'drill-1');
      assert.ok(await readable(page.locator('.slot .example-page .page-body')), 'short spread clipped Example 1');
      await go(page, 'end');
      assert.ok(await readable(page.locator('.slot .end-page .page-body')), 'short spread clipped the recap');
      assert.equal(await page.locator('.slot .key-page').count(), 0, 'the recap shared a spread with the last key');
    }));
}

async function finish(browser) {
  const result = failures ? `\n${failures} FAILED` : '\nALL PASS';
  const exitCode = failures ? 1 : 0;
  if (cdp) process.stdout.write(`${result}\n`, () => process.exit(exitCode));
  else {
    await browser.close();
    console.log(result);
    process.exitCode = exitCode;
  }
}

(async () => {
  const browser = cdp ? await chromium.connectOverCDP(cdp) : await chromium.launch();
  if (onlyRegressions) {
    await reviewRegressions(browser);
    await finish(browser);
    return;
  }
  require('node:fs').mkdirSync(SHOTS, { recursive: true });
  for (const [w, h] of SIZES) {
    if (only && String(w) !== only) continue;
    console.log(`\n${w}x${h}`);
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(URL);
    await page.evaluate(() => document.fonts.ready);
    const settle = () => page.waitForFunction(() => !document.querySelector('.leaf, .cover-fly'), null, { timeout: 4000 });
    const toStem1 = async () => {
      // Drill 1 is the example (2026-12-03), so practice starts at drill 2.
      await page.locator('.tab[data-tab="drills"]').click(); await settle();
      await page.evaluate(() => goAnchor('drill-2')); await settle();
    };
    const state = () => page.evaluate(() => ({
      count: document.querySelector('.bar-count')?.textContent,
      folios: [...document.querySelectorAll('.slot .page')].map(p => p.querySelector('.folio')?.textContent)
    }));

    await check('cover fits width', async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)));
    if (w <= 390) await check('the phone cover shows the whole Open the book button before scrolling', async () => {
      const button = await page.getByRole('button', { name: 'Open the book', exact: true }).boundingBox();
      assert.ok(button && button.y >= 0 && button.y + button.height <= h, `button bottom: ${button && button.y + button.height}`);
    });
    await page.getByRole('button', { name: 'Open the book', exact: true }).click(); await page.waitForFunction(() => !document.querySelector('.cover-fly'), null, { timeout: 6000 });
    await page.waitForSelector('.book .slot .page');
    await check('"Open the book" lands on page 1 (contents)', async () => {
      const s = await state();
      assert.equal(s.folios[0], '1');
      assert.ok(await page.locator('.slot .manual-cover-page .mcover-guide-title', { hasText: 'How this book works' }).count());
    });
    await check('the tour shows where to start, practise and check in three steps', async () => {
      const tour = page.locator('.tour');
      const next = tour.locator('[data-tour-act="next"]');
      const back = tour.getByRole('button', { name: 'Back' });
      const steps = [
        ['Start here', '.slot .mcover-title'],
        ['Try a drill', '.slot .drill[data-stem="2"] .stem'],
        ['Check your answer', '.book-nav [data-action="next"]']
      ];
      assert.ok(await tour.getByRole('dialog').isVisible());
      assert.ok(!(await back.count()), 'Back appeared on the first step');
      for (const [i, [title, selector]] of steps.entries()) {
        if (i) await next.click();
        await page.waitForTimeout(320);
        assert.equal(await tour.getByRole('heading').innerText(), title);
        assert.equal(await tour.locator('.tour-step').innerText(), `Step ${i + 1} of ${steps.length}`);
        const r = await page.evaluate(selector => {
          const spot = document.querySelector('.tour-spot').getBoundingClientRect();
          const card = document.querySelector('.tour-card').getBoundingClientRect();
          const inside = b => b.left >= -1 && b.top >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1;
          const target = document.querySelector(selector)?.getBoundingClientRect();
          const hitsTarget = target && spot.left <= target.left && spot.right >= target.right && spot.top <= target.top && spot.bottom >= target.bottom;
          return { spot: Number(document.querySelector('.tour-spot').style.opacity) === 1 && spot.width > 0 && spot.height > 0, cardIn: inside(card), hitsTarget };
        }, selector);
        assert.ok(r.spot, `part ${i}: nothing highlighted`);
        assert.ok(r.cardIn, `part ${i}: card off screen`);
        assert.ok(r.hitsTarget, `part ${i}: does not highlight the right control`);
      }
      assert.ok(await page.evaluate(() => document.querySelector('#main').inert), 'the book behind the tour is still reachable');
      await back.click();
      assert.equal(await tour.getByRole('heading').innerText(), 'Try a drill');
      await next.click();
      for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); assert.ok(await page.evaluate(() => Boolean(document.activeElement?.closest('.tour'))), 'focus left the tour'); }
      await tour.getByRole('button', { name: 'Start reading' }).click();
      assert.equal(await tour.count(), 0);
      assert.equal((await state()).folios[0], '1');
    });
    await check('no "arrow keys" hint under the book', async () => assert.equal(await page.locator('.nav-hint').count(), 0));
    await check('Chapter I is the original manual, word for word', async () => {
      const settle = () => page.waitForFunction(() => !document.querySelector('.leaf, .cover-fly'), null, { timeout: 4000 });
      // The manual tab opens the manual over the book and leaves the page where it was (2026-12-02).
      const before = await page.evaluate(() => at);
      await page.locator('.tab[data-tab="manual"]').click();
      assert.ok(await page.locator('dialog#reference[open]').count(), 'manual tab did not open the manual');
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(() => at), before, 'manual tab moved the book');
      await page.evaluate(() => goAnchor('manual')); await settle();
      if (!(await page.locator('.slot .manual-page').count())) { await page.locator('.book-nav [data-action="next"]').click(); await settle(); }
      let text = (await page.locator('.slot .manual-page .manual-text').allTextContents()).join(' ');
      if (!text.includes('Step 7')) { await page.locator('.book-nav [data-action="next"]').click(); await settle(); text += (await page.locator('.slot .manual-page .manual-text').allTextContents()).join(' '); }
      text = text.replace(/\s+/g, ' ');
      // Chapter I sets all seven steps and the trap on one page, like the full manual.
      // Page text never eases below 13px (2026-12-05), so phones and windows under 720px tall fall back
      // to two pages rather than smaller type.
      const onePage = w > 600 && h >= 720;
      if (onePage) assert.equal(await page.locator('.slot .manual-page.manual-cont').count(), 0, 'the manual split across two pages');
      if (onePage) assert.equal(await page.locator('.slot .manual-page .mstep').count(), 7, 'the manual page does not hold all seven steps');
      for (const line of ['Step 1: Read the answer choice over, extract any keywords that stand out to you.',
        'Step 2: Think what these keywords mean in a LSAT specific setting.',
        'Step 6: Read the answer choice again and see if you can match up what the answer is describing with the stimulus’ structure.',
        'Step 7: Don’t be afraid to go back and forth', 'which is worded vaguely. This is a trap to be aware of during practice.'])
        assert.ok(text.includes(line), `missing: ${line}`);
      await page.keyboard.press('Home'); await settle();
    });
    await page.screenshot({ path: path.join(SHOTS, `${w}-open.png`) });

    // Walk every spread with Next. The checks below exercise animated turns separately.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const seenStems = [];
    const overflow = [];
    const smallManual = [], smallType = [];
    const unevenSpread = [];
    let spreads = 0;
    let shotDrill = false, shotKey = false;
    for (let guard = 0; guard < 120; guard++) {
      spreads++;
      const res = await page.evaluate(() => {
        const out = { overflow: [], stems: [], scroll: document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth + 1 };
        const book = document.querySelector('.book').getBoundingClientRect();
        if (book.bottom > innerHeight + 1 || book.right > innerWidth + 1 || book.left < -1 || book.top < -1) out.overflow.push('book outside window');
        for (const p of document.querySelectorAll('.slot .page')) {
          const b = p.querySelector('.page-body');
          // Writing pages, the compact manual, and single-page answers can scroll inside the page.
          const scrolls = p.matches('.writing-page, .scroll-page') && getComputedStyle(b).overflowY === 'auto';
          if (!scrolls && b.scrollHeight > b.clientHeight + 1) out.overflow.push(`p.${p.querySelector('.folio')?.textContent} body ${b.scrollHeight}>${b.clientHeight}`);
          if (p.scrollHeight > p.clientHeight + 1) out.overflow.push(`p.${p.querySelector('.folio')?.textContent} page`);
          if (!p.classList.contains('blank-page') && parseFloat(getComputedStyle(b).fontSize) < 12.95) out.small = (out.small || []).concat(`p.${p.querySelector('.folio')?.textContent} ${getComputedStyle(b).fontSize}`);
          for (const s of p.querySelectorAll('.drill .stem .sr-only')) out.stems.push(s.textContent);
        }
        out.chapters = [...document.querySelectorAll('.slot .page')].map(p => p.className);
        const live = [...document.querySelectorAll('.slot .page')].filter(p => !p.classList.contains('blank-page'));
        out.fits = live.map(p => ({ fit: Number(p.style.getPropertyValue('--fit') || 1), manual: p.classList.contains('manual-page') }));
        return out;
      });
      if (res.scroll) overflow.push(`spread ${spreads}: window scrolls`);
      overflow.push(...res.overflow.map(x => `spread ${spreads}: ${x}`));
      seenStems.push(...res.stems);
      if (res.small) smallType.push(...res.small.map(x => `spread ${spreads}: ${x}`));
      res.fits.forEach(f => { if (f.manual && f.fit < 0.8) smallManual.push(`spread ${spreads}: manual at ${f.fit}`); });
      if (res.fits.length === 2 && res.fits[0].fit !== res.fits[1].fit) unevenSpread.push(`spread ${spreads}: ${res.fits[0].fit} / ${res.fits[1].fit}`);
      if (!shotDrill && res.chapters.some(c => c.includes('drill-page')) && res.stems.length) { shotDrill = true; await page.screenshot({ path: path.join(SHOTS, `${w}-drills.png`) }); }
      if (!shotKey && res.chapters.some(c => c.includes('key-page')) && (await page.locator('.slot .ak-head').count())) { shotKey = true; await page.screenshot({ path: path.join(SHOTS, `${w}-key.png`) }); }
      const next = page.locator('.book-nav [data-action="next"]');
      if (await next.isDisabled()) break;
      await next.click();
      await settle();
      // An untouched drill stops once with a note before its key (2026-12-03); the walk goes through it.
      const gate = page.locator('.slot .reveal-gate button');
      if (await gate.count()) { await gate.click(); await settle(); }
    }
    if (overflow.length) console.log('       ' + overflow.slice(0, 12).join(' | '));
    await check(`each spread fits the window (${spreads} spreads)`, async () => assert.deepEqual(overflow, []));
    await check('the Keyword Manual is never shrunk below 80%', async () => assert.deepEqual(smallManual, []));
    await check('page text is never set below 13px', async () => assert.deepEqual(smallType, []));
    await check('facing pages are set at the same scale', async () => assert.deepEqual(unevenSpread, []));
    await check('drills hold the 15 PDF stems, in PDF order, once each', async () => {
      // Stems display with typographer's quotes; the PDF text uses straight ones.
      const straight = s => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
      assert.deepEqual(seenStems.map(s => straight(s.replace(/\.$/, ''))), PDF_STEMS);
    });
    await check('last spread has the end page', async () => assert.ok(await page.locator('.slot .end-page').count()));
    await page.emulateMedia({ reducedMotion: 'no-preference' });

    // Back to the cover and in again: page 1.
    await page.keyboard.press('Home'); await settle();
    await check('Home key returns to page 1', async () => assert.equal((await state()).folios[0], '1'));

    // Keyboard turns.
    await page.keyboard.press('ArrowRight'); await settle();
    const afterRight = await state();
    await check('ArrowRight turns forward', async () => assert.notEqual(afterRight.folios[0], '1'));
    await page.keyboard.press('ArrowLeft'); await settle();
    await check('ArrowLeft turns back', async () => assert.equal((await state()).folios[0], '1'));

    // A turn really animates a leaf (motion allowed).
    await check('a turn shows a moving leaf', async () => {
      await page.locator('.book-nav [data-action="next"]').click();
      const live = await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => {
        const leaf = document.querySelector('.leaf');
        r(leaf ? leaf.style.transform : null);
      }))));
      assert.ok(live && /rotateY/.test(live), 'no leaf mid-turn');
      await settle();
    });
    await page.keyboard.press('Home'); await settle();

    // Corner click.
    await check('clicking the page corner turns the page', async () => {
      const before = (await state()).folios[0];
      const corner = page.locator('.slot .corner-next:not([hidden])').last();
      await corner.click();
      await settle();
      assert.notEqual((await state()).folios[0], before);
    });
    await page.keyboard.press('Home'); await settle();

    // Drag: short drag springs back, long drag turns.
    const box = await page.locator('.slot.right .page').boundingBox();
    const startX = box.x + box.width * 0.9;
    // Start the drag on plain paper, never on a button or a field (a press and release there is a click).
    const y = await page.evaluate(([x, top, h]) => {
      for (let f = 0.5; f < 0.95; f += 0.03) { const yy = top + h * f; const el = document.elementFromPoint(x, yy); if (el && !el.closest('button:not(.corner), a, textarea, label')) return yy; }
      return top + h * 0.5;
    }, [startX, box.y, box.height]);
    await check('a short drag springs back', async () => {
      await page.mouse.move(startX, y); await page.mouse.down();
      await page.mouse.move(startX - 20, y, { steps: 3 });
      await page.mouse.move(startX - 40, y, { steps: 6 });
      await page.waitForTimeout(120);
      await page.mouse.up(); await settle();
      assert.equal((await state()).folios[0], '1');
    });
    await check('dragging the page across turns it', async () => {
      await page.mouse.move(startX, y); await page.mouse.down();
      const endX = Math.max(6, w >= 880 ? box.x - box.width * 0.8 : box.x + 4);
      await page.mouse.move(endX, y, { steps: 18 });
      await page.waitForTimeout(150);
      await page.mouse.move(endX - 1, y, { steps: 2 });
      await page.waitForTimeout(150);
      await page.mouse.up(); await settle();
      assert.notEqual((await state()).folios[0], '1');
    });

    // Answer links both ways, and typing persists across turns and reloads.
    await toStem1();
    if (w <= 390) await check('all three writing labels are visible on the first phone drill screen', async () => {
      const visible = await page.locator('.slot .phone-drill-page .page-body').evaluate(body => {
        const bounds = body.getBoundingClientRect();
        return [...body.querySelectorAll('.field-label')].filter(label => {
          const rect = label.getBoundingClientRect();
          return rect.top >= bounds.top && rect.bottom <= bounds.bottom;
        }).length;
      });
      assert.equal(visible, 3);
    });
    // The walk above showed every key once; a student arriving fresh at drill 2 has seen none.
    await page.evaluate(() => revealed.clear());
    await check('drill pages carry no "Check your answer" button; Next page opens the answer', async () => {
      assert.equal(await page.locator('.slot .drill .see-answer').count(), 0);
      const link = page.locator('.book-nav [data-action="next"]');
      const before = (await state()).folios.map(Number).filter(Boolean);
      const stemNo = await page.locator('.slot .drill[data-stem]').first().getAttribute('data-stem');
      assert.equal(await page.locator('.slot .drill-of').innerText(), `Drill ${stemNo}`);
      await page.locator(`.slot [data-mark="${stemNo}-0"]`).click();
      // One mark starts a drill. The try-first note still asks the student to write an answer.
      await link.click(); await settle();
      assert.deepEqual((await state()).folios.map(Number).filter(Boolean), before, 'one underlined word bypassed try-first');
      const gate = page.locator('.slot .reveal-gate');
      assert.ok(await gate.count(), 'no try-first note after one underline');
      await gate.getByRole('button', { name: 'Show the key anyway' }).click(); await settle();
      const s = (await state()).folios.map(Number).filter(Boolean);
      assert.equal(s[0], Math.max(...before) + 1, `expected the page after ${before}, saw ${s}`);
      assert.equal(await page.locator('.slot .see-answer', { hasText: /p\.\s*\d/ }).count(), 0);
      const head = page.locator('.slot .ak-head', { hasText: `Drill ${stemNo}` });
      assert.ok(await head.count(), `answer for stem ${stemNo} not on the page`);
      await head.locator('.see-answer').click(); await settle();
      assert.ok(await page.locator(`.slot .drill[data-stem="${stemNo}"] .stem`).count());
    });
    await check('typed lines and underlines survive a turn and a reload', async () => {
      const area = page.locator('.slot textarea[data-field="2-means"]');
      if (!(await area.count())) { await toStem1(); }
      await page.locator('.slot textarea[data-field="2-means"]').fill('An example of a rule the argument needs.');
      await page.locator('.slot [data-mark="2-3"]').click();
      await page.locator('.book-nav [data-action="next"]').click(); await settle();
      await page.locator('.book-nav [data-action="prev"]').click(); await settle();
      assert.equal(await page.locator('.slot textarea[data-field="2-means"]').inputValue(), 'An example of a rule the argument needs.');
      await page.reload();
      await page.getByRole('button', { name: 'Open the book', exact: true }).click(); await page.waitForFunction(() => !document.querySelector('.cover-fly'), null, { timeout: 6000 });
      await toStem1();
      assert.equal(await page.locator('.slot textarea[data-field="2-means"]').inputValue(), 'An example of a rule the argument needs.');
      assert.ok(await page.locator('.slot [data-mark="2-3"].is-marked').count());
    });
    await check('the answer page shows what the student wrote beside the key', async () => {
      await page.locator('.book-nav [data-action="next"]').click(); await settle();
      assert.ok(await page.locator('.slot [data-echo="2-means"]', { hasText: 'An example of a rule the argument needs.' }).count(), 'typed text not shown');
      assert.ok(await page.locator('.slot [data-echo="2-keys"]', { hasText: 'illustration' }).count(), 'underlined keywords not shown');
      await toStem1();
    });
    await check('dragging across words underlines the whole phrase in one line', async () => {
      const a = await page.locator('.slot [data-mark="2-5"]').boundingBox();
      const b = await page.locator('.slot [data-mark="2-6"]').boundingBox();
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 }); await page.mouse.up();
      assert.ok(await page.locator('.slot [data-mark="2-5"].is-marked').count());
      assert.ok(await page.locator('.slot [data-mark="2-6"].is-marked').count());
      assert.ok(await page.locator('.slot [data-gap="2-6"].is-marked').count(), 'gap between the words is not underlined');
    });
    await check('a long keyword list stays on the question page and scrolls inside its box', async () => {
      const keys = page.locator('.slot textarea[data-field="2-keys"]');
      const long = Array.from({ length: 40 }, (_, i) => `keyword phrase ${i + 1}`).join(', ');
      await keys.fill(long);
      const r = await keys.evaluate(t => {
        const p = t.closest('.page'), b = p.querySelector('.page-body');
        return { question: p.matches('.question-page'), bodyOver: b.scrollHeight - b.clientHeight, boxScrolls: t.scrollHeight > t.clientHeight + 1, overflowY: getComputedStyle(t).overflowY };
      });
      // On a phone the list sits on the scrolling writing page, which is allowed to run long.
      if (r.question) {
        assert.ok(r.bodyOver <= 1, `question page overflows by ${r.bodyOver}px`);
        // A tall page holds the whole list; only a list cut short by the box must scroll.
        if (r.boxScrolls) assert.equal(r.overflowY, 'auto', 'long list is cut off and not scrollable inside its box');
      }
      await keys.fill(''); await settle();
    });
    await check('no keyword is defined only by pointing at another stem', async () => {
      const bad = await page.evaluate(() => {
        const out = [];
        ANSWER_KEY.forEach((k, i) => k.terms.forEach(t => { if (crossRef(t.note) && !borrowedNote(t.note)) out.push(`${i + 1}:${t.word}`); }));
        return out;
      });
      assert.deepEqual(bad, []);
    });
    await check('typing in a field does not turn the page', async () => {
      const before = await state();
      const area = page.locator('.slot textarea[data-field="2-keys"]');
      await area.click(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft');
      await page.waitForTimeout(100);
      assert.deepEqual((await state()).folios, before.folios);
    });
    await check('a step tag opens the manual with that step marked', async () => {
      await page.locator('.slot .step-ref[data-steps="2,6"]').first().click();
      assert.ok(await page.locator('dialog#reference[open]').count());
      assert.deepEqual(await page.locator('dialog#reference .mstep.is-focus').evaluateAll(n => n.map(x => x.dataset.step)), ['2', '6']);
      await page.getByRole('button', { name: 'Close keyword manual' }).click();
    });
    await check('the toolbar carries no Manual or Tour button', async () => {
      assert.equal(await page.locator('.bar-manual, .bar-tour').count(), 0);
    });
    await check('the manual is not repeated beside the drills', async () => {
      assert.equal(await page.locator('.slot .manual-page').count(), 0);
    });
    await check('the stem is one Tab stop; arrow keys move between words and Space underlines', async () => {
      await toStem1();
      const first = page.locator('.slot [data-mark="2-0"]');
      assert.equal(await page.locator('.slot .stem-words .word[tabindex="0"]').count(), 1);
      await first.focus();
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
      const focused = await page.evaluate(() => document.activeElement?.dataset?.mark);
      assert.equal(focused, '2-2');
      const was = await page.locator('.slot [data-mark="2-2"]').getAttribute('aria-pressed');
      await page.keyboard.press('Space');
      assert.notEqual(await page.locator('.slot [data-mark="2-2"]').getAttribute('aria-pressed'), was);
      await page.keyboard.press('Space');
      assert.ok((await state()).folios.includes(String(await page.locator('.slot .drill').first().evaluate(d => d.closest('.page').querySelector('.folio').textContent))), 'arrow keys turned the page');
      await page.keyboard.press('Tab');
      assert.ok(!(await page.evaluate(() => document.activeElement?.classList.contains('word'))), 'Tab stayed inside the stem');
    });
    await check('drill tap targets are at least 44px tall', async () => {
      const small = await page.evaluate(() => [...document.querySelectorAll('.slot .step-ref, .slot .see-answer, .tab, .book-nav .nav-button')].filter(el => {
        if (el.matches('.nav-button') && innerWidth >= 600) return false;
        const own = el.getBoundingClientRect().height;
        const after = parseFloat(getComputedStyle(el, '::after').height) || 0;
        return Math.max(own, after) < 43.5;
      }).map(el => el.className));
      assert.deepEqual(small, []);
    });
    await check('the drill index on the Chapter II opener jumps to a drill', async () => {
      await page.locator('.tab[data-tab="drills"]').click(); await settle();
      // When the index does not fit beside the opener's instructions it takes the next page (2026-11-28).
      for (let i = 0; i < 2 && !(await page.locator('.slot .drill-index').count()); i++) { await page.locator('.book-nav [data-action="next"]').click(); await settle(); }
      assert.equal(await page.locator('.slot .drill-index button').count(), 15);
      assert.ok(await page.locator('.slot .drill-index [data-index="2"].has-work').count(), 'started drill not marked');
      assert.ok(await page.locator('.slot .drill-index [aria-label="Example 1"]').count(), 'Example 1 missing from the index');
      await page.locator('.slot .drill-index [data-index="9"]').click(); await settle();
      assert.ok(await page.locator('.slot .drill[data-stem="9"] .stem').count());
    });
    await check('Contents lists every drill with its answer, and one tap goes there', async () => {
      await page.getByRole('button', { name: 'Contents', exact: true }).click();
      const sheet = page.locator('dialog#contents[open]');
      assert.ok(await sheet.count(), 'contents did not open');
      assert.equal(await sheet.locator('.toc-answer').count(), 15);
      assert.ok(await sheet.locator('.toc-line', { hasText: 'Example 1' }).count());
      const before = (await state()).folios;
      assert.equal(await sheet.locator('[aria-current]').getAttribute('data-goto'), 'drill-9');
      await page.keyboard.press('End'); await settle();
      assert.deepEqual((await state()).folios, before, 'Contents let End turn the hidden book');
      const { scroll, closeMoved } = await sheet.evaluate(dialog => {
        const list = dialog.querySelector('.contents-list');
        const close = dialog.querySelector('.close-button');
        const closeBefore = close.getBoundingClientRect().top;
        list.scrollTop = list.scrollHeight;
        return { scroll: list.scrollTop, closeMoved: close.getBoundingClientRect().top - closeBefore };
      });
      assert.ok(scroll > 0, 'long Contents list cannot scroll');
      assert.ok(Math.abs(closeMoved) < 1, 'Close scrolled with the Contents list');
      await sheet.locator('.toc-answer[data-answer="7"]').click(); await settle();
      assert.equal(await page.locator('dialog#contents[open]').count(), 0, 'contents stayed open');
      assert.ok(await page.locator('.slot .ak-head', { hasText: 'Drill 7' }).count(), 'did not land on the answer to drill 7');
      await page.getByRole('button', { name: 'Contents', exact: true }).click();
      assert.equal(await sheet.locator('[aria-current]').getAttribute('data-goto'), 'ans-7');
      await page.keyboard.press('Escape');
    });
    await check('closing and reopening the book returns to the same page', async () => {
      const before = (await state()).folios;
      await page.locator('.bar-cover').click();
      await page.getByRole('button', { name: 'Open the book', exact: true }).click(); await page.waitForFunction(() => !document.querySelector('.cover-fly'), null, { timeout: 6000 });
      await page.waitForSelector('.book .slot .page');
      assert.deepEqual((await state()).folios, before);
    });
    if (w <= 390) await check('phone check and breakdown use one page each and resume the same reading position', async () => {
      await page.getByRole('button', { name: 'Contents', exact: true }).click();
      await page.locator('#contents .toc-answer[data-answer="11"]').click(); await settle();
      assert.equal(await page.locator('.slot .phone-check-page [data-echo]').count(), 3);
      await page.locator('.book-nav [data-action="next"]').click(); await settle();
      const breakdown = page.locator('.slot .phone-breakdown-page .page-body');
      assert.equal(await breakdown.count(), 1, 'the breakdown did not immediately follow the check');
      const scroll = await breakdown.evaluate(body => {
        body.scrollTop = (body.scrollHeight - body.clientHeight) / 2;
        return body.scrollTop;
      });
      assert.ok(scroll > 0, 'the longer breakdown cannot scroll');
      await page.reload();
      await page.getByRole('button', { name: 'Open the book', exact: true }).click(); await settle();
      assert.equal(await breakdown.count(), 1, 'reopened the wrong section');
      assert.ok(Math.abs(await breakdown.evaluate(body => body.scrollTop) - scroll) <= 3, 'reopened at the wrong scroll position');
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.locator('.book.spread').waitFor();
      await page.setViewportSize({ width: w, height: h });
      await breakdown.waitFor();
      assert.ok(Math.abs(await breakdown.evaluate(body => body.scrollTop) - scroll) <= 3, 'lost the phone reading position after reflow');
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.locator('.book.spread').waitFor();
      await page.getByRole('button', { name: 'Contents', exact: true }).click();
      await page.locator('#contents .toc-answer[data-answer="11"]').click(); await settle();
      await page.setViewportSize({ width: w, height: h });
      await page.locator('.slot .phone-check-page').waitFor();
      await page.locator('.book-nav [data-action="next"]').click(); await settle();
      await breakdown.waitFor();
      await page.locator('.book-nav [data-action="next"]').click(); await settle();
      assert.ok(await page.locator('.slot .drill[data-stem="12"]').count(), 'another breakdown page follows Drill 11');
    });
    await check('drill pages carry no "01 / Stem 1 / of 15" header', async () => assert.equal(await page.locator('.drill-head, .stem-big').count(), 0));
    await check('the last page is a recap: started drills counted, the rest listed first', async () => {
      await page.keyboard.press('End'); await settle();
      for (let i = 0; i < 3 && !(await page.locator('.slot .end-page').count()); i++) { await page.locator('.book-nav [data-action="next"]').click(); await settle(); }
      const recap = page.locator('.slot .recap');
      assert.ok(await recap.count(), 'no recap on the end page');
      assert.match(await recap.locator('.page-title').innerText(), /You started \d+ of 14 drills\.|You started every drill\./);
      assert.equal(await recap.locator('.drill-index button').count(), 14);
      assert.equal(await recap.locator('.drill-index').first().getAttribute('aria-label'), 'Not started');
      assert.ok(await recap.locator('[aria-label="Drill 2, started"].has-work').count(), 'started Drill 2 not filled in the recap');
      assert.equal(await recap.locator('[data-index="1"]').count(), 0, 'the example is listed in the recap');
      const close = page.locator('.slot .end-page').getByRole('button', { name: 'Close the book' });
      await close.scrollIntoViewIfNeeded();
      assert.ok(await close.evaluate(button => {
        const bounds = button.getBoundingClientRect();
        const body = button.closest('.page-body').getBoundingClientRect();
        return bounds.top >= body.top - 1 && bounds.bottom <= body.bottom + 1;
      }), 'the recap clips its Close the book button');
    });
    await check('no console errors', async () => assert.deepEqual(errors, [], errors.join(' | ')));
    await ctx.close();
  }

  // Reduced motion: turns are instant and still work.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(URL);
  console.log('\nreduced motion');
  await check('reduced motion: open and turn without a leaf', async () => {
    await page.getByRole('button', { name: 'Open the book', exact: true }).click(); await page.waitForFunction(() => !document.querySelector('.cover-fly'), null, { timeout: 6000 });
    await page.locator('.tour [data-tour-act="skip"]').click();
    await page.locator('.book-nav [data-action="next"]').click();
    assert.equal(await page.locator('.leaf').count(), 0);
    assert.notEqual(await page.locator('.slot.left .folio').textContent(), '1');
  });
  await ctx.close();
  await check('two tabs preserve separate answers and existing work', async () => {
    const before = JSON.stringify({ fields: { '2-means': 'Existing translation' }, toured: true, anchor: 'contents' });
    const origin = new globalThis.URL(URL).origin;
    const shared = await browser.newContext({
      viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
      storageState: { cookies: [], origins: [{ origin, localStorage: [{ name: 'keyword-book-v2', value: before }] }] }
    });
    try {
      const [first, second] = await Promise.all([shared.newPage(), shared.newPage()]);
      const open = async tab => {
        await tab.getByRole('button', { name: 'Open the book', exact: true }).click();
      };
      const go = async (tab, n) => {
        await tab.getByRole('button', { name: 'Contents', exact: true }).click();
        await tab.locator(`#contents [data-goto="drill-${n}"]`).click();
      };
      await Promise.all([first, second].map(async tab => { await tab.goto(URL); await open(tab); }));
      await go(first, 3);
      await go(second, 4);
      await Promise.all([
        first.locator('.slot [data-field="3-means"]').fill('First tab translation'),
        second.locator('.slot [data-field="4-means"]').fill('Second tab translation')
      ]);
      await first.reload(); await open(first);
      for (const [n, value] of [[2, 'Existing translation'], [3, 'First tab translation'], [4, 'Second tab translation']]) {
        await go(first, n);
        assert.equal(await first.locator(`.slot [data-field="${n}-means"]`).inputValue(), value);
      }
      assert.equal(await first.evaluate(() => localStorage.getItem('keyword-book-v2')), before);
    } finally { await shared.close(); }
  });
  if (!only) await reviewRegressions(browser);
  await finish(browser);
})();
