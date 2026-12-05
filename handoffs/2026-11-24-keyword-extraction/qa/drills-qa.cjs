// QA for the drills-first Keyword Extraction workbook (2026-12-05).
// Run: node handoffs/2026-11-24-keyword-extraction/qa/drills-qa.cjs   (server on 127.0.0.1:8137 serving
// handoffs/2026-11-24-keyword-extraction). Uses fresh Playwright contexts only; never a signed-in browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('C:/Users/Joshu/dev/agent-browser/node_modules/playwright');

const PORT = process.env.DRILLS_QA_PORT || '8137';
const ROOT = `http://127.0.0.1:${PORT}/`;
const URL = `${ROOT}drills-first/`;
const HERE = path.join(__dirname, '..', 'drills-first');
const BOOK_JS = fs.readFileSync(path.join(__dirname, '..', 'chapter-book-v3-2026-12-05', 'drill.js'), 'utf8');
const SIZES = [[1440, 900], [1280, 800], [1440, 620], [1024, 768], [768, 1024], [390, 844], [320, 568]];

// Source wording, read from the files rather than retyped: the book's verbatim Manual, the answer key
// and the drill data, with the same display-only changes the workbook makes.
const load = (file, name) => new Function(`${fs.readFileSync(path.join(HERE, file), 'utf8')}; return ${name};`)();
const ANSWER_KEY = load('answer-key.js', 'ANSWER_KEY');
const DRILL = load('drill-data.js', 'DRILL');
const bookArray = name => new Function(`return ${new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);`).exec(BOOK_JS)[1]}`)();
const MANUAL = bookArray('MANUAL');
const TRAP = /const TRAP = '([^']*(?:\\'[^']*)*)';/.exec(BOOK_JS)?.[1] ?? /const TRAP = '(.*?)';\n/.exec(BOOK_JS)[1];
const strip = s => s.replace(/<[^>]+>/g, '');
const norm = s => s.replace(/\s+/g, ' ').trim();
const curly = s => s.replace(/(^|[\s(\[{“‘—–-])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s(\[{“—–-])'/g, '$1‘').replace(/'/g, '’');
const drillRefs = s => s.replace(/\b(similar to|identical to|Same as) example (\d+)\b/g, '$1 Drill $2').replace('the example listed above', 'the gold-medal example in Drill 8');
const shown = s => norm(curly(drillRefs(s)));

let failures = 0;
const check = async (label, fn) => {
  try { await fn(); console.log('  ok  ', label); }
  catch (e) { failures++; console.log('  FAIL', label, '-', e.message.split('\n')[0]); }
};

(async () => {
  const browser = await chromium.launch();
  const open = async (opts = {}, seed = null) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', ...opts });
    const page = await ctx.newPage();
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    page.setDefaultTimeout(5000);
    if (seed) {
      await page.goto(`${ROOT}README.md`);
      await page.evaluate(records => { localStorage.clear(); for (const [k, v] of Object.entries(records)) localStorage.setItem(k, v); }, seed);
    }
    await page.goto(URL);
    await page.evaluate(() => document.fonts.ready);
    return { ctx, page };
  };
  const go = async (page, hash) => { await page.evaluate(h => { location.hash = h; }, hash); await page.waitForFunction(h => location.hash === h, hash); await page.waitForTimeout(60); };
  const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('keyword-drills-first-v1') || 'null'));

  console.log('\nwording');
  {
    const { ctx, page } = await open();
    await check('the Keyword Manual is word for word', async () => {
      if (await page.locator('#manual').isHidden()) await page.locator('.manual-toggle').click();
      const steps = await page.locator('#manual .mstep p').allTextContents();
      assert.equal(steps.length, 7);
      steps.forEach((t, i) => assert.equal(norm(t.replace(/^Step \d+:\s*/, '')), norm(strip(MANUAL[i])), `step ${i + 1}`));
      assert.equal(norm(await page.locator('#manual .trap p').last().textContent()), norm(TRAP));
    });
    await check('every answer choice is shown as written', async () => {
      for (const item of DRILL.items) {
        await go(page, `#/drill/${item.number}`);
        const text = await page.locator('.choice').first().evaluate(el => (el.querySelector('.sr-only') || el).textContent);
        assert.equal(norm(text), norm(curly(item.prompt)), `drill ${item.number}`);
      }
    });
    await check('each key matches the answer key, with "Drill N" for "example N"', async () => {
      for (const item of DRILL.items.filter(i => i.number !== 1)) {
        const key = ANSWER_KEY[item.number - 1];
        await go(page, `#/drill/${item.number}`);
        if (await page.locator('[data-action="check"]').count()) { await page.locator('[data-action="check"]').click(); await page.locator('[data-action="reveal"]').click(); }
        assert.equal(norm(await page.locator('.cmp-key .key-serif').textContent()), shown(key.answer), `drill ${item.number} translation`);
        const reqs = (await page.locator('.cmp').nth(2).locator('.req').allTextContents()).map(t => norm(t.replace(/^\d+\.\s*/, '')));
        assert.deepEqual(reqs, key.requirements.map(shown), `drill ${item.number} requirements`);
        const body = norm(await page.locator('.breakdown-body').textContent());
        for (const s of [...key.steps, ...key.analysis]) assert.ok(body.includes(shown(s)), `drill ${item.number} breakdown missing: ${s.slice(0, 40)}`);
        assert.ok(!/\bexample (\d+)\b|example listed above/.test(body), `drill ${item.number} still says example N`);
      }
      await go(page, '#/drill/7');
      assert.ok((await page.locator('.breakdown-body').textContent()).includes('similar to Drill 4'));
    });
    await check('no em dashes in anything on screen', async () => {
      for (const hash of ['#/', '#/drill/1', '#/drill/4', '#/drill/9', '#/drill/15']) {
        await go(page, hash);
        assert.ok(!(await page.locator('body').innerText()).includes('—'), hash);
      }
    });
    await check('no page errors', async () => assert.deepEqual(page.errors, []));
    await ctx.close();
  }

  console.log('\nworking a drill');
  {
    const { ctx, page } = await open();
    await check('a first visit offers Example 1', async () => {
      assert.equal(norm(await page.locator('.home .primary').textContent()), 'Start with Example 1');
      assert.equal(norm(await page.locator('.progress').textContent()), '14 practice drills');
    });
    await check('Example 1 leads to Drill 2', async () => {
      await page.locator('.home .primary').click();
      await page.waitForFunction(() => location.hash === '#/drill/1');
      assert.equal(norm(await page.locator('h1').textContent()), 'Example 1');
      await page.locator('.after .primary').click();
      await page.waitForFunction(() => location.hash === '#/drill/2');
      assert.equal(norm(await page.locator('h1').textContent()), 'Drill 2');
    });
    await check('underlining fills the keyword list, and a phrase stays one keyword', async () => {
      for (const i of [3, 6, 9, 10]) await page.locator(`[data-mark="2-${i}"]`).click();
      assert.equal(await page.locator('[data-field="2-keys"]').inputValue(), 'illustration, premise, used to');
      assert.equal(await page.locator('[data-mark="2-3"]').getAttribute('aria-pressed'), 'true');
      await page.locator('[data-mark="2-10"]').click();
      assert.equal(await page.locator('[data-field="2-keys"]').inputValue(), 'illustration, premise, used');
    });
    await check('checking before writing asks for an attempt and waits in Translation', async () => {
      await page.locator('[data-action="check"]').click();
      assert.ok(await page.locator('[data-nudge]').isVisible());
      assert.equal(await page.evaluate(() => document.activeElement?.dataset.field), '2-means');
      assert.equal(await page.locator('.check').count(), 0, 'the key opened');
    });
    await check('writing an attempt opens the key in place, under the writing', async () => {
      await page.locator('[data-field="2-means"]').fill('An example of a premise that supports the conclusion.');
      assert.ok(await page.locator('[data-nudge]').isHidden(), 'the note stayed after writing');
      await page.locator('[data-action="check"]').click();
      assert.equal(await page.locator('.check').count(), 1);
      assert.equal(await page.locator('.cmp-yours .yours').nth(1).textContent(), 'An example of a premise that supports the conclusion.');
      assert.equal(await page.evaluate(() => document.activeElement?.id), 'check-title-2');
      assert.equal(norm(await page.locator('[data-miss="2"]').textContent()), 'Not in yours: support, conclusion. Read the choice again for these words (Steps 1 and 2).');
    });
    await check('editing after the check updates "Yours"', async () => {
      await page.locator('[data-field="2-must"]').fill('There is a premise.');
      assert.equal(await page.locator('.cmp-yours .yours').nth(2).textContent(), 'There is a premise.');
    });
    await check('the breakdown opens, then Next goes to Drill 3', async () => {
      await page.locator('.check .breakdown summary').click();
      assert.ok(await page.locator('.check .breakdown-body').isVisible());
      assert.equal(norm(await page.locator('[data-after] .primary').textContent()), 'Next: Drill 3');
    });
    await check('home shows progress and continues at the next drill', async () => {
      await page.locator('[data-nav="home"]').click();
      await page.waitForSelector('.home');
      assert.equal(norm(await page.locator('.home .primary').textContent()), 'Continue Drill 3');
      assert.equal(norm(await page.locator('.progress').textContent()), '1 of 14 drills checked');
      const statuses = (await page.locator('.row-status').allTextContents()).map(norm);
      assert.deepEqual(statuses.slice(0, 3), ['Read', 'Checked', 'Not started']);
    });
    await check('a half-done drill shows "In progress" and Continue goes back to it', async () => {
      await go(page, '#/drill/5');
      await page.locator('[data-field="5-means"]').fill('Started.');
      await go(page, '#/');
      assert.equal(norm(await page.locator('.row').nth(4).locator('.row-status').textContent()), 'In progress');
      assert.equal(norm(await page.locator('.home .primary').textContent()), 'Continue Drill 5');
    });
    await check('everything survives a reload', async () => {
      await page.reload();
      await go(page, '#/drill/2');
      assert.equal(await page.locator('[data-field="2-means"]').inputValue(), 'An example of a premise that supports the conclusion.');
      assert.equal(await page.locator('.check').count(), 1);
      assert.equal(await page.locator('[data-mark="2-3"]').getAttribute('aria-pressed'), 'true');
    });
    await check('a typed keyword list is kept when more words are underlined', async () => {
      await page.locator('[data-field="2-keys"]').fill('my own list');
      await page.locator('[data-mark="2-12"]').click();
      assert.equal(await page.locator('[data-field="2-keys"]').inputValue(), 'my own list');
    });
    await check('no page errors', async () => assert.deepEqual(page.errors, []));
    await ctx.close();
  }

  console.log('\nwork saved in the chapter book');
  {
    const book = {
      // The old snapshot, then newer per-drill records over it, as the book saved them.
      'keyword-book-v2': JSON.stringify({ fields: { '3-means': 'old snapshot text', '4-must': 'kept from snapshot' }, marks: { '3-2': true, '3-6': true }, keysOwn: {}, anchor: 'drill-3', toured: true }),
      'keyword-book-v2:field:3-means': JSON.stringify('newer record text'),
      'keyword-book-v2:mark:3-6': JSON.stringify(false),
      'keyword-book-v2:mark:3-3': JSON.stringify(true),
      'keyword-book-v2:keywords:6': JSON.stringify({ text: 'principle, validity', own: true }),
      'keyword-book-v2:field:6-must': JSON.stringify('The argument questions a principle.'),
      'keyword-book-v2:position': JSON.stringify({ anchor: 'drill-5', position: null }),
      'keyword-book-v2:toured': 'true'
    };
    const { ctx, page } = await open({}, book);
    await check('answers, underlines and own keyword lists come over on the first open', async () => {
      const s = await saved(page);
      assert.ok(s, 'nothing saved');
      assert.equal(s.fields['3-means'], 'newer record text');
      assert.equal(s.fields['4-must'], 'kept from snapshot');
      assert.equal(s.fields['6-must'], 'The argument questions a principle.');
      assert.equal(s.fields['6-keys'], 'principle, validity');
      assert.ok(s.keysOwn['6']);
      assert.deepEqual(Object.keys(s.marks).filter(k => s.marks[k]).sort(), ['3-2', '3-3']);
      assert.equal(s.fields['3-keys'], 'used to');
      assert.ok(!s.rebuildKeys, 'the rebuild list was saved');
    });
    await check('imported drills show as in progress, not checked', async () => {
      const rows = (await page.locator('.row-status').allTextContents()).map(norm);
      assert.deepEqual([rows[2], rows[3], rows[5]], ['In progress', 'In progress', 'In progress']);
      assert.equal(norm(await page.locator('.progress').textContent()), '14 practice drills');
    });
    await check('the book\'s own records are left exactly as they were', async () => {
      const now = await page.evaluate(keys => Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])), Object.keys(book));
      assert.deepEqual(now, book);
    });
    await check('the import runs once: later book changes do not overwrite the workbook', async () => {
      await page.evaluate(() => localStorage.setItem('keyword-book-v2:field:3-means', JSON.stringify('changed in the book later')));
      await page.reload();
      assert.equal((await saved(page)).fields['3-means'], 'newer record text');
      await go(page, '#/drill/3');
      assert.equal(await page.locator('[data-field="3-means"]').inputValue(), 'newer record text');
    });
    await check('no page errors', async () => assert.deepEqual(page.errors, []));
    await ctx.close();
  }
  {
    const { ctx, page } = await open({}, { 'keyword-book-v2': JSON.stringify({ fields: {}, marks: {}, keysOwn: {}, toured: true }), 'keyword-book-v2:toured': 'true', 'keyword-book-v2:mark:2-3': 'false' });
    await check('a book with no work in it imports nothing', async () => {
      assert.equal(await saved(page), null);
      assert.equal(norm(await page.locator('.home .primary').textContent()), 'Start with Example 1');
    });
    await ctx.close();
  }

  console.log('\nthe Keyword Manual');
  {
    const { ctx, page } = await open();
    await check('on a laptop it sits beside the drill', async () => {
      await go(page, '#/drill/4');
      if (await page.locator('#manual').isHidden()) await page.locator('.manual-toggle').click();
      const m = await page.locator('#manual').boundingBox();
      const d = await page.locator('.drill').boundingBox();
      assert.ok(m.x >= d.x + d.width - 1, 'the Manual covers the drill');
    });
    await check('a step button marks its steps', async () => {
      await page.locator('.field-must .step-ref').click();
      assert.deepEqual(await page.locator('#manual .mstep.is-focus').evaluateAll(els => els.map(e => e.dataset.step)), ['3', '4', '5']);
    });
    await check('closing it is remembered on the next visit', async () => {
      await page.locator('#manual .close').click();
      await page.reload();
      assert.ok(await page.locator('#manual').isHidden());
    });
    await ctx.close();
  }
  {
    const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await check('on a phone it is a sheet that keeps the answer choice in sight, and Escape closes it', async () => {
      await go(page, '#/drill/4');
      await page.locator('.field-means .step-ref').click();
      assert.ok(await page.locator('#manual').isVisible());
      assert.match(norm(await page.locator('[data-manual-context]').textContent()), /^Drill 4: It makes an observation/);
      const box = await page.locator('#manual').boundingBox();
      assert.ok(box.y > 60, 'the sheet covers the whole screen');
      assert.equal(await page.evaluate(() => document.activeElement?.className), 'close');
      await page.keyboard.press('Escape');
      assert.ok(await page.locator('#manual').isHidden());
      assert.equal(await page.evaluate(() => document.activeElement?.textContent.trim()), 'Steps 2 and 6', 'focus did not return to the step button');
    });
    await check('phone copy says Tap', async () => assert.match(await page.locator('.hint').textContent(), /^Tap /));
    await ctx.close();
  }

  console.log('\nsizes');
  for (const [w, h] of SIZES) {
    const phone = w < 600;
    const { ctx, page } = await open({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
    await check(`${w}x${h}: no sideways scroll, no text under 12.5px, nothing under the top bar`, async () => {
      for (const hash of ['#/', '#/drill/1', '#/drill/4']) {
        await go(page, hash);
        if (hash === '#/drill/4') { await page.locator('[data-field="4-means"]').fill('x'); await page.locator('[data-action="check"]').click(); await page.locator('.breakdown summary').click(); }
        const r = await page.evaluate(() => {
          const small = [...document.querySelectorAll('main *, #manual *')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12.5).map(e => e.className || e.tagName);
          return { wide: document.documentElement.scrollWidth > innerWidth + 1, small, bar: getComputedStyle(document.querySelector('.bar')).backgroundColor };
        });
        assert.ok(!r.wide, `${hash} scrolls sideways`);
        assert.deepEqual(r.small, [], `${hash} small text`);
        assert.ok(!/rgba\(.*, 0\.\d+\)/.test(r.bar), 'the top bar is see-through');
      }
    });
    await check(`${w}x${h}: tap targets on a drill are at least 36px tall`, async () => {
      await go(page, '#/drill/3');
      const small = await page.evaluate(() => [...document.querySelectorAll('.bar-link, .step-ref, .primary, .secondary, .close')]
        .filter(e => e.offsetParent).map(e => [e.textContent.trim(), Math.round(e.getBoundingClientRect().height)]).filter(([, hgt]) => hgt < 36));
      assert.deepEqual(small, []);
    });
    await check(`${w}x${h}: no page errors`, async () => assert.deepEqual(page.errors, []));
    await ctx.close();
  }

  console.log('\nold links');
  {
    const { ctx, page } = await open();
    await check('the old chapter-book address opens the workbook', async () => {
      await page.goto(`${ROOT}chapter-book/`);
      await page.waitForURL(/drills-first\/$/);
      assert.equal(norm(await page.locator('h1').textContent()), 'Keyword Extraction');
    });
    await check('the kept chapter book still opens', async () => {
      await page.goto(`${ROOT}chapter-book-v3-2026-12-05/`);
      assert.equal(await page.getByRole('button', { name: 'Open the book', exact: true }).count(), 1);
    });
    await check('the full manual opens from the workbook folder', async () => {
      const res = await page.goto(`${URL}manual.html`);
      assert.equal(res.status(), 200);
      assert.ok((await page.locator('body').innerText()).includes('extract any keywords'));
    });
    await ctx.close();
  }

  await browser.close();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASS');
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
