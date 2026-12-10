/* ============================================================
   Navegação única: 5 destinos iguais no PC e no telemóvel
   ------------------------------------------------------------
   Este objeto é a única fonte da navegação. Gera a barra lateral
   (PC), a barra de baixo (telemóvel), o seletor no topo de cada
   secção e o nome de cada secção (título da página, «Continuar»).
   Para juntar uma secção nova: ponha-a num destino (tabs) ou como
   «filha» de uma secção (CHILDREN). Se não couber em nenhum dos
   cinco, provavelmente não pertence ao site.
   ============================================================ */
(() => {
  const DESTS = [
    { key: 'hoje', label: 'Hoje', icon: 'today', tabs: [['today', 'Hoje']] },
    { key: 'oraculos', label: 'Oráculos', icon: 'oracles', tabs: [['oracle', 'Ogham'], ['runes', 'Runas'], ['tarot', 'Tarot']] },
    { key: 'ciclos', label: 'Ciclos', icon: 'astro', tabs: [['astro', 'Lua & Sol'], ['wheel', 'Roda do Ano'], ['treewheel', 'Árvores']] },
    { key: 'pratica', label: 'Prática', icon: 'journal', tabs: [['journal', 'Diário'], ['ritual', 'Rituais'], ['ancestors', 'Constelações'], ['grounding', 'Meditação'], ['bosque', 'Bosque']] },
    { key: 'saber', label: 'Saber', icon: 'library', tabs: [['herbal', 'Plantas'], ['elements', 'Elementos'], ['triads', 'Tríades'], ['library', 'Biblioteca']] }
  ];
  // Segunda linha: secções que pertencem a outra (a primeira é a própria)
  const CHILDREN = {
    oracle: [['oracle', 'Tirar'], ['oghamlore', 'Aprender']],
    runes: [['runes', 'Tirar'], ['runelore', 'Aprender']],
    ritual: [['ritual', 'Liturgia'], ['altar', 'Altar'], ['compass', 'Bússola']],
    library: [['library', 'Biblioteca'], ['@glossary', 'Glossário'], ['obod', 'Graus'], ['orgs', 'Ordens'], ['grove', 'Grove local']]
  };
  // Nome completo de cada secção (título da página, pesquisa, «Continuar onde parei»)
  const NAMES = {
    today: 'Hoje', oracle: 'Ogham', oghamlore: 'Ogham: estudo & escrita', runes: 'Runas', runelore: 'Runas: guia & treino', tarot: 'Tarot nórdico',
    astro: 'Lua & Sol', wheel: 'Roda do Ano', treewheel: 'Roda das árvores',
    journal: 'Diário', ritual: 'Liturgia & rituais', altar: 'Altar', compass: 'Bússola', ancestors: 'Constelações & antepassados', grounding: 'Meditação & som', bosque: 'Bosque sagrado',
    herbal: 'Árvores & ervas', elements: 'Elementos', triads: 'Tríades', library: 'Biblioteca', obod: 'Graus OBOD', orgs: 'Organizações', grove: 'Grove local',
    about: 'Sobre & apoio'
  };
  // Nomes antigos (links, lembretes, ligações guardadas)
  const OLD_GROUPS = { oracles: 'oraculos', cycles: 'ciclos' };

  const $ = id => document.getElementById(id);
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* nada */ } }
  };
  const PARENT = {}; // secção-filha → secção que aparece no seletor
  Object.entries(CHILDREN).forEach(([p, kids]) => kids.forEach(([t]) => { if (!t.startsWith('@')) PARENT[t] = p; }));
  const DEST_OF = {};
  DESTS.forEach(d => d.tabs.forEach(([t]) => { DEST_OF[t] = d.key; }));
  Object.keys(PARENT).forEach(t => { DEST_OF[t] = DEST_OF[PARENT[t]]; });
  const destByKey = k => DESTS.find(d => d.key === k);
  const destOf = id => DEST_OF[id] || null;
  const lastTab = k => {
    const d = destByKey(k), l = ls.get('druid_last_dest_' + k);
    return l && destOf(l) === k ? l : d.tabs[0][0];
  };
  /** Converte nomes antigos (portal-*, grupos) na secção a abrir. */
  const resolve = id => {
    id = String(id || 'today');
    if (id.startsWith('portal-')) { const k = id.slice(7); return destByKey(k) ? lastTab(k) : 'today'; }
    return id;
  };
  const ico = i => `<svg class="ic" aria-hidden="true"><use href="#i-${i}"></use></svg>`;

  /* ——— Barra lateral (PC) e barra de baixo (telemóvel) ——— */
  const side = document.querySelector('.sidebar nav');
  if (side) {
    side.innerHTML = DESTS.map(d => `<button type="button" onclick="openDest('${d.key}')" id="desk-nav-${d.key}" class="nav-item nav-dest theme-muted" data-realm="${d.key}">${ico(d.icon)}${d.label}</button>`).join('') +
      `<div class="nav-minor" aria-label="Mais">
        <button type="button" onclick="switchTab('about')" id="desk-nav-about" class="nav-minor-item">Sobre & apoio</button>
        <button type="button" onclick="switchTab('grove')" class="nav-minor-item">Comunidade</button>
      </div>`;
  }
  const bottom = document.querySelector('.bottom-nav');
  if (bottom) {
    bottom.innerHTML = DESTS.map(d => `<button type="button" onclick="openDest('${d.key}')" id="bot-nav-${d.key}" class="bot-nav-item theme-muted" data-realm="${d.key}">${ico(d.icon)}<span>${d.label}</span></button>`).join('');
  }

  /* ——— Seletor no topo de cada secção ——— */
  const tabBtn = (t, label, cur) => t.startsWith('@')
    ? `<button type="button" onclick="openGlossary()" aria-haspopup="dialog">${label}</button>`
    : `<button type="button" role="tab" data-sub="${t}" aria-selected="${t === cur}" onclick="switchTab('${t}')">${label}</button>`;
  Object.keys(DEST_OF).forEach(id => {
    const sec = $('tab-' + id), d = destByKey(destOf(id));
    if (!sec || !d || d.key === 'hoje') return;
    sec.querySelectorAll(':scope > .subnav, :scope > .subnav-2').forEach(n => n.remove());
    const head = PARENT[id] || id;
    let html = d.tabs.length > 1
      ? `<div class="subnav" role="tablist" aria-label="${d.label}">${d.tabs.map(([t, l]) => tabBtn(t, l, head)).join('')}</div>` : '';
    // Botões que abrem janelas (ex.: Glossário) ficam fora da fila de separadores,
    // para o leitor de ecrã contar só os separadores verdadeiros.
    if (CHILDREN[head]) {
      const kids = CHILDREN[head], tabs = kids.filter(([t]) => !t.startsWith('@')), extra = kids.filter(([t]) => t.startsWith('@'));
      html += extra.length
        ? `<div class="subnav-2 subnav-2-row"><div class="subnav-2-tabs" role="tablist" aria-label="${NAMES[head]}">${tabs.map(([t, l]) => tabBtn(t, l, id)).join('')}</div>${extra.map(([t, l]) => tabBtn(t, l, id)).join('')}</div>`
        : `<div class="subnav-2" role="tablist" aria-label="${NAMES[head]}">${kids.map(([t, l]) => tabBtn(t, l, id)).join('')}</div>`;
    }
    sec.insertAdjacentHTML('afterbegin', html);
  });

  /* ——— Abrir um destino: a última secção usada, ou a primeira ——— */
  window.openDest = function (k) {
    k = OLD_GROUPS[k] || k;
    if (!destByKey(k)) return;
    switchTab(lastTab(k));
    try { scrollTo({ top: 0 }); } catch { /* nada */ }
  };
  window.openNavGroup = g => openDest(g);

  /* ——— Marcar o destino e a secção atuais ——— */
  function mark(id) {
    const k = destOf(id);
    document.querySelectorAll('.nav-dest, .bottom-nav .bot-nav-item').forEach(b => {
      const on = b.dataset.realm === k;
      b.classList.toggle('active', on); b.classList.toggle('theme-muted', !on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    const about = $('desk-nav-about');
    if (about) about.classList.toggle('active', id === 'about');
    const head = PARENT[id] || id;
    document.querySelectorAll('.subnav [data-sub]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.sub === head)));
    document.querySelectorAll('.subnav-2 [data-sub]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.sub === id)));
    if (k) ls.set('druid_last_dest_' + k, id);
  }
  const prev = switchTab;
  switchTab = function (id) {
    id = resolve(id);
    const r = prev.call(this, id);
    mark(id);
    return r;
  };
  document.addEventListener('DOMContentLoaded', () => {
    const cur = [...document.querySelectorAll('.tab-content')].find(s => !s.classList.contains('hidden'));
    mark(cur ? cur.id.replace('tab-', '') : 'today');
  });

  window.DruidNav = {
    DESTS, CHILDREN, NAMES, resolve, destOf,
    label: id => NAMES[id] || (String(id).startsWith('portal-') && destByKey(String(id).slice(7)) ? destByKey(String(id).slice(7)).label : '')
  };
})();
