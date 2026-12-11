// Optional browser QA: use a running Vite server and an installed Playwright.
// PLAYWRIGHT_MODULE can point to an external playwright/index.mjs installation.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.QUASIRH_ORIGIN || 'http://127.0.0.1:43917';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [], requests = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) requests.push({ url: r.url(), status: r.status() }); });
const url = origin + '/deep/quasirh/';
async function value(selector, v) {
  await page.locator(selector).evaluate((e, v) => { e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
}
const readout = id => page.locator(`#${id} .fig-readout`).innerText();
try {
  await page.goto(url, { waitUntil: 'networkidle' });
  assert.equal(await page.locator('.fig').count(), 19);
  assert.equal(await page.locator('article > section').count(), 16);
  assert.equal(await page.locator('.katex-error').count(), 0);
  assert.equal(await page.locator('.fig-head > b').last().textContent(), 'Figure 19');
  for (const route of ['long', 'short']) {
    await page.locator(`[data-route="${route}"]`).click();
    const nodes = page.locator('[data-node]');
    for (let i = 0; i < await nodes.count(); i++) {
      await nodes.nth(i).click();
      assert.equal(await page.locator('[data-node][aria-pressed="true"]').count(), 1);
      assert.equal(await page.locator('.proof-inspector dd').count(), 4);
      assert.ok((await page.locator('.proof-inspector dd').allTextContents()).every(s => s.length > 0));
    }
  }
  for (const option of await page.locator('#lean-browser option').evaluateAll(options => options.map(o => o.value))) {
    await page.locator('#lean-browser select').selectOption(option);
    assert.ok(await page.locator('#lean-browser .source-line').count() >= 3);
    assert.match(await page.locator('#lean-browser .lean-location a').getAttribute('href'), /4eaee87548250b2682affda7d05d947c05554bae/);
    assert.match(await page.locator('#lean-browser .fig-body').innerText(), /Assumptions and conventions/);
  }
  for (const prime of ['7', '13', '19', '31', '37']) {
    await page.locator('#character-workbench select').selectOption(prime);
    await value('#character-workbench input', +prime - 1);
    assert.match(await readout('character-workbench'), new RegExp(`p = ${prime}`));
    await value('#character-workbench input', 0);
    assert.match(await readout('character-workbench'), /sums to zero/);
  }
  for (const input of await page.locator('.quasirh-figure input[type="range"]').all()) {
    const original = await input.inputValue();
    for (const end of ['min', 'max']) {
      const bound = await input.getAttribute(end);
      await input.evaluate((e, bound) => { e.value = bound; e.dispatchEvent(new Event('input', { bubbles: true })); }, bound);
      const text = await input.locator('xpath=ancestor::figure').innerText();
      assert.ok(!/NaN|Infinity|undefined/.test(text), text.slice(-300));
    }
    await input.evaluate((e, value) => { e.value = value; e.dispatchEvent(new Event('input', { bubbles: true })); }, original);
  }
  const latticeInputs = page.locator('#lattice-workbench input');
  await latticeInputs.nth(0).fill('1'); await latticeInputs.nth(1).fill('-1');
  assert.match(await readout('lattice-workbench'), /no primary generator/);
  await value('#continuation-figure input[data-kind="beta"]', .876);
  await value('#continuation-figure input[data-kind="omega"]', .001);
  assert.match(await readout('continuation-figure'), /No positive improvement/);
  const recursion = page.locator('#recursion-workbench input');
  for (const [i, val] of [[0, '1.8'], [1, '.3'], [2, '0'], [3, '.3']]) await recursion.nth(i).fill(val);
  assert.match(await readout('recursion-workbench'), /unavailable/);
  for (const [i, val] of [[0, '.5'], [1, '.3'], [2, '.6'], [3, '.1']]) await recursion.nth(i).fill(val);
  assert.match(await page.locator('#recursion-workbench table').innerText(), /upper bound is below 1/);
  for (const [i, val] of [[0, '.3'], [1, '1.4'], [2, '.2'], [3, '.1']]) await recursion.nth(i).fill(val);
  assert.match(await page.locator('#recursion-workbench table').innerText(), /bounded range/);
  await page.locator('#mellin-workbench button').click();
  assert.match(await readout('mellin-workbench'), /0.0000i/);
  await value('#mobius-figure input', 2000);
  assert.match(await readout('mobius-figure'), /M\(2000\) = 5/);
  const broken = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(a.hash.slice(1))).map(a => a.hash));
  assert.deepEqual(broken, []);
  await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
  const views = [];
  for (const width of [1440, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert.equal(overflow, false, `body overflow at ${width}`);
    views.push({ width, overflow });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(url, { waitUntil: 'networkidle' });
  await mkdir('research/previews', { recursive: true });
  await page.screenshot({ path: 'research/previews/quasirh-desktop.png' });
  for (const id of ['proof-map-workbench', 'family-workbench', 'compensation-workbench', 'lean-browser']) {
    await page.locator('#' + id).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `research/previews/quasirh-${id}.png` });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'research/previews/quasirh-mobile.png' });
  await page.locator('#character-workbench').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'research/previews/quasirh-workbench-mobile.png' });
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  const result = { checked: '2026-11-15', route: '/deep/quasirh/', figures: 19, sections: 16, checks: ['both proof-map routes and all nodes', 'all ten Lean excerpts', 'Gauss primes and zero frequency', 'every slider at both endpoints', 'ramified lattice point', 'zero continuation margin', 'inadmissible scale recursion', 'Mellin target alignment', 'known Möbius sum', 'all details open', 'all local anchors', 'responsive document overflow'], viewports: views, runtimeErrors: errors, failedRequests: requests };
  await writeFile('research/quasirh-browser-review.json', JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
} finally { await browser.close(); }
