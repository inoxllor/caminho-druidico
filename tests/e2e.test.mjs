// Testes no browser (Playwright + Chromium): a app abre sem erros, todas as
// secções funcionam, funciona offline e o HTML único também funciona.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { createStaticServer } from '../tools/serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = new URL('..', import.meta.url).pathname;
const TABS = ['today', 'oracle', 'runes', 'tarot', 'astro', 'wheel', 'treewheel', 'compass', 'altar', 'ritual', 'grove',
  'journal', 'grounding', 'bosque', 'ancestors', 'herbal', 'runelore', 'library', 'obod', 'triads', 'orgs', 'about'];
// Erros de rede de serviços externos (fontes, meteorologia, mapas) não contam:
// o ambiente de testes pode não ter acesso à internet.
const EXTERNAL = /Failed to load resource|net::ERR_|fonts\.g|open-meteo|nominatim|qrserver|cdnjs/i;

let server, base, browser;
before(async () => {
  server = createStaticServer(root.replace(/\/$/, ''));
  await new Promise(r => server.listen(0, r));
  base = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }); // WebGL do campo 3D sem placa gráfica
});
after(async () => { await browser?.close(); server?.close(); });

async function open(url, { context } = {}) {
  const ctx = context || await browser.newContext({ locale: 'pt-PT', timezoneId: 'Europe/Lisbon' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !EXTERNAL.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => { try { localStorage.setItem('druid_onboarded', '1'); } catch { /* nada */ } });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.switchTab === 'function');
  return { ctx, page, errors };
}

async function checkAllTabs(page) {
  for (const t of TABS) {
    await page.evaluate(id => switchTab(id), t);
    const len = await page.evaluate(id => {
      const el = document.getElementById('tab-' + id);
      return el && !el.classList.contains('hidden') ? el.innerText.trim().length : -1;
    }, t);
    assert.ok(len > 100, `secção ${t} vazia ou escondida (${len})`);
  }
}

