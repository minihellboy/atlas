// Browser QA against the already running local server. No app dependencies added.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.ETH_ORIGIN || 'http://127.0.0.1:43917';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [], failed = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('response', r => { if (r.status() >= 400) failed.push({ url: r.url(), status: r.status() }); });
const setRange = async (locator, v) => locator.evaluate((e, v) => { e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true })); }, v);
try {
  await page.goto(origin + '/deep/eth/', { waitUntil: 'networkidle' });
  assert.equal(await page.locator('article > section').count(), 23);
  assert.equal(await page.locator('.fig').count(), 22);
  assert.equal(await page.locator('.katex-error').count(), 0);
  for (const route of ['0', '1']) {
    await page.locator('#fig-proofmap select').selectOption(route);
    const steps = page.locator('#fig-proofmap [data-step]');
    for (let i = 0; i < 6; i++) {
      await steps.nth(i).click();
      assert.equal(await page.locator('#fig-proofmap [aria-pressed=true]').count(), 1);
      assert.equal(await page.locator('#fig-proofmap dd').count(), 3);
      assert.equal(await page.locator('#fig-proofmap .katex-error').count(), 0);
    }
  }
  await page.locator('#fig-proofmap select').selectOption('0');
  for (let Q = 1; Q <= 4; Q++) for (let J = 1; J <= 3; J++) {
    await setRange(page.locator('#fig-hermite input').nth(0), Q);
    await setRange(page.locator('#fig-hermite input').nth(1), J);
    const result = await page.locator('#fig-hermite h3').innerText();
    assert.match(result, Q * J > 4 ? /^H\(0\) = 7$/ : /could be/);
  }
  for (const id of ['fig-frontier', 'fig-segmentation']) {
    const select = page.locator(`#${id} select`);
    for (const v of ['0', '1']) {
      await select.selectOption(v);
      for (const input of await page.locator(`#${id} input`).all()) {
        const original = await input.inputValue();
        for (const end of ['min', 'max']) { await setRange(input, await input.getAttribute(end)); assert.doesNotMatch(await page.locator(`#${id}`).innerText(), /NaN|Infinity|undefined/); }
        await setRange(input, original);
      }
    }
  }
  for (const b of await page.locator('#fig-evidence button').all()) { await b.click(); assert.equal(await page.locator('#fig-evidence [aria-pressed=true]').count(), 1); }
  for (const route of ['0', '1']) {
    await page.locator('#fig-verification select').selectOption(route);
    for (let step = 0; step < 4; step++) {
      const button = page.locator('#fig-verification [data-stage]').nth(step);
      await button.focus(); await page.keyboard.press('Enter');
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('#fig-verification [aria-pressed=true]').count(), 1);
      assert.equal(await page.locator('#fig-verification .katex-error').count(), 0);
      assert.match(await page.locator('#fig-verification .eth-inspector a').getAttribute('href'), /^https:\/\/github.com\//);
    }
    assert.match(await page.locator('#fig-verification .eth-chain-receipt').innerText(), route === '0' ? /4 named configurations/ : /6 comparator checkers/);
  }
  for (const button of await page.locator('#fig-statement button').all()) {
    await button.focus(); await page.keyboard.press('Space');
    assert.equal(await button.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#fig-statement .eth-contract-pair > div').count(), 2);
    assert.equal(await page.locator('#fig-statement .katex-error').count(), 0);
  }
  await page.locator('#lean details').first().locator('summary').click();
  assert.ok(await page.locator('#lean pre.lean').isVisible());
  await page.locator('#lean details').first().locator('summary').click();
  for (const r of ['0', '1']) {
    await page.locator('#fig-transport select').nth(1).selectOption(r);
    for (let growth = 0; growth < 5; growth++) {
      await page.locator('#fig-transport select').first().selectOption(String(growth));
      for (const power of [1, 10]) {
        await setRange(page.locator('#fig-transport input').first(), power);
        for (const scale of [1, 8]) {
          await setRange(page.locator('#fig-transport input').nth(1), scale);
          assert.match(await page.locator('#fig-transport h3').innerText(), growth < 2 ? /^The saving survives$/ : /^This bound loses the saving$/);
          assert.doesNotMatch(await page.locator('#fig-transport').innerText(), /NaN|Infinity|undefined/);
          assert.equal(await page.locator('#fig-transport .katex-error').count(), 0);
        }
      }
    }
  }
  for (const detail of await page.locator('#review details').all()) {
    await detail.locator('summary').click();
    assert.equal(await detail.locator('.katex-error').count(), 0);
  }
  const search = page.locator('#fig-sources input[type=search]'), collection = page.locator('#fig-sources select');
  assert.equal(await page.locator('.eth-source-list li').count(), 55);
  await search.fill('Weak ETH'); assert.equal(await page.locator('.eth-source-list li').count(), 1);
  await search.fill('no-such-source-xy'); assert.equal(await page.locator('.eth-source-list li').count(), 0);
  assert.match(await page.locator('.eth-source-list').innerText(), /No matching sources/);
  await search.fill(''); await collection.selectOption('4'); assert.equal(await page.locator('.eth-source-list li').count(), 4);
  await collection.selectOption('0');
  const graph = page.locator('#fig-web [role=button][aria-label="3-Col, Ind. Set, VC, DS"]');
  await graph.focus(); await page.keyboard.press('Enter');
  assert.match(await page.locator('#fig-web .eth-detail').innerText(), /Dominating Set is different/);
  await page.locator('#fig-bench').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('#fig-bench')?.textContent.includes('exact agreement'), null, { timeout: 60000 });
  assert.match(await page.locator('#fig-bench').innerText(), /exact agreement/);
  assert.doesNotMatch(await page.locator('#fig-bench').innerText(), /MISMATCH/);
  // The phase sweep is deliberately tested once, without changing random seeds.
  await page.locator('#fig-phase').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('#fig-phase .readout')?.textContent.includes('cost peaks'), null, { timeout: 60000 });
  assert.match(await page.locator('#fig-phase').innerText(), /3,900 formulas/);
  const downloads = [];
  for (const file of ['openai-paper.pdf', 'anthropic-paper.pdf', 'SubexponentialSAT.lean', 'MainResults.lean', 'README.txt', 'OPENAI-LICENSE', 'ANTHROPIC-LICENSE', 'openai-chain-report.json', 'anthropic-chain-report.json', 'manifest.json']) {
    const r = await page.request.get(origin + '/research/eth/' + file); assert.equal(r.status(), 200);
    downloads.push({ file, bytes: (await r.body()).length });
    if (file.endsWith('.pdf')) assert.equal((await r.body()).subarray(0, 4).toString(), '%PDF');
  }
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(a.hash.slice(1))).map(a => a.hash)), []);
  await mkdir('research/previews', { recursive: true });
  await page.goto(origin + '/deep/eth/', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'research/previews/eth-desktop.png' });
  for (const [id, file] of [['proof-atlas', 'proof-atlas'], ['hermite', 'hermite'], ['frontier', 'frontier'], ['review', 'evidence'], ['fig-verification', 'verification'], ['fig-statement', 'statement'], ['fig-transport', 'transport']]) {
    await page.locator('#' + id).scrollIntoViewIfNeeded(); await page.screenshot({ path: `research/previews/eth-${file}.png` });
  }
  const viewports = [];
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const id of await page.locator('article > section').evaluateAll(sections => sections.map(s => s.id))) {
      await page.locator('#' + id).scrollIntoViewIfNeeded();
      const dimensions = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      assert.ok(dimensions.document <= dimensions.viewport + 1, JSON.stringify({ id, ...dimensions }));
    }
    viewports.push(width);
  }
  await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({ path: 'research/previews/eth-mobile.png' });
  await page.locator('#hermite').scrollIntoViewIfNeeded(); await page.screenshot({ path: 'research/previews/eth-hermite-mobile.png' });
  await page.locator('#fig-verification').scrollIntoViewIfNeeded(); await page.screenshot({ path: 'research/previews/eth-verification-mobile.png' });
  await page.locator('#fig-statement').scrollIntoViewIfNeeded(); await page.screenshot({ path: 'research/previews/eth-statement-mobile.png' });
  assert.deepEqual(errors, []); assert.deepEqual(failed, []);
  const report = { date: '2026-11-15', url: origin + '/deep/eth/', sections: 23, figures: 22, sources: 55, viewports, errors, failed, downloads, interactions: ['both proof routes and all steps', 'all Hermite Q/J combinations', 'frontier and segmentation modes and slider endpoints', 'evidence selection', 'both verification chains, all stages and keyboard activation', 'all theorem-reader topics and keyboard activation', 'Lean source disclosure', 'five transfer growth regimes, two exponent shapes and all slider endpoints', 'report metrics and disclaimer disclosures', 'source search, filters and empty state', 'keyboard implication map', 'worker SAT counter agreement', '3,900-formula phase sweep', 'artifact downloads'] };
  await writeFile('research/eth-browser-review.json', JSON.stringify(report, null, 2) + '\n'); console.log(JSON.stringify(report));
} finally { await browser.close(); }
