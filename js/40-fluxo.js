/* ============================================================
   Fluxo e usabilidade (pedido do RG, 2026-11-28)
   1) Percurso de 2 minutos no topo do «Hoje»:
      ① Lua e Sol → ② Árvore e festa → ③ um registo rápido
      (intenção, Awen ou nota curta), que vai para o Diário.
   2) Atalhos com contexto:
      • oráculos (runas, tarot, Ogham, oráculo do dia) → Diário já
        com data, oráculo, tiragem, pergunta e resultado;
      • Liturgia: elemento regente sugerido pelo dia do rito ou
        pela festa escolhida.
   3) Modo Lanterna consistente: confirmações sem caixas brancas
      do browser, exportações (PDF, ficha PNG) e impressão sem
      «acender» brancos de repente no escuro.
   ============================================================ */
(() => {
  const $ = id => document.getElementById(id);
  const EN = () => (document.documentElement.lang || '').startsWith('en');
  const T = (pt, en) => (EN() ? en : pt);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* nada */ } },
    json: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }
  };
  const toast = m => (typeof showToast === 'function' ? showToast(m) : null);
  const ico = i => `<svg class="ic" aria-hidden="true"><use href="#i-${i}"></use></svg>`;
  const dayKey = (d = new Date()) => d.toLocaleDateString('sv');
  const isLantern = () => document.documentElement.classList.contains('theme-lantern');

  /** Junta texto ao Diário respeitando o PIN (pendente se estiver trancado). */
  function toJournal(text) {
    if (typeof window.journalAppend === 'function') return window.journalAppend(text);
    if (typeof appendToJournal === 'function') { appendToJournal(text); return 'plain'; }
    return null;
  }
  /** Abre o Diário com o cursor no fim, pronto a escrever a reflexão. */
  function openJournalAtEnd() {
    if (typeof switchTab === 'function') switchTab('journal');
    setTimeout(() => {
      const area = $('journal-input');
      const unlocked = area && area.offsetParent !== null;
      if (!unlocked) return;
      area.focus({ preventScroll: true });
      const n = area.value.length;
      try { area.setSelectionRange(n, n); } catch { /* nada */ }
      area.scrollTop = area.scrollHeight;
      area.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 120);
  }

  /* ============================================================
     1) Percurso de 2 minutos
     ============================================================ */
  const KINDS = {
    intent: { label: () => T('Intenção', 'Intention'), ph: () => T('A minha intenção para hoje é…', 'My intention for today is…'),
      hint: () => T('Uma frase curta, no presente. Fica no Diário.', 'One short sentence, in the present tense. It goes to the Journal.'),
      line: t => `${T('INTENÇÃO DO DIA', 'INTENTION FOR THE DAY')}: ${t}`, needs: true },
    awen: { label: () => 'Awen', ph: () => T('Opcional: o que sentiu ao entoar /|\\', 'Optional: what you felt while chanting /|\\'),
      hint: () => T('Entoe três vezes «A-U-É-N» e guarde. A nota é opcional.', 'Chant «Ah-oo-wen» three times and save. The note is optional.'),
      line: t => {
        const base = typeof AWEN_LINE !== 'undefined' ? (typeof window.t === 'function' ? window.t(AWEN_LINE) : AWEN_LINE) : 'Prática de Invocação da Awen (/|\\) concluída.';
        return t ? `${base} ${t}` : base;
      }, needs: false },
    note: { label: () => T('Nota curta', 'Short note'), ph: () => T('Um sinal, um sonho, uma linha…', 'A sign, a dream, one line…'),
      hint: () => T('Uma linha basta. Fica no Diário.', 'One line is enough. It goes to the Journal.'),
      line: t => `${T('NOTA RÁPIDA', 'QUICK NOTE')}: ${t}`, needs: true }
  };
  let kind = ls.get('druid_2min_kind') || 'intent';
  if (!KINDS[kind]) kind = 'intent';
  let again = false;
  const todayLog = () => { const l = ls.json('druid_2min', null); return l && l.date === dayKey() ? l : null; };

  function renderTwoMin() {
    const feat = $('today-feature');
    if (!feat) return;
    document.documentElement.classList.add('has-2min');
    const done = todayLog();
    // Cabeçalho: antes do cartão principal (e de «Continuar onde parei»)
    let head = $('tm2-head');
    if (!head) {
      head = document.createElement('div');
      head.id = 'tm2-head';
      head.className = 'tm2-head';
    }
    const first = $('today-resume') && $('today-resume').parentElement === feat.parentElement ? $('today-resume') : feat;
    if (head.nextElementSibling !== first) first.before(head);
    const steps = [T('Lua e Sol', 'Moon & Sun'), T('Árvore e festa', 'Tree & festival'), T('Um registo', 'One entry')];
    head.innerHTML = `
      <p class="tm2-eyebrow"><span>${T('Percurso de 2 minutos', '2-minute path')}</span>${done ? `<span class="tm2-done-tag">✓ ${T('Feito hoje', 'Done today')}</span>` : `<span class="tm2-time">≈ 2 min</span>`}</p>
      <ol class="tm2-steps" aria-label="${T('Percurso de 2 minutos', '2-minute path')}">
        ${steps.map((s, i) => `<li${i === 2 && done ? ' class="is-done"' : ''}><a href="#${i === 2 ? 'tm2-log' : 'today-feature'}" data-step="${i + 1}"><span class="tm2-n" aria-hidden="true">${i === 2 && done ? '✓' : i + 1}</span>${esc(s)}</a></li>`).join('')}
      </ol>`;
    head.querySelectorAll('a[data-step]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      const n = a.dataset.step;
      const tgt = n === '3' ? $('tm2-log') : feat.querySelector(n === '1' ? '.tf-stat' : '.tf-title');
      if (!tgt) return;
      tgt.scrollIntoView({ block: 'center', behavior: 'smooth' });
      tgt.classList.add('tm2-flash'); setTimeout(() => tgt.classList.remove('tm2-flash'), 1200);
      if (n === '3') { const inp = $('tm2-text'); if (inp) setTimeout(() => inp.focus({ preventScroll: true }), 300); }
    }));

    // Passo 3: registo rápido, logo a seguir ao cartão principal
    let box = $('tm2-log');
    if (!box) {
      box = document.createElement('section');
      box.id = 'tm2-log';
      box.className = 'tm2-log theme-card border';
      box.setAttribute('aria-labelledby', 'tm2-title');
    }
    if (feat.nextElementSibling !== box) feat.after(box);
    const K = KINDS[kind];
    if (done && !again) {
      const k = KINDS[done.kind] || KINDS.note;
      box.innerHTML = `
        <div class="tm2-log-head"><span class="tm2-n is-done" aria-hidden="true">✓</span>
          <h3 id="tm2-title" class="tm2-title">${T('Registo de hoje feito', 'Today’s entry is done')}</h3>
          <span class="tm2-where">${esc(done.time || '')}</span></div>
        <p class="tm2-saved"><b>${esc(k.label())}</b>${done.text ? ` · «${esc(done.text)}»` : ''}</p>
        <div class="tm2-actions">
          <button type="button" class="btn-link" data-act="open">${T('Abrir no Diário', 'Open in the Journal')} →</button>
          <button type="button" class="btn-link" data-act="again">${T('Outro registo', 'Another entry')}</button>
        </div>`;
      box.querySelector('[data-act="open"]').onclick = openJournalAtEnd;
      box.querySelector('[data-act="again"]').onclick = () => { again = true; renderTwoMin(); const i = $('tm2-text'); if (i) i.focus(); };
      return;
    }
    box.innerHTML = `
      <div class="tm2-log-head"><span class="tm2-n" aria-hidden="true">3</span>
        <h3 id="tm2-title" class="tm2-title">${T('Um registo rápido', 'One quick entry')}</h3>
        <span class="tm2-where">${ico('journal')}${T('Vai para o Diário', 'Goes to the Journal')}</span></div>
      <div class="tm2-kinds" role="radiogroup" aria-label="${T('Tipo de registo', 'Kind of entry')}">
        ${Object.entries(KINDS).map(([k, o]) => `<button type="button" role="radio" aria-checked="${k === kind}" data-kind="${k}" class="${k === kind ? 'is-on' : ''}">${k === 'awen' ? '<span aria-hidden="true">/|\\</span> ' : ''}${esc(o.label())}</button>`).join('')}
      </div>
      <form class="tm2-form" novalidate>
        <label for="tm2-text" class="sr-only">${esc(K.label())}</label>
        <input id="tm2-text" type="text" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="${esc(K.ph())}">
        <button type="submit" class="tm2-save">${kind === 'awen' ? T('Registar Awen', 'Log Awen') : T('Guardar', 'Save')}</button>
      </form>
      <p class="tm2-hint" id="tm2-hint">${esc(K.hint())}${typeof window.journalEncrypted === 'function' && window.journalEncrypted() ? ` ${T('O Diário está cifrado com PIN.', 'Your Journal is PIN-encrypted.')}` : ''}</p>`;
    box.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => {
      const typed = ($('tm2-text') || {}).value || '';
      kind = b.dataset.kind; ls.set('druid_2min_kind', kind);
      renderTwoMin();
      const i = $('tm2-text'); if (i) { i.value = typed; i.focus(); }
    }));
    box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); saveQuick(); });
  }

  function saveQuick() {
    const K = KINDS[kind];
    const inp = $('tm2-text');
    const text = ((inp && inp.value) || '').trim().replace(/\s+/g, ' ');
    if (K.needs && !text) {
      if (inp) { inp.focus(); inp.setAttribute('aria-invalid', 'true'); }
      toast(T('Escreva uma linha primeiro.', 'Write one line first.'));
      return;
    }
    toJournal(K.line(text));
    ls.set('druid_2min', JSON.stringify({ date: dayKey(), kind, text, time: new Date().toLocaleTimeString(EN() ? 'en-GB' : 'pt-PT', { hour: '2-digit', minute: '2-digit' }) }));
    again = false;
    renderTwoMin();
    const t = $('tm2-title'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  }
  window.renderTwoMinutePath = renderTwoMin;

  /* ============================================================
     2a) Oráculo → Diário com contexto
     ============================================================ */
  const ORACLE_NAME = {
    runes: () => T('Oráculo de runas', 'Rune oracle'),
    tarot: () => T('Tarot nórdico', 'Norse tarot'),
    ogham: () => T('Oráculo de Ogham', 'Ogham oracle'),
    daily: () => T('Oráculo do dia', 'Oracle of the day')
  };
  function oghamPositions(n) {
    return n === 3 ? [T('Raízes (Passado)', 'Roots (Past)'), T('Tronco (Presente)', 'Trunk (Present)'), T('Copa (Futuro)', 'Crown (Future)')]
      : n === 5 ? [T('Centro (Espírito)', 'Centre (Spirit)'), T('Norte (Terra)', 'North (Earth)'), T('Leste (Ar)', 'East (Air)'), T('Sul (Fogo)', 'South (Fire)'), T('Oeste (Água)', 'West (Water)')]
      : [T('Mensagem do Bosque', 'Message of the Grove')];
  }
  /** Texto da entrada do Diário: data, oráculo, tiragem, pergunta, resultado e espaço para a reflexão. */
  function readingEntry(type) {
    const r = typeof window.collectReading === 'function' ? window.collectReading(type) : null;
    if (!r || !r.items || !r.items.length) return null;
    let spread = r.spread || '';
    if (type === 'ogham') {
      const pos = oghamPositions(r.items.length);
      r.items.forEach((it, i) => { it.pos = pos[i] || it.pos; });
      spread = r.items.length === 1 ? T('Uma letra', 'One letter') : T(`${r.items.length} letras`, `${r.items.length} letters`);
    }
    const when = new Date().toLocaleString(EN() ? 'en-GB' : 'pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const lines = [
      `${(ORACLE_NAME[type] || ORACLE_NAME.daily)().toUpperCase()}${spread ? ` · ${spread}` : ''}`,
      `${T('Data', 'Date')}: ${when}`,
      `${T('Pergunta', 'Question')}: ${r.question ? `«${r.question}»` : T('(sem pergunta)', '(no question)')}`
    ];
    if (r.sig) lines.push(`${T('Significador', 'Significator')}: ${r.sig.label}`);
    lines.push(`${T('Resultado', 'Result')}:`);
    r.items.forEach(it => {
      const txt = String(it.text || '').split('\n')[0].trim();
      lines.push(`• ${it.pos ? `${it.pos}: ` : ''}${it.label}${txt ? ` · ${txt}` : ''}`);
    });
    lines.push(`${T('Reflexão', 'Reflection')}: `);
    return lines.join('\n');
  }
  function sendReadingToJournal(type) {
    const text = readingEntry(type);
    if (!text) { toast(T('Faça primeiro uma tiragem.', 'Make a reading first.')); return; }
    const res = toJournal(text);
    if (res !== 'pending') openJournalAtEnd();
    else if (typeof switchTab === 'function') switchTab('journal');
  }
  window.saveLastReadingToJournal = type => sendReadingToJournal(type);
  window.saveDailyOracleToJournal = () => sendReadingToJournal('daily');
  window.sendReadingToJournal = sendReadingToJournal;

  // Os botões passam a dizer o que fazem: enviam e abrem o Diário
  function relabelJournalButtons() {
    document.querySelectorAll('button[onclick^="saveLastReadingToJournal"], button[onclick^="saveDailyOracleToJournal"]').forEach(b => {
      if (b.dataset.tm2) return;
      b.dataset.tm2 = '1';
      const svg = b.querySelector('svg');
      b.textContent = T('Enviar para o Diário', 'Send to Journal');
      if (svg) b.prepend(svg);
      b.title = T('Abre o Diário com a data, o oráculo, a pergunta e o resultado já escritos.', 'Opens the Journal with the date, oracle, question and result already written.');
    });
  }

  /* ============================================================
     2b) Liturgia: elemento regente pelo dia ou pela festa
     ============================================================ */
  const ELEM = { air: 0, fire: 1, water: 2, earth: 3 };
  const ELEM_NAME = { air: () => T('Ar', 'Air'), fire: () => T('Fogo', 'Fire'), water: () => T('Água', 'Water'), earth: () => T('Terra', 'Earth') };
  // Correspondências da prática moderna (quadrantes da Roda e regentes dos dias)
  const FEST_ELEM = {
    1: ['earth', () => T('Yule: solstício de inverno, o Norte e a terra em repouso', 'Yule: winter solstice, the North and the resting earth')],
    2: ['fire', () => T('Imbolc: a chama de Brigid', 'Imbolc: Brigid’s flame')],
    3: ['air', () => T('Ostara: equinócio da primavera, o Leste e o vento novo', 'Ostara: spring equinox, the East and the new wind')],
    4: ['fire', () => T('Beltane: os fogos de maio', 'Beltane: the May fires')],
    5: ['fire', () => T('Litha: solstício de verão, o Sul e o sol no auge', 'Litha: summer solstice, the South and the sun at its height')],
    6: ['earth', () => T('Lughnasadh: a primeira colheita', 'Lughnasadh: the first harvest')],
    7: ['water', () => T('Mabon: equinócio de outono, o Oeste e as águas do crepúsculo', 'Mabon: autumn equinox, the West and the waters of dusk')],
    8: ['water', () => T('Samhain: o Oeste, o Outro Mundo e a memória dos antepassados', 'Samhain: the West, the Otherworld and the memory of the ancestors')]
  };
  const DAY_ELEM = [
    ['fire', () => T('domingo, dia do Sol', 'Sunday, the Sun’s day')],
    ['water', () => T('segunda-feira, dia da Lua', 'Monday, the Moon’s day')],
    ['fire', () => T('terça-feira, dia de Marte', 'Tuesday, the day of Mars')],
    ['air', () => T('quarta-feira, dia de Mercúrio', 'Wednesday, the day of Mercury')],
    ['air', () => T('quinta-feira, dia de Júpiter', 'Thursday, the day of Jupiter')],
    ['water', () => T('sexta-feira, dia de Vénus', 'Friday, the day of Venus')],
    ['earth', () => T('sábado, dia de Saturno', 'Saturday, the day of Saturn')]
  ];
  const FEST_IDS = { Yule: 1, Imbolc: 2, Ostara: 3, Beltane: 4, Litha: 5, Lughnasadh: 6, Mabon: 7, Samhain: 8 };
  let elemManual = /^#ritual=/.test(location.hash); // um ritual partilhado por link mantém o seu elemento
  let elemSource = null;

  /** Festa a 3 dias ou menos da data do rito (o rito costuma fazer-se perto da data). */
  function festivalNear(date) {
    const nf = window.__druid && __druid.nextFestival;
    if (!nf) return null;
    const d0 = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    for (const back of [0, 1, 2, 3]) {
      const f = nf(new Date(d0.getTime() - back * 864e5));
      if (f && FEST_IDS[f.name]) {
        const fd = new Date(f.date.getFullYear(), f.date.getMonth(), f.date.getDate());
        if (Math.abs(Math.round((fd - d0) / 864e5)) <= 3) return FEST_IDS[f.name];
      }
    }
    return null;
  }
  function ritualDate() {
    const v = ($('rit-date') || {}).value;
    if (v) { const [y, m, d] = v.split('-').map(Number); if (y) return new Date(y, m - 1, d, 12); }
    return new Date();
  }
  function setElement(key, why, src) {
    const sel = $('rit-elem');
    if (!sel || ELEM[key] === undefined) return;
    sel.selectedIndex = ELEM[key];
    elemSource = src;
    const note = $('rit-elem-why');
    if (note) note.innerHTML = `<span class="src-tag src-trad" title="${esc(T('Tradição: correspondência simbólica da prática moderna.', 'Tradition: a symbolic correspondence from modern practice.'))}"><span aria-hidden="true">✦</span> ${T('Sugestão', 'Suggestion')}</span> ${src === 'fest' ? T('Pela festa', 'From the festival') : T('Pelo dia', 'From the day')}: ${esc(why)} → <b>${esc(ELEM_NAME[key]())}</b>. ${T('Pode mudar.', 'You can change it.')}`;
    if (typeof updateRitualPreview === 'function') updateRitualPreview();
  }
  function suggestElement(force) {
    if (elemManual && !force) return;
    const d = ritualDate();
    const fid = Number(($('rit-template-loader') || {}).value) || festivalNear(d);
    if (fid && FEST_ELEM[fid]) { const [k, why] = FEST_ELEM[fid]; setElement(k, why(), 'fest'); return; }
    const [k, why] = DAY_ELEM[d.getDay()];
    setElement(k, why(), 'day');
  }
  function setupRitual() {
    const sel = $('rit-elem');
    if (!sel || $('rit-elem-why')) return;
    const note = document.createElement('p');
    note.id = 'rit-elem-why';
    note.className = 'rit-elem-why';
    note.setAttribute('aria-live', 'polite');
    sel.after(note);
    // Dia do rito (por omissão, hoje): muda a sugestão do elemento
    const grid = sel.closest('.grid');
    if (grid) {
      const row = document.createElement('div');
      row.className = 'rit-date-row';
      row.innerHTML = `<label for="rit-date" class="theme-title font-semibold">${T('Dia do rito', 'Day of the rite')}:</label>
        <input id="rit-date" type="date" class="theme-inner border rounded-lg p-2 theme-title" value="${dayKey()}">
        <span class="text-xs theme-muted">${T('O elemento regente segue o dia ou a festa mais próxima.', 'The ruling element follows the day or the nearest festival.')}</span>`;
      grid.before(row);
      $('rit-date').addEventListener('change', () => { elemManual = false; suggestElement(true); });
    }
    sel.addEventListener('change', () => {
      elemManual = true;
      note.textContent = T('Elemento escolhido por si.', 'Element chosen by you.');
    });
    if (elemManual) note.textContent = T('Elemento do ritual partilhado.', 'Element from the shared ritual.');
    suggestElement(false);
  }
  const baseLoad = window.loadFestivalRitualTemplate;
  if (typeof baseLoad === 'function') {
    window.loadFestivalRitualTemplate = function (id) {
      const r = baseLoad.apply(this, arguments);
      if (FEST_ELEM[id]) { elemManual = false; const [k, why] = FEST_ELEM[id]; setElement(k, why(), 'fest'); }
      return r;
    };
  }

  /* ============================================================
     3) Modo Lanterna: confirmações, exportações e impressão
     ============================================================ */
  let dlg = null;
  /** Caixa de escolha com o tema da app (substitui confirm(), que é branca). */
  function choose({ title, text, options }) {
    return new Promise(resolve => {
      if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'night-choice';
        dlg.className = 'modal night-choice';
        dlg.setAttribute('aria-labelledby', 'nc-title');
        document.body.appendChild(dlg);
      }
      dlg.innerHTML = `<h2 id="nc-title" class="font-cinzel text-lg font-bold theme-title">${esc(title)}</h2>
        ${text ? `<p class="nc-text">${esc(text)}</p>` : ''}
        <div class="nc-actions">${options.map((o, i) => `<button type="button" data-v="${esc(o.value)}" class="${o.primary ? 'nc-primary' : o.danger ? 'nc-danger' : 'nc-sec'}"${i === 0 ? ' autofocus' : ''}>${esc(o.label)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`).join('')}</div>`;
      let done = false;
      const finish = v => { if (done) return; done = true; if (dlg.open) dlg.close(); resolve(v); };
      dlg.querySelectorAll('button[data-v]').forEach(b => b.addEventListener('click', () => finish(b.dataset.v)));
      dlg.onclick = e => { if (e.target === dlg) finish(null); };
      dlg.oncancel = () => finish(null);
      dlg.onclose = () => finish(null);
      try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
    });
  }
  window.themedChoice = choose;
  const confirmThemed = (msg, okLabel) => choose({ title: msg, options: [{ value: 'ok', label: okLabel, danger: true }, { value: '', label: T('Cancelar', 'Cancel') }] }).then(v => v === 'ok');

  // As duas confirmações nativas da app passam a ter o tema (não acendem no escuro)
  window.clearJournal = async function () {
    if (!(await confirmThemed(T('Limpar todo o texto do Diário?', 'Clear all the text in the Journal?'), T('Limpar', 'Clear')))) return;
    const area = $('journal-input');
    if (area) { area.value = ''; if (typeof autoSaveJournal === 'function') autoSaveJournal(); }
  };
  window.clearReadingLog = async function () {
    if (!(await confirmThemed(T('Limpar o histórico de leituras?', 'Clear the reading history?'), T('Limpar', 'Clear')))) return;
    try { localStorage.removeItem('druid_readings'); } catch { /* nada */ }
    if (typeof renderReadingLog === 'function') renderReadingLog();
  };

  /** Pergunta, só no modo Lanterna, se a exportação deve ser noturna ou para papel. */
  async function nightOrPaper(what) {
    if (!isLantern()) return 'paper';
    return choose({
      title: T('Modo Lanterna ativo', 'Lantern mode is on'),
      text: T(`Como quer ${what}?`, `How would you like to ${what}?`),
      options: [
        { value: 'night', label: T('Versão noturna', 'Night version'), sub: T('Fundo escuro e letras vermelhas, para ler no ecrã.', 'Dark background, red text, for reading on screen.'), primary: true },
        { value: 'paper', label: T('Versão para papel', 'Paper version'), sub: T('Fundo branco, para imprimir. O ecrã pode clarear.', 'White background, for printing. The screen may brighten.') },
        { value: '', label: T('Cancelar', 'Cancel') }
      ]
    });
  }

  // PDF noturno: o jsPDF desenha um fundo escuro em cada página e troca as cores
  const hexRgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  function argsRgb(a) {
    if (typeof a[0] === 'string') return a[0].startsWith('#') ? hexRgb(a[0]) : [0, 0, 0];
    if (a.length === 1) { const g = a[0] <= 1 && a[0] !== 0 ? a[0] * 255 : a[0]; return [g, g, g]; }
    return [a[0], a[1], a[2]].map(Number);
  }
  const NIGHT = { page: [10, 2, 2], text: [254, 202, 202], accent: [248, 113, 113], fill: [42, 8, 8], line: [91, 21, 21] };
  function nightify(doc) {
    const o = { text: doc.setTextColor, fill: doc.setFillColor, draw: doc.setDrawColor, add: doc.addPage };
    const W = () => doc.internal.pageSize.getWidth(), H = () => doc.internal.pageSize.getHeight();
    let fill = NIGHT.fill;
    const paint = () => { o.fill.apply(doc, NIGHT.page); doc.rect(0, 0, W(), H(), 'F'); o.fill.apply(doc, fill); };
    const sat = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) > 60;
    doc.setTextColor = function (...a) { const c = argsRgb(a); return o.text.apply(doc, sat(c) ? NIGHT.accent : NIGHT.text); };
    doc.setFillColor = function (...a) { const c = argsRgb(a); fill = sat(c) ? NIGHT.line : NIGHT.fill; return o.fill.apply(doc, fill); };
    doc.setDrawColor = function () { return o.draw.apply(doc, NIGHT.line); };
    doc.addPage = function (...a) { const r = o.add.apply(doc, a); paint(); return r; };
    paint();
    o.text.apply(doc, NIGHT.text);
    o.draw.apply(doc, NIGHT.line);
    return doc;
  }
  let pdfNight = false;
  function patchJsPDF() {
    const lib = window.jspdf;
    if (!lib || !lib.jsPDF || lib.jsPDF.__night) return;
    const Orig = lib.jsPDF;
    const Wrapped = function (...a) { const d = new Orig(...a); return pdfNight ? nightify(d) : d; };
    Object.setPrototypeOf(Wrapped, Orig);
    Wrapped.prototype = Orig.prototype;
    Wrapped.__night = true;
    try { lib.jsPDF = Wrapped; } catch { /* nada */ }
  }
  const WHAT = {
    exportRitualPDF: () => T('exportar o guião em PDF', 'export the ritual script as PDF'),
    exportTarotPDF: () => T('exportar a tiragem em PDF', 'export the reading as PDF'),
    exportJournalPDF: () => T('exportar o Diário em PDF', 'export the Journal as PDF')
  };
  function wrapPdf(name) {
    const orig = window[name];
    if (typeof orig !== 'function' || orig.__tm2) return;
    const w = async function (...a) {
      const mode = await nightOrPaper(WHAT[name]());
      if (!mode) return;
      try { if (typeof loadLib === 'function') await loadLib('jspdf'); } catch { /* a função original avisa */ }
      patchJsPDF();
      pdfNight = mode === 'night';
      try { return await orig.apply(this, a); } finally { pdfNight = false; }
    };
    w.__tm2 = true;
    window[name] = w;
  }

  // Impressão em A5: no modo Lanterna avisa antes da pré-visualização branca
  function wrapPrint() {
    const orig = window.printRitualA5;
    if (typeof orig !== 'function' || orig.__tm2) return;
    const w = async function (...a) {
      if (isLantern()) {
        const v = await choose({
          title: T('Imprimir no modo Lanterna', 'Print in Lantern mode'),
          text: T('A pré-visualização da impressão é sempre branca e vai iluminar o ecrã. Baixe o brilho antes de continuar, ou guarde um PDF noturno para ler no ecrã.', 'The print preview is always white and will light up the screen. Turn the brightness down first, or save a night PDF to read on screen.'),
          options: [
            { value: 'pdf', label: T('PDF noturno', 'Night PDF'), primary: true },
            { value: 'print', label: T('Imprimir mesmo assim', 'Print anyway') },
            { value: '', label: T('Cancelar', 'Cancel') }
          ]
        });
        if (!v) return;
        if (v === 'pdf') {
          try { if (typeof loadLib === 'function') await loadLib('jspdf'); } catch { /* nada */ }
          patchJsPDF(); pdfNight = true;
          try { const base = window.exportRitualPDF && window.exportRitualPDF.__orig; return await (base || window.exportRitualPDF)(); } finally { pdfNight = false; }
        }
      }
      return orig.apply(this, a);
    };
    w.__tm2 = true;
    window.printRitualA5 = w;
  }

  // Ficha PNG da árvore (pergaminho claro): versão noturna em tons de vermelho
  function nightCanvas(cv) {
    const out = document.createElement('canvas');
    out.width = cv.width; out.height = cv.height;
    const ctx = out.getContext('2d');
    ctx.drawImage(cv, 0, 0);
    const img = ctx.getImageData(0, 0, out.width, out.height), p = img.data;
    for (let i = 0; i < p.length; i += 4) {
      const y = 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2];
      const v = (255 - y) / 255; // claro → escuro
      p[i] = 10 + v * 244; p[i + 1] = 2 + v * 200; p[i + 2] = 2 + v * 200;
      if (v < .5) { p[i + 1] = 2 + v * 120; p[i + 2] = 2 + v * 110; } // os traços médios ficam vermelhos
    }
    ctx.putImageData(img, 0, 0);
    return out;
  }
  function wrapTreeCard() {
    const orig = window.shareTreeCard;
    if (typeof orig !== 'function' || orig.__tm2 || typeof window.__treeCardImage !== 'function') return;
    const w = async function (name, ...rest) {
      const mode = await nightOrPaper(T('guardar a ficha', 'save the tree card'));
      if (!mode) return;
      if (mode === 'paper') return orig.call(this, name, ...rest);
      let blob;
      try {
        const cv = nightCanvas(await window.__treeCardImage(name));
        blob = await new Promise((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('vazio'))), 'image/png'));
      } catch { toast(T('Não foi possível criar a imagem da ficha.', 'Could not create the card image.')); return; }
      const fileName = `ficha-${String(name).toLowerCase()}-noite.png`;
      try {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = fileName;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
      toast(T('Ficha noturna descarregada.', 'Night card downloaded.'));
    };
    w.__tm2 = true;
    window.shareTreeCard = w;
  }

  /* ============================================================
     Arranque
     ============================================================ */
  function init() {
    renderTwoMin();
    relabelJournalButtons();
    setupRitual();
    ['exportRitualPDF', 'exportTarotPDF', 'exportJournalPDF'].forEach(n => {
      const before = window[n];
      wrapPdf(n);
      if (window[n] !== before) window[n].__orig = before;
    });
    wrapPrint();
    wrapTreeCard();
  }
  const prevSwitch = window.switchTab;
  if (typeof prevSwitch === 'function') {
    window.switchTab = function (id, ...rest) {
      const r = prevSwitch.call(this, id, ...rest);
      if (id === 'today') setTimeout(renderTwoMin, 0);
      if (id === 'ritual') setTimeout(() => { setupRitual(); if (!elemManual && elemSource !== 'fest') suggestElement(false); }, 0);
      return r;
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