test('abre sem erros e todas as secções têm conteúdo', async () => {
  const { ctx, page, errors } = await open(base);
  await checkAllTabs(page);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('acessibilidade e privacidade: pt-PT, fontes locais, anúncios e foco', async () => {
  const ctx = await browser.newContext({ locale: 'pt-PT' });
  const external = [];
  ctx.on('request', r => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.push(r.url()); });
  const { page, errors } = await open(base, { context: ctx });
  assert.equal(await page.getAttribute('html', 'lang'), 'pt-PT');
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.fonts.check('700 16px Cinzel') && document.fonts.check('400 16px Inter')), 'fontes locais não carregaram');
  assert.deepEqual(external, [], 'ainda há pedidos às fontes do Google');
  await page.evaluate(() => { switchTab('runes'); drawRunes('nornas'); });
  await page.waitForFunction(() => /Passado: /.test(document.getElementById('sr-announce')?.textContent || ''));
  // Mudar de secção pela navegação põe o foco no título da secção
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.click('#tab-runes .subnav [data-sub="tarot"]');
  await page.waitForFunction(() => document.activeElement && document.activeElement.closest('#tab-tarot') && /^H[12]$/.test(document.activeElement.tagName));
  assert.ok(await page.isVisible('#privacy') === false);
  await page.evaluate(() => switchTab('about'));
  assert.match(await page.textContent('#privacy'), /só neste aparelho/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('etapa 3: runas à mão, roda de 8, Wyrd, origem, glossário, ritual partilhado e calendário', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => { switchTab('runes'); setRunePick(true); setWyrd(true); });
  await page.fill('#rune-question', 'Que caminho seguir?');
  await page.evaluate(() => runeSpreadClick('roda'));
  assert.equal(await page.$$eval('#rune-card .rp-stone', e => e.length), 25, '24 runas + Wyrd viradas para baixo');
  for (let i = 0; i < 8; i++) await page.click(`#rune-card .rp-stone[data-i="${i}"]`);
  await page.waitForFunction(() => document.querySelectorAll('#rune-card .oc-card .oc-stone').length === 8);
  assert.equal(await page.evaluate(() => lastRuneReading[7].pos), '8.º passo');
  // Origem e glossário
  assert.ok(await page.$('#tab-runes .origin-box'), 'falta «De onde vem isto?» nas runas');
  assert.ok(await page.$('#tab-treewheel .origin-box'));
  await page.evaluate(() => openGlossary());
  assert.ok(await page.$$eval('#glossary-dialog dt', e => e.length) >= 12);
  await page.fill('#glossary-q', 'awen');
  assert.equal(await page.$$eval('#glossary-dialog .glossary-list > div:not([hidden])', e => e.length), 1);
  await page.click('#glossary-dialog [data-close]');
  // Calendário de leituras com a pergunta
  await page.evaluate(() => { switchTab('oracle'); document.getElementById('reading-history').open = true; });
  await page.click('#reading-cal [data-day]');
  assert.match(await page.textContent('#reading-cal .rc-day'), /Que caminho seguir\?/);
  // Ritual: link com o ritual dentro, QR local e reabertura
  await page.evaluate(() => { switchTab('ritual'); document.getElementById('rit-title').value = 'Equinócio no bosque'; });
  const url = await page.evaluate(() => { const b = document.querySelector('#ritual-share-row button'); return b ? (shareRitualLink(), new Promise(r => setTimeout(() => r(document.getElementById('share-ritual-url').value), 200))) : ''; });
  assert.match(url, /#ritual=/);
  assert.ok(await page.$('#share-ritual-qr svg'), 'o código QR deve ser feito localmente');
  const p2 = await ctx.newPage();
  await p2.goto(url);
  await p2.waitForFunction(() => document.getElementById('rit-title')?.value === 'Equinócio no bosque');
  assert.ok(await page.$('#grove-place'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('runas: tiragens do manual com casas, disposição e mensagem', async () => {
  const { ctx, page, errors } = await open(base);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => switchTab('runes'));
  // Botões: 8 tiragens do manual + Sim/Não
  assert.equal(await page.$$eval('#rune-spread-grid .spread-card', e => e.length), 9);
  const want = { conselho: 1, nornas: 3, amor: 5, trabalho: 4, saude: 3, objetivo: 5, roda: 8, diario: 3 };
  for (const [key, n] of Object.entries(want)) {
    await page.click(`#rune-spread-grid [data-spread="${key}"]`);
    const r = await page.evaluate(() => ({
      cards: document.querySelectorAll('#rune-card .oc-card .oc-stone').length,
      pos: lastRuneReading.map(x => x.pos), msg: document.querySelectorAll('#rune-card .oc-msg').length,
      names: lastRuneReading.map(x => x.baseName || x.name)
    }));
    assert.equal(r.cards, n, key);
    assert.equal(new Set(r.names).size, n, `${key}: runas repetidas`);
    assert.ok(r.pos.every(Boolean), `${key}: casas sem nome`);
    assert.equal(r.msg, n, `${key}: falta a mensagem da runa`);
  }
  // Leitura da direita para a esquerda: a 1.ª runa fica à direita da 3.ª
  await page.click('#rune-spread-grid [data-spread="nornas"]');
  const x = await page.$$eval('#rune-card .oc-card', e => e.map(c => c.getBoundingClientRect().x));
  assert.ok(x[0] > x[1] && x[1] > x[2], 'nornas não estão da direita para a esquerda');
  // Cruz: 1.ª em cima, 5.ª em baixo
  await page.click('#rune-spread-grid [data-spread="objetivo"]');
  const y = await page.$$eval('#rune-card .oc-card', e => e.map(c => c.getBoundingClientRect().y));
  assert.ok(y[0] < y[1] && y[4] > y[1], 'cruz fora de ordem');
  // «Tirar outra» repete a mesma tiragem
  await page.evaluate(() => drawRunes());
  assert.equal(await page.evaluate(() => lastRuneReading[4].pos), 'Síntese geral');
  // Telemóvel: em coluna, pela ordem de leitura, sem deslocar a página na horizontal
  await page.setViewportSize({ width: 375, height: 800 });
  const m = await page.evaluate(() => ({
    ys: [...document.querySelectorAll('#rune-card .oc-card')].map(c => c.getBoundingClientRect().y),
    over: document.documentElement.scrollWidth - window.innerWidth
  }));
  assert.ok(m.ys.every((v, i) => i === 0 || v > m.ys[i - 1]), 'no telemóvel não estão em coluna');
  assert.ok(m.over <= 1, `a página desloca-se na horizontal (${m.over}px)`);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('oráculos: Ogham, Runas e Tarot tiram cartas', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => { switchTab('oracle'); drawOghamCard(3); });
  await page.waitForFunction(() => document.getElementById('ogham-card').innerText.length > 30);
  await page.evaluate(() => { switchTab('runes'); drawRunes(3); });
  await page.waitForFunction(() => document.getElementById('rune-card').innerText.length > 30);
  // Apresentação: varas de Ogham, pedras rúnicas, disposição em cruz e resposta Sim/Não
  await page.evaluate(() => { switchTab('oracle'); drawOghamCard(5); });
  assert.equal(await page.$$eval('#ogham-card .oc-card .oc-stave', e => e.length), 5);
  assert.equal(await page.$$eval('#ogham-card .oc-cross', e => e.length), 1);
  await page.evaluate(() => { switchTab('runes'); drawRunes(3); });
  assert.equal(await page.$$eval('#rune-card .oc-card .oc-stone', e => e.length), 3);
  assert.ok(await page.isVisible('#rune-save-bar'), 'ações da leitura de runas escondidas');
  // Runas invertidas: Fehu (não simétrica) sai invertida; Gebo (simétrica) nunca
  const rev = await page.evaluate(() => {
    const fehu = RUNES_DATA.find(r => r.name === 'Fehu'), gebo = RUNES_DATA.find(r => r.name === 'Gebo');
    const a = castRune(fehu, 1), b = castRune(gebo, 1);
    renderOracleReading('runes', [a, b], ['A', 'B']);
    return { a, b, chips: [...document.querySelectorAll('#rune-card .oc-chip-rev')].length, turned: document.querySelectorAll('#rune-card .oc-stone.is-reversed').length };
  });
  assert.equal(rev.a.reversed, true);
  assert.equal(rev.a.name, 'Fehu (invertida)');
  assert.notEqual(rev.a.meaning, rev.a.upright);
  assert.equal(rev.b.reversed, false, 'runa simétrica não pode sair invertida');
  assert.equal(rev.chips, 1);
  assert.equal(rev.turned, 1);
  for (const sys of ['ogham', 'runes', 'tarot']) {
    await page.evaluate(s => { switchTab(s === 'ogham' ? 'oracle' : s); drawYesNo(s); }, sys);
    const sel = sys === 'ogham' ? '#ogham-card' : sys === 'runes' ? '#rune-card' : '#tarot-card-container';
    assert.match(await page.textContent(`${sel} .oc-answer b`), /^(Sim|Não)$/);
  }
  // Sim ou Não das runas: a resposta vem da runa (direita Sim, invertida Não; Isa e Hagalaz Não)
  const yn = await page.evaluate(() => {
    switchTab('runes');
    const out = [];
    for (let i = 0; i < 60; i++) {
      drawYesNo('runes');
      const r = lastRuneReading[0];
      out.push([r.reversed, r.baseName || r.name, document.querySelector('#rune-card .oc-answer b').textContent]);
    }
    return out;
  });
  for (const [rev, name, ans] of yn) {
    assert.equal(ans, rev || name === 'Isa' || name === 'Hagalaz' ? 'Não' : 'Sim', `${name}${rev ? ' invertida' : ''} → ${ans}`);
  }
  assert.equal(await page.$$eval('#tab-oracle .spread-card', e => e.length), 4);
  assert.equal(await page.$$eval('#tab-runes .spread-card', e => e.length), 9);
  assert.equal(await page.$$eval('#tab-tarot .spread-card', e => e.length), 9);
  await page.evaluate(() => { switchTab('tarot'); drawTarotCard(3); });
  await page.waitForFunction(() => document.querySelectorAll('#tarot-card-container .tarot-flip-wrapper, #tarot-card-container > *').length >= 1);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('ciclo lunar mostra a fase de hoje e o mapa do mês', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => switchTab('astro'));
  const name = await page.textContent('#moon-phase-name');
  assert.match(name, /Lua|Quarto|Gibosa/);
  const days = await page.$$eval('#lunar-month-map > *', els => els.length);
  assert.ok(days >= 28, `mapa lunar com ${days} células`);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Roda do Ano: o próximo festival muda com o dia, mesmo com a app aberta', async () => {
  const ctx = await browser.newContext({ locale: 'pt-PT', timezoneId: 'Europe/Lisbon' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { try { localStorage.setItem('druid_onboarded', '1'); } catch { /* nada */ } });
  await page.clock.setFixedTime(new Date('2026-10-30T12:00:00Z'));
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__nextFestId);
  const wheel = () => page.evaluate(() => ({
    next: [...document.querySelectorAll('.wheel-node.is-next')].map(g => +g.dataset.fest),
    sel: currentFestivalId,
    title: document.getElementById('fest-name-title').textContent,
    badge: document.getElementById('fest-next-badge').textContent
  }));
  let w = await wheel();
  assert.deepEqual(w.next, [8]);
  assert.equal(w.sel, 8);
  assert.match(w.badge, /em 1 dia$/);
  // A app volta do segundo plano a 28 de novembro: Samhain já passou, vem o Yule
  await page.clock.setFixedTime(new Date('2026-11-28T22:00:00Z'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  w = await wheel();
  assert.deepEqual(w.next, [1]);
  assert.equal(w.sel, 1);
  assert.match(w.title, /^Yule/);
  assert.match(w.badge, /em 23 dias/);
  assert.match(await page.textContent('#today-feature'), /Yule/);
  // Escolha manual de outra festa fica; passa o Yule e o destaque vai para o Imbolc do ano seguinte
  await page.evaluate(() => { switchTab('wheel'); selectFestival(5); });
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00Z'));
  await page.evaluate(() => switchTab('wheel'));
  w = await wheel();
  assert.deepEqual(w.next, [2]);
  assert.equal(w.sel, 5);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('design global: portais, reinos, Hoje e mapa lunar compacto', async () => {
  const { ctx, page, errors } = await open(base);
  // Contador de dias escondido a zero
  assert.equal(await page.evaluate(() => document.getElementById('streak-badge').hidden), true);
  // Navegação única: os mesmos 5 destinos no PC e no telemóvel, sem «Mais»
  const dests = ['hoje', 'oraculos', 'ciclos', 'pratica', 'saber'];
  assert.deepEqual(await page.$$eval('.sidebar .nav-dest', els => els.map(e => e.dataset.realm)), dests);
  assert.deepEqual(await page.$$eval('.bottom-nav .bot-nav-item', els => els.map(e => e.dataset.realm)), dests);
  assert.equal(await page.$('#bot-nav-more'), null);
  // Os nomes antigos (portal-*) abrem a primeira secção do destino
  for (const [r, first, n] of [['oraculos', 'oracle', 3], ['ciclos', 'astro', 3], ['pratica', 'journal', 5], ['saber', 'herbal', 4]]) {
    await page.evaluate(id => switchTab(id), 'portal-' + r);
    assert.equal(await page.evaluate(() => document.body.dataset.tab), first);
    assert.equal(await page.evaluate(() => document.body.dataset.realm), r);
    assert.equal(await page.$$eval(`#tab-${first} .subnav [data-sub]`, els => els.length), n);
    assert.equal(await page.getAttribute(`#bot-nav-${r}`, 'aria-current'), 'page');
  }
  // Seletor no topo; o destino volta à última secção usada
  await page.evaluate(() => switchTab('oracle'));
  await page.click('#tab-oracle .subnav [data-sub="runes"]');
  assert.equal(await page.evaluate(() => document.body.dataset.tab), 'runes');
  await page.evaluate(() => switchTab('today'));
  await page.evaluate(() => openDest('oraculos'));
  assert.equal(await page.evaluate(() => document.body.dataset.tab), 'runes');
  // Secções-filhas: a Bússola e o Altar estão em Prática › Rituais
  await page.evaluate(() => switchTab('compass'));
  assert.equal(await page.evaluate(() => document.body.dataset.realm), 'pratica');
  assert.equal(await page.getAttribute('#tab-compass .subnav [data-sub="ritual"]', 'aria-selected'), 'true');
  assert.equal(await page.getAttribute('#tab-compass .subnav-2 [data-sub="compass"]', 'aria-selected'), 'true');
  // Hoje para ler: o único campo é o registo rápido do percurso de 2 minutos (js/39)
  assert.equal(await page.$$eval('#tab-today input:not(#tm2-text), #tab-today textarea, #tab-today select', els => els.length), 0);
  assert.ok(await page.$('#tab-journal #week-intention-input'));
  // Cabeçalho comum nas secções que não são oráculos
  await page.evaluate(() => switchTab('triads'));
  assert.equal(await page.textContent('#tab-triads .sec-eyebrow'), 'Saber');
  // Mapa lunar: células baixas e fases principais assinaladas
  await page.evaluate(() => switchTab('astro'));
  const h = await page.$eval('#lunar-month-map .lunar-day:not(.is-empty)', el => el.getBoundingClientRect().height);
  assert.ok(h <= 60, `célula do mapa lunar com ${h}px`);
  assert.ok(await page.$$eval('#lunar-month-map .ld-ev', els => els.length) >= 3);
  // Fases desenhadas em SVG (iguais em todos os aparelhos); a Cheia fica toda iluminada
  assert.ok(await page.$$eval('#lunar-month-map .lunar-day .moon-svg', els => els.length) >= 28);
  assert.equal(await page.evaluate(() => document.createRange().createContextualFragment(moonSVG(0.5)).querySelectorAll('circle.moon-lit').length), 1);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Saber › Elementos, calendário de Graves, marcas de origem e estados vazios', async () => {
  const { ctx, page, errors } = await open(base);
  // Calendário arbóreo de Graves: Nion antes de Fearn e Saille, Ruis no fim (Straif não tem mês)
  assert.deepEqual(await page.evaluate(() => [[1, 20], [2, 20], [3, 20], [4, 20], [10, 28], [11, 23]].map(([m, d]) => getCelticTree(new Date(2026, m, d)).name)),
    ['Nion', 'Fearn', 'Saille', 'Huath', 'Ruis', 'Ruis']);
  // Elementos no Saber, com a marca ✦ Tradição
  await page.evaluate(() => switchTab('elements'));
  assert.equal(await page.evaluate(() => document.body.dataset.realm), 'saber');
  assert.equal(await page.$$eval('#elements-list .el-card', els => els.length), 5);
  assert.match(await page.textContent('#el-water'), /Oeste/);
  assert.ok(await page.$('#tab-elements .src-trad'));
  // Ciclos: legenda Calculado/Tradição e motivo quando não há localização
  await page.evaluate(() => switchTab('astro'));
  assert.ok(await page.$('#tab-astro .src-legend .src-calc'));
  assert.equal(await page.textContent('#weather-cond'), 'Sem localização');
  assert.doesNotMatch(await page.textContent('#daily-elem-desc'), /A calcular/);
  // Projeto independente da OBOD
  await page.evaluate(() => switchTab('obod'));
  assert.match(await page.textContent('#tab-obod .indep-note'), /não tem ligação à OBOD/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('estados vazios: GPS, tempo e bússola dizem porquê e dão uma ação', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => switchTab('astro'));
  // Sem localização: nada de «—°C», dois botões (GPS e escolha à mão)
  assert.equal(await page.isVisible('#weather-temp'), false);
  assert.deepEqual(await page.$$eval('#weather-actions .es-btn', b => b.map(x => x.textContent)),
    ['Ativar GPS', 'Escolher cidade ou coordenadas']);
  assert.equal(await page.textContent('#weather-loc-badge'), 'Escolher lugar');
  // Escolher as coordenadas à mão (funciona sem rede)
  await page.click('.cy-fold[data-key="clima"] > summary'); // Ciclos em blocos: o Clima abre-se primeiro
  await page.click('#weather-actions .es-btn:nth-child(2)');
  assert.ok(await page.isVisible('#loc-dialog'));
  await page.fill('#loc-lat', '91');
  await page.fill('#loc-lon', '0');
  await page.click('#loc-dialog form:last-of-type button[type=submit]');
  assert.match(await page.textContent('#loc-status'), /inválidas/);
  await page.fill('#loc-lat', '41,15');
  await page.fill('#loc-lon', '-8.61');
  await page.click('#loc-dialog form:last-of-type button[type=submit]');
  assert.equal(await page.isVisible('#loc-dialog'), false);
  assert.equal(await page.evaluate(() => localStorage.getItem('druid_lat')), '41.1500');
  assert.equal(await page.textContent('#weather-loc-badge'), '41.15° N, 8.61° O');
  // Bússola num computador: sem sensor, explicação e «Tentar de novo»
  // (o Chrome recente também pede autorização no computador; aqui responde-se que sim)
  await page.evaluate(() => { if (DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission = async () => 'granted'; });
  await page.evaluate(() => switchTab('compass'));
  assert.equal(await page.isVisible('#heading-deg'), false);
  await page.evaluate(() => initGeoAndCompass());
  await page.waitForFunction(() => document.getElementById('heading-cardinal').textContent === 'Sem bússola', null, { timeout: 5000 });
  assert.match(await page.textContent('#sensor-line'), /não tem bússola/);
  assert.ok(await page.$('#sensor-line .es-btn'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Prática › Bosque: pôr árvores, ver a ficha, guardar e respeitar a Roda', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => switchTab('bosque'));
  assert.equal(await page.evaluate(() => document.body.dataset.realm), 'pratica');
  assert.ok(await page.$('#bq-canvas'));
  // As árvores chegam com a Roda: Beith a 24 dez, Ailm no solstício de inverno
  assert.deepEqual(await page.evaluate(() => [DruidGrove.arrival('Beith', new Date(2027, 0, 5)).getDate(), DruidGrove.arrival('Ailm', new Date(2027, 0, 5)).getMonth()]), [24, 11]);
  assert.deepEqual(await page.evaluate(() => [DruidGrove.seasonOf(new Date(2026, 10, 2)), DruidGrove.seasonOf(new Date(2026, 1, 2)), DruidGrove.seasonOf(new Date(2026, 4, 2)), DruidGrove.seasonOf(new Date(2026, 7, 2))]),
    ['winter', 'spring', 'summer', 'autumn']);
  // Pôr um carvalho (liberto) numa casa livre, ver a sua ficha e guardar
  await page.check('#bq-free');
  await page.evaluate(() => { DruidGrove.setTool({ kind: 'tree', id: 'Duir' }); const [x, y] = DruidGrove.centre(8, 8); DruidGrove.act(x, y); });
  assert.ok(await page.evaluate(() => DruidGrove.state.o.some(o => o[0] === 'Duir' && o[1] === 8 && o[2] === 8)));
  await page.evaluate(() => { DruidGrove.setTool({ kind: 'look' }); const [x, y] = DruidGrove.centre(8, 8); DruidGrove.act(x, y - 4); });
  assert.match(await page.textContent('#bq-info'), /Carvalho/);
  assert.ok(JSON.parse(await page.evaluate(() => localStorage.getItem('druid_bosque'))).o.some(o => o[0] === 'Duir'));
  // Relevo: a mesma semente dá o mesmo terreno, fica guardado e a água fica no fundo
  const [h1, h2] = await page.evaluate(() => { DruidGrove.relief(12345); const a = DruidGrove.state.h; DruidGrove.relief(999); DruidGrove.relief(12345); return [a, DruidGrove.state.h]; });
  assert.equal(h1, h2);
  assert.match(h1, /^[0-3]{81}$/);
  assert.equal(await page.evaluate(() => DruidGrove.hAt(7, 1)), 0);
  // Avatares: 45 personagens, 15 por grau; só há um no bosque; personalizar muda o retrato
  assert.equal(await page.evaluate(() => DruidGrove.AVATARS.length), 45);
  assert.deepEqual(await page.evaluate(() => ['bard', 'ovate', 'druid'].map(g => DruidGrove.AVATARS.filter(a => a.grade === g).length)), [15, 15, 15]);
  await page.evaluate(() => DruidGrove.chooseAvatar(DruidGrove.AVATARS.find(a => a.name === 'Myrddin').i));
  assert.match(await page.textContent('#bq-info'), /Myrddin/);
  await page.click('#bq-info [data-act="custom"]');
  await page.click('#bq-custom [data-k="item"][data-v="harp"]');
  assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('druid_bosque'))).avCustom.item, 'harp');
  assert.equal(await page.evaluate(() => DruidGrove.state.o.filter(o => o[0] === 'avatar').length), 1);
  // Só o junco cresce na água
  await page.evaluate(() => { DruidGrove.setTool({ kind: 'tree', id: 'Beith' }); const [x, y] = DruidGrove.centre(7, 1); DruidGrove.act(x, y); });
  assert.ok(!(await page.evaluate(() => DruidGrove.state.o.some(o => o[0] === 'Beith' && o[1] === 7 && o[2] === 1))));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Prática › Bosque: festas, peças novas, céu, animais, tamanho, vários bosques e meditação', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => switchTab('bosque'));
  await page.waitForSelector('#bq-canvas');
  // A última festa que passou deixou a sua peça no bosque
  const placed = await page.evaluate(() => DruidGrove.state.o.filter(o => o[0].startsWith('f-')).map(o => o[0]));
  assert.equal(placed.length, 1);
  assert.equal(await page.evaluate(() => DruidGrove.FEASTS.length), 8);
  // Peças novas: poço, altar, banco, caldeirão e árvore dos desejos
  const novas = ['well', 'altar', 'bench', 'cauldron', 'clootie'];
  const spots = [[0, 0], [1, 0], [2, 0], [0, 1], [3, 1]];
  await page.evaluate(([ids, sp]) => { DruidGrove.state.o = DruidGrove.state.o.filter(o => !sp.some(([x, y]) => o[1] === x && o[2] === y)); ids.forEach((id, i) => DruidGrove.place(id, sp[i][0], sp[i][1])); }, [novas, spots]);
  assert.deepEqual(await page.evaluate(ids => ids.filter(id => DruidGrove.state.o.some(o => o[0] === id)), novas), novas);
  // As quatro partes do bosque carregam e desenham tudo: ícones de cada grupo, todas as peças e os quatro animais
  assert.ok(await page.evaluate(() => !!(window.BosqueParts && BosqueParts.drawTree && BosqueParts.sound && BosqueParts.TREES)));
  for (const gname of ['trees', 'stones', 'feasts', 'ground']) await page.click(`.bq-groups [data-group="${gname}"]`);
  await page.evaluate(() => {
    const c = document.createElement('canvas').getContext('2d'), E = { season: 'summer', light: 'night' };
    Object.keys(DruidGrove.THINGS).forEach(k => BosqueParts.drawThing(c, k, 40, 60, E, 1, 500));
    Object.keys(DruidGrove.TREES).forEach(k => BosqueParts.drawTree(c, k, 40, 60, E, 1));
    Object.keys(DruidGrove.ANIMALS).forEach(k => BosqueParts.drawAnimal(c, k, 40, 60, 500));
  });
  // O céu: a Lua de hoje (0 a 1) e um animal de passagem que se pode ver
  const f = await page.evaluate(() => DruidGrove.moonFrac());
  assert.ok(f >= 0 && f < 1);
  await page.selectOption('#bq-light', 'night');
  await page.evaluate(() => DruidGrove.forceAnimals(['owl', 'salmon']));
  assert.deepEqual(await page.evaluate(() => DruidGrove.animalsNow().map(a => a.id).sort()), ['owl', 'salmon']);
  await page.evaluate(() => { DruidGrove.forceAnimals(['deer']); });
  assert.deepEqual(await page.evaluate(() => DruidGrove.animalsNow().map(a => a.id)), [], 'o veado não vem de noite');
  await page.selectOption('#bq-light', 'day');
  // O sítio do veado muda com a hora; sem peças à frente, o toque acerta sempre nele
  const deer = await page.evaluate(() => { window.__bqSaved = DruidGrove.state.o; DruidGrove.state.o = []; DruidGrove.forceAnimals(['deer']); return DruidGrove.animalsNow()[0]; });
  await page.evaluate(d => { DruidGrove.setTool({ kind: 'look' }); const [x, y] = DruidGrove.centre(d.x, d.y); DruidGrove.act(x, y - 14); }, deer);
  assert.match(await page.textContent('#bq-info'), /Veado branco/);
  await page.evaluate(() => { DruidGrove.state.o = window.__bqSaved; DruidGrove.forceAnimals(null); });
  // Chão novo (musgo, folhas, pedras), caminho que se liga, arco-íris, aurora e nevoeiro sem erros
  await page.evaluate(() => { DruidGrove.setTool({ kind: 'ground', id: 'm' }); const [x, y] = DruidGrove.centre(8, 0); DruidGrove.act(x, y); });
  assert.equal(await page.evaluate(() => DruidGrove.gAt(8, 0)), 'm');
  assert.ok(await page.evaluate(() => ['m', 'l', 's'].every(k => DruidGrove.GROUNDS[k])));
  await page.evaluate(() => { DruidGrove.setGround(5, 0, 'l'); DruidGrove.setGround(4, 0, 's'); DruidGrove.setGround(3, 2, 'p'); DruidGrove.setGround(3, 3, 'p'); });
  await page.evaluate(() => { Object.assign(DruidGrove.FX, { rainbow: true, mist: true }); DruidGrove.setTool({ kind: 'look' }); });
  await page.selectOption('#bq-light', 'day');
  assert.equal(await page.evaluate(() => DruidGrove.rainbowNow()), true);
  await page.evaluate(() => { DruidGrove.FX.aurora = true; });
  await page.selectOption('#bq-light', 'night');
  assert.equal(await page.evaluate(() => DruidGrove.auroraNow()), true);
  await page.waitForTimeout(250);
  await page.evaluate(() => Object.assign(DruidGrove.FX, { rainbow: null, aurora: null, mist: null }));
  await page.selectOption('#bq-light', 'auto');
  // Bosque grande: 12 × 12, as peças ficam onde estavam
  const before = await page.evaluate(() => DruidGrove.state.o.length);
  await page.selectOption('#bq-size', '12');
  assert.equal(await page.evaluate(() => DruidGrove.n), 12);
  assert.equal(await page.evaluate(() => DruidGrove.state.h.length), 144);
  assert.equal(await page.evaluate(() => DruidGrove.state.o.length), before);
  await page.evaluate(() => DruidGrove.place('menhir', 11, 11));
  assert.ok(await page.evaluate(() => DruidGrove.state.o.some(o => o[0] === 'menhir' && o[1] === 11)));
  // Outro bosque: começa vazio e o primeiro fica guardado
  await page.selectOption('#bq-slot', '2');
  assert.equal(await page.evaluate(() => DruidGrove.slot), 2);
  assert.ok(await page.evaluate(() => DruidGrove.state.o.length <= 1));
  await page.fill('#bq-name', 'Bosque do rio');
  await page.selectOption('#bq-slot', '1');
  assert.equal(await page.evaluate(() => DruidGrove.n), 12);
  assert.ok(await page.evaluate(() => DruidGrove.state.o.some(o => o[0] === 'clootie')));
  assert.match(await page.textContent('#bq-slot'), /Bosque do rio/);
  // Bosque animado: desligar pára a animação (poupa bateria)
  await page.uncheck('#bq-anim');
  assert.equal(await page.evaluate(() => DruidGrove.wantsAnim()), false);
  await page.check('#bq-anim');
  // Meditar a partir da barra do bosque
  await page.click('#bq-medbtn');
  assert.ok(await page.isVisible('#bq-med'));
  await page.keyboard.press('Escape');
  // O altar do bosque abre o Altar
  await page.evaluate(() => DruidGrove.showInfo({ thing: 'altar', obj: DruidGrove.state.o.find(o => o[0] === 'altar') }));
  await page.click('#bq-info [data-act="altar"]');
  assert.equal(await page.evaluate(() => document.body.dataset.tab), 'altar');
  await page.evaluate(() => switchTab('bosque'));
  // Meditar junto ao fogo: o avatar abre a meditação com o bosque de fundo
  const av = await page.evaluate(() => DruidGrove.state.o.find(o => o[0] === 'avatar'));
  await page.evaluate(a => { DruidGrove.setTool({ kind: "look" }); const [x, y] = DruidGrove.centre(a[1], a[2]); DruidGrove.act(x, y - 10); }, av);
  await page.click('#bq-info [data-act="sit"]');
  assert.ok(await page.isVisible('#bq-med'));
  assert.match(await page.textContent('#bq-med-title'), /Sentar junto ao fogo/);
  assert.match(await page.textContent('#bq-med-snd'), /Fogo/);
  await page.evaluate(() => { window.__medSpeed = 0.001; });
  await page.click('#bq-med-go');
  await page.waitForFunction(() => document.getElementById('bq-med-step').textContent.length > 20 && GuidedMeditations.state.running);
  await page.keyboard.press('Escape');
  assert.ok(!(await page.isVisible('#bq-med')));
  assert.equal(await page.evaluate(() => GuidedMeditations.state.running), false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('runas no Saber: guia completo e treino', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => switchTab('runes'));
  await page.click('[data-sub="runelore"]:visible');
  assert.equal(await page.evaluate(() => document.body.dataset.tab), 'runelore');
  assert.equal(await page.evaluate(() => document.body.dataset.realm), 'oraculos');
  assert.equal(await page.$$eval('#rune-gallery-grid .rl-card', els => els.length), 24);
  await page.fill('#rune-search', 'teixo');
  assert.equal(await page.$$eval('#rune-gallery-grid .rl-card', els => els.length), 1);
  for (const mode of ['glyph', 'name', 'meaning']) {
    await page.click(`#rune-study .rq-mode[data-mode="${mode}"]`);
    assert.equal(await page.$$eval('#rune-quiz-options button', els => els.length), 4);
    await page.click('#rune-quiz-options button >> nth=0');
    assert.match(await page.textContent('#rune-quiz-feedback'), /Certo|Era/);
  }
  assert.match(await page.textContent('#rune-quiz-score'), /de 3/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('renovação: Hoje com cartão principal, roda das árvores, pesquisa, Mais e ficha partilhável', async () => {
  const { ctx, page, errors } = await open(base);
  // Hoje: cartão principal com a árvore do mês, a Lua e a próxima festa
  await page.waitForSelector('#today-feature .tf-card');
  const tree = await page.evaluate(() => getCelticTree(new Date()).name);
  assert.match(await page.textContent('#today-feature .tf-title'), new RegExp(tree));
  assert.equal(await page.$$eval('#today-feature .tf-stat', els => els.length), 2);
  // Roda das árvores: 13 meses, o atual em destaque, abrir uma árvore
  await page.evaluate(() => switchTab('treewheel'));
  assert.equal(await page.$$eval('#tree-wheel .tw-seg', els => els.length), 13);
  assert.equal(await page.$eval('#tree-wheel .tw-seg.is-current', el => el.dataset.tree), tree);
  assert.equal(await page.$$eval('#tree-wheel .tw-full', els => els.length), 0); // o RG pediu para tirar as Luas Cheias da roda
  await page.click('#tree-wheel .tw-seg[data-tree="Duir"]');
  assert.match(await page.textContent('#tw-detail .tw-title'), /Duir/);
  // Roda do Ano por fora: 8 festas, 4 estações, a próxima festa no cartão e tocar numa festa troca o cartão
  assert.equal(await page.$$eval('#tree-wheel .tw-fest', els => els.length), 8);
  assert.equal(await page.$$eval('#tree-wheel .tw-q', els => els.length), 4);
  const nf = await page.evaluate(() => __druid.nextFestival().name);
  assert.equal(await page.$eval('#tree-wheel .tw-fest.is-next', el => el.dataset.fest), nf);
  assert.match(await page.textContent('#tw-fest'), new RegExp(nf));
  const other = nf === 'Mabon' ? 'Ostara' : 'Mabon';
  await page.click(`#tree-wheel .tw-fest[data-fest="${other}"] .tw-fhit`, { force: true });
  assert.match(await page.textContent('#tw-fest'), /Alban/);
  // Telemóvel: fila com as 8 festas por ordem, a começar na próxima
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => document.querySelector('.tw-wheel.is-phone'));
  assert.equal(await page.$$eval('#tree-wheel .tw-chip', els => els.length), 8);
  assert.equal(await page.$eval('#tree-wheel .tw-chip', el => el.dataset.fest), nf);
  await page.click('#tree-wheel .tw-chip[data-fest="Beltane"]');
  assert.match(await page.textContent('#tw-fest'), /Beltane/);
  await page.setViewportSize({ width: 1280, height: 720 });
  // Ficha como imagem
  const size = await page.evaluate(async () => { const c = await __treeCardImage('Duir'); return [c.width, c.height]; });
  assert.deepEqual(size, [1080, 1350]);
  // Pesquisa global
  await page.keyboard.press('/');
  await page.fill('#search-input', 'valeriana');
  await page.waitForSelector('.sd-item');
  assert.ok(await page.$$eval('.sd-item', els => els.length) >= 1);
  await page.fill('#search-input', 'fehu');
  await page.waitForFunction(() => document.querySelector('.sd-item .sd-title')?.textContent === 'Fehu');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.body.dataset.tab === 'runelore');
  // Sem «Mais»: Sobre e Comunidade ficam nos Ajustes
  assert.equal(await page.$('#more-sheet'), null);
  assert.ok(await page.$('#settings-dialog .st-more'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('sugestões: diário cifrado, texto maior, ano na Roda, colheita e graus', async () => {
  const { ctx, page, errors } = await open(base);
  // Primeiros passos e título por secção
  assert.ok(await page.$('#first-steps'));
  await page.evaluate(() => switchTab('journal'));
  assert.equal(await page.title(), 'Diário · Caminho Druídico');
  // Diário cifrado com o PIN: nada fica em claro e só abre com o PIN certo
  await page.fill('#journal-input', 'Segredo do bosque');
  await page.evaluate(() => autoSaveJournal());
  // Sem confirmar o aviso, ou com os dois PIN diferentes, não cifra
  assert.equal(await page.evaluate(async () => { document.getElementById('new-pin-input').value = '4321'; document.getElementById('new-pin-repeat').value = '4321'; await saveNewJournalPin(); return localStorage.getItem('druid_journal_enc'); }), null);
  assert.equal(await page.evaluate(async () => { document.getElementById('new-pin-repeat').value = '1234'; document.getElementById('pin-ack').checked = true; await saveNewJournalPin(); return localStorage.getItem('druid_journal_enc'); }), null);
  await page.evaluate(async () => { document.getElementById('new-pin-input').value = '4321'; document.getElementById('new-pin-repeat').value = '4321'; document.getElementById('pin-ack').checked = true; await saveNewJournalPin(); });
  await page.waitForFunction(() => !!localStorage.getItem('druid_journal_enc'));
  assert.deepEqual(await page.evaluate(() => [localStorage.getItem('druid_journal'), localStorage.getItem('druid_journal_pin')]), [null, null]);
  assert.ok(!(await page.evaluate(() => localStorage.getItem('druid_journal_enc'))).includes('Segredo'));
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.switchTab === 'function');
  await page.evaluate(() => switchTab('journal'));
  assert.ok(await page.isVisible('#journal-lock-screen'));
  await page.fill('#journal-pin-unlock-input', '0000');
  await page.evaluate(() => unlockJournalWithPin());
  await page.waitForTimeout(800);
  assert.ok(await page.isVisible('#journal-lock-screen'), 'abriu com o PIN errado');
  await page.fill('#journal-pin-unlock-input', '4321');
  await page.evaluate(() => unlockJournalWithPin());
  await page.waitForFunction(() => document.getElementById('journal-input').value.includes('Segredo do bosque'));
  // Texto maior
  await page.evaluate(() => setTextSize('xl'));
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('main')).zoom), '1.25');
  await page.evaluate(() => setTextSize('md'));
  // O meu ano na Roda
  await page.evaluate(() => switchTab('wheel'));
  await page.evaluate(() => editFestLog('Samhain'));
  await page.fill('#wy-text', 'Vela acesa pelos antepassados.');
  await page.evaluate(() => saveFestLog('Samhain'));
  assert.equal(await page.$$eval('.wheel-node.is-done', els => els.length), 1);
  assert.ok(await page.$('#cycle-reminders .cr-opt'));
  // Ervas: colheita e lista
  await page.evaluate(() => switchTab('herbal'));
  await page.waitForSelector('#harvest-panel');
  // As árvores aparecem em fichas: abre-se a primeira para chegar às ervas
  await page.locator('#tree-list .fc-open-btn').first().click();
  await page.locator('#ficha-dialog .herb-fav').first().click();
  await page.click('#ficha-dialog [data-close]');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('druid_herb_favs')).length), 1);
  assert.ok(await page.$('#harvest-panel .hv-mine .hv-chip'));
  // Meditações por grau
  await page.evaluate(() => switchTab('grounding'));
  await page.click('.gm-grade[data-grade="druida"]');
  const shown = await page.$$eval('.gm-item', els => els.filter(e => !e.hidden).map(e => e.dataset.grade));
  assert.ok(shown.includes('druida') && shown.every(g => g === 'druida' || g === 'todos'));
  // Sem rede
  await ctx.setOffline(true);
  await page.evaluate(() => switchTab('today'));
  await page.waitForSelector('#net-banner');
  await ctx.setOffline(false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('constelações e antepassados: aviso, círculo, tiragem e ritual no diário cifrado', async () => {
  const { ctx, page, errors } = await open(base);
  // Entra por Prática › Constelações (separador próprio desde 2026-12-09, pedido do RG)
  await page.evaluate(() => switchTab('journal'));
  await page.click('#tab-journal .subnav [data-sub="ancestors"]');
  assert.ok(await page.isVisible('#tab-ancestors'));
  assert.equal(await page.title(), 'Constelações & antepassados · Caminho Druídico');
  // Aviso de cuidado com contactos de ajuda, antes das ferramentas
  const care = await page.textContent('#anc-care');
  assert.match(care, /Não substitui terapia/);
  assert.match(care, /sem validação científica/);
  assert.match(care, /808 24 24 24/);
  assert.match(care, /SOS Voz Amiga/);
  assert.match(care, /116 123/);
  assert.equal(await page.$$eval('#anc-body .anc-tabs', l => l.length), 0);
  await page.click('text=Compreendo, quero continuar');
  // Abre no campo 3D; o círculo continua no segundo separador
  assert.equal(await page.getAttribute('#anc-body [role="tab"][aria-selected="true"]', 'data-view'), 'field');
  await page.evaluate(() => ancView('circle'));
  // O círculo: juntar, dar nome, notas, e mover com as setas
  await page.click('[data-quick="mae"]');
  await page.evaluate(() => ancAdd());
  await page.fill('#anc-f-name', 'Rosa');
  await page.check('#anc-f-dead');
  await page.fill('#anc-f-note', 'Sinto-a atrás de mim.');
  assert.equal(await page.$$eval('#anc-board .anc-tok', l => l.length), 3);
  const tok = '#anc-board .anc-tok.is-dead';
  const x0 = await page.$eval(tok, e => parseFloat(e.style.left));
  await page.focus(tok);
  await page.keyboard.press('ArrowRight');
  assert.ok(await page.$eval(tok, e => parseFloat(e.style.left)) > x0, 'as setas não moveram a pessoa');
  // Arrastar com o rato
  const box = await page.$eval('#anc-board .anc-tok.side-m', e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + 20 }; });
  await page.mouse.move(box.x, box.y); await page.mouse.down();
  await page.mouse.move(box.x + 60, box.y + 40, { steps: 6 }); await page.mouse.up();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('druid_ancestors')));
  assert.equal(saved.people.length, 2);
  assert.ok(saved.people.find(p => p.name === 'Rosa' && p.dead && /atrás/.test(p.note)), 'pessoas guardadas: ' + JSON.stringify(saved.people));
  await page.evaluate(() => ancLayout('tree'));
  // Fica guardado depois de recarregar
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.ancView === 'function');
  await page.evaluate(() => ancView('circle'));
  assert.equal(await page.$$eval('#anc-board .anc-tok', l => l.length), 3);
  assert.match(await page.textContent('#anc-board'), /Rosa/);
  // Tiragem dos Antepassados: runas e Ogham, com as cinco casas
  await page.evaluate(() => ancView('spread'));
  await page.click('#anc-view button:has-text("Tirar")');
  assert.equal(await page.$$eval('#anc-reading .oc-card .oc-stone', l => l.length), 5);
  const reading = await page.textContent('#anc-reading');
  for (const c of ['Linha materna', 'Linha paterna', 'O que se herda', 'O que se devolve', 'A bênção']) assert.ok(reading.includes(c), `falta a casa ${c}`);
  await page.click('[data-sys="ogham"]');
  await page.click('#anc-view button:has-text("Tirar")');
  assert.equal(await page.$$eval('#anc-reading .oc-card .oc-stave', l => l.length), 5);
  // Ritual de Samhain registado no diário cifrado
  await page.evaluate(async () => { switchTab('journal'); document.getElementById('new-pin-input').value = '4321'; document.getElementById('new-pin-repeat').value = '4321'; document.getElementById('pin-ack').checked = true; await saveNewJournalPin(); });
  await page.waitForFunction(() => !!localStorage.getItem('druid_journal_enc'));
  await page.evaluate(() => ancView('ritual'));
  assert.equal(await page.$$eval('.anc-steps > li', l => l.length), 8);
  assert.match(await page.textContent('.anc-names'), /Rosa/);
  await page.fill('#anc-r-receive', 'A coragem da avó');
  await page.check('#anc-r-wheel');
  await page.click('#anc-view button:has-text("Registar no Diário")');
  await page.waitForFunction(() => document.getElementById('journal-input').value.includes('RITUAL DE SAMHAIN'));
  await page.waitForTimeout(400);
  const store = await page.evaluate(() => [localStorage.getItem('druid_journal'), localStorage.getItem('druid_journal_enc')]);
  assert.equal(store[0], null);
  assert.ok(!store[1].includes('coragem'), 'o ritual ficou em claro');
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('druid_fest_log') || '[]').some(e => e.fest === 'Samhain' && e.year === new Date().getFullYear())));
  // Com o diário fechado, o registo fica à espera e entra ao desbloquear
  await page.evaluate(() => { lockJournalNow(); ancView('ritual'); });
  await page.fill('#anc-r-felt', 'Paz depois do silêncio');
  await page.click('#anc-view button:has-text("Registar no Diário")');
  await page.evaluate(() => switchTab('journal'));
  await page.fill('#journal-pin-unlock-input', '4321');
  await page.evaluate(() => unlockJournalWithPin());
  await page.waitForFunction(() => { const v = document.getElementById('journal-input').value; return v.includes('A coragem da avó') && v.includes('Paz depois do silêncio'); });
  // Apagar o círculo pede um segundo toque
  await page.evaluate(() => ancView('circle'));
  await page.click('#anc-clear');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('druid_ancestors')).people.length), 2);
  await page.click('#anc-clear');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('druid_ancestors')).people.length), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('campo 3D das constelações: frente e costas, arrastar, rodar e constelação guiada', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => localStorage.setItem('druid_ancestors', JSON.stringify({ v: 1, ack: true, meF: { x: 0, z: 2, dir: 0 }, people: [
    { id: 'pm', rel: 'mae', name: 'Maria', side: 'm', dead: false, note: '', x: 30, y: 40, f: { x: -1.5, z: -1, dir: 180 } },
    { id: 'pp', rel: 'pai', name: 'João', side: 'p', dead: false, note: '', x: 70, y: 40, f: { x: 2, z: 0, dir: 90 } }] })));
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.ancView === 'function');
  await page.evaluate(() => switchTab('ancestors'));
  await page.waitForSelector('#cf-stage.is-ready canvas', { timeout: 20000 });
  await page.$eval('#cf-stage', e => e.scrollIntoView({ block: 'center' }));
  assert.ok(await page.evaluate(() => !!window.THREE), 'o Three.js só carrega quando o campo abre');
  // os nomes aparecem no primeiro desenho do campo (requestAnimationFrame)
  await page.waitForFunction(() => document.querySelectorAll('#cf-labels .cf-lab').length === 3);
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('druid_ancestors')));
  // Para onde olha: o pai olha para fora do campo, a mãe olha para mim
  assert.match(await page.textContent('#cf-panel'), /Olha para fora do campo/);
  // Escolher pelo nome e rodar 45°
  await page.click('#cf-labels .cf-lab:has-text("Maria")');
  await page.waitForSelector('#cf-compass');
  assert.match(await page.textContent('#cf-quarter'), /Está no Oeste \(Água\)/);
  await page.click('#cf-panel [data-turn="45"]');
  assert.equal((await saved()).people[0].f.dir, 225);
  // Arrastar a pessoa no campo (rato)
  const spot = (x, y, z) => page.evaluate(([x, y, z]) => {
    const K = CampoField.K, v = new THREE.Vector3(x, y, z).project(K.camera), r = K.canvas.getBoundingClientRect();
    return { x: r.left + (v.x * .5 + .5) * r.width, y: r.top + (-v.y * .5 + .5) * r.height };
  }, [x, y, z]);
  // O deslocamento suave da página pode ficar a meio e deixar o campo fora do ecrã: centra-se antes de medir.
  const at = async (x, y, z) => {
    await page.$eval('#cf-stage', e => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    let p = await spot(x, y, z);
    for (let calm = 0, i = 0; calm < 3 && i < 50; i++) {
      await page.waitForTimeout(100);
      const q = await spot(x, y, z);
      calm = Math.hypot(q.x - p.x, q.y - p.y) < .5 ? calm + 1 : 0;
      p = q;
    }
    return p;
  };
  const a = await at(-1.5, .6, -1);
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  await page.mouse.move(a.x + 80, a.y + 30, { steps: 8 }); await page.mouse.up();
  const f1 = (await saved()).people[0].f;
  assert.ok(f1.x > -1.3, 'arrastar não moveu a pessoa: ' + JSON.stringify(f1));
  // Rodar pelo anel dourado: puxar o botão do anel para a direita
  const k = await page.evaluate(() => { const p = new THREE.Vector3(); CampoField.K.knob.getWorldPosition(p); return [p.x, p.y, p.z]; });
  const kb = await at(...k), right = await at(f1.x + 1.5, 0, f1.z);
  await page.mouse.move(kb.x, kb.y); await page.mouse.down();
  await page.mouse.move(right.x, right.y, { steps: 8 }); await page.mouse.up();
  const d = (await saved()).people[0].f.dir;
  assert.ok(Math.abs(d - 90) <= 15, 'o anel não rodou a pessoa para a direita: ' + d);
  // Postura: quem partiu deita-se
  await page.click('#cf-panel [data-pose="lie"]');
  assert.equal((await saved()).people[0].pose, 'lie');
  assert.match(await page.textContent('#cf-panel'), /Deitado\/a/);
  await page.click('#cf-panel [data-pose="stand"]');
  // Teclado: Tab escolhe, setas movem, E roda
  await page.focus('#cf-stage canvas');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => CampoField.sel), 'eu');
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('e');
  const me = (await saved()).meF;
  assert.ok(me.z < 2 && me.dir === 15, JSON.stringify(me));
  // Constelação guiada, do princípio ao fim
  await page.click('.cf-modes [data-mode="guide"]');
  await page.fill('#cf-g-q', 'Porque me custa separar-me da minha mãe?');
  await page.click('#cf-panel [data-act="next"]');
  assert.equal(await page.$$eval('#cf-panel [data-who]:checked', l => l.length), 2);
  // nos representantes também se pode juntar outra pessoa, ex-companheiro/a e emoções
  for (const k of ['outro', 'ex_par', 'crianca', 'bebe']) assert.ok(await page.isVisible(`#cf-panel [data-gadd="${k}"]`), 'falta ' + k);
  await page.click('#cf-panel [data-emo="Culpa"]');
  assert.equal(await page.inputValue('#cf-e-name'), 'Culpa');
  await page.click('#cf-panel [data-act="remove"]');
  assert.equal((await saved()).emos.length, 0);
  assert.ok(await page.isVisible('#cf-panel .cf-steps'), 'depois da emoção volta aos passos guiados');
  await page.click('#cf-panel [data-act="next"]');
  await page.click('#cf-panel [data-act="next"]'); // guarda a imagem inicial
  assert.ok((await saved()).guide.init.pm, 'imagem inicial por guardar');
  assert.match(await page.textContent('#cf-panel'), /olha para fora do campo/);
  await page.selectOption('#cf-g-floor', 'pp');
  const g1 = (await saved());
  const lying = g1.people.find(p => p.rel === 'partiu');
  assert.ok(lying && lying.dead && g1.guide.who.includes(lying.id), 'quem olha para o chão: falta quem partiu');
  await page.click('#cf-panel [data-act="next"]');
  await page.selectOption('#cf-g-from', 'eu'); await page.selectOption('#cf-g-to', 'pm');
  await page.click('#cf-panel [data-say="Eu vejo-te."]');
  assert.match(await page.textContent('.cf-log'), /Eu → Maria: «Eu vejo-te\.»/);
  await page.click('#cf-panel [data-act="next"]');
  await page.click('#cf-panel [data-act="order"]');
  const ord = await saved();
  assert.ok(ord.people.find(p => p.id === 'pm').f.z < ord.meF.z, 'na ordem do amor, a mãe fica atrás de mim');
  await page.click('#cf-panel [data-act="sol"]');
  assert.ok(await page.isVisible('#cf-hud-tl [data-peek="init"]'), 'falta o Antes/Agora');
  await page.click('#cf-panel [data-act="journal"]');
  await page.waitForFunction(() => /CONSTELAÇÃO NO CAMPO[\s\S]*Pergunta: Porque me custa[\s\S]*(no|ao) (Norte|Este|Sul|Oeste|centro)[\s\S]*Eu → Maria/.test(document.getElementById('journal-input').value));
  await page.evaluate(() => ancView('field'));
  await page.waitForSelector('#cf-panel [data-act="next"]');
  await page.click('#cf-panel [data-act="next"]'); // fechar e agradecer
  assert.equal((await saved()).guide.active, false);
  assert.equal(await page.getAttribute('.cf-modes [data-mode="free"]', 'aria-pressed'), 'true');
  assert.ok(await page.isVisible('#cf-panel [data-quick="ex_par"]') && await page.isVisible('#cf-panel [data-quick="outro"]'));
  // Crianças e bebés: bonecos mais pequenos, com tamanho à escolha
  await page.click('#cf-panel [data-quick="bebe"]');
  const baby = (await saved()).people.find(p => p.rel === 'bebe');
  assert.ok(baby, 'falta o bebé');
  assert.equal(await page.getAttribute('#cf-panel [data-age="baby"]', 'aria-pressed'), 'true');
  await page.click('#cf-panel [data-age="child"]');
  assert.equal((await saved()).people.find(p => p.id === baby.id).age, 'child');
  await page.click('#cf-panel [data-act="close"] >> nth=0');
  // Emoções: pequenas esferas com nome e cor, que vão para o Diário
  await page.click('#cf-panel [data-emo="Medo"]');
  assert.equal((await saved()).emos.length, 1);
  assert.equal(await page.inputValue('#cf-e-name'), 'Medo');
  await page.waitForFunction(() => document.querySelectorAll('#cf-labels .cf-lab.is-emo').length === 1);
  await page.click('#cf-panel .cf-swatch >> nth=1');
  assert.equal((await saved()).emos[0].col, '#e07a5f');
  assert.match(await page.evaluate(() => CampoField.journalText(false)), /Emoções no campo:\n  • Medo: no (Norte|Este|Sul|Oeste|centro)/);
  await page.click('#cf-panel [data-act="remove"]');
  assert.equal((await saved()).emos.length, 0);
  // Pontos cardeais: Isa a Norte e Laguz a Oeste; trocar para o Ogham fica guardado
  assert.match(await page.textContent('.cf-cardinals'), /Norte · Isa[\s\S]*Oeste · Laguz/);
  assert.ok(await page.isVisible('#cf-stage [data-cam="north"]'), 'falta o botão do Norte verdadeiro');
  await page.selectOption('#cf-set', 'ogham');
  assert.equal((await saved()).cardSet, 'ogham');
  assert.match(await page.textContent('.cf-cardinals'), /Norte · Ioho/);
  await page.selectOption('#cf-set', 'runas');
  // Tocar numa marca abre a ficha da runa no guia
  await page.click('.cf-cardinals [data-mark="0"]');
  await page.waitForSelector('#ficha-dialog[open] .rl-name', { timeout: 5000 });
  assert.equal((await page.textContent('#ficha-dialog .rl-name')).trim(), 'Isa');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('campo 3D: exemplos, pistas novas, gerações e emoções devolvidas', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => localStorage.setItem('druid_ancestors', JSON.stringify({ v: 1, ack: true, people: [{ id: 'mine', rel: 'mae', name: 'Minha', side: 'm', dead: false, note: '', x: 30, y: 40 }] })));
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.ancView === 'function');
  await page.evaluate(() => switchTab('ancestors'));
  await page.waitForSelector('#cf-stage.is-ready canvas', { timeout: 20000 });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('druid_ancestors')));
  const kinds = () => page.evaluate(() => CampoField.hints().map(h => h.kind));
  // 12 exemplos; abrir um guarda a constelação da pessoa
  await page.click('.cf-examples summary');
  assert.equal(await page.$$eval('.cf-ex-list [data-ex]', l => l.length), 12);
  await page.click('.cf-ex-list [data-ex="4"]'); // a criança entre os pais
  await page.waitForSelector('#cf-hud-tl [data-hud="mine"]');
  assert.ok((await kinds()).includes('triangle'));
  assert.match(await page.textContent('#cf-panel'), /Neste exemplo/);
  assert.equal((await saved()).exampleBak.people[0].id, 'mine');
  for (const [i, k] of [[5, 'parentified'], [7, 'fate'], [10, 'excluded'], [6, 'emo'], [0, 'parents']]) {
    await page.evaluate(i => CampoField.loadExample(i), i);
    assert.ok((await kinds()).includes(k), `exemplo ${i + 1}: falta a pista ${k}`);
  }
  // a ex do pai é da geração dos pais: na ordem do amor fica atrás de mim, ao lado do pai
  await page.evaluate(() => CampoField.loadExample(2));
  await page.evaluate(() => CampoField.orderOfLove());
  const s3 = await saved(), ex = s3.people.find(p => p.rel === 'ex_par'), pai = s3.people.find(p => p.rel === 'pai');
  assert.ok(ex.f.z < s3.meF.z && ex.f.x > 0 && Math.abs(ex.f.z - pai.f.z) < 1, JSON.stringify(ex.f));
  assert.ok(!(await kinds()).includes('out'), 'a imagem de solução não deve dar «olha para fora»');
  // a emoção devolve-se a quem pertence
  await page.evaluate(() => CampoField.loadExample(6));
  await page.click('#cf-labels .cf-lab.is-emo');
  await page.selectOption('#cf-e-to', 'xa');
  await page.click('#cf-panel [data-act="give"]');
  const s7 = await saved(), avo = s7.people.find(p => p.id === 'xa');
  assert.ok(Math.hypot(s7.emos[0].f.x - avo.f.x, s7.emos[0].f.z - avo.f.z) < .7);
  assert.match(s7.guide.log.join('\n'), /Joaquim: «O que é teu deixo contigo, com respeito\.» \(Medo\)/);
  // «De quem é» muda a geração e o nome do papel
  await page.click('#cf-labels .cf-lab:has-text("João")');
  await page.click('#cf-hud-tl [data-hud="mine"]');
  assert.equal((await saved()).people[0].id, 'mine');
  assert.ok(!(await saved()).exampleBak);
  await page.click('.cf-modes [data-mode="free"]');
  await page.click('#cf-panel [data-quick="bebe"]');
  await page.selectOption('#cf-f-of', 'mae');
  assert.match(await page.textContent('#cf-panel .anc-panel-title'), /Um bebé da mãe/);
  assert.equal((await saved()).people.find(p => p.rel === 'bebe').of, 'mae');
  await page.click('#cf-stage [data-cam="fit"]');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('campo 3D: cabeça, gestos, linha do olhar, desfazer, constelações guardadas e folha no telemóvel', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'pt-PT', timezoneId: 'Europe/Lisbon' });
  const { page, errors } = await open(base, { context: ctx });
  await page.evaluate(() => localStorage.setItem('druid_ancestors', JSON.stringify({ v: 1, ack: true, meF: { x: -1, z: 2, dir: 0 }, people: [
    { id: 'pm', rel: 'mae', name: 'Maria', side: 'm', dead: false, note: '', x: 30, y: 40, f: { x: -1.5, z: -1, dir: 90 } },
    { id: 'pp', rel: 'pai', name: 'João', side: 'p', dead: false, note: '', x: 70, y: 40, f: { x: 1.5, z: -1, dir: 270 } }] })));
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.ancView === 'function');
  await page.evaluate(() => { window.__cfNoLite = true; switchTab('ancestors'); });
  await page.waitForSelector('#cf-stage.is-ready canvas', { timeout: 20000 });
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('druid_ancestors')));
  // a mãe olha para o pai; a cabeça rodada 90° para a direita faz-la olhar para mim
  await page.evaluate(() => CampoField.choose('pm'));
  assert.ok(await page.evaluate(() => document.getElementById('cf-panel').classList.contains('is-sheet')), 'no telemóvel a ficha é uma folha');
  assert.match(await page.textContent('#cf-looks'), /Olha para João/);
  for (let i = 0; i < 3; i++) await page.click('#cf-panel [data-head="30"]');
  assert.equal((await saved()).people[0].head, 90);
  assert.match(await page.textContent('#cf-panel .cf-head-now'), /90° à direita/);
  assert.match(await page.textContent('#cf-looks'), /Olha para mim/);
  await page.click('#cf-panel [data-gest="heart"]');
  await page.click('#cf-panel [data-pose="kneel"]');
  let st = await saved();
  assert.equal(st.people[0].gest, 'heart'); assert.equal(st.people[0].pose, 'kneel');
  // desfazer volta a pôr de pé; refazer volta a ajoelhar
  await page.evaluate(() => CampoField.histGo(-1));
  assert.notEqual((await saved()).people[0].pose, 'kneel');
  await page.evaluate(() => CampoField.histGo(1));
  assert.equal((await saved()).people[0].pose, 'kneel');
  await page.evaluate(() => CampoField.choose(null));
  assert.ok(!(await page.evaluate(() => document.getElementById('cf-panel').classList.contains('is-sheet'))));
  // linha dourada do olhar: liga e desliga
  assert.ok(await page.evaluate(() => CampoField.K.gaze.visible && CampoField.K.gaze.children.length >= 4));
  await page.click('#cf-stage [data-cam="gaze"]');
  assert.equal((await saved()).gazeLines, false);
  assert.equal(await page.evaluate(() => CampoField.K.gaze.visible), false);
  // guardar com nome, mudar, abrir outra vez e comparar
  await page.click('.cf-saved summary');
  await page.fill('#cf-save-name', 'Teste de dezembro');
  await page.click('#cf-panel [data-act="save-as"]');
  st = await saved();
  assert.equal(st.saved[0].name, 'Teste de dezembro');
  assert.match(st.saved[0].img, /^data:image\/jpeg/);
  await page.evaluate(() => CampoField.choose('pp'));
  await page.click('#cf-panel [data-act="remove"]');
  assert.equal((await saved()).people.length, 1);
  await page.click('.cf-saved summary');
  await page.click(`#cf-panel [data-cmp="${st.saved[0].id}"]`);
  assert.match(await page.textContent('.cf-cmp'), /Teste de dezembro[\s\S]*Agora/);
  await page.click('#cf-panel [data-act="close"] >> nth=0');
  await page.click('.cf-saved summary');
  await page.click(`#cf-panel [data-open="${st.saved[0].id}"]`);
  st = await saved();
  assert.equal(st.people.length, 2, 'a constelação guardada volta com as duas pessoas');
  assert.ok(st.saved.some(v => /Antes de abrir/.test(v.name)), 'o que estava no campo ficou guardado antes de abrir');
  // os nomes não ficam por baixo dos botões do campo
  const clash = await page.evaluate(() => {
    const hud = [...document.querySelectorAll('#cf-stage .cf-hud-tr > *')].map(e => e.getBoundingClientRect());
    return [...document.querySelectorAll('#cf-labels .cf-lab')].some(l => { const r = l.getBoundingClientRect(); return hud.some(h => r.left < h.right && h.left < r.right && r.top < h.bottom && h.top < r.bottom); });
  });
  assert.equal(clash, false);
  // «＋ Juntar emoção» no campo abre as emoções e junta uma esfera
  await page.evaluate(() => CampoField.choose(null));
  const e0 = await page.evaluate(() => AncAPI.S.emos.length);
  await page.click('#cf-hud-tl [data-hud="emo"]');
  await page.click('#cf-hud-tl .cf-emo-pop [data-emo="Medo"]');
  assert.equal(await page.evaluate(() => AncAPI.S.emos.length), e0 + 1);
  assert.equal(await page.isVisible('#cf-hud-tl .cf-emo-pop'), false, 'a lista fecha depois de escolher');
  // «＋ Juntar assunto» junta uma pirâmide; os temas difíceis mostram as linhas de ajuda
  await page.evaluate(() => CampoField.choose(null));
  await page.click('#cf-hud-tl [data-hud="tema"]');
  await page.click('#cf-hud-tl .cf-tema-pop [data-tema="Suicídio"]');
  const tm = await page.evaluate(() => AncAPI.S.emos.at(-1));
  assert.equal(tm.kind, 'tema'); assert.equal(tm.name, 'Suicídio');
  assert.ok(await page.isVisible('#cf-panel .cf-care .anc-help'), 'o suicídio mostra uma palavra de cuidado e as linhas de ajuda');
  await page.waitForFunction(() => document.querySelectorAll('#cf-labels .cf-lab.is-tema').length === 1);
  await page.fill('#cf-e-name', 'Dinheiro');
  assert.equal(await page.isVisible('#cf-panel .cf-care'), false, 'o dinheiro não precisa do aviso');
  assert.equal(await page.evaluate(() => AncAPI.S.emos.at(-1).col), '#d9b44a');
  assert.ok(await page.evaluate(() => CampoField.journalText().includes('Assuntos no campo')));
  await page.click('#cf-panel [data-act="remove"]');
  assert.equal(await page.evaluate(() => AncAPI.S.emos.length), e0 + 1, 'o assunto sai do campo');
  // Teclas: Insert junta pessoa, Shift+Insert abre as emoções, Delete tira o escolhido
  await page.evaluate(() => CampoField.choose(null));
  const n0 = await page.evaluate(() => AncAPI.S.people.length);
  await page.keyboard.press('Insert');
  assert.equal(await page.evaluate(() => AncAPI.S.people.length), n0 + 1, 'Insert junta uma pessoa');
  await page.keyboard.press('Delete');
  assert.equal(await page.evaluate(() => AncAPI.S.people.length), n0, 'Delete tira a pessoa escolhida');
  await page.keyboard.press('Shift+Insert');
  assert.ok(await page.isVisible('#cf-hud-tl .cf-emo-pop'), 'Shift+Insert abre as emoções');
  await page.keyboard.press('Enter');
  const em1 = await page.evaluate(() => AncAPI.S.emos.length);
  await page.keyboard.press('Delete');
  assert.equal(await page.evaluate(() => AncAPI.S.emos.length), em1 - 1, 'Delete tira a emoção escolhida');
  // Limpar o campo todo, com confirmação, e desfazer
  await page.evaluate(() => CampoField.choose(null));
  await page.click('#cf-panel [data-act="clear"]');
  await page.click('.night-choice button[data-v="ok"]'); await page.waitForTimeout(100);
  assert.deepEqual(await page.evaluate(() => [AncAPI.S.people.length, AncAPI.S.emos.length]), [0, 0], 'o campo fica vazio');
  await page.evaluate(() => CampoField.histGo(-1)); await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => AncAPI.S.people.length), n0, 'desfazer traz as pessoas de volta');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('constelações e antepassados em inglês', async () => {
  const ctx = await browser.newContext({ locale: 'en-GB', timezoneId: 'Europe/London' });
  const { page, errors } = await open(base + '?lang=en', { context: ctx });
  await page.evaluate(() => switchTab('ancestors'));
  const care = await page.textContent('#anc-care');
  assert.match(care, /not a substitute for therapy/);
  assert.ok(care.indexOf('Samaritans') < care.indexOf('SNS 24'), 'em inglês, as linhas do Reino Unido vêm primeiro');
  await page.click('text=I understand, I want to continue');
  await page.click('[data-quick="pai"]');
  await page.evaluate(() => ancView('spread'));
  await page.click('#anc-view button:has-text("Draw")');
  const text = await page.textContent('#tab-ancestors');
  assert.doesNotMatch(text, /Linha materna|Linha paterna|O que se herda|bênção|Tiragem/);
  assert.match(text, /Maternal line/);
  await page.evaluate(() => ancReadingToJournal());
  assert.match(await page.evaluate(() => document.getElementById('journal-input').value), /ANCESTORS SPREAD · Runes\n• Maternal line:/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('estudo do Ogham: escrever em Ogham, saber antigo e treino', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => switchTab('herbal'));
  assert.equal(await page.evaluate(() => toOgham('Beith')), '᚛ᚁᚓᚔᚈᚆ᚜');
  assert.equal(await page.evaluate(() => toOgham('Ana Luísa')), '᚛ᚐᚅᚐ ᚂᚗᚄᚐ᚜');
  assert.equal(await page.evaluate(() => toOgham('Ana Luísa', { useForfeda: false })), '᚛ᚐᚅᚐ ᚂᚒᚔᚄᚐ᚜');
  // O estudo vive agora em Oráculos › Ogham › Aprender; as Plantas abrem no guia
  assert.equal(await page.$('#tab-herbal #ogham-study'), null);
  await page.evaluate(() => switchTab('oracle'));
  await page.click('[data-sub="oghamlore"]:visible');
  assert.equal(await page.evaluate(() => document.body.dataset.realm), 'oraculos');
  await page.fill('#ogham-write-input', 'Coll');
  assert.equal(await page.textContent('#ogham-write-out'), '᚛ᚉᚑᚂᚂ᚜');
  await page.evaluate(() => switchTab('herbal'));
  const lore = await page.$$eval('#tree-list .ogham-lore', els => els.length);
  assert.equal(lore, 20, 'cada letra deve ter o nome antigo e o Bríatharogam');
  const plates = await page.$$eval('#tree-list .bot-plate img', els => els.length);
  assert.equal(plates, 20, 'cada árvore deve ter a sua gravura');
  const uses = await page.$$eval('#tree-list .bot-use', els => els.map(e => ({ art: !!e.querySelector('img, svg'), txt: e.querySelector('.bot-use-txt p')?.textContent || '' })));
  assert.equal(uses.length, 39, 'cada erva deve aparecer com a sua indicação');
  for (const u of uses) { assert.ok(u.art, 'erva sem ilustração'); assert.ok(u.txt.length > 20, 'erva sem indicação de fitoterapia'); }
  await page.locator('#tree-list .fc-open-btn').first().click();
  await page.waitForFunction(() => { const i = document.querySelector('#ficha-dialog .bot-plate img'); return i && i.complete && i.naturalWidth > 0; });
  await page.click('#ficha-dialog .bot-plate-btn');
  // A imagem ampliada só tem altura depois de descodificada: esperar por ela em vez de verificar logo a seguir ao clique.
  await page.waitForSelector('dialog.bot-zoom[open] img', { state: 'visible', timeout: 5000 }).catch(() => null);
  assert.ok(await page.isVisible('dialog.bot-zoom img'), 'a gravura deve abrir ampliada');
  await page.click('dialog.bot-zoom [data-close]');
  await page.click('#ficha-dialog [data-close]');
  await page.waitForFunction(() => document.querySelectorAll('#tree-list > [data-tree]').length === 20); // a ficha volta ao seu lugar
  await page.evaluate(() => switchTab('oghamlore'));
  await page.click('#ogham-quiz-options button >> nth=0');
  assert.match(await page.textContent('#ogham-quiz-score'), /Acertos: \d de 1/);
  await page.click('#ogham-quiz-next');
  assert.equal(await page.$$eval('#ogham-quiz-options button:not([disabled])', b => b.length), 4);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('meditação guiada corre do início ao fim', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => switchTab('grounding'));
  assert.equal(await page.$$eval('#gm-list .gm-item', b => b.length), 8);
  await page.evaluate(() => { GuidedMeditations.state.voiceOn = false; });
  await page.click('#gm-list .gm-item[data-id="awen"]');
  // velocidade normal enquanto se verifica Pausar/Continuar (acelerada, podia acabar
  // entre os dois cliques); a pausa no primeiro passo também mostra «Continuar»
  await page.click('#gm-play');
  assert.equal(await page.textContent('#gm-play'), 'Pausar');
  await page.click('#gm-play');
  assert.equal(await page.textContent('#gm-play'), 'Continuar');
  await page.evaluate(() => { window.__medSpeed = 0.002; });
  await page.click('#gm-play');
  await page.waitForFunction(() => document.getElementById('gm-progress-label').textContent === 'Concluída', null, { timeout: 15000 });
  assert.match(await page.textContent('#gm-count'), /Meditações concluídas: 1/);
  assert.equal(await page.textContent('#gm-play'), 'Iniciar');
  // A letra do dia tem passos gerados a partir dos dados do Ogham
  const steps = await page.evaluate(() => GuidedMeditations.list.find(m => m.id === 'ogham-dia').build().length);
  assert.ok(steps >= 8);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('narração na voz do idioma escolhido: pt-PT ou en-GB, mesmo com vozes tardias', async () => {
  // Vozes como as do iOS, Android (pt_PT, por-PRT) e Windows, entregues tarde
  const fake = () => {
    const V = (name, lang, localService = true) => ({ name, lang, localService, default: false, voiceURI: name });
    const list = [V('Samantha', 'en-US'), V('Albert', 'en-US'), V('Luciana', 'pt-BR'), V('Google português do Brasil', 'pt-BR', false),
      V('Karen', 'en-AU'), V('Joana', 'pt_PT'), V('Daniel', 'en-GB'), V('Google US English', 'en-US', false)];
    let ready = false; const spoken = []; const listeners = [];
    window.__spoken = spoken;
    window.SpeechSynthesisUtterance = function (text) { this.text = text; this.lang = ''; this.voice = null; };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => (ready ? list : []),
      speak: u => { spoken.push({ text: u.text, lang: u.lang, voice: u.voice && u.voice.name }); setTimeout(() => u.onend && u.onend(), 5); },
      cancel() {}, addEventListener: (e, f) => listeners.push(f)
    } });
    setTimeout(() => { ready = true; listeners.forEach(f => f()); }, 400);
  };
  for (const [url, locale, voice, lang, note] of [
    [base, 'pt-PT', 'Joana', 'pt-PT', /Joana \(português de Portugal\)/],
    [base + '?lang=en', 'en-GB', 'Daniel', 'en-GB', /Daniel \(British English\)/]
  ]) {
    const ctx = await browser.newContext({ locale, timezoneId: 'Europe/Lisbon' });
    await ctx.addInitScript(fake);
    const { page, errors } = await open(url, { context: ctx });
    await page.evaluate(() => switchTab('grounding'));
    await page.waitForFunction(() => /\(/.test(document.getElementById('gm-voice-note').textContent));
    assert.match(await page.textContent('#gm-voice-note'), note);
    await page.evaluate(() => { window.__medSpeed = 0.002; GuidedMeditations.state.voiceOn = true; });
    await page.click('#gm-list .gm-item[data-id="awen"]');
    await page.click('#gm-play');
    await page.waitForFunction(() => window.__spoken.filter(s => s.text.trim()).length >= 2);
    const said = await page.evaluate(() => window.__spoken.filter(s => s.text.trim()));
    assert.ok(said.every(s => s.voice === voice && s.lang === lang), JSON.stringify(said[0]));
    await page.evaluate(() => GuidedMeditations.stop());
    assert.deepEqual(errors, []);
    await ctx.close();
  }
  // Sem a região certa: a mais próxima (en-AU antes de en-US; pt-BR só se não houver pt-PT) e o aviso
  const ctx = await browser.newContext({ locale: 'en-GB', timezoneId: 'Europe/London' });
  await ctx.addInitScript(() => {
    const V = (name, lang) => ({ name, lang, localService: true, default: false });
    window.speechSynthesis.getVoices = () => [V('Samantha', 'en-US'), V('Karen', 'en-AU'), V('Luciana', 'pt-BR')];
  });
  const { page } = await open(base + '?lang=en', { context: ctx });
  await page.evaluate(() => switchTab('grounding'));
  assert.equal(await page.evaluate(() => GuidedMeditations.pickVoice().name), 'Karen');
  assert.match(await page.textContent('#gm-voice-note'), /No British English voice/);
  await ctx.close();
});

test('app instalável e funciona sem rede', async () => {
  const context = await browser.newContext({ locale: 'pt-PT', timezoneId: 'Europe/Lisbon' });
  const { page, errors } = await open(base, { context });
  const manifest = await page.evaluate(async () => {
    const href = document.querySelector('link[rel="manifest"]').href;
    return (await fetch(href)).json();
  });
  assert.equal(manifest.display, 'standalone');
  // «ready» resolve quando já há um worker ativo, que pode ainda estar em «activating»
  await page.evaluate(async () => {
    const reg = await window.appOfflineReady;
    const sw = reg && reg.active;
    if (!sw) throw new Error('sem service worker ativo');
    if (sw.state !== 'activated') await new Promise(r => sw.addEventListener('statechange', () => sw.state === 'activated' && r()));
  });
  await page.reload({ waitUntil: 'load' });
  assert.ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'o service worker não controla a página');
  await page.evaluate(() => switchTab('about'));
  assert.match(await page.textContent('#app-offline-status'), /Pronto para usar offline/);

  await context.setOffline(true);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.switchTab === 'function');
  await checkAllTabs(page);
  await page.evaluate(() => { switchTab('oracle'); drawOghamCard(1); });
  assert.ok((await page.textContent('#ogham-card')).length > 10);
  assert.deepEqual(errors, []);
  await context.close();
});

