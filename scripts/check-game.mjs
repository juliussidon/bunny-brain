// Plays the built game in a real browser (installed Edge), with the live site's security headers.
// Usage: npm run build && npm run check:game -- <folder for screenshots> [only checks matching this]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

const DIST = path.resolve('dist');
const shots = process.argv[2] && path.resolve(process.argv[2]);
if (shots) fs.mkdirSync(shots, { recursive: true });

const headers = Object.fromEntries(fs.readFileSync(path.join(DIST, '_headers'), 'utf8').split(/^\/\*\s*$/m)[1].split('\n')
  .map((l) => l.match(/^\s+([\w-]+):\s*(.+)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
if (!headers['Content-Security-Policy']) throw new Error('No CSP in dist/_headers – run `npm run build` first.');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json' };
const server = http.createServer((req, res) => {
  let file = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { ...headers, 'Content-Type': TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://localhost:${server.address().port}`;

// Use the real graphics card: software 3D is so slow that timings become meaningless.
const browser = await chromium.launch({ channel: 'msedge', args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const flat = await chromium.launch({ channel: 'msedge', args: ['--disable-gpu', '--disable-3d-apis'] });

const assert = (ok, text) => { if (!ok) throw new Error(text); };
const node = (page, id) => page.locator(`[data-neuron="${id}"]`);
const state = (page, s) => page.waitForSelector(`#game[data-state="${s}"]`, { timeout: 30000 });
const message = (page) => page.locator('[data-message]').innerText();
const fast = async (page) => { await page.click('[data-speed]'); await page.click('[data-speed]'); };
const tap = async (page, a, b) => { await node(page, a).click(); await node(page, b).click(); };
const center = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const drag = async (page, a, b) => {
  await page.mouse.move(...await center(node(page, a).locator('.core')));
  await page.mouse.down();
  await page.mouse.move(...await center(node(page, b).locator('.core')), { steps: 8 });
  await page.mouse.up();
};
/** Until the clouds have opened and nothing is on its way any more. */
const arrive = (page) => page.waitForFunction(() => { const g = document.querySelector('#game'); return g.dataset.veil === 'open' && !g.inert; }, null, { timeout: 20000 });
/** From the title screen into the game; new players hear Mochi's introduction first. */
const enter = async (page) => {
  await arrive(page);
  if (await page.locator('[data-screen="title"]').count() === 0) return;
  await page.click('[data-play]');
  while (await page.locator('[data-screen="title"] [data-speech]').isVisible() && await page.locator('#game[data-veil="open"]').count()) await page.click('[data-speech-next]');
  await arrive(page);
};
/** Closes the card and, unless a check looks at them, clicks through the bubbles. */
const closeCard = async (page, bubbles = false) => {
  await enter(page);
  await page.click('[data-card-close]'); await page.waitForSelector('[data-card]:not([open])', { state: 'attached' });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))); // bubbles start after the card's close event
  for (let i = 0; !bubbles && i < 5 && await page.locator('.coach').isVisible(); i++) await page.click('[data-coach-next]');
};
const open = async (page, id, bubbles) => { await page.click('[data-levels]'); await page.click(`[data-level="${id}"]`); await closeCard(page, bubbles); };
/** 'a>b', 'a>b:-1' or 'a>b:2': connects and sets the wire up through its menu. */
const wire = async (page, spec) => {
  const [ends, weight = '1'] = spec.split(':'); const [a, b] = ends.split('>'); const w = Number(weight);
  const line = page.locator(`[data-wire="${ends}"]`), there = await line.count() > 0;
  if (!there) await tap(page, a, b);
  if (w === 1) return;
  const has = await line.getAttribute('aria-label');
  await line.focus(); await page.keyboard.press('Enter');
  if ((w < 0) !== has.includes('Blockiert')) await page.click('.wire-menu [data-sign]');
  if (has.includes('Stärke')) await page.click(`.wire-menu [data-strength="${Math.abs(w)}"]`);
  await page.keyboard.press('Escape');
};
const SOLUTIONS = JSON.parse(fs.readFileSync('scripts/solutions.json', 'utf8')); // the unit tests check the same ones
const solve = (id) => async (page) => {
  await page.click('[data-levels]'); await page.click(`[data-level="${id}"]`); await arrive(page); await page.waitForTimeout(50);
  await shot(page, `level-${id}-card`);
  await closeCard(page, true); await page.waitForTimeout(700); await shot(page, `level-${id}-bubble`);
  for (let i = 0; i < 5 && await page.locator('.coach').isVisible(); i++) await page.click('[data-coach-next]');
  await fast(page);
  await shot(page, `level-${id}-start`);
  for (const w of SOLUTIONS[id].split(' ')) {
    const [h, value] = w.split('=');
    if (!value) { await wire(page, w); continue; }
    const button = page.locator(`[data-threshold="${h}"]`);
    for (let i = 0; i < 3 && !(await button.innerText()).endsWith(value); i++) await button.click();
  }
  await page.click('[data-run]');
  await page.waitForTimeout(1500);
  await shot(page, `level-${id}-running`);
  await state(page, 'finished');
  assert((await message(page)).includes('Geschafft'), `${await message(page)}`);
  await page.waitForTimeout(300);
  await shot(page, `level-${id}-won`);
};
const learn = async (page, id) => { await open(page, id, true); await page.waitForTimeout(500); await shot(page, `learn-${id}-bubble`); await open(page, id); await page.waitForTimeout(700); await shot(page, `learn-${id}-start`); };
const weights = async (page) => (await page.locator('.wires text').allTextContents()).join();
const trained = (page) => page.waitForSelector('#game[data-phase="idle"]', { timeout: 60000 });
const test = async (page, wins) => {
  await page.click('[data-test]'); await page.waitForTimeout(100);
  await trained(page);
  assert((await message(page)).includes('Geschafft') === wins, `expected ${wins ? 'a win' : 'a failure'}: ${await message(page)}`);
};
/** Shows mushroom `i` and gives an answer. */
const foxTest = async (page, wanted) => { // luck plays a part, so it may take several tests
  for (let i = 0; i < 6; i++) { await page.click('[data-test]'); await page.waitForTimeout(100); await trained(page); const text = await message(page); if (wanted.test(text)) return; assert(/Dreimal erwischt|Mutig|Geduldig/.test(text), text); if (/Geschafft/.test(text)) await page.waitForTimeout(100); }
  throw new Error(`never: ${wanted}`);
};
const foxRun = async (page) => { await open(page, 30); await give(page, 'carrot', 5); await give(page, 'fox', -5); await page.click('[data-run]'); await trained(page); await foxTest(page, /Geschafft/); };
const teach = async (page, i, tasty) => { await page.click(`[data-shroom="${i}"]`); await page.waitForTimeout(150); await page.click(`[data-answer="${tasty ? 1 : 0}"]`); await page.waitForTimeout(1250); };
const give = (page, k, v) => page.click(`[data-points="${k}"][data-value="${v}"]`);
const run = async (page) => { await page.click('[data-run]'); await state(page, 'finished'); };
const shot = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, `${name}.png`) }); };

const LEVELS_ONLY = process.env.CHECK_LEVELS?.split(',').map(Number); // while fixing the layout of a few levels
async function fits(page, url, sizes) {
  const problems = [], keep = (width) => url === '/spiele/bunny-brain/' && [390, 667].includes(width); // pictures of a few sizes are enough to look at
  await page.goto(base + url); await closeCard(page);
  await open(page, 2); await fast(page);
  await tap(page, 'pathClear', 'walk'); await tap(page, 'rockAhead', 'jump'); await run(page);
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    await shot(page, `fit-${url.includes('en') ? 'en' : 'de'}-${width}x${height}`);
    const inspect = () => page.evaluate(() => {
      const out = [];
      const note = document.querySelector('.hint'), hint = note.checkVisibility() ? note.getBoundingClientRect() : { top: Infinity };
      if (document.documentElement.scrollWidth > innerWidth) out.push('page wider than screen');
      for (const e of document.querySelectorAll('#game button, #game a')) {
        if (!e.checkVisibility()) continue;
        const r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const name = e.textContent.trim();
        if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) out.push(`${name} outside`);
        if (!e.contains(hit)) out.push(`${name} covered`);
        if (e.matches('.neuron, .threshold') && r.bottom > hint.top + 3) out.push(`${name} under the hint`);
      }
      const side = note.parentElement.getBoundingClientRect();
      for (const e of document.querySelectorAll('.neuron .label')) { const r = e.getBoundingClientRect(); if (e.checkVisibility() && (r.right > side.right + 1 || r.left < side.left - 1)) out.push(`${e.textContent} cut off`); }
      const text = document.createRange(); text.selectNodeContents(document.querySelector('[data-message]'));
      for (const e of document.querySelectorAll('.helpers button')) { const q = e.getBoundingClientRect(); if (e.checkVisibility() && [...text.getClientRects()].some((r) => r.width && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 2 && q.top < r.bottom - 2)) out.push(`${e.textContent.trim()} covers the message`); }
      const boxes = [...document.querySelectorAll('.neuron, .threshold, .helpers button')].filter((e) => e.checkVisibility()).map((e) => [e.textContent.trim(), e.getBoundingClientRect()]);
      boxes.forEach(([a, r], i) => boxes.slice(i + 1).forEach(([b, q]) => { if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 2 && q.top < r.bottom - 2) out.push(`${a} overlaps ${b}`); }));
      return out;
    });
    await page.click('[data-levels]');
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))); // the map arranges itself when it opens
    const list = await page.evaluate(() => { const l = document.querySelector('#level-list'), wide = l.scrollWidth - l.clientWidth, b = document.querySelector('[data-forget]'); b.scrollIntoView(); const r = b.getBoundingClientRect(); return wide > 0 || r.right > innerWidth || r.bottom > innerHeight; });
    if (list) problems.push(`${url} ${width}x${height}: part of the level list cannot be reached`);
    if (keep(width)) await shot(page, `fit-list-${width}x${height}`);
    await page.keyboard.press('Escape');
    for (let id = 2; id <= 34; id++) {
      if (id > 2 && LEVELS_ONLY && !LEVELS_ONLY.includes(id)) continue;
      if (id > 2) {
        await page.evaluate((n) => document.querySelector(`[data-level="${n}"]`).click(), id); await arrive(page); await page.waitForSelector('[data-card][open]');
        const cut = await page.evaluate(() => { const c = document.querySelector('[data-card]'); return c.scrollHeight - c.clientHeight; });
        if (cut > 1) problems.push(`${url} ${width}x${height} level ${id}: card needs ${cut}px of scrolling`);
        await closeCard(page, true);
        for (let n = 1; n < 5 && await page.locator('.coach').isVisible(); n++) {
          const bad = await page.evaluate(() => {
            const r = document.querySelector('.coach').getBoundingClientRect(), t = document.querySelector('.spot .core, .spot:not(.neuron)')?.getBoundingClientRect(), out = [];
            if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) out.push('bubble outside');
            if (t) { const over = Math.max(0, Math.min(r.right, t.right) - Math.max(r.left, t.left)) * Math.max(0, Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top)); if (over > 0.15 * t.width * t.height) out.push(`bubble covers ${Math.round(100 * over / t.width / t.height)}% of what it explains`); }
            return out;
          });
          if (bad.length) problems.push(`${url} ${width}x${height} level ${id} bubble ${n}: ${bad.join(', ')}`);
          if (keep(width)) await shot(page, `fit-${url.includes('en') ? 'en' : 'de'}-${width}x${height}-level${id}-bubble${n}`);
          await page.click('[data-coach-next]');
        }
      }
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
      if (keep(width)) await shot(page, `fit-${url.includes('en') ? 'en' : 'de'}-${width}x${height}-level${id}`);
      const found = await inspect();
      if (id === 24) { // fullest once all three sliders are there
        for (const [k, v] of [['bias', 1], ['red', -3]]) await page.locator(`[data-dial="${k}"]`).fill(String(v));
        await page.waitForTimeout(150); found.push(...await inspect());
        if (keep(width)) await shot(page, `fit-${url.includes('en') ? 'en' : 'de'}-${width}x${height}-level24-full`);
      }
      if (found.length) problems.push(`${url} ${width}x${height} level ${id}: ${found.join(', ')}`);
    }
    await page.evaluate(() => document.querySelector('[data-level="2"]').click()); await closeCard(page);
  }
  assert(problems.length === 0, problems.join(' / '));
}

