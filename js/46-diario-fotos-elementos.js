/* ============================================================
   Diário: fotos e um caderno para cada elemento
   (sugestões de um druida inglês, 2026-12-04)
   ------------------------------------------------------------
   • Fotos: escolhidas no telemóvel ou no PC, reduzidas (lado maior
     1600 px, JPEG) e guardadas só neste dispositivo, em IndexedDB.
     Cada foto vai cifrada com uma chave própria (AES-GCM). Essa
     chave e a lista das fotos (data, legenda, elemento) vivem com o
     diário: com PIN, seguem dentro do cofre cifrado (js/28); sem
     PIN, em localStorage «druid_journal_extra».
   • Elementos: separador «Elementos» no Diário, um elemento de cada
     vez (Ar, Fogo, Água, Terra e Espírito, como em Saber › Elementos),
     com Pensamentos, Sentimentos e emoções, Sons e Outras
     associações, e fotos no registo.
   • A cópia de segurança (JSON) leva os registos e as fotos; o TXT
     e o PDF levam os registos dos elementos.
   ============================================================ */
(() => {
  const $ = id => document.getElementById(id);
  const EN = () => window.APP_LANG === 'en-GB';
  const T = (pt, en) => (EN() ? en : pt);
  const LOC = () => (EN() ? 'en-GB' : 'pt-PT');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => (typeof showToast === 'function' ? showToast(m) : null);
  const ico = i => `<svg class="ic" aria-hidden="true"><use href="#i-${i}"></use></svg>`;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const ls = {
    json: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    setJson: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* nada */ } }
  };
  const encOn = () => typeof window.journalEncrypted === 'function' && window.journalEncrypted();
  const isLocked = () => typeof window.journalLocked === 'function' && window.journalLocked();
  const subtle = () => (window.crypto && crypto.subtle && window.isSecureContext !== false ? crypto.subtle : null);
  const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  const FULL = 1600, THUMB = 400;
  const FIELDS = [
    { k: 'thoughts', pt: 'Pensamentos', en: 'Thoughts', ph: ['O que me passou pela cabeça…', 'What went through my mind…'] },
    { k: 'feelings', pt: 'Sentimentos e emoções', en: 'Feelings and emotions', ph: ['Calma, saudade, alegria, inquietação…', 'Calm, longing, joy, unease…'] },
    { k: 'sounds', pt: 'Sons', en: 'Sounds', ph: ['Vento nas folhas, água, pássaros, silêncio…', 'Wind in the leaves, water, birds, silence…'] },
    { k: 'assoc', pt: 'Outras associações', en: 'Other associations', ph: ['Cores, cheiros, lugares, símbolos, memórias…', 'Colours, scents, places, symbols, memories…'] }
  ];
  const PROMPTS = {
    air: ['Sinta o vento ou a sua respiração. Que pensamentos chegam? Que sons traz o ar?', 'Feel the wind or your own breath. What thoughts arrive? What sounds does the air carry?'],
    fire: ['Olhe para uma chama ou para o Sol. O que desperta em si? Que vontade ou coragem sente?', 'Gaze at a flame or the Sun. What wakes in you? What will or courage do you feel?'],
    water: ['Ouça a água, a chuva ou o mar. Que emoções sobem? De que sonhos se lembra?', 'Listen to water, rain or the sea. What emotions rise? What dreams do you remember?'],
    earth: ['Toque na terra, numa pedra ou numa árvore. O que sente no corpo? Que cheiros e texturas encontra?', 'Touch the earth, a stone or a tree. What do you feel in your body? What scents and textures do you find?'],
    spirit: ['No silêncio, no centro do círculo: o que liga tudo hoje? Que imagens ou intuições chegam?', 'In silence, at the centre of the circle: what joins everything today? What images or intuitions come?']
  };
  const FALLBACK_ELEMENTS = [
    { key: 'air', icon: 'air', color: 'var(--elem-air)', name: 'Ar' },
    { key: 'fire', icon: 'altar', color: 'var(--elem-fire)', name: 'Fogo' },
    { key: 'water', icon: 'water', color: 'var(--elem-water)', name: 'Água' },
    { key: 'earth', icon: 'earth', color: 'var(--elem-earth)', name: 'Terra' },
    { key: 'spirit', icon: 'obod', color: 'var(--text-accent)', name: 'Espírito' }
  ];
  const ELEMENTS = () => (Array.isArray(window.DruidElements) && window.DruidElements.length ? window.DruidElements : FALLBACK_ELEMENTS);
  const elOf = k => ELEMENTS().find(e => e.key === k);
  const elName = k => { const e = elOf(k); return e ? (typeof window.t === 'function' ? window.t(e.name) : e.name) : ''; };

  // Textos fixos: registados no dicionário en-GB (o tradutor troca-os no ecrã)
  const reg = (pt, en) => { if (window.I18N_EN && pt && en) window.I18N_EN[pt] = en; return pt; };
  [['Elementos', 'Elements'], ['Fotos', 'Photos'], ['Juntar foto', 'Add photo'], ['Guardar registo', 'Save entry'],
    ['Guardar alterações', 'Save changes'], ['Cancelar', 'Cancel'], ['Editar', 'Edit'], ['Apagar', 'Delete'],
    ['Registos anteriores', 'Earlier entries'], ['Legenda', 'Caption'], ['Apagar foto', 'Delete photo'], ['Fechar', 'Close'],
    ['Ver todas', 'Show all'], ['Mostrar menos', 'Show fewer'], ['Escrever no diário deste elemento', 'Write in this element’s journal'],
    ['Um caderno para cada elemento: registe o que pensa, sente, ouve e associa quando trabalha com ele.', 'A notebook for each element: record what you think, feel, hear and associate when you work with it.'],
    ['Fotos de um lugar, de um altar, de uma planta ou de um céu. Ficam só neste dispositivo e entram na cópia de segurança.', 'Photos of a place, an altar, a plant or a sky. They stay on this device only and go into the backup.'],
    ['Ainda não há registos deste elemento.', 'No entries for this element yet.'],
    ...FIELDS.map(f => [f.pt, f.en]), ...FIELDS.map(f => f.ph),
    ...Object.values(PROMPTS)].forEach(([pt, en]) => reg(pt, en));

  /* ——— Estado: registos dos elementos, lista das fotos e chave das fotos ——— */
  const blank = () => ({ v: 1, elementNotes: [], photos: [], photoKey: null });
  function normalize(d) {
    const s = blank();
    if (d && typeof d === 'object') {
      if (Array.isArray(d.elementNotes)) s.elementNotes = d.elementNotes.filter(e => e && e.id && e.el);
      if (Array.isArray(d.photos)) s.photos = d.photos.filter(p => p && p.id);
      if (typeof d.photoKey === 'string') s.photoKey = d.photoKey;
    }
    return s;
  }
  let st = encOn() ? null : normalize(ls.json('druid_journal_extra', null));
  const urls = new Map(); // id → URL da miniatura (só nesta sessão)
  let cryptoKey = null;

  function forgetCache() {
    urls.forEach(u => URL.revokeObjectURL(u));
    urls.clear();
    cryptoKey = null;
  }

  async function save() {
    if (!st) return;
    if (encOn()) {
      if (typeof window.journalPersist === 'function') await window.journalPersist();
    } else if (!ls.setJson('druid_journal_extra', st)) {
      toast(T('Não foi possível guardar: o armazenamento está cheio.', 'Could not save: storage is full.'));
    }
    const ss = $('save-status');
    if (ss && !encOn()) ss.textContent = `${T('Guardado às', 'Saved at')} ${new Date().toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' })}`;
  }

  /* ——— IndexedDB: só os bytes das fotos ——— */
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('sem IndexedDB')); return; }
      const r = indexedDB.open('caminho-druidico-fotos', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('photos', { keyPath: 'id' }); };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    dbP.catch(() => { dbP = null; });
    return dbP;
  }
  const tx = (mode, fn) => db().then(d => new Promise((res, rej) => {
    const t = d.transaction('photos', mode);
    const out = fn(t.objectStore('photos'));
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));
  const idbPut = rec => tx('readwrite', s => s.put(rec));
  const idbGet = id => tx('readonly', s => s.get(id));
  const idbDel = id => tx('readwrite', s => s.delete(id));
  const idbClear = () => tx('readwrite', s => s.clear());

  async function key() {
    const S = subtle();
    if (!S || !st) return null;
    if (cryptoKey) return cryptoKey;
    if (!st.photoKey) {
      const raw = crypto.getRandomValues(new Uint8Array(32));
      st.photoKey = b64(raw);
      await save();
    }
    cryptoKey = await S.importKey('raw', unb64(st.photoKey), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    return cryptoKey;
  }
  async function seal(blob) {
    const k = await key();
    const buf = await blob.arrayBuffer();
    if (!k) return { enc: false, data: buf };
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return { enc: true, iv: b64(iv), data: await subtle().encrypt({ name: 'AES-GCM', iv }, k, buf) };
  }
  async function open(part) {
    if (!part) return null;
    if (!part.enc) return new Blob([part.data], { type: 'image/jpeg' });
    const k = await key();
    if (!k) throw new Error('sem chave');
    const plain = await subtle().decrypt({ name: 'AES-GCM', iv: unb64(part.iv) }, k, part.data);
    return new Blob([plain], { type: 'image/jpeg' });
  }

  /* ——— Reduzir a foto (o browser já roda conforme o EXIF) ——— */
  async function shrink(src, max, q) {
    const url = URL.createObjectURL(src);
    try {
      const img = new Image();
      img.src = url;
      try { await img.decode(); } catch { await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('imagem')); if (img.complete && img.naturalWidth) res(); }); }
      const w0 = img.naturalWidth, h0 = img.naturalHeight;
      if (!w0 || !h0) throw new Error('imagem vazia');
      const r = Math.min(1, max / Math.max(w0, h0));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w0 * r)); c.height = Math.max(1, Math.round(h0 * r));
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); // PNG transparente não fica preto
      g.drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', q));
      if (!blob) throw new Error('toBlob');
      return { blob, w: c.width, h: c.height };
    } finally { URL.revokeObjectURL(url); }
  }

  async function storePhoto(file, meta = {}) {
    const full = await shrink(file, FULL, 0.82);
    const th = await shrink(full.blob, THUMB, 0.75);
    const id = meta.id || uid();
    const [a, b] = await Promise.all([seal(full.blob), seal(th.blob)]);
    await idbPut({ id, full: a, thumb: b });
    const rec = { id, at: meta.at || new Date().toISOString(), caption: meta.caption || '', el: meta.el || '', entry: meta.entry || '', w: full.w, h: full.h };
    st.photos = st.photos.filter(p => p.id !== id);
    st.photos.push(rec);
    return rec;
  }

  async function addFiles(files, meta = {}) {
    if (!st) { toast(T('Desbloqueie o diário primeiro.', 'Unlock the journal first.')); return []; }
    const list = [...(files || [])].filter(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(f.name || ''));
    if (!list.length) return [];
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* nada */ }
    const done = [];
    for (const f of list) {
      try { done.push(await storePhoto(f, meta)); }
      catch (e) { console.warn('foto', e); toast(T('Não foi possível abrir esta imagem.', 'Could not open this image.')); }
    }
    if (done.length) {
      await save();
      toast(done.length === 1 ? T('Foto guardada neste dispositivo.', 'Photo saved on this device.') : T(`${done.length} fotos guardadas neste dispositivo.`, `${done.length} photos saved on this device.`));
    }
    return done;
  }

  async function thumbURL(id) {
    if (urls.has(id)) return urls.get(id);
    const rec = await idbGet(id);
    const blob = rec && await open(rec.thumb);
    if (!blob) return '';
    const u = URL.createObjectURL(blob);
    urls.set(id, u);
    return u;
  }
  async function fullBlob(id) {
    const rec = await idbGet(id);
    return rec ? open(rec.full) : null;
  }
  // Preenche as <img data-photo> de um bloco com as miniaturas
  function hydrate(root) {
    if (!root) return;
    root.querySelectorAll('img[data-photo]:not([src])').forEach(img => {
      thumbURL(img.dataset.photo).then(u => { if (u) img.src = u; else img.closest('.jp-thumb')?.classList.add('is-missing'); })
        .catch(() => img.closest('.jp-thumb')?.classList.add('is-missing'));
    });
  }
  const fmtDate = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString(LOC(), { day: 'numeric', month: 'short', year: 'numeric' }); };
  const fmtWhen = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${fmtDate(iso)}, ${d.toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' })}`; };
  const thumbBtn = p => `<button type="button" class="jp-thumb" data-open="${esc(p.id)}" aria-label="${esc(T('Abrir foto', 'Open photo'))}${p.caption ? ': ' + esc(p.caption) : ''}"><img data-photo="${esc(p.id)}" alt="${esc(p.caption || '')}" width="96" height="96" loading="lazy" decoding="async"></button>`;

  /* ============================================================
     Fotos no Diário (por baixo do texto)
     ============================================================ */
  let showAll = false;
  const SHOW = 8;
  function renderGallery() {
    const host = $('journal-photos');
    if (!host) return;
    const list = st ? [...st.photos].sort((a, b) => (b.at > a.at ? 1 : -1)) : [];
    const shown = showAll ? list : list.slice(0, SHOW);
    host.querySelector('.jp-count').textContent = list.length ? String(list.length) : '';
    host.querySelector('.jp-empty').hidden = list.length > 0;
    const grid = host.querySelector('.jp-grid');
    grid.innerHTML = shown.map(thumbBtn).join('');
    grid.hidden = !list.length;
    const more = host.querySelector('.jp-more');
    more.hidden = list.length <= SHOW;
    more.textContent = showAll ? T('Mostrar menos', 'Show fewer') : `${T('Ver todas', 'Show all')} (${list.length})`;
    hydrate(grid);
  }
  function mountGallery() {
    const after = $('journal-input');
    if (!after || $('journal-photos')) return;
    const box = document.createElement('section');
    box.id = 'journal-photos';
    box.className = 'jp-wrap';
    box.setAttribute('aria-labelledby', 'jp-title');
    box.innerHTML = `<div class="jp-head">
        <h3 id="jp-title" class="jp-title">${ico('camera')}<span>Fotos</span> <span class="jp-count" aria-hidden="true"></span></h3>
        <label class="jp-add">${ico('camera')}<span>Juntar foto</span><input type="file" accept="image/*" multiple class="sr-only" id="journal-photo-input"></label>
      </div>
      <p class="jp-empty">Fotos de um lugar, de um altar, de uma planta ou de um céu. Ficam só neste dispositivo e entram na cópia de segurança.</p>
      <div class="jp-grid" translate="no"></div>
      <button type="button" class="btn-link jp-more" hidden></button>`;
    after.after(box);
    box.querySelector('input[type=file]').addEventListener('change', async ev => {
      const inp = ev.target;
      const files = [...inp.files];
      inp.value = '';
      const added = await addFiles(files);
      renderGallery();
      if (added.length === 1) openViewer(added[0].id, { focusCaption: true });
    });
    box.querySelector('.jp-more').addEventListener('click', () => { showAll = !showAll; renderGallery(); });
    box.addEventListener('click', ev => { const b = ev.target.closest('[data-open]'); if (b) openViewer(b.dataset.open); });
    renderGallery();
  }

  /* ——— Ver uma foto: legenda, elemento e apagar ——— */
  function viewer() {
    let d = $('photo-viewer');
    if (d) return d;
    d = document.createElement('dialog');
    d.id = 'photo-viewer';
    d.className = 'modal photo-viewer';
    d.setAttribute('aria-labelledby', 'pv-title');
    d.innerHTML = `<div class="pv-head"><h2 id="pv-title" class="pv-title"></h2>
        <button type="button" class="sd-close" aria-label="Fechar" data-close>${ico('close')}</button></div>
      <div class="pv-img"><img alt=""></div>
      <label class="pv-cap"><span>Legenda</span><input type="text" maxlength="200" translate="no"></label>
      <p class="pv-meta"></p>
      <div class="pv-actions"><button type="button" class="pv-del tone-danger border rounded-lg">Apagar foto</button>
        <button type="button" class="pv-done" data-close>Fechar</button></div>`;
    document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    d.addEventListener('close', () => {
      const img = d.querySelector('.pv-img img');
      if (img.dataset.url) { URL.revokeObjectURL(img.dataset.url); delete img.dataset.url; }
      img.removeAttribute('src');
      commitCaption();
    });
    return d;
  }
  let viewing = null;
  function commitCaption() {
    const d = $('photo-viewer');
    if (!d || !viewing || !st) return;
    const p = st.photos.find(x => x.id === viewing);
    const v = d.querySelector('.pv-cap input').value.trim();
    if (p && p.caption !== v) { p.caption = v; save(); renderAll(); }
    viewing = null;
  }
  async function openViewer(id, opts = {}) {
    if (!st) return;
    const p = st.photos.find(x => x.id === id);
    if (!p) return;
    const d = viewer();
    commitCaption();
    viewing = id;
    d.querySelector('.pv-title').textContent = fmtWhen(p.at);
    const cap = d.querySelector('.pv-cap input');
    cap.value = p.caption || '';
    cap.placeholder = T('Ex.: Carvalho junto ao rio', 'E.g. Oak by the river');
    const entry = p.entry && st.elementNotes.find(e => e.id === p.entry);
    d.querySelector('.pv-meta').textContent = p.el ? `${elName(p.el)}${entry ? ' · ' + T('registo de', 'entry of') + ' ' + fmtDate(entry.at) : ''}` : '';
    d.querySelector('.pv-del').onclick = () => deletePhoto(id, d);
    const img = d.querySelector('.pv-img img');
    img.alt = p.caption || T('Foto do diário', 'Journal photo');
    img.style.aspectRatio = p.w && p.h ? `${p.w} / ${p.h}` : '';
    try { if (!d.open) d.showModal(); } catch { d.setAttribute('open', ''); }
    if (opts.focusCaption) setTimeout(() => cap.focus(), 50);
    try {
      const blob = await fullBlob(id);
      if (blob && viewing === id) { const u = URL.createObjectURL(blob); img.dataset.url = u; img.src = u; }
    } catch (e) { console.warn('foto', e); toast(T('Não foi possível abrir a foto.', 'Could not open the photo.')); }
  }
  async function deletePhoto(id, dlg) {
    const ok = typeof window.themedChoice === 'function'
      ? (await window.themedChoice({ title: T('Apagar esta foto?', 'Delete this photo?'), text: T('Sai deste dispositivo. Se fez uma cópia de segurança, continua nela.', 'It is removed from this device. If you made a backup, it stays there.'), options: [{ value: 'ok', label: T('Apagar', 'Delete'), danger: true }, { value: '', label: T('Cancelar', 'Cancel') }] })) === 'ok'
      : true;
    if (!ok || !st) return;
    viewing = null;
    if (dlg && dlg.open) dlg.close();
    st.photos = st.photos.filter(p => p.id !== id);
    st.elementNotes.forEach(e => { if (Array.isArray(e.photos)) e.photos = e.photos.filter(x => x !== id); });
    pending = pending.filter(x => x !== id);
    if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); }
    try { await idbDel(id); } catch { /* nada */ }
    await save();
    renderAll();
  }

  /* ============================================================
     Separador «Elementos» no Diário
     ============================================================ */
  let cur = ls.get('druid_journal_el') || 'air';
  let editing = null;  // id do registo a editar
  let pending = [];    // fotos juntas ao formulário, ainda sem registo

  function mountElements() {
    const general = $('journal-subtab-general');
    const tabs = document.querySelector('.journal-subtabs');
    if (!general || !tabs || $('journal-subtab-elements')) return;
    const btn = document.createElement('button');
    btn.id = 'subtab-btn-elements';
    btn.type = 'button';
    btn.textContent = 'Elementos';
    btn.setAttribute('onclick', "switchJournalSubtab('elements')");
    $('subtab-btn-general').after(btn);
    const box = document.createElement('div');
    box.id = 'journal-subtab-elements';
    box.className = 'hidden space-y-4 je-wrap';
    box.innerHTML = `<p class="text-sm theme-muted je-intro">Um caderno para cada elemento: registe o que pensa, sente, ouve e associa quando trabalha com ele.</p>
      <div class="subnav-2 je-tabs" role="tablist" aria-label="Elementos"></div>
      <div class="je-panel theme-inner border rounded-xl" role="tabpanel" id="je-panel"></div>`;
    general.after(box);
    box.querySelector('.je-tabs').addEventListener('click', ev => { const b = ev.target.closest('button[data-el]'); if (b) showElement(b.dataset.el); });
    box.addEventListener('click', onPanelClick);
    box.addEventListener('submit', onSubmit);
    box.addEventListener('change', async ev => {
      if (!ev.target.matches('.je-photo-input')) return;
      const inp = ev.target, files = [...inp.files];
      inp.value = '';
      const added = await addFiles(files, { el: cur });
      pending.push(...added.map(p => p.id));
      renderPending();
      renderGallery();
    });
    renderElements();
  }

  const notesOf = k => (st ? st.elementNotes.filter(e => e.el === k).sort((a, b) => (b.at > a.at ? 1 : -1)) : []);

  function renderTabs() {
    const tabs = document.querySelector('#journal-subtab-elements .je-tabs');
    if (!tabs) return;
    tabs.innerHTML = ELEMENTS().map(e => {
      const n = notesOf(e.key).length;
      return `<button type="button" role="tab" data-el="${e.key}" aria-controls="je-panel" aria-selected="${e.key === cur}" style="--el:${e.color}"><span class="je-dot" aria-hidden="true"></span>${esc(e.name)}${n ? ` <span class="je-n">${n}</span>` : ''}</button>`;
    }).join('');
  }
  function formHTML(e, entry) {
    return `<form class="je-form" autocomplete="off">
      ${FIELDS.map(f => `<label class="je-field"><span>${esc(f.pt)}</span>
        <textarea name="${f.k}" rows="2" placeholder="${esc(T(f.ph[0], f.ph[1]))}" translate="no">${esc(entry ? entry[f.k] || '' : '')}</textarea></label>`).join('')}
      <div class="je-pending jp-grid" translate="no"></div>
      <div class="je-actions">
        <label class="jp-add">${ico('camera')}<span>Juntar foto</span><input type="file" accept="image/*" multiple class="sr-only je-photo-input"></label>
        <span class="je-spacer"></span>
        ${entry ? '<button type="button" class="je-cancel btn-link" data-act="cancel">Cancelar</button>' : ''}
        <button type="submit" class="je-save">${entry ? 'Guardar alterações' : 'Guardar registo'}</button>
      </div>
    </form>`;
  }
  function entryHTML(n) {
    const rows = FIELDS.filter(f => (n[f.k] || '').trim()).map(f => `<div><dt>${esc(f.pt)}</dt><dd translate="no">${esc(n[f.k]).replace(/\n/g, '<br>')}</dd></div>`).join('');
    const ph = (n.photos || []).map(id => st.photos.find(p => p.id === id)).filter(Boolean);
    return `<li class="je-entry" data-id="${esc(n.id)}">
      <div class="je-entry-head"><time datetime="${esc(n.at)}">${esc(fmtWhen(n.at))}</time>
        <span class="je-entry-act"><button type="button" class="btn-link" data-act="edit">Editar</button><button type="button" class="btn-link je-del" data-act="del">Apagar</button></span></div>
      ${rows ? `<dl class="je-rows">${rows}</dl>` : ''}
      ${ph.length ? `<div class="jp-grid je-entry-photos" translate="no">${ph.map(thumbBtn).join('')}</div>` : ''}
    </li>`;
  }
  function renderPanel() {
    const panel = $('je-panel');
    if (!panel) return;
    const e = elOf(cur) || ELEMENTS()[0];
    cur = e.key;
    const entry = editing && st ? st.elementNotes.find(x => x.id === editing) : null;
    const list = notesOf(cur);
    const prompt = PROMPTS[cur] || PROMPTS.spirit;
    panel.style.setProperty('--el', e.color);
    panel.innerHTML = `<header class="el-head">
        <span class="el-ic" aria-hidden="true"><svg class="ic ic-lg"><use href="#i-${e.icon}"></use></svg></span>
        <div><h3 class="font-cinzel text-lg font-bold theme-title">${esc(e.name)}</h3>
        ${e.quality ? `<p class="je-quality">${esc(e.quality)}</p>` : ''}</div>
      </header>
      <p class="je-prompt">${esc(prompt[0])}</p>
      ${formHTML(e, entry)}
      <h4 class="je-h">Registos anteriores${list.length ? ` <span class="je-n">${list.length}</span>` : ''}</h4>
      ${list.length ? `<ol class="je-list">${list.map(entryHTML).join('')}</ol>` : '<p class="je-none">Ainda não há registos deste elemento.</p>'}`;
    renderPending();
    hydrate(panel);
  }
  function renderPending() {
    const box = document.querySelector('#je-panel .je-pending');
    if (!box || !st) return;
    const entry = editing ? st.elementNotes.find(x => x.id === editing) : null;
    const ids = [...(entry && entry.photos ? entry.photos : []), ...pending];
    const ph = ids.map(id => st.photos.find(p => p.id === id)).filter(Boolean);
    box.innerHTML = ph.map(thumbBtn).join('');
    box.hidden = !ph.length;
    hydrate(box);
  }
  function renderElements() {
    if (!$('journal-subtab-elements')) return;
    renderTabs();
    renderPanel();
  }
  function renderAll() { renderGallery(); renderElements(); }

  function showElement(k) {
    if (!elOf(k)) k = ELEMENTS()[0].key;
    if (k !== cur) { editing = null; }
    cur = k;
    ls.set('druid_journal_el', k);
    renderElements();
  }

  async function onSubmit(ev) {
    if (!ev.target.matches('.je-form')) return;
    ev.preventDefault();
    if (!st) { toast(T('Desbloqueie o diário primeiro.', 'Unlock the journal first.')); return; }
    const fd = new FormData(ev.target);
    const vals = Object.fromEntries(FIELDS.map(f => [f.k, String(fd.get(f.k) || '').trim()]));
    if (!FIELDS.some(f => vals[f.k]) && !pending.length) { toast(T('Escreva alguma coisa ou junte uma foto.', 'Write something or add a photo.')); return; }
    let n = editing && st.elementNotes.find(x => x.id === editing);
    if (n) Object.assign(n, vals, { edited: new Date().toISOString() });
    else { n = { id: uid(), el: cur, at: new Date().toISOString(), ...vals, photos: [] }; st.elementNotes.push(n); }
    n.photos = [...(n.photos || []), ...pending];
    pending.forEach(id => { const p = st.photos.find(x => x.id === id); if (p) { p.entry = n.id; p.el = cur; } });
    pending = [];
    const wasEdit = !!editing;
    editing = null;
    await save();
    renderAll();
    toast(wasEdit ? T('Registo atualizado.', 'Entry updated.') : T(`Registo guardado no caderno do elemento ${elName(cur)}.`, `Entry saved in the ${elName(cur)} notebook.`));
  }
  async function onPanelClick(ev) {
    const open = ev.target.closest('[data-open]');
    if (open) { openViewer(open.dataset.open); return; }
    const b = ev.target.closest('[data-act]');
    if (!b || !st) return;
    const li = b.closest('.je-entry');
    const id = li && li.dataset.id;
    if (b.dataset.act === 'cancel') { editing = null; renderPanel(); return; }
    if (b.dataset.act === 'edit') {
      editing = id;
      renderPanel();
      const ta = document.querySelector('#je-panel .je-form textarea');
      if (ta) { ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); ta.focus({ preventScroll: true }); }
      return;
    }
    if (b.dataset.act === 'del') {
      const n = st.elementNotes.find(x => x.id === id);
      if (!n) return;
      const hasPh = (n.photos || []).length;
      const choice = typeof window.themedChoice === 'function' ? await window.themedChoice({
        title: T('Apagar este registo?', 'Delete this entry?'),
        text: hasPh ? T('As fotos do registo ficam nas Fotos do Diário, a não ser que as apague também.', 'The entry’s photos stay in the Journal photos unless you delete them too.') : '',
        options: [
          { value: 'ok', label: T('Apagar o registo', 'Delete the entry'), danger: true },
          ...(hasPh ? [{ value: 'all', label: T('Apagar o registo e as fotos', 'Delete the entry and its photos'), danger: true }] : []),
          { value: '', label: T('Cancelar', 'Cancel') }]
      }) : 'ok';
      if (!choice) return;
      st.elementNotes = st.elementNotes.filter(x => x.id !== id);
      const ids = n.photos || [];
      if (choice === 'all') {
        st.photos = st.photos.filter(p => !ids.includes(p.id));
        for (const pid of ids) { try { await idbDel(pid); } catch { /* nada */ } }
      } else st.photos.forEach(p => { if (p.entry === id) p.entry = ''; });
      if (editing === id) editing = null;
      await save();
      renderAll();
    }
  }

  /* ——— Sub-separadores do Diário: Diário · Elementos · Caderno poético ——— */
  const ON = 'bg-[var(--btn-primary)] text-[var(--on-primary)] text-sm font-semibold px-4 py-2 rounded-lg transition cursor-pointer';
  const OFF = 'theme-inner theme-muted border border-[var(--border-color)] text-sm font-semibold px-4 py-2 rounded-lg transition cursor-pointer';
  window.switchJournalSubtab = function (sub) {
    if (!['general', 'elements', 'bardic'].includes(sub)) sub = 'general';
    ['general', 'elements', 'bardic'].forEach(k => {
      const pane = $('journal-subtab-' + k), b = $('subtab-btn-' + k);
      if (pane) pane.classList.toggle('hidden', k !== sub);
      if (b) { b.className = k === sub ? ON : OFF; b.setAttribute('aria-pressed', String(k === sub)); }
    });
    if (sub === 'elements') renderElements();
  };
  /** Abre o Diário no caderno de um elemento (usado em Saber › Elementos). */
  window.openElementJournal = function (k) {
    if (typeof switchTab === 'function') switchTab('journal');
    window.switchJournalSubtab('elements');
    showElement(k);
    const p = $('journal-subtab-elements');
    if (p) p.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  window.showJournalElement = showElement;

  function linkFromElements() {
    document.querySelectorAll('#elements-list .el-card').forEach(card => {
      const k = card.id.replace(/^el-/, '');
      const links = card.querySelector('.el-links');
      if (!links || links.querySelector('.el-journal')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn-link el-journal';
      b.textContent = 'Escrever no diário deste elemento';
      b.addEventListener('click', () => window.openElementJournal(k));
      links.prepend(b);
    });
  }

  /* ============================================================
     Ligações ao cofre (js/28), à cópia e às exportações
     ============================================================ */
  window.JournalExtras = {
    collect: () => (st ? JSON.parse(JSON.stringify(st)) : blank()),
    restore(d) {
      forgetCache();
      pending = []; editing = null;
      if (d) st = normalize(d);
      else st = encOn() ? (isLocked() ? null : blank()) : normalize(ls.json('druid_journal_extra', null));
      renderAll();
    },
    /** Registos e fotos (JPEG em data URL) para a cópia de segurança. */
    async exportData() {
      if (!st) return {};
      const photos = [];
      for (const p of st.photos) {
        try {
          const blob = await fullBlob(p.id);
          if (!blob) continue;
          const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
          photos.push({ ...p, data });
        } catch (e) { console.warn('cópia da foto', p.id, e); }
      }
      return { elementNotes: st.elementNotes, photos };
    },
    /** Junta (sem apagar) os registos e as fotos de uma cópia. */
    async importData(d) {
      if (!st) return;
      const have = new Set(st.elementNotes.map(e => e.id));
      (Array.isArray(d.elementNotes) ? d.elementNotes : []).forEach(e => { if (e && e.id && e.el && !have.has(e.id)) st.elementNotes.push(e); });
      const havePh = new Set(st.photos.map(p => p.id));
      let n = 0;
      for (const p of (Array.isArray(d.photos) ? d.photos : [])) {
        if (!p || !p.id || havePh.has(p.id) || typeof p.data !== 'string' || !p.data.startsWith('data:image/')) continue;
        try {
          const blob = await (await fetch(p.data)).blob();
          await storePhoto(blob, { id: p.id, at: p.at, caption: p.caption, el: p.el, entry: p.entry });
          n++;
        } catch (e) { console.warn('repor foto', e); }
      }
      await save();
      renderAll();
      if (n) toast(T(`${n} fotos repostas.`, `${n} photos restored.`));
    },
    /** Apaga os registos dos elementos e as fotos deste dispositivo. */
    async clear() {
      if (!st) return;
      st.elementNotes = []; st.photos = [];
      pending = []; editing = null;
      forgetCache();
      try { await idbClear(); } catch { /* nada */ }
      await save();
      renderAll();
    },
    count: () => (st ? { notes: st.elementNotes.length, photos: st.photos.length } : { notes: 0, photos: 0 })
  };

  /** Texto dos cadernos dos elementos (TXT e PDF). */
  window.journalElementsText = function () {
    if (!st || !st.elementNotes.length) return '';
    const out = [T('=== CADERNOS DOS ELEMENTOS ===', '=== ELEMENT NOTEBOOKS ===')];
    ELEMENTS().forEach(e => {
      const list = notesOf(e.key).reverse();
      if (!list.length) return;
      out.push('', `— ${elName(e.key)} —`);
      list.forEach(n => {
        out.push(`[${fmtWhen(n.at)}]`);
        FIELDS.forEach(f => { if ((n[f.k] || '').trim()) out.push(`${T(f.pt, f.en)}: ${n[f.k].trim()}`); });
        const c = (n.photos || []).length;
        if (c) out.push(T(`Fotos: ${c}`, `Photos: ${c}`));
        out.push('');
      });
    });
    return out.join('\n').trim();
  };

  // TXT: junta os elementos ao fim
  if (typeof window.exportJournalTXT === 'function') {
    window.exportJournalTXT = function () {
      const extra = window.journalElementsText();
      const content = `=== ${T('DIÁRIO DRUÍDICO', 'DRUID JOURNAL')} ===\n${($('journal-input') || {}).value || ''}\n\n=== ${T('CADERNO BÁRDICO & HAIKUS', 'BARDIC NOTEBOOK & HAIKU')} ===\n${($('bardic-input') || {}).value || ''}${extra ? '\n\n' + extra : ''}`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
      a.download = `Diario_Druidico_${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
    };
  }

  // «Apagar o diário»: escolher se leva também as fotos e os elementos
  const baseClear = window.clearJournal;
  window.clearJournal = async function () {
    const c = window.JournalExtras.count();
    if (!(c.notes || c.photos) || typeof window.themedChoice !== 'function') return baseClear.apply(this, arguments);
    const v = await window.themedChoice({
      title: T('O que quer apagar?', 'What do you want to delete?'),
      text: T(`Tem ${c.photos} fotos e ${c.notes} registos dos elementos neste dispositivo.`, `You have ${c.photos} photos and ${c.notes} element entries on this device.`),
      options: [
        { value: 'text', label: T('Só o texto do Diário', 'Only the Journal text'), danger: true },
        { value: 'all', label: T('Tudo: texto, fotos e elementos', 'Everything: text, photos and elements'), danger: true },
        { value: '', label: T('Cancelar', 'Cancel') }]
    });
    if (!v) return;
    const area = $('journal-input');
    if (area) { area.value = ''; if (typeof autoSaveJournal === 'function') autoSaveJournal(); }
    if (v === 'all') await window.JournalExtras.clear();
  };

  /* ——— Arranque ——— */
  function init() {
    mountGallery();
    mountElements();
    linkFromElements();
    window.switchJournalSubtab('general');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
