/* ============================================================
   Ciclos em blocos (revisão de dezembro, 2.ª ronda)
   O «Céu de hoje» fica aberto em cima; o Clima, o Mapa lunar, os
   Solstícios e a Árvore do mês recolhem-se, cada um com um resumo.
   O estado aberto/fechado fica guardado (como no Hoje).
   Também: o raminho das Plantas enquanto a gravura carrega.
   Se algum código pedir para mostrar um elemento dentro de um bloco
   fechado (scrollIntoView ou focus), o bloco abre-se primeiro.
   ============================================================ */
(() => {
  const $ = id => document.getElementById(id);
  const txt = el => (el && el.textContent || '').replace(/\s+/g, ' ').trim();
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* nada */ } }
  };

  /* Abre os blocos fechados que contêm o elemento */
  const openFolds = el => {
    for (let d = el && el.closest && el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) {
      if (!d.open) d.open = true;
    }
  };
  ['scrollIntoView', 'focus'].forEach(m => {
    const orig = Element.prototype[m];
    if (typeof orig !== 'function') return;
    Element.prototype[m] = function () { openFolds(this); return orig.apply(this, arguments); };
  });

  /* Resumos (atualizam-se quando o conteúdo muda) */
  const nextSolar = card => {
    const now = Date.now();
    let best = null;
    card.querySelectorAll('div, li, p').forEach(e => {
      const t = txt(e), m = t.match(/^(.*?)(\d{2})\/(\d{2})\/(\d{4})/);
      if (!m || e.querySelector('div, li, p')) return;
      const d = new Date(+m[4], +m[3] - 1, +m[2]).getTime();
      if (d + 864e5 > now && (!best || d < best.d)) {
        const name = (m[1].match(/\(([^)]+)\)/) || [])[1] || m[1].replace(/[:,\s]+$/, '');
        best = { d, label: `${name} a ${m[2]}/${m[3]}` };
      }
    });
    return best ? best.label : '';
  };
  const HINTS = {
    clima: () => {
      const el = txt($('daily-elem-title')).replace(/\s*\(.*$/, '').replace(/\s*•\s*/g, ' · ').replace(/^—$/, '');
      const t = $('weather-temp');
      const temp = t && !t.hidden ? txt(t) : '';
      return [el, temp].filter(Boolean).join(' · ');
    },
    mapa: () => {
      const f = txt($('next-full-moon')).match(/^(\d{1,2}\/\d{1,2})/);
      return f ? `Cheia a ${f[1]}` : '';
    },
    solsticios: card => nextSolar(card),
    arvore: () => txt($('mob-tree-subtitle')).replace(/^Mês de /i, '')
  };

  function fold(card, key, title) {
    if (!card || card.closest('details.cy-fold')) return null;
    const d = document.createElement('details');
    d.className = 'today-more cy-fold theme-card border rounded-2xl';
    d.dataset.key = key;
    d.innerHTML = `<summary><span class="tm-title">${title}</span><span class="tm-hint"></span></summary><div class="tm-body"></div>`;
    card.before(d);
    d.querySelector('.tm-body').appendChild(card);
    card.classList.add('cy-folded');
    const k = 'druid_cycles_open_' + key;
    if (ls.get(k) === '1') d.open = true;
    d.addEventListener('toggle', () => ls.set(k, d.open ? '1' : '0'));
    const hint = d.querySelector('.tm-hint');
    let t = 0;
    const upd = () => { clearTimeout(t); t = setTimeout(() => { const h = HINTS[key](card); if (hint.textContent !== h) hint.textContent = h; }, 60); };
    new MutationObserver(upd).observe(card, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
    const sub = $('mob-tree-subtitle');
    if (key === 'arvore' && sub) new MutationObserver(upd).observe(sub, { subtree: true, childList: true, characterData: true });
    upd();
    return d;
  }

  function init() {
    const tab = $('tab-astro');
    if (!tab || tab.querySelector('.cy-fold')) return;
    const cards = [...tab.querySelectorAll(':scope > .theme-card')];
    const sky = cards.find(c => c.classList.contains('sky-today'));
    const byTitle = re => cards.find(c => c !== sky && re.test(txt(c.querySelector('h2, h3'))));
    // O «Céu de hoje» passa para o topo (depois do seletor e da legenda)
    const first = cards[0];
    if (sky && first && first !== sky) first.before(sky);
    fold(byTitle(/^Elemento do dia/i), 'clima', 'Elemento do dia e clima');
    fold(byTitle(/^Mapa lunar/i), 'mapa', 'Mapa lunar');
    fold(byTitle(/^Solst/i), 'solsticios', 'Solstícios e equinócios');
    const tree = cards.find(c => c !== sky && !c.closest('details.cy-fold'));
    fold(tree, 'arvore', 'Árvore do mês');
  }
  /* Plantas: a gravura aparece quando chega; até lá, o raminho (css) */
  const PLATE = '#tree-list .bot-plate-btn img, #ficha-dialog .bot-plate-btn img';
  const markLoaded = img => { img.classList.add('is-loaded'); const b = img.closest('.bot-plate-btn'); if (b) b.classList.add('is-loaded'); };
  const onPlate = e => { const t = e.target; if (t && t.tagName === 'IMG' && t.matches(PLATE)) markLoaded(t); };
  document.addEventListener('load', onPlate, true);
  document.addEventListener('error', onPlate, true);
  const sweep = () => document.querySelectorAll(PLATE).forEach(i => { if (i.complete) markLoaded(i); });
  let queued = false;
  new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; sweep(); }); })
    .observe(document.documentElement, { childList: true, subtree: true });

  window.CyclesFold = { init, openFolds };
  const start = () => { init(); sweep(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