const checks = {
  ...Object.fromEntries(Object.keys(SOLUTIONS).map((id) => [`level ${id} through the interface`, solve(Number(id))])),
  async 'title screen, introduction and way back in'(page) {
    const title = page.locator('[data-title]'), outside = () => page.evaluate(() => [...document.querySelectorAll('.title button, .title p, .links a')].filter((e) => e.checkVisibility()).filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || (e.matches('button, a') && !e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))); }).map((e) => e.textContent.trim()).join());
    await page.evaluate(() => localStorage.clear());
    for (const url of ['/spiele/bunny-brain/', '/en/games/bunny-brain/']) for (const [width, height] of [[1440, 900], [390, 664], [360, 560], [667, 375], [844, 390]]) {
      await page.evaluate(() => localStorage.clear());
      await page.setViewportSize({ width, height }); await page.goto(base + url); await arrive(page);
      assert(await title.isVisible() && await page.locator('[data-who]').isHidden() && await page.locator('[data-card]').isHidden(), 'no clean title screen for a new player');
      assert(await outside() === '', `${url} ${width}x${height}: cut off or covered: ${await outside()}`);
      await page.click('[data-play]');
      for (let i = 0; i < 2; i++) { assert(await outside() === '', `${url} ${width}x${height} bubble ${i}: ${await outside()}`); await shot(page, `title-${url.length}-${width}-${i}`); await page.click('[data-speech-next]'); }
      await arrive(page); await page.waitForSelector('[data-card][open]');
      assert(await title.isHidden() && await page.locator('[data-card]').isVisible(), 'the introduction does not lead into level 1');
    }
    await page.setViewportSize({ width: 1440, height: 900 }); await page.goto(base + '/spiele/bunny-brain/'); await closeCard(page); await tap(page, 'pathClear', 'walk'); await run(page); await page.reload(); await arrive(page);
    assert((await page.locator('[data-play]').innerText()).trim() === 'Weiterspielen' && await page.locator('[data-who]').isVisible(), 'a returning player is greeted like a new one');
    await page.click('[data-play]'); await arrive(page); await page.waitForSelector('[data-card][open]'); assert( await page.locator('[data-speech]').isHidden(), 'continue does not lead straight into the game');
  },
  async 'the clouds cover loading, and quick or repeated clicks do no harm'(page) {
    await page.evaluate(() => { for (const id of [21, 7, 3]) document.querySelector(`[data-level="${id}"]`).click(); });
    assert(await page.evaluate(() => { const g = document.querySelector('#game'); return g.dataset.veil === 'shut' && g.inert && !document.querySelector('[data-card]').open; }), 'the clouds do not close at once');
    await page.waitForTimeout(330); await shot(page, 'veil');
    await arrive(page); await page.waitForSelector('[data-card][open]');
    assert(await page.locator('[data-level-number]').innerText() === 'Level 21', 'the first click does not count');
    await page.waitForTimeout(500);
    assert(await page.evaluate(() => getComputedStyle(document.querySelector('.veil')).visibility) === 'hidden', 'clouds stay in the way');
  },
  async 'winning is celebrated and the level map works'(page) {
    await tap(page, 'pathClear', 'walk'); await run(page);
    assert(await page.locator('.wire.won').count() === 1 && await page.locator('.neuron.won').count() === 2, 'the winning connection does not light up');
    await shot(page, 'celebrate'); await page.click('[data-reset]');
    assert(await page.locator('.won').count() === 0, 'the glory stays after a reset');
    await page.click('[data-levels]'); await page.waitForTimeout(200);
    const map = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-level]')].map((e) => e.getBoundingClientRect()); let hits = 0; b.forEach((r, i) => b.slice(i + 1).forEach((q) => { if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) hits++; })); return { hits, count: b.length, prize: document.querySelectorAll('.solved').length }; });
    assert(map.hits === 0 && map.count === 34 && map.prize === 1, `map: ${JSON.stringify(map)}`);
    await page.click('.shut'); assert(await page.locator('#level-list').isHidden(), 'the map does not close');
  },
  async 'the wire menu and threshold change the network'(page) {
    await open(page, 15);
    assert(await page.locator('.wire-menu').isHidden(), 'menu open too early');
    await open(page, 5); await page.locator('[data-wire]').focus(); await page.keyboard.press('Enter');
    assert(await page.locator('.wire-menu .strength').isHidden(), 'strength offered before level 8');
    await open(page, 13);
    assert(await page.locator('[data-threshold="h1"]').isDisabled(), 'threshold offered before level 14');
    await open(page, 15);
    await wire(page, 'lampLeft>h2:-3');
    assert(/Blockiert, Stärke 3/.test(await page.locator('[data-wire="lampLeft>h2"]').getAttribute('aria-label')), 'sign or strength not stored');
    await page.click('[data-threshold="h1"]');
    assert((await page.locator('[data-threshold="h1"]').innerText()) === 'Schwelle 2', 'threshold did not change');
    await open(page, 1); await open(page, 15);
    assert((await page.locator('[data-threshold="h1"]').innerText()) === 'Schwelle 2' && await page.locator('.wire.block').count() === 1, 'level forgot its network');
  },
  async 'card, bubbles, pointer and tips'(page) {
    const bubble = page.locator('.coach'), next = () => page.click('[data-coach-next]');
    await page.reload(); await enter(page);
    assert(await page.locator('[data-card]').isVisible(), 'no card at the start');
    assert(await bubble.isHidden(), 'bubble behind the card');
    await page.keyboard.press('Escape'); await page.waitForTimeout(900);
    assert(await bubble.isVisible() && await page.locator('.pointer').isVisible(), 'no bubble or pointer after the card');
    await shot(page, 'bubble-connect');
    for (const n of [1, 2, 3, 1]) { await page.click('[data-tip]'); assert((await message(page)).startsWith(`Tipp ${n} von 3`), await message(page)); }
    await tap(page, 'pathClear', 'walk'); await page.waitForTimeout(100);
    assert(await bubble.isHidden() && await page.locator('.pointer').isHidden(), 'bubble stays after the first connection');
    await page.click('[data-task]');
    assert(await page.locator('[data-card]').isVisible(), 'the task button does not open the card');
    await closeCard(page);
    await open(page, 5, true);
    assert(await page.locator('.wire.block').count() === 1 && (await bubble.innerText()).includes('Rote Verbindungen'), 'the red connection is not explained at the start');
    await next(); assert((await bubble.innerText()).includes('sendet immer'), 'second bubble missing');
    await page.click('[data-step]'); assert(await bubble.isHidden(), 'bubble stays during a run');
    await open(page, 6, true); await next();
    assert(await page.locator('.pointer').isHidden(), 'pointer points at a wire that does not exist');
    await tap(page, 'gateClosed', 'jump'); await page.waitForTimeout(100);
    assert(await page.locator('.pointer').isVisible(), 'pointer does not show how to change a wire');
    await open(page, 14, true); await page.waitForTimeout(900); await shot(page, 'bubble-threshold');
    await page.click('[data-threshold="h1"]'); assert(await bubble.isHidden(), 'bubble stays after changing the threshold');
  },
  async 'progress is saved, broken saves are ignored, deleting works'(page) {
    await tap(page, 'pathClear', 'walk'); await run(page); await open(page, 2); await tap(page, 'pathClear', 'left');
    await page.reload(); await enter(page);
    assert(await page.locator('[data-level-number]').innerText() === 'Level 2', 'wrong level after reload');
    await closeCard(page);
    assert(await page.locator('[data-wire="pathClear>left"]').count() === 1, 'wiring lost');
    await page.click('[data-levels]');
    assert(await page.locator('.solved').count() === 1, 'solved level lost');
    await shot(page, 'level-list');
    await page.click('[data-forget]'); assert((await page.locator('[data-forget]').innerText()).includes('Wirklich'), 'deletes without asking');
    await page.click('[data-forget]'); await closeCard(page);
    assert(await page.evaluate(() => localStorage.getItem('bunny-brain')) === null && await page.locator('.solved').count() === 0 && await page.locator('[data-wire]').count() === 0, 'progress not deleted');
    await page.evaluate(() => localStorage.setItem('bunny-brain', '{"last":3,"nets":{"3":{"wires":[{"from":"x"}]}}}'));
    await page.reload(); await closeCard(page);
    assert(await page.locator('[data-level-number]').innerText() === 'Level 3', 'broken save stops the game');
  },
  async 'fixed wiring can only be adjusted'(page) {
    await open(page, 9);
    await tap(page, 'always', 'jump'); assert(await page.locator('[data-wire]').count() === 5, 'a connection was added');
    await page.locator('[data-wire="gateClosed>walk"]').focus(); await page.keyboard.press('Delete');
    assert(await page.locator('[data-wire]').count() === 5, 'a connection was deleted');
    await page.keyboard.press('Enter'); assert(await page.locator('.wire-menu .remove').isHidden(), 'delete offered');
  },
  async 'all three ways around the rock win'(page) {
    for (const way of ['jump', 'left', 'right']) {
      await page.reload(); await closeCard(page); await open(page, 2); await fast(page);
      await tap(page, 'pathClear', 'walk'); await tap(page, 'rockAhead', way);
      await page.click('[data-run]'); await page.waitForTimeout(880); await shot(page, `way-${way}`);
      await state(page, 'finished');
      assert((await message(page)).includes('Geschafft'), `${way}: ${await message(page)}`);
      await shot(page, `way-${way}-won`);
    }
  },
  async 'learn 24: one slider after the other'(page) {
    await learn(page, 24);
    const set = (k, v) => page.locator(`[data-dial="${k}"]`).fill(String(v)), rows = () => page.locator('[data-dial-row]:visible').count(), title = () => page.locator('[data-dial-title]').innerText();
    assert(await rows() === 1 && /Schritt 1/.test(await title()), 'more than one slider at the start');
    await page.click('[data-test]'); assert(/alle drei Schritte/.test(await message(page)), await message(page));
    await set('bias', 1); assert(await rows() === 2 && /Schritt 2.*4 von 8/.test(await title()), await title()); await page.waitForTimeout(300); await shot(page, 'learn-24-step2');
    await set('red', -3); assert(await rows() === 3 && /Schritt 3/.test(await title()), await title()); await page.waitForTimeout(300); await shot(page, 'learn-24-step3');
    const hearts = () => page.locator('.hearts svg:not(.lost)').count();
    assert(await page.locator('.hearts').isVisible() && await hearts() === 3, 'no hearts in the third step');
    await test(page, false); assert(/Keine Herzen mehr/.test(await message(page)) && await hearts() === 0, 'passes without the third slider'); await shot(page, 'learn-24-hearts-gone');
    await set('size', 2); assert(await hearts() === 3, 'the hearts do not come back');
    await set('size', 6); await set('red', -6); await set('bias', -2); assert(/8 von 8/.test(await title()), await title()); await page.waitForTimeout(200); await shot(page, 'learn-24-ready');
    await test(page, true); assert(await hearts() === 3, 'hearts lost without a mistake'); await shot(page, 'learn-24-won');
    await set('bias', -1.5); assert(await page.locator('[data-next]').isVisible(), 'no way on after touching a control of a solved level');
    await page.click('[data-reset]'); assert(await rows() === 1 && await page.locator('.hearts').isHidden(), 'reset does not start over');
  },
  async 'learn 25: showing three mushrooms'(page) {
    await open(page, 25, true); await page.click('[data-shroom="0"]'); assert(/Tippe einen Pilz/.test(await page.locator('.coach p').innerText()), 'bubble gone too early');
    await page.click('[data-answer="1"]'); assert(/helle/.test(await page.locator('.coach p').innerText()), 'the bubble does not move on');
    await learn(page, 25);
    await page.click('[data-answer="1"]'); assert(/Tippe zuerst/.test(await message(page)), await message(page));
    await page.click('[data-test]'); assert(/zuerst 3 Pilze/.test(await message(page)), await message(page));
    await page.click('[data-shroom="1"]'); await page.waitForTimeout(700); await shot(page, 'learn-25-asked'); await page.click('[data-answer="1"]'); await page.waitForTimeout(500); await shot(page, 'learn-25-told'); await page.waitForTimeout(700);
    await teach(page, 2, true); await teach(page, 4, true);
    await page.click('[data-shroom="7"]'); assert(/Mehr als 3/.test(await message(page)), await message(page));
    await page.click('[data-test]'); await page.waitForTimeout(3500); await shot(page, 'learn-25-testing'); await trained(page); assert(/nur eine Sorte/.test(await message(page)), await message(page)); await shot(page, 'learn-25-failed');
    await page.click('[data-shroom="2"]'); assert(/Zurückgenommen/.test(await message(page)), await message(page)); await page.click('[data-shroom="4"]'); await teach(page, 0, false);
    await teach(page, 7, true); await test(page, false); assert(/Mindestens eine/.test(await message(page)), await message(page));
    await page.click('[data-shroom="7"]'); await teach(page, 7, false); await shot(page, 'learn-25-ready');
    await test(page, true); await shot(page, 'learn-25-won');
  },
  async 'learn 26: turning wrong signs'(page) {
    await learn(page, 26);
    await test(page, false); await shot(page, 'learn-26-failed');
    const before = await weights(page);
    await page.click('[data-shroom="1"]'); await page.waitForTimeout(400); await shot(page, 'learn-26-turned'); await page.waitForTimeout(1000); assert(await weights(page) !== before, 'turning a sign changes nothing');
    for (const i of [3, 6]) await page.click(`[data-shroom="${i}"]`);
    await test(page, true); await shot(page, 'learn-26-won'); // tested at once: the learning must be finished first
  },
  async 'learn 27: neurons for two bushes'(page) {
    await learn(page, 27);
    const pick = (bush, n) => page.click(`[data-of="${bush}"][data-count="${n}"]`), train = async () => { await page.click('[data-run]'); await trained(page); };
    await train(); await shot(page, 'learn-27-one'); await test(page, false); assert(/beiden Büschen/.test(await message(page)), await message(page));
    await pick('red', 4); await pick('blue', 3); assert(/höchstens 2/.test(await message(page)) && /5 von 6/.test(await page.locator('[data-budget]').innerText()), await message(page));
    await pick('blue', 2); await train(); await test(page, false); assert(/blauen Busch/.test(await message(page)), await message(page)); await shot(page, 'learn-27-blue');
    await pick('red', 2); await pick('blue', 4); await page.click('[data-run]'); await page.waitForTimeout(3000); await shot(page, 'learn-27-training');
    await trained(page); await shot(page, 'learn-27-trained'); await page.click('[data-test]'); await page.waitForTimeout(5200); await shot(page, 'learn-27-testing'); await trained(page);
    assert(/Geschafft/.test(await message(page)), await message(page)); await shot(page, 'learn-27-won');
  },
  async 'learn 28: handing out points'(page) {
    await learn(page, 28);
    await give(page, 'step', 1); await page.click('[data-run]'); await trained(page); await test(page, false);
    assert(/sammelt lieber Punkte/.test(await message(page)), await message(page)); await shot(page, 'learn-28-dance');
    await give(page, 'step', 0); await give(page, 'carrot', 5); await give(page, 'bump', -5); await page.click('[data-run]');
    await page.click('[data-tip]'); await page.waitForTimeout(1500); assert(/^Tipp/.test(await message(page)), 'the tip vanished during training');
    await page.waitForTimeout(4500); await shot(page, 'learn-28-training'); await trained(page); await shot(page, 'learn-28-trained');
    await test(page, true); await shot(page, 'learn-28-won');
  },
  async 'learn 29: the cheater'(page) {
    await learn(page, 29);
    await page.click('[data-test]'); assert(/noch nichts gelernt/.test(await message(page)), await message(page));
    await page.click('[data-run]'); await page.waitForTimeout(6000); await shot(page, 'learn-29-training'); await trained(page); await test(page, false);
    assert(/Erwischt!/.test(await message(page)), await message(page)); await shot(page, 'learn-29-cheat');
    await give(page, 'clover', 0); await page.click('[data-run]'); await trained(page); await test(page, true); await shot(page, 'learn-29-won');
  },
  async 'learn 30: brave or careful'(page) {
    await learn(page, 30);
    await page.click('[data-run]'); assert(/Verteil zuerst Punkte/.test(await message(page)), await message(page));
    await give(page, 'carrot', 5); await give(page, 'fox', -5); await page.click('[data-run]'); await page.waitForTimeout(5000); await shot(page, 'learn-30-training'); await trained(page);
    await page.click('[data-test]'); await page.waitForTimeout(2600); await shot(page, 'learn-30-fox'); await trained(page);
    if (!/Geduldig/.test(await message(page))) await foxTest(page, /Geduldig/);
    await shot(page, 'learn-30-patient');
    await give(page, 'fox', 0); await give(page, 'carrot', 10); await give(page, 'step', -1); await page.click('[data-run]'); await trained(page); await foxTest(page, /Mutig/); await shot(page, 'learn-30-brave');
  },
  async 'learn 31: placing flags'(page) {
    await learn(page, 31);
    await page.click('[data-run]'); await trained(page); await test(page, false); assert(/nie erreicht/.test(await message(page)), await message(page)); await shot(page, 'learn-31-failed');
    for (const x of [4, 7, 11]) await page.click(`[data-flag="${x}"]`);
    await page.click('[data-flag="1"]'); assert(/nur 3 Fahnen/.test(await message(page)) && await page.locator('[data-flag][aria-pressed="true"]').count() === 3, 'a fourth flag');
    await page.waitForTimeout(300); await shot(page, 'learn-31-flags');
    await page.click('[data-run]'); await trained(page); await test(page, true); await shot(page, 'learn-31-won');
  },
  async 'learn 32: the race'(page) {
    await learn(page, 32);
    await give(page, 'step', 1); await give(page, 'bump', -5); await page.click('[data-run]'); await page.waitForTimeout(5000); await shot(page, 'learn-32-training'); await trained(page); await test(page, false);
    assert(/nicht langsamer/.test(await message(page)), await message(page));
    await give(page, 'step', 0); await give(page, 'carrot', 10); await page.click('[data-run]'); await page.waitForTimeout(1500); await page.click('[data-test]'); assert(/wenn beide 500 Mal/.test(await message(page)), await message(page)); await trained(page);
    await page.click('[data-test]'); await page.waitForTimeout(3600); await shot(page, 'learn-32-racing'); await trained(page);
    assert(/Mochi: 8 Schritte. Krümel: 10/.test(await message(page)), await message(page)); await shot(page, 'learn-32-won');
  },
  async 'learn 33: key and gate'(page) {
    await learn(page, 33);
    await page.click('[data-run]'); assert(/Verteil zuerst Punkte/.test(await message(page)), await message(page));
    await give(page, 'key', 5); await page.click('[data-run]'); await page.waitForTimeout(6000); await shot(page, 'learn-33-training'); await trained(page); await test(page, false); assert(/legt ihn hin/.test(await message(page)), await message(page)); await shot(page, 'learn-33-cheat');
    await give(page, 'key', 0); await give(page, 'lock', 5); await give(page, 'carrot', 5); await page.click('[data-run]'); await trained(page);
    await page.click('[data-test]'); await page.waitForTimeout(5000); await shot(page, 'learn-33-carrying'); await trained(page); assert(/Reihenfolge gelernt/.test(await message(page)), await message(page)); await shot(page, 'learn-33-won');
  },
  async 'learn 34: the unknown path'(page) {
    await learn(page, 34);
    const pick = (i) => page.click(`[data-route="${i}"]`);
    await page.click('[data-run]'); assert(/zuerst 3 Übungswege/.test(await message(page)), await message(page));
    for (const i of [0, 1, 2]) await pick(i); await pick(3); assert(/schon 3 Wege/.test(await message(page)), await message(page)); await page.waitForTimeout(300); await shot(page, 'learn-34-picked');
    await page.click('[data-run]'); await page.waitForTimeout(5000); await shot(page, 'learn-34-training'); await trained(page); await test(page, false); assert(/Neu für ihn: „Lücke rechts“/.test(await message(page)), await message(page)); await shot(page, 'learn-34-failed');
    await pick(0); await pick(2); await pick(3); await pick(4); await page.click('[data-run]'); await trained(page); await test(page, true); await shot(page, 'learn-34-won');
  },
  async 'skipping a level'(page) {
    const skip = page.locator('.skip'), at = () => page.locator('[data-level-number]').innerText();
    await skip.click(); await arrive(page); await page.waitForSelector('[data-card][open]'); assert(await at() === 'Level 2' && await page.locator('[data-card]').isVisible(), await at()); await closeCard(page);
    assert(await page.locator('.solved').count() === 0, 'a skipped level counts as solved');
    await open(page, 1); await tap(page, 'pathClear', 'walk'); await run(page); assert(await skip.isHidden() && await page.locator('[data-next]').isVisible(), 'skip and next at the same time');
    await open(page, 23); await skip.click(); await closeCard(page); assert(await at() === 'Level 24', await at()); await skip.click(); await closeCard(page); assert(await at() === 'Level 25', await at());
    await open(page, 34); assert(await skip.isHidden(), 'the last level cannot be skipped');
  },
  async 'the button that matters next glows'(page) {
    const cue = () => page.evaluate(() => [...document.querySelectorAll('[data-cue]')].map((e) => ['run', 'test', 'next'].find((k) => k in e.dataset)).join()), is = (what, ms = 0) => page.waitForFunction((w) => [...document.querySelectorAll('[data-cue]')].map((e) => ['run', 'test', 'next'].find((k) => k in e.dataset)).join() === w, what, { timeout: ms + 1500 });
    const tint = (s) => page.evaluate((q) => getComputedStyle(document.querySelector(q)).backgroundColor, s);
    await page.waitForTimeout(700); assert(await cue() === '', 'glows before there is anything to run');
    await tap(page, 'pathClear', 'walk'); await is('run'); const start = await tint('[data-run]'); await shot(page, 'cue-run');
    await page.click('[data-run]'); assert(await cue() === '', 'glows during the run'); await state(page, 'finished'); await is('next'); await shot(page, 'cue-next');
    assert(await tint('[data-next]') !== start, 'start and next level have the same colour');
    await page.click('[data-next]'); await arrive(page); await page.waitForSelector('[data-card][open]'); assert(await cue() === '', 'still glowing in the next level'); await closeCard(page); await fast(page);
    await tap(page, 'pathClear', 'walk'); assert(await cue() === '', 'level 2 gives no time to go on wiring'); await is('run', 2500);
    await run(page); await page.waitForTimeout(3000); assert(await cue() === '', 'glows although nothing was changed after a failure');
    await tap(page, 'rockAhead', 'jump'); await is('run', 2500); await page.click('[data-clear]'); await page.waitForTimeout(3000); assert(await cue() === '', 'glows without connections');
    await open(page, 28); await give(page, 'carrot', 5); await is('run', 1500); await page.click('[data-run]'); assert(await cue() === '', 'glows during training'); await trained(page); await is('test');
    await test(page, true); await is('next');
    await open(page, 26); await page.waitForTimeout(2000); assert(await cue() === '', 'test glows before a sign was turned'); await page.click('[data-shroom="1"]'); await is('test', 1500);
  },
  async 'the menu holds the links'(page) {
    const menu = page.locator('#game-menu');
    assert(await menu.isHidden() && await page.locator('.links').isHidden(), 'links in the way during the game');
    for (const [width, height] of [[1440, 900], [360, 640], [667, 375]]) {
      await page.setViewportSize({ width, height }); await page.click('[data-menu]');
      const off = await menu.evaluate((m) => [...m.querySelectorAll('a')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth || r.bottom > innerHeight || !e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }).length);
      assert(off === 0 && await menu.locator('a').count() === 4 && await menu.locator('a[href*="impressum"]').isVisible(), `menu at ${width}x${height}`);
      assert(await page.evaluate(() => document.querySelector('[data-menu] svg').getBoundingClientRect().width) > 18, 'menu picture too small'); await page.keyboard.press('Escape');
    }
    assert(await menu.isHidden(), 'the menu does not close');
  },
  async 'resetting the connections, and undoing it'(page) {
    const clear = page.locator('[data-clear]'), wires = () => page.locator('[data-wire]').count(), off = async () => await clear.getAttribute('aria-disabled') === 'true';
    assert(await off(), 'something to reset in an untouched level');
    await open(page, 15); await fast(page);
    for (const w of SOLUTIONS[15].split(' ')) await wire(page, w);
    await page.click('[data-threshold="h1"]'); assert(!(await off()), 'nothing to reset after wiring');
    await shot(page, 'clear-before'); await clear.click(); await shot(page, 'clear-after');
    assert(await wires() === 2 && (await page.locator('[data-threshold="h1"]').innerText()) === 'Schwelle 1', 'connections or threshold left');
    assert(await clear.innerText() === 'Rückgängig', await clear.innerText());
    await clear.click(); assert(await wires() === 5 && (await page.locator('[data-threshold="h1"]').innerText()) === 'Schwelle 2' && await page.locator('.wire.block').count() === 1, 'undo does not bring everything back');
    await page.click('[data-run]'); await page.waitForTimeout(200); await clear.click(); await state(page, 'editing'); assert(await wires() === 2, 'not reset during a run');
    await tap(page, 'lampLeft', 'walk'); assert(await clear.innerText() === 'Verbindungen zurücksetzen', 'undo offered after a new connection');
    await clear.click(); await page.reload(); await closeCard(page); assert(await wires() === 2 && await off(), 'the old connections came back');
    await open(page, 9); await wire(page, 'gateClosed>walk:-3'); const now = await page.locator('[data-wire="gateClosed>walk"]').getAttribute('aria-label');
    await clear.click(); assert(await wires() === 5 && await page.locator('[data-wire="gateClosed>walk"]').getAttribute('aria-label') !== now && await clear.innerText() === 'Rückgängig', 'the given connections are not as at the start');
    await open(page, 13); assert(await wires() === 2 && await off(), 'the connections of level 13 are missing');
    await open(page, 28); assert(await clear.isHidden(), 'offered in training');
  },
  async 'reset in training starts really afresh'(page) {
    const on = () => page.locator('.lab [aria-pressed="true"]').count();
    for (const [id, change] of [[27, () => page.click('[data-of="red"][data-count="3"]')], [28, () => give(page, 'carrot', 5)], [31, () => page.click('[data-flag="4"]')], [34, () => page.click('[data-route="1"]')]]) {
      await open(page, id); const values = () => page.evaluate(() => [...document.querySelectorAll('.lab [aria-pressed="true"]')].map((e) => JSON.stringify(e.dataset)).join()), first = await values();
      await change(); assert(await values() !== first, `level ${id}: the choice does not show`);
      await page.click('[data-reset]'); assert(await values() === first, `level ${id}: ${await on()} choices left after the reset`);
    }
  },
  async 'everyday: a wrong decision is explained'(page) {
    await open(page, 20); await fast(page);
    await tap(page, 'dry', 'water'); await run(page);
    assert(/Falsche Aktion.*nichts tun.*Trocken.*Regen/s.test(await message(page)), await message(page)); await shot(page, 'everyday-wrong');
    await open(page, 21); await tap(page, 'snout', 'hide'); await page.click('[data-step]'); await page.waitForTimeout(450); await shot(page, 'everyday-hiding'); await state(page, 'finished');
    assert(/Richtig wäre hier: Winken/.test(await message(page)), await message(page));
  },
  async 'sound: chosen moments only, and the speaker button silences everything'(page) {
    await page.addInitScript(() => { window.played = 0; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { window.played++; return start.apply(this, a); }; });
    await page.reload(); await closeCard(page); await open(page, 7); const count = () => page.evaluate(() => window.played);
    assert(await count() > 0, 'nothing is heard');
    assert(await page.locator('[data-sound]').getAttribute('aria-label') === 'Ton ausschalten', 'wrong label');
    await page.click('[data-sound]'); const before = await count();
    await tap(page, 'pathClear', 'walk'); await run(page);
    assert(await count() === before, 'still heard although it is off');
    await page.reload(); await arrive(page); assert(await page.locator('[data-sound]').getAttribute('data-sound') === 'off', 'the choice is forgotten');
  },
  async 'level 21: fox and badger vanish, hedgehog and chipmunk stay'(page) {
    await open(page, 21); for (const [a, b] of [['tail', 'hide'], ['snout', 'wave']]) await tap(page, a, b);
    await run(page); await shot(page, 'visitors-smoke'); assert(/Falsche Aktion/.test(await message(page)), await message(page));
  },
  async 'leaving and resetting during training'(page) {
    await open(page, 27);
    const curve = async () => (await page.locator('.lab .map').allInnerTexts()).join(), first = await curve();
    await page.click('[data-run]'); await page.waitForTimeout(900); await page.click('[data-reset]');
    assert(await curve() === first, 'reset keeps the trained weights');
    await page.click('[data-run]'); await page.waitForTimeout(700); await page.click('[data-run]'); assert(/Angehalten/.test(await message(page)), await message(page)); await page.click('[data-test]'); await page.waitForTimeout(500);
    await open(page, 25); await page.click('[data-shroom="1"]'); await page.click('[data-answer="1"]'); await open(page, 32); await page.click('[data-run]'); await page.waitForTimeout(700);
    await open(page, 1); await fast(page); await tap(page, 'pathClear', 'walk'); await run(page);
    assert((await message(page)).includes('Geschafft'), await message(page));
    await page.waitForTimeout(1500);
    assert((await message(page)).includes('Geschafft') && await page.locator('.lab').isHidden() && await page.locator('.thought').isHidden(), 'the old training went on in another level');
  },
  async 'level 1 by dragging (German, desktop)'(page) {
    await shot(page, 'desktop-1-start');
    await drag(page, 'pathClear', 'walk');
    const before = await center(node(page, 'walk'));
    await run(page);
    assert(Math.abs((await center(node(page, 'walk')))[1] - before[1]) < 1, 'the neurons moved when the win message appeared');
    assert((await message(page)).includes('Geschafft'), await message(page));
    await page.waitForTimeout(500);
    await shot(page, 'desktop-1-won');
  },
  async 'level 2 by tapping (English, phone)'(page) {
    await node(page, 'pathClear').tap(); await node(page, 'walk').tap(); await fast(page);
    const before = await center(node(page, 'walk'));
    await run(page);
    assert(Math.abs((await center(node(page, 'walk')))[1] - before[1]) < 1, 'the neurons moved when the win message appeared');
    await shot(page, 'phone-1-won');
    await page.click('.next'); await shot(page, 'phone-2-card'); await closeCard(page); await page.click('[data-speed]');
    await shot(page, 'phone-2-start');
    for (const [a, b] of [['pathClear', 'walk'], ['rockAhead', 'jump']]) { await node(page, a).tap(); await node(page, b).tap(); }
    await page.click('[data-run]');
    await page.waitForTimeout(2300);
    await shot(page, 'phone-2-running');
    await state(page, 'finished');
    assert((await message(page)).includes('You did it'), await message(page));
    await shot(page, 'phone-2-won');
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('#game button, #game a')].filter((e) => e.checkVisibility()).some((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1; }));
    assert(!wide, 'something is outside the phone screen');
  },
  async 'level 1 with the keyboard, then delete the wire'(page) {
    await fast(page);
    await node(page, 'pathClear').focus(); await page.keyboard.press('Enter');
    await node(page, 'walk').focus(); await page.keyboard.press('Enter');
    await run(page);
    assert((await message(page)).includes('Geschafft'), await message(page));
    await page.locator('[data-wire]').focus(); await page.keyboard.press('Delete');
    assert(await page.locator('[data-wire]').count() === 0, 'wire not deleted');
    await state(page, 'editing');
  },
  async 'failure messages, then fix and win'(page) {
    await open(page, 2); await fast(page);
    await tap(page, 'pathClear', 'walk'); await run(page);
    assert(/Stein voraus.*kein Signal/s.test(await message(page)), await message(page));
    await shot(page, 'desktop-2-failed');
    await tap(page, 'rockAhead', 'walk'); await state(page, 'editing'); await run(page);
    assert((await message(page)).includes('gegen den Stein'), await message(page));
    await tap(page, 'rockAhead', 'jump'); await run(page);
    assert((await message(page)).includes('3 Verbindungen'), await message(page));
  },
  async 'locked while running, Run twice, resize'(page) {
    await tap(page, 'pathClear', 'walk');
    await page.evaluate(() => {
      window.starts = 0;
      new MutationObserver(() => { if (document.getElementById('game').dataset.state === 'running') window.starts++; })
        .observe(document.getElementById('game'), { attributes: true, attributeFilter: ['data-state'] });
      const b = document.querySelector('[data-run]'); b.click(); b.click();
    });
    await state(page, 'running');
    await page.waitForTimeout(350);
    await shot(page, 'desktop-1-running');
    await node(page, 'pathClear').click({ force: true }); await node(page, 'jump').click({ force: true });
    assert(await page.locator('[data-wire]').count() === 1, 'wire added during a run');
    await page.setViewportSize({ width: 700, height: 900 });
    await page.waitForTimeout(300);
    const off = await page.evaluate(() => {
      const path = document.querySelector('[data-wire]');
      const m = path.getScreenCTM();
      const at = (len) => path.getPointAtLength(len).matrixTransform(m);
      const core = (id) => { const c = document.querySelector(`[data-neuron="${id}"] .core`), r = c.getBoundingClientRect(), x = r.left + r.width / 2; return { left: x - c.offsetWidth / 2, right: x + c.offsetWidth / 2, top: r.top, height: r.height }; };
      const a = core('pathClear'), b = core('walk'), s = at(0), e = at(path.getTotalLength());
      return Math.max(Math.abs(s.x - a.right), Math.abs(s.y - (a.top + a.height / 2)), Math.abs(e.x - b.left), Math.abs(e.y - (b.top + b.height / 2)));
    });
    assert(off <= 3, `wire is ${off}px away from its neuron after resizing`);
    await state(page, 'finished');
    assert(await page.evaluate(() => window.starts) === 1, 'more than one run started');
  },
  async 'single steps, reset'(page) {
    await tap(page, 'pathClear', 'jump');
    for (let i = 0; i < 2; i++) { await page.click('[data-step]'); await state(page, 'paused'); }
    await page.click('[data-reset]'); await state(page, 'editing');
    assert(await page.locator('[data-wire]').count() === 1, 'reset must keep the wires');
  },
  async 'editing while paused starts over'(page) {
    await open(page, 2); await tap(page, 'pathClear', 'walk');
    await page.click('[data-step]'); await state(page, 'paused');
    assert((await message(page)).includes('Angehalten'), await message(page));
    await tap(page, 'rockAhead', 'jump'); await state(page, 'editing');
    assert(await page.locator('[data-wire]').count() === 2, 'the wire was not added');
  },
  async 'a shaky tap still counts as a tap'(page) {
    for (const id of ['pathClear', 'walk']) {
      const [x, y] = await center(node(page, id).locator('.core'));
      await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 10, y + 5, { steps: 3 }); await page.mouse.up();
    }
    assert(await page.locator('[data-wire]').count() === 1, 'no wire after two shaky taps');
  },
  ...Object.fromEntries([['German', '/spiele/bunny-brain/'], ['English', '/en/games/bunny-brain/']].flatMap(([name, url]) => [[390, 844], [390, 780], [390, 664], [375, 553], [360, 640], [844, 390], [667, 375], [1440, 900], [1024, 700]]
    .map((size) => [`fits on small screens (${name}, ${size.join('x')})`, (page) => fits(page, url, [size])]))),
  async 'reduced motion'(page) {
    await fast(page); await tap(page, 'pathClear', 'walk'); await run(page);
    assert((await message(page)).includes('Geschafft'), await message(page)); await foxRun(page);
  },
  async 'no 3D support'(page) {
    assert((await page.locator('[data-world]').innerText()).includes('3D-Welt nicht'), 'no fallback text');
    await fast(page); await tap(page, 'pathClear', 'walk'); await run(page);
    assert((await message(page)).includes('Geschafft'), await message(page)); await foxRun(page);
  },
};
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const setup = {
  'level 2 by tapping (English, phone)': { url: '/en/games/bunny-brain/', ctx: phone },
  'reduced motion': { ctx: { reducedMotion: 'reduce' } },
  'no 3D support': { browser: flat, allow: /WebGL/i },
};

