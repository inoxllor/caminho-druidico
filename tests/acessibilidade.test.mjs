// Acessibilidade de todas as secções (axe-core, regras WCAG 2.1 A e AA), no telemóvel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createStaticServer } from '../tools/serve.mjs';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const { AxeBuilder } = require('@axe-core/playwright');
const TABS = ['today', 'oracle', 'runes', 'tarot', 'astro', 'wheel', 'treewheel', 'compass', 'altar', 'ritual', 'grove',
  'journal', 'grounding', 'bosque', 'ancestors', 'herbal', 'runelore', 'library', 'obod', 'triads', 'orgs', 'about'];

// Na roda das árvores, o nome lido leva o do desenho mais a data («Imbolc, 1 Fev»): essa regra só aceita texto igual.
const check = async page => (await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
  .disableRules(['label-content-name-mismatch'])
  .analyze()).violations;

test('as secções não têm falhas de acessibilidade detetáveis', { timeout: 180000 }, async t => {
  const server = createStaticServer(new URL('..', import.meta.url).pathname.replace(/\/$/, ''));
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  t.after(async () => { await browser.close(); server.close(); });
  const ctx = await browser.newContext({ ...devices['Pixel 7'], locale: 'pt-PT', timezoneId: 'Europe/Lisbon', deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.addInitScript(() => { try { localStorage.setItem('druid_onboarded', '1'); } catch { /* nada */ } });
  await page.goto(`http://localhost:${server.address().port}/`);
  await page.waitForFunction(() => typeof window.switchTab === 'function');
  const found = [];
  for (const tab of TABS) {
    await page.evaluate(id => window.switchTab(id), tab);
    await page.waitForTimeout(500);
    // Uma cor a meio de uma transição parece contraste fraco: uma falha só conta se continuar lá.
    let violations = await check(page);
    if (violations.length) { await page.waitForTimeout(2000); violations = await check(page); }
    found.push(...violations.map(v => `${tab}: ${v.id} (${v.impact}) ${v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(' | ')}`));
  }
  assert.deepEqual(found, []);
});