test('HTML único funciona aberto a partir de um ficheiro', async () => {
  const out = join(mkdtempSync(join(tmpdir(), 'druid-')), 'caminho-druidico.html');
  execFileSync(process.execPath, [join(root, 'tools/build-single.mjs'), out]);
  const { ctx, page, errors } = await open(pathToFileURL(out).href);
  await checkAllTabs(page);
  assert.equal(await page.evaluate(() => toOgham('Duir')), '᚛ᚇᚗᚏ᚜');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('site do Pages (JS junto e minificado) funciona com e sem rede', async () => {
  const site = mkdtempSync(join(tmpdir(), 'druid-site-'));
  for (const p of ['index.html', 'manifest.json', 'sw.js', 'LICENSE', 'css', 'js', 'fonts', 'icons', 'img', 'i18n'])
    cpSync(join(root, p), join(site, p), { recursive: true });
  execFileSync(process.execPath, [join(root, 'tools/build-pages.mjs'), site]);
  const srv = createStaticServer(site);
  await new Promise(r => srv.listen(0, r));
  const url = `http://localhost:${srv.address().port}/`;
  const context = await browser.newContext({ locale: 'pt-PT', timezoneId: 'Europe/Lisbon' });
  const { page, errors } = await open(url, { context });
  const scripts = await page.evaluate(() => [...document.scripts].map(s => s.getAttribute('src')).filter(Boolean));
  assert.ok(scripts.some(s => s.startsWith('js/app.min.js?v=')), 'falta o bundle');
  assert.ok(!scripts.some(s => /js\/\d\d-/.test(s)), 'ainda há scripts soltos');
  // CSS com versão no nome: o service worker serve-o logo da cópia guardada
  assert.match(await page.getAttribute('link[rel=stylesheet][href*="app.css"]', 'href'), /^css\/app\.css\?v=[0-9a-f]{10}$/);
  await checkAllTabs(page);
  await page.evaluate(() => { switchTab('runes'); drawRunes(3); });
  await page.waitForFunction(() => document.getElementById('rune-card').innerText.length > 30);
  await page.evaluate(async () => {
    const reg = await window.appOfflineReady;
    const sw = reg && reg.active;
    if (sw && sw.state !== 'activated') await new Promise(r => sw.addEventListener('statechange', () => sw.state === 'activated' && r()));
  });
  await page.reload({ waitUntil: 'load' });
  await context.setOffline(true);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.switchTab === 'function');
  await checkAllTabs(page);
  assert.deepEqual(errors, []);
  await context.close();
  srv.close();
});

test('versão en-GB: tradução, datas, pesquisa e voltar ao português', async () => {
  const ctx = await browser.newContext({ locale: 'en-GB', timezoneId: 'Europe/London' });
  const { page, errors } = await open(base + '?lang=en', { context: ctx });
  assert.equal(await page.getAttribute('html', 'lang'), 'en-GB');
  assert.equal(await page.evaluate(() => window.APP_LANG), 'en-GB');
  assert.match(await page.textContent('.skip-link'), /Skip to content/);
  assert.equal(await page.evaluate(() => t('Roda do Ano')), 'Wheel of the Year');
  assert.equal(await page.evaluate(() => t('Lua Cheia · 1 de fevereiro')), 'Full Moon · 1 February');
  assert.equal(await page.evaluate(() => t('3 runas saíram invertidas.')), '3 runes came out reversed.');
  assert.equal(await page.evaluate(() => new Date(2026, 10, 26).toLocaleDateString('pt-PT', { month: 'long' })), 'November');
  await checkAllTabs(page);
  // Uma tiragem é traduzida mesmo sendo desenhada depois
  await page.evaluate(() => { switchTab('runes'); drawRunes('nornas'); });
  await page.waitForFunction(() => document.getElementById('rune-card').innerText.length > 30);
  const reading = await page.textContent('#rune-card');
  assert.doesNotMatch(reading, /Passado|Presente|Futuro|invertida/);
  // Sem português à vista na navegação
  const nav = await page.evaluate(() => [...document.querySelectorAll('.bottom-nav, .sidebar')].map(e => e.innerText).join(' '));
  assert.doesNotMatch(nav, /Hoje|Oráculos|Ciclos|Diário|Mais\b/);
  // Pesquisa em inglês encontra o carvalho
  await page.evaluate(() => { openSearch(); const i = document.getElementById('search-input'); i.value = 'oak'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForFunction(() => /Duir/.test(document.getElementById('search-results').innerText));
  assert.deepEqual(errors, []);
  // Voltar ao português pelo painel de ajustes
  await page.evaluate(() => setLanguage('pt-PT'));
  await page.waitForFunction(() => window.APP_LANG === 'pt-PT' && document.documentElement.lang === 'pt-PT');
  assert.match(await page.textContent('.skip-link'), /Saltar para o conteúdo/);
  await ctx.close();
});

test('frequências dos chakras: 7 chakras, duas afinações, tocar e silenciar', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => switchTab('grounding'));
  await page.click('.med-fold[data-key="chakras"] > summary');
  await page.click('.med-fold[data-key="sons"] > summary');
  assert.equal(await page.locator('#chakra-freqs .ck-item').count(), 7);
  assert.match(await page.textContent('#chakra-freqs'), /Coração.*639 Hz/s);
  assert.match(await page.textContent('#chakra-freqs'), /não substitui cuidados médicos/);
  await page.click('#chakra-freqs .ck-item[data-i="3"]');
  assert.equal(await page.getAttribute('#chakra-freqs .ck-item[data-i="3"]', 'aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => ChakraSound.state().playing), 3);
  // Mudar de afinação mantém o chakra e muda a frequência
  await page.click('#chakra-freqs .ck-set[data-set="cosmica"]');
  assert.match(await page.textContent('#chakra-freqs .ck-item[data-i="3"]'), /136\.1 Hz/);
  assert.equal(await page.evaluate(() => ChakraSound.state().playing), 3);
  // «Silenciar Áudio» pára também a frequência
  await page.click('#tab-grounding button[onclick="stopAmbientSound()"]');
  assert.equal(await page.evaluate(() => ChakraSound.state().playing), null);
  assert.equal(await page.getAttribute('#chakra-freqs .ck-item[data-i="3"]', 'aria-pressed'), 'false');
  // Percurso da raiz à coroa; a chuva toma o lugar e pára o percurso
  await page.click('#ck-seq');
  assert.deepEqual(await page.evaluate(() => ChakraSound.state()), { set: 'cosmica', playing: 0, journey: true });
  await page.evaluate(() => toggleAmbientSound('rain'));
  assert.deepEqual(await page.evaluate(() => ChakraSound.state()), { set: 'cosmica', playing: null, journey: false });
  await page.evaluate(() => stopAmbientSound());
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('fluxo: percurso de 2 minutos, oráculo → Diário, elemento da Liturgia e Lanterna', async () => {
  const { ctx, page, errors } = await open(base);
  // Percurso de 2 minutos no topo do Hoje, com registo rápido para o Diário
  assert.ok(await page.isVisible('#tm2-head'));
  assert.match(await page.textContent('#tm2-head'), /Percurso de 2 minutos/);
  await page.fill('#tm2-text', 'Caminhar devagar');
  await page.click('.tm2-save');
  assert.match(await page.inputValue('#journal-input'), /INTENÇÃO DO DIA: Caminhar devagar/);
  assert.match(await page.textContent('#tm2-log'), /Registo de hoje feito/);
  // Runas → Diário com data, oráculo, pergunta e resultado; abre o Diário
  await page.evaluate(() => switchTab('runes'));
  await page.fill('#rune-question', 'Que caminho sigo?');
  await page.evaluate(() => drawRunes('conselho'));
  await page.evaluate(() => saveLastReadingToJournal('runes'));
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.body.dataset.tab), 'journal');
  const j = await page.inputValue('#journal-input');
  assert.match(j, /ORÁCULO DE RUNAS · Conselho\nData: .+\nPergunta: «Que caminho sigo\?»\nResultado:\n• Conselho: /);
  assert.match(j, /Reflexão: \n$/);
  // Tarot também (antes não guardava nada)
  await page.evaluate(() => { lastTarotReading = [{ card: NORDIC_TAROT_DECK[0], isReversed: false, pos: 'Urd' }]; lastTarotMeta = { question: '', spread: 'Teste', key: '' }; saveLastReadingToJournal('tarot'); });
  assert.match(await page.inputValue('#journal-input'), /TAROT NÓRDICO · Teste\n[\s\S]*Pergunta: \(sem pergunta\)[\s\S]*• Urd: /);
  // Liturgia: elemento regente pela festa e pelo dia
  await page.evaluate(() => switchTab('ritual'));
  await page.selectOption('#rit-template-loader', '5');
  assert.match(await page.inputValue('#rit-elem'), /^Fogo/);
  assert.match(await page.textContent('#rit-elem-why'), /Litha/);
  await page.selectOption('#rit-template-loader', '');
  await page.fill('#rit-date', '2027-03-08'); // segunda-feira, longe das festas
  await page.dispatchEvent('#rit-date', 'change');
  assert.match(await page.inputValue('#rit-elem'), /^Água/);
  // Lanterna: a confirmação usa a caixa da app (não a do browser)
  await page.evaluate(() => { changeTheme('theme-lantern'); switchTab('journal'); clearJournal(); });
  assert.ok(await page.evaluate(() => document.getElementById('night-choice').open));
  await page.click('#night-choice [data-v=""]');
  assert.ok((await page.inputValue('#journal-input')).length > 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('tríades: tradicionais com origem, na Tríade do dia e em Saber', async () => {
  const { ctx, page, errors } = await open(base);
  const n = await page.evaluate(() => TRIADS_DATA.length);
  assert.equal(n, 108);
  await page.evaluate(() => switchTab('triads'));
  assert.match(await page.textContent('#triad-count'), /tríades: \d+ irlandesas, \d+ galesas/);
  await page.evaluate(() => drawRandomTriad());
  assert.match(await page.textContent('#tab-triads .triad-src'), /Tríades da Irlanda|Ilha da Bretanha|Barddas|Tradição moderna/);
  assert.match(await page.evaluate(() => triadSource('Três irmãs da mentira: «talvez», «pode ser» e «suponho que sim».')), /Irlanda/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('IA: configuração rápida com 3 serviços grátis, chave reconhecida e teste da ligação', async () => {
  const { ctx, page, errors } = await open(base);
  await page.addInitScript(() => { if (!sessionStorage.getItem('mig')) { sessionStorage.setItem('mig', '1'); localStorage.setItem('druid_ai_config', JSON.stringify({ apiKey: 'gsk_velha', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' })); } });
  await page.reload();
  await page.route('https://api.groq.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"choices":[{"message":{"content":"ok"}}]}' }));
  await page.waitForSelector('#ai-config-box', { state: 'attached' });
  const free = await page.$$eval('#ai-config-box .ai-preset', bs => bs.filter(b => /Grátis/.test(b.textContent)).map(b => b.dataset.preset));
  assert.deepEqual(free, ['groq', 'gemini', 'openrouter']);
  assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('druid_ai_config'))).model, 'openai/gpt-oss-120b', 'modelo retirado trocado');
  // Colar uma chave reconhece o serviço e preenche o endereço e o modelo
  await page.evaluate(() => { const k = document.getElementById('ai-api-key'); k.value = 'AIzaTESTE'; k.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.equal(await page.inputValue('#ai-base-url'), 'https://generativelanguage.googleapis.com/v1beta/openai');
  assert.equal(await page.$eval('#ai-preset-steps', e => e.hidden), false);
  // Escolher o Groq e testar guarda a configuração
  await page.evaluate(() => { chooseAIPreset('groq'); document.getElementById('ai-api-key').value = 'gsk_teste'; });
  assert.equal(await page.inputValue('#ai-model'), 'openai/gpt-oss-120b');
  await page.evaluate(() => testAIConfig());
  await page.waitForFunction(() => document.getElementById('ai-test-result').classList.contains('is-ok') && /guardada/.test(document.getElementById('ai-test-result').textContent));
  const saved = await page.evaluate(() => Object.keys(localStorage).map(k => localStorage.getItem(k)).find(v => v && v.includes('gsk_teste')));
  assert.ok(saved && saved.includes('api.groq.com'), 'configuração guardada');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('2.ª ronda: Ciclos em blocos, Diário calmo e raminho nas Plantas', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => switchTab('astro'));
  // O Céu de hoje vem primeiro e fica aberto; os outros quatro recolhem-se com um resumo
  assert.equal(await page.evaluate(() => document.querySelector('#tab-astro > .theme-card').classList.contains('sky-today')), true);
  assert.deepEqual(await page.$$eval('#tab-astro .cy-fold', d => d.map(x => x.dataset.key)), ['clima', 'mapa', 'solsticios', 'arvore']);
  assert.equal(await page.$$eval('#tab-astro .cy-fold[open]', d => d.length), 0);
  await page.waitForFunction(() => /^Cheia a \d/.test(document.querySelector('.cy-fold[data-key="mapa"] .tm-hint').textContent));
  // Pedir para mostrar algo dentro de um bloco fechado abre o bloco
  await page.evaluate(() => document.getElementById('lunar-month-map').scrollIntoView());
  assert.equal(await page.evaluate(() => document.querySelector('.cy-fold[data-key="mapa"]').open), true);
  // Diário: ao abrir vê-se a escrita; pesquisa, etiquetas e sonhos estão no bloco fechado
  await page.evaluate(() => switchTab('journal'));
  assert.ok(await page.isVisible('#journal-input'));
  assert.equal(await page.isVisible('#journal-search'), false);
  await page.click('#journal-more > summary');
  assert.ok(await page.isVisible('#journal-search'));
  assert.ok(await page.isVisible('#dreams-input'));
  // Plantas: cada gravura marca-se como carregada (sai o raminho)
  await page.evaluate(() => switchTab('herbal'));
  await page.waitForFunction(() => { const b = [...document.querySelectorAll('#tree-list .bot-plate-btn')]; return b.length === 20 && b.slice(0, 4).every(x => x.classList.contains('is-loaded')); });
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Densidade: Biblioteca em lista, Elementos um a um, Sobre curto e Runas com treino primeiro', async () => {
  const { ctx, page, errors } = await open(base);
  // Biblioteca: grupos, filtros e linha que abre o texto completo
  await page.evaluate(() => switchTab('library'));
  assert.deepEqual(await page.$$eval('#library-results .lib-group', h => h.map(x => x.textContent)), ['Runas · 24', 'Ogham · 20', 'Tarot · 78']);
  await page.click('#library-results .lib-more');
  assert.equal(await page.$$eval('#library-results .library-item', a => a.length), 122);
  await page.click('#library-filter [data-v="tarot"]');
  assert.deepEqual(await page.$$eval('#library-results .lib-group', h => h.map(x => x.textContent)), ['Tarot · 78']);
  const row = page.locator('#library-results .lib-row').first();
  await row.click();
  assert.equal(await row.getAttribute('aria-expanded'), 'true');
  // «Comparar tiragens» vive agora no histórico de leituras
  assert.ok(await page.evaluate(() => !!document.querySelector('#reading-history #compare-slots')));
  // Elementos: um de cada vez
  await page.evaluate(() => switchTab('elements'));
  assert.equal(await page.$$eval('#elements-list .el-card:not([hidden])', c => c.length), 1);
  await page.click('.el-tabs [data-el="water"]');
  assert.equal(await page.isVisible('#el-water'), true);
  assert.equal(await page.isVisible('#el-air'), false);
  // Sobre: os painéis passam para os Ajustes
  await page.waitForFunction(() => ['app-panel', 'profile-panel', 'ai-config-box'].every(id => document.getElementById(id)?.closest('#st-data')));
  assert.deepEqual(await page.$$eval('#st-data .st-fold', d => d.map(x => x.dataset.key)), ['app', 'perfil', 'ia']);
  assert.equal(await page.evaluate(() => document.querySelector('#tab-about #privacy details') !== null), true);
  await page.evaluate(() => openSettingsAt('ia'));
  assert.equal(await page.isVisible('#ai-api-key'), true);
  await page.evaluate(() => closeSettings());
  // Meditação: as guiadas primeiro e as outras ferramentas em blocos fechados
  await page.evaluate(() => switchTab('grounding'));
  await page.waitForSelector('#tab-grounding .med-folds');
  assert.equal(await page.evaluate(() => document.querySelector('#tab-grounding .med-folds').previousElementSibling.id), 'guided-meditations');
  assert.deepEqual(await page.$$eval('#tab-grounding .med-fold', d => d.map(x => x.dataset.key + (x.open ? '+' : ''))), ['sons', 'chakras', 'respiracao', 'nemeton']);
  assert.ok(await page.evaluate(() => !!document.querySelector('.med-fold[data-key="nemeton"] #btn-med-toggle')));
  // Runas › Aprender: o treino vem antes do guia
  await page.evaluate(() => switchTab('runelore'));
  assert.equal(await page.evaluate(() => !!(document.getElementById('rune-study').compareDocumentPosition(document.getElementById('rune-gallery')) & Node.DOCUMENT_POSITION_FOLLOWING)), true);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('diário: fotos reduzidas e cifradas, cadernos dos elementos, PIN e cópia', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => switchTab('journal'));
  // Foto grande (3000 px) feita no próprio browser: fica com 1600 px no máximo
  const big = await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 3000; c.height = 2000;
    const g = c.getContext('2d'); g.fillStyle = '#2f6'; g.fillRect(0, 0, 3000, 2000);
    return Array.from(new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer()));
  });
  await page.setInputFiles('#journal-photo-input', { name: 'grande.png', mimeType: 'image/png', buffer: Buffer.from(big) });
  await page.waitForSelector('#photo-viewer[open]');
  await page.fill('#photo-viewer .pv-cap input', 'Carvalho');
  await page.click('#photo-viewer .pv-done');
  await page.waitForFunction(() => document.querySelectorAll('#journal-photos .jp-thumb img[src]').length === 1);
  // a legenda grava-se no evento «close» do diálogo, que chega um pouco depois do clique
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('druid_journal_extra') || '{}').photos?.[0]?.caption === 'Carvalho');
  const meta = await page.evaluate(() => JSON.parse(localStorage.getItem('druid_journal_extra')).photos[0]);
  assert.equal(meta.caption, 'Carvalho');
  assert.equal(Math.max(meta.w, meta.h), 1600);
  // Elementos: um registo na Água
  await page.click('#subtab-btn-elements');
  await page.click('.je-tabs button[data-el="water"]');
  await page.fill('.je-form textarea[name=sounds]', 'Ribeiro entre pedras');
  await page.fill('.je-form textarea[name=feelings]', 'Calma');
  await page.click('.je-save');
  await page.waitForFunction(() => document.querySelectorAll('.je-entry').length === 1);
  assert.match(await page.evaluate(() => journalElementsText()), /— Água —[\s\S]*Sons: Ribeiro entre pedras/);
  // Com PIN, a lista e a chave das fotos vão para o cofre cifrado
  await page.evaluate(async () => { switchJournalSubtab('general'); document.getElementById('new-pin-input').value = '4321'; document.getElementById('new-pin-repeat').value = '4321'; document.getElementById('pin-ack').checked = true; await saveNewJournalPin(); });
  await page.waitForFunction(() => !!localStorage.getItem('druid_journal_enc') && !localStorage.getItem('druid_journal_extra'));
  assert.ok(!(await page.evaluate(() => localStorage.getItem('druid_journal_enc'))).includes('Ribeiro'));
  await page.reload();
  await page.waitForFunction(() => typeof window.switchTab === 'function');
  await page.evaluate(() => switchTab('journal'));
  await page.fill('#journal-pin-unlock-input', '4321');
  await page.click('#journal-lock-screen button');
  await page.waitForFunction(() => document.querySelectorAll('#journal-photos .jp-thumb img[src]').length === 1);
  assert.deepEqual(await page.evaluate(() => JournalExtras.count()), { notes: 1, photos: 1 });
  // A cópia de segurança leva o registo e a foto em JPEG
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => exportBackupJSON())]);
  const data = JSON.parse((await import('node:fs')).readFileSync(await dl.path(), 'utf8'));
  assert.equal(data.elementNotes[0].sounds, 'Ribeiro entre pedras');
  assert.match(data.photos[0].data, /^data:image\/jpeg;base64,/);
  // Apagar tudo e repor a cópia
  await page.evaluate(() => JournalExtras.clear());
  assert.deepEqual(await page.evaluate(() => JournalExtras.count()), { notes: 0, photos: 0 });
  await page.evaluate(d => JournalExtras.importData(d), data);
  await page.waitForFunction(() => document.querySelectorAll('#journal-photos .jp-thumb img[src]').length === 1);
  assert.deepEqual(await page.evaluate(() => JournalExtras.count()), { notes: 1, photos: 1 });
  // Saber › Elementos abre o caderno do elemento
  await page.evaluate(() => { switchTab('elements'); showElement('water'); });
  await page.click('#el-water .el-journal');
  await page.waitForFunction(() => !document.getElementById('journal-subtab-elements').classList.contains('hidden'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Roda do Ano: nomes druídicos (Alban) junto das festas, em pt-PT e en-GB', async () => {
  const { ctx, page, errors } = await open(base);
  await page.evaluate(() => { switchTab('wheel'); selectFestival(1); });
  assert.match(await page.textContent('#fest-druid-name'), /Nome druídico\s+Alban Arthan\s+«Luz de Artur»/);
  await page.evaluate(() => selectFestival(8));
  assert.match(await page.textContent('#fest-druid-name'), /Samhuinn/);
  const albans = await page.$$eval('#wheel-year .fest-alban', els => els.map(e => e.textContent));
  assert.deepEqual(albans.sort(), ['Alban Arthan', 'Alban Eilir', 'Alban Elfed', 'Alban Hefin']);
  // Os nomes Alban cabem dentro dos círculos da roda
  const inWheel = await page.$$eval('.wheel-node', gs => gs.map(g => {
    const al = [...g.querySelectorAll('text.al')].map(t => t.textContent).join(' ');
    const d = g.querySelector('.disc').getBBox();
    const fits = [...g.querySelectorAll('text')].every(t => { const b = t.getBBox(); return b.x >= d.x && b.x + b.width <= d.x + d.width; });
    return [al, fits];
  }));
  assert.deepEqual(inWheel.map(x => x[0]).filter(Boolean).sort(), ['Alban Arthan', 'Alban Eilir', 'Alban Elfed', 'Alban Hefin']);
  assert.ok(inWheel.every(x => x[1]), 'texto fora do círculo');
  await page.evaluate(() => switchTab('today'));
  assert.equal(errors.length, 0, errors.join('\n'));
  await ctx.close();
  const en = await open(base + '?lang=en');
  await en.page.evaluate(() => { switchTab('wheel'); selectFestival(3); });
  assert.match(await en.page.textContent('#fest-druid-name'), /Druid name\s+Alban Eilir\s+«Light of the Earth»/);
  await en.ctx.close();
});