const results = [];
const only = process.argv[3] && new RegExp(process.argv[3]); // optional: only checks with a matching name
const queue = Object.entries(checks).filter(([name]) => !only || only.test(name)).sort(([a], [b]) => Number(/fits|learn/.test(b)) - Number(/fits|learn/.test(a))); // longest first
const playOne = async ([name, check]) => {
  const { url = '/spiele/bunny-brain/', ctx = {}, browser: b = browser, allow } = setup[name] ?? {};
  const context = await b.newContext({ viewport: { width: 1440, height: 900 }, ...ctx });
  const page = await context.newPage();
  page.setDefaultTimeout(8000); page.setDefaultNavigationTimeout(30000); // starting many pages at once takes a while
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !allow?.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(base + url);
    await closeCard(page);
    await check(page);
    assert(errors.length === 0, `console errors: ${errors.join(' | ')}`);
    return [name, null];
  } catch (e) { return [name, `${e.message.split('\n')[0]}${errors.length ? ` | console: ${errors.join(' | ')}` : ''}`]; }
  finally { await context.close(); }
};
// Six pages at a time (CHECK_PAGES changes it): more would slow each other down.
await Promise.all(Array.from({ length: Number(process.env.CHECK_PAGES ?? 6) }).map(async () => { for (let next; (next = queue.shift());) results.push(await playOne(next)); }));
{
  const page = await browser.newPage();
  console.log('Graphics:', await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); return gl ? gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER) : 'none'; }));
}

for (const url of ['/', '/lebenslauf/', '/fotografie/']) {
  const page = await browser.newPage();
  let three = false;
  page.on('response', async (r) => { if (r.url().endsWith('.js') && /WebGLRenderer/.test(await r.text().catch(() => ''))) three = true; });
  await page.goto(base + url, { waitUntil: 'networkidle' });
  results.push([`${url} loads no 3D code`, three ? 'Three.js was loaded' : null]);
}
await Promise.all([browser.close(), flat.close()]);
server.close();

for (const [name, error] of results) console.log(error ? `FAIL  ${name}\n      ${error}` : `ok    ${name}`);
process.exit(results.some(([, e]) => e) ? 1 : 0);
