/* ============================================================
   Prática › Bosque: o bosque sagrado de cada pessoa, em vista
   isométrica (2D, canvas, sem bibliotecas).
   ------------------------------------------------------------
   • Pôr árvores do Ogham, pedras, um círculo, um dólmen, fogo,
     água, caminhos e flores numa grelha de 9 × 9.
   • As árvores chegam com a Roda: a de cada lua arbórea aparece
     quando a lua começa e as das vogais nas festas do Sol. Uma
     árvore que já chegou fica para sempre. «Todas as árvores»
     liberta-as já.
   • A estação (pelas festas celtas: Samhain, Imbolc, Beltane,
     Lughnasadh) muda as folhas e a relva; a luz segue a hora do
     dia (noite, alvorada, crepúsculo). Pode fixar-se uma e outra.
   • Tocar numa árvore mostra a sua letra e abre a ficha do guia.
   • Fica só neste aparelho (localStorage «druid_bosque»).
   Cada texto tem o português e o inglês ao lado (I18N_EN).
   ============================================================ */
(() => {
  const reg = (pt, en) => { if (window.I18N_EN && pt && en) window.I18N_EN[String(pt).replace(/\s+/g, ' ').trim()] = en; return pt; };
  const L = reg;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = id => document.getElementById(id);
  const ico = i => `<svg class="ic" aria-hidden="true"><use href="#i-${i}"></use></svg>`;
  const tr = s => (typeof window.t === 'function' ? window.t(s) : s);
  const OGHAM = () => (typeof OGHAM_DATA !== 'undefined' ? OGHAM_DATA : []);
  const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
  // Até 3 bosques: o 1.º em «druid_bosque», os outros em «druid_bosque_2» e «druid_bosque_3»
  const SLOTS = 3;
  const keyOf = k => k === 1 ? 'druid_bosque' : 'druid_bosque_' + k;
  let SLOT = 1;
  try { SLOT = Math.max(1, Math.min(SLOTS, parseInt(localStorage.getItem('druid_bosque_slot') || '1', 10) || 1)); } catch { /* nada */ }
  const TW = 64, TH = 32, DEPTH = 16, TOP = 112, PADX = 6, PADB = 14, LV = 7; // LV: altura de um degrau de relevo
  const SIZES = [9, 12];
  let N = 9, LW = 0, LH = 0, OX = 0;
  /** Tamanho da grelha (9 × 9 ou 12 × 12) e da área de desenho. */
  function setN(n) { N = SIZES.includes(n) ? n : 9; LW = N * TW + PADX * 2; LH = TOP + N * TH + DEPTH + PADB; OX = LW / 2; }
  setN(9);

  /* ——— Cores ——— */
  function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function shade(hex, f) {
    const c = rgb(hex).map(v => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f)));
    return '#' + c.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
  }
  function mix(a, b, f) { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * f).toString(16).padStart(2, '0')).join(''); }
  function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

  /* ——— Árvores: forma, cores e quando chegam ———
     ever: perene (não perde as folhas no inverno).
     acc: frutos ou flores por estação. */
  const TREES = {
    Beith: { shape: 'slender', h: 64, r: 14, leaf: '#9fcd5c', aut: '#e8c13a', bark: '#ece6da', ever: false },
    Luis: { shape: 'round', h: 50, r: 16, leaf: '#6fa548', aut: '#d9762f', bark: '#7a6150', ever: false, acc: { summer: '#d8322a', autumn: '#e0402d' } },
    Fearn: { shape: 'slender', h: 72, r: 17, leaf: '#4f8a3e', aut: '#8a7a3a', bark: '#5e4a3c', ever: false },
    Saille: { shape: 'weeping', h: 56, r: 21, leaf: '#a6c76a', aut: '#d4c25a', bark: '#6e5a42', ever: false },
    Nion: { shape: 'round', h: 70, r: 20, leaf: '#5f9a46', aut: '#c9b347', bark: '#857565', ever: false },
    Huath: { shape: 'shrub', h: 40, r: 18, leaf: '#5b8f3e', aut: '#b0562e', bark: '#5a4232', ever: false, acc: { spring: '#fbf7ee', autumn: '#c0262a' } },
    Duir: { shape: 'round', h: 76, r: 26, leaf: '#4c8236', aut: '#b77a2a', bark: '#5d4632', ever: false, acc: { autumn: '#8a6a2a' } },
    Tinne: { shape: 'conifer', h: 58, r: 17, leaf: '#2f6a3a', aut: '#2f6a3a', bark: '#5a4a3a', ever: true, acc: { autumn: '#d42a2a', winter: '#e0302a' } },
    Coll: { shape: 'shrub', h: 46, r: 20, leaf: '#78a84a', aut: '#d5a836', bark: '#7a5a3e', ever: false, acc: { autumn: '#9a6a34' } },
    Quert: { shape: 'round', h: 52, r: 18, leaf: '#6aa24c', aut: '#c99a3a', bark: '#6e5442', ever: false, acc: { spring: '#f6c4d4', autumn: '#d23a2e' } },
    Muin: { shape: 'vine', h: 44, r: 14, leaf: '#6b9a3e', aut: '#b0682e', bark: '#7a5a3e', ever: false, acc: { summer: '#6a3a7a', autumn: '#4e2a62' } },
    Gort: { shape: 'ivy', h: 34, r: 15, leaf: '#2f5e2e', aut: '#2f5e2e', bark: '#7d7a70', ever: true, acc: { autumn: '#1d1d2a', winter: '#1d1d2a' } },
    Ngetal: { shape: 'reed', h: 40, r: 13, leaf: '#8aa850', aut: '#b8a65a', bark: '#6a4a2a', ever: false, water: true },
    Straif: { shape: 'shrub', h: 36, r: 17, leaf: '#3e5e34', aut: '#6a4a3a', bark: '#2e2622', ever: false, acc: { spring: '#ffffff', autumn: '#3a4a7a' } },
    Ruis: { shape: 'shrub', h: 44, r: 19, leaf: '#5f8f45', aut: '#a08a3a', bark: '#6a5a4a', ever: false, acc: { summer: '#f4ecc8', autumn: '#2a1a30' } },
    Ailm: { shape: 'conifer', h: 86, r: 18, leaf: '#2e5e3c', aut: '#2e5e3c', bark: '#7a4a2e', ever: true },
    Onn: { shape: 'low', h: 22, r: 18, leaf: '#4f7a36', aut: '#4f7a36', bark: '#5a4a2a', ever: true, acc: { spring: '#f4c21a', summer: '#f4c21a', autumn: '#e8b818', winter: '#e8b818' } },
    Ur: { shape: 'low', h: 16, r: 17, leaf: '#6a7a4e', aut: '#7a6a4e', bark: '#5a4a3a', ever: true, acc: { summer: '#b45aa8', autumn: '#9a4a90' } },
    Eadha: { shape: 'slender', h: 70, r: 15, leaf: '#9cc45e', aut: '#f0c432', bark: '#c9c6b4', ever: false },
    Ioho: { shape: 'conifer', h: 64, r: 24, leaf: '#203f2a', aut: '#203f2a', bark: '#6a3a26', ever: true, acc: { autumn: '#d23a3a' } }
  };
  // Luas arbóreas (as mesmas datas da Roda das árvores) e festas do Sol
  const MONTH_START = { Beith: [12, 24], Luis: [1, 21], Nion: [2, 18], Fearn: [3, 18], Saille: [4, 15], Huath: [5, 13], Duir: [6, 10], Tinne: [7, 8], Coll: [8, 5], Muin: [9, 2], Gort: [9, 30], Ngetal: [10, 28], Ruis: [11, 25] };
  const FEAST_START = {
    Onn: [3, 20, L('no equinócio da primavera (Alban Eilir)', 'at the spring equinox (Alban Eilir)')],
    Ur: [6, 21, L('no solstício de verão (Alban Hefin)', 'at the summer solstice (Alban Hefin)')],
    Eadha: [9, 22, L('no equinócio do outono (Alban Elfed)', 'at the autumn equinox (Alban Elfed)')],
    Quert: [9, 22, L('no equinócio do outono, com as maçãs de Avalon', 'at the autumn equinox, with the apples of Avalon')],
    Ioho: [10, 31, L('em Samhain, quando o véu fica fino', 'at Samhain, when the veil grows thin')],
    Straif: [10, 31, L('na escuridão de Samhain', 'in the darkness of Samhain')],
    Ailm: [12, 21, L('no solstício de inverno (Alban Arthan)', 'at the winter solstice (Alban Arthan)')]
  };
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const today0 = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  /** Início (24 dez) do ano arbóreo que contém a data d. */
  function cycleStart(d) { const s = new Date(d.getFullYear(), 11, 24); return d >= s ? s : new Date(d.getFullYear() - 1, 11, 24); }
  /** Data em que a árvore chega no ano arbóreo atual. */
  function arrival(name, d = new Date()) {
    const c0 = cycleStart(today0(d)), y = c0.getFullYear();
    if (name === 'Beith') return c0;
    const [m, day] = MONTH_START[name] || FEAST_START[name] || [12, 24];
    return new Date(y + 1, m - 1, day);
  }
  function currentMonthTree(d = new Date()) {
    const t = today0(d);
    let best = 'Beith', bt = 0;
    Object.keys(MONTH_START).forEach(n => { const a = arrival(n, d); if (a <= t && a >= bt) { best = n; bt = a; } });
    return best;
  }
  const arrivalText = name => {
    const a = arrival(name);
    const f = FEAST_START[name];
    const date = `${a.getDate()} ${MESES[a.getMonth()]}`;
    return f ? `${tr('Chega')} ${tr(f[2])} · ${date}` : `${tr('Chega com a sua lua arbórea')} · ${date}`;
  };
  reg('Chega', 'Arrives');
  reg('Chega com a sua lua arbórea', 'Arrives with its tree moon');

  /* ——— Outros elementos ——— */
  const THINGS = {
    menhir: { name: L('Menir', 'Standing stone'), desc: L('Uma pedra de pé, marcada com o Awen. Guarda a memória do lugar.', 'A standing stone, carved with the Awen. It keeps the memory of the place.') },
    circle: { name: L('Círculo de pedras', 'Stone circle'), desc: L('O nemeton: oito pedras à volta de um centro livre, onde pode pôr o fogo ou o altar.', 'The nemeton: eight stones around a free centre, where you can place the fire or the altar.') },
    dolmen: { name: L('Dólmen', 'Dolmen'), desc: L('Duas pedras de pé e uma laje: a porta dos antepassados.', 'Two upright stones and a capstone: the door of the ancestors.') },
    fire: { name: L('Fogueira', 'Fire'), desc: L('O fogo do centro. À noite ilumina o bosque à sua volta.', 'The fire at the centre. At night it lights the grove around it.') },
    shrooms: { name: L('Cogumelos', 'Mushrooms'), desc: L('Um anel de fadas, à sombra das árvores.', 'A fairy ring, in the shade of the trees.') },
    well: { name: L('Poço sagrado', 'Holy well'), desc: L('Um poço de pedra: deixa-se uma moeda ou uma fita e pede-se cura.', 'A stone well: leave a coin or a ribbon and ask for healing.') },
    altar: { name: L('Altar com velas', 'Altar with candles'), desc: L('Uma laje de pedra com velas acesas, para as oferendas.', 'A stone slab with lit candles, for offerings.') },
    bench: { name: L('Banco', 'Bench'), desc: L('Um banco de madeira, para se sentar a escutar o bosque.', 'A wooden bench, to sit and listen to the grove.') },
    cauldron: { name: L('Caldeirão', 'Cauldron'), desc: L('O caldeirão de Cerridwen: inspiração, renascimento e Awen.', 'The cauldron of Cerridwen: inspiration, rebirth and Awen.') },
    clootie: { name: L('Árvore dos desejos', 'Wishing tree'), desc: L('Uma árvore com fitas atadas aos ramos: cada fita é um desejo ou uma cura.', 'A tree with ribbons tied to its branches: each ribbon is a wish or a healing.') },
    avatar: { name: L('O meu avatar', 'My avatar'), desc: '' }
  };

  /* ——— As oito festas da Roda: cada uma deixa uma peça no bosque ——— */
  const FEASTS = [
    { id: 'samhain', m: 10, d: 31, name: L('Samhain', 'Samhain'), item: L('Maçãs e lanterna', 'Apples and lantern'), desc: L('A noite em que o véu fica fino: maçãs para os antepassados e uma lanterna para os guiar.', 'The night the veil grows thin: apples for the ancestors and a lantern to guide them.') },
    { id: 'arthan', m: 12, d: 21, name: L('Alban Arthan', 'Alban Arthan'), item: L('Tronco de Yule', 'Yule log'), desc: L('O tronco com velas da noite mais longa: a luz que volta a nascer.', 'The log with candles of the longest night: the light that is born again.') },
    { id: 'imbolc', m: 2, d: 1, name: L('Imbolc', 'Imbolc'), item: L('Cruz de Brígida', "Brigid's cross"), desc: L('A cruz de junco de Brígida, com uma vela: o primeiro sinal da primavera.', "Brigid's rush cross, with a candle: the first sign of spring.") },
    { id: 'eilir', m: 3, d: 20, name: L('Alban Eilir', 'Alban Eilir'), item: L('Ninho com ovos', 'Nest with eggs'), desc: L('Ovos e flores do equinócio: o equilíbrio e a vida que desperta.', 'Eggs and flowers of the equinox: balance and life awakening.') },
    { id: 'beltane', m: 5, d: 1, name: L('Beltane', 'Beltane'), item: L('Mastro de maio', 'Maypole'), desc: L('O mastro com fitas de Beltane: a dança da fertilidade e do verão.', 'The Beltane maypole with ribbons: the dance of fertility and summer.') },
    { id: 'hefin', m: 6, d: 21, name: L('Alban Hefin', 'Alban Hefin'), item: L('Roda do Sol', 'Sun wheel'), desc: L('Uma roda de flores douradas: o Sol no seu ponto mais alto.', 'A wheel of golden flowers: the Sun at its highest.') },
    { id: 'lughnasadh', m: 8, d: 1, name: L('Lughnasadh', 'Lughnasadh'), item: L('Feixe de trigo', 'Sheaf of wheat'), desc: L('O primeiro feixe da colheita, oferecido a Lugh.', 'The first sheaf of the harvest, offered to Lugh.') },
    { id: 'elfed', m: 9, d: 22, name: L('Alban Elfed', 'Alban Elfed'), item: L('Cesto da colheita', 'Harvest basket'), desc: L('Um cesto de maçãs, abóboras e uvas: agradecer o que a terra deu.', 'A basket of apples, squashes and grapes: giving thanks for what the earth gave.') }
  ];
  FEASTS.forEach(f => { THINGS['f-' + f.id] = { name: f.item, desc: f.desc, feast: f }; });
  /** Data da festa no ano da data d (ou no ano anterior, se ainda não chegou). */
  function feastDate(f, d = new Date()) {
    const t = today0(d); let x = new Date(t.getFullYear(), f.m - 1, f.d);
    if (x > t) x = new Date(t.getFullYear() - 1, f.m - 1, f.d);
    return x;
  }
  const feastToday = (d = new Date()) => FEASTS.find(f => { const t = today0(d); return t.getMonth() === f.m - 1 && t.getDate() === f.d; }) || null;
  const feastUnlocked = id => S.free || (S.feasts || []).includes(id);

  /* ——— Avatares: 45 personagens (15 por grau), bardos (azul), ovates (verde) e druidas (branco), como nos graus da OBOD ——— */
  const GRADES = {
    bard: { name: L('Bardo', 'Bard'), robe: '#2f5fa8', trim: '#d9b44a', desc: L('Guardião da palavra, da música e da memória do povo.', 'Keeper of the word, of music and of the memory of the people.') },
    ovate: { name: L('Ovate', 'Ovate'), robe: '#3f7d3a', trim: '#c9b26a', desc: L('Conhece as ervas, a cura e os sinais do tempo; fala com os antepassados.', 'Knows the herbs, healing and the signs of time; speaks with the ancestors.') },
    druid: { name: L('Druida', 'Druid'), robe: '#ecebe4', trim: '#d9a92a', desc: L('Conselheiro, juiz e guardião do ritual e da sabedoria.', 'Counsellor, judge and keeper of ritual and wisdom.') }
  };
  const AV_NAMES = ['Taliesin', 'Amergin', 'Aine', 'Brigid', 'Cian', 'Deirdre', 'Eithne', 'Fionn', 'Gráinne', 'Niamh', 'Oisín', 'Ciarán', 'Dara', 'Emer', 'Fiachra', 'Bran', 'Cerys',
    'Rhiannon', 'Gwion', 'Morgan', 'Elen', 'Nia', 'Owain', 'Rhys', 'Siân', 'Bláthnaid', 'Caoimhe', 'Clodagh', 'Muirne', 'Orla',
    'Saoirse', 'Aodhán', 'Bréanainn', 'Colm', 'Énna', 'Feargal', 'Lorcan', 'Ruairí', 'Tadhg', 'Conall', 'Seren', 'Iolo', 'Myrddin', 'Cathbad', 'Mug Ruith'];
  const SKIN = ['#f4d6c0', '#e8b896', '#c98e66', '#9a6440', '#6b4128'];
  const HAIR = ['#2a1c14', '#5a3820', '#9a5a2a', '#c8a050', '#b8402a', '#d9d4cc'];
  const STYLES = ['short', 'long', 'braid', 'hood', 'bald', 'curly'];
  const ITEMS = { bard: ['harp', 'harp', 'book', 'horn'], ovate: ['herbs', 'raven', 'lantern', 'cauldron'], druid: ['staff', 'sickle', 'staff', 'mistletoe'] };
  const CROWNS = { bard: 'flowers', ovate: 'ivy', druid: 'oak' };
  const AVATARS = AV_NAMES.map((name, i) => {
    const grade = i < 15 ? 'bard' : i < 30 ? 'ovate' : 'druid', r = rng(i * 97 + 31), k = i % 15;
    const elder = grade === 'druid' ? r() < .6 : r() < .25;
    const style = STYLES[Math.floor(r() * STYLES.length)];
    // Os nomes de lenda têm o seu atributo: Taliesin e Amergin com harpa, Myrddin com cajado, Cathbad com foice
    const item = { Taliesin: 'harp', Amergin: 'harp', Myrddin: 'staff', Cathbad: 'sickle', 'Mug Ruith': 'staff' }[name] || ITEMS[grade][k % 4];
    return {
      i, name, grade, item, style,
      skin: SKIN[Math.floor(r() * SKIN.length)],
      hair: elder ? (r() < .5 ? '#d9d4cc' : '#a8a29a') : HAIR[Math.floor(r() * 5)],
      beard: r() < (elder ? .7 : .3), elder,
      crown: r() < .35 ? CROWNS[grade] : null
    };
  });
  const ITEM_NAMES = { harp: L('harpa', 'harp'), book: L('livro de cantos', 'book of songs'), horn: L('corno de hidromel', 'mead horn'), herbs: L('molho de ervas', 'bundle of herbs'),
    raven: L('corvo', 'raven'), lantern: L('lanterna', 'lantern'), cauldron: L('caldeirão', 'cauldron'), staff: L('cajado', 'staff'), sickle: L('foice de ouro', 'golden sickle'), mistletoe: L('visco', 'mistletoe') };
  const GROUNDS = {
    g: { name: L('Relva', 'Grass'), desc: L('Volta a pôr relva.', 'Puts grass back.') },
    w: { name: L('Água', 'Water'), desc: L('Uma fonte ou um lago: as águas que levam ao Outro Mundo.', 'A spring or a pool: the waters that lead to the Otherworld.') },
    p: { name: L('Caminho', 'Path'), desc: L('Terra batida e pedras soltas, para chegar ao centro.', 'Packed earth and loose stones, to reach the centre.') },
    up: { name: L('Elevar', 'Raise'), desc: L('Sobe o chão um degrau.', 'Raises the ground one step.') },
    down: { name: L('Baixar', 'Lower'), desc: L('Desce o chão um degrau.', 'Lowers the ground one step.') },
    f: { name: L('Flores', 'Flowers'), desc: L('Flores silvestres, conforme a estação.', 'Wild flowers, as the season allows.') },
    m: { name: L('Musgo', 'Moss'), desc: L('Almofadas de musgo, macias e húmidas, onde os pés descansam.', 'Cushions of moss, soft and damp, where feet can rest.') },
    l: { name: L('Folhas secas', 'Dry leaves'), desc: L('Folhada do bosque: o que cai volta à terra.', 'Woodland litter: what falls returns to the earth.') },
    s: { name: L('Pedras com musgo', 'Mossy stones'), desc: L('Pedras velhas cobertas de musgo, como nas margens dos ribeiros.', 'Old stones covered in moss, as on the banks of streams.') }
  };

  /* ——— Estação e luz ——— */
  const SEASONS = { winter: L('Inverno', 'Winter'), spring: L('Primavera', 'Spring'), summer: L('Verão', 'Summer'), autumn: L('Outono', 'Autumn') };
  const SEASON_SPAN = {
    winter: L('de Samhain a Imbolc', 'from Samhain to Imbolc'), spring: L('de Imbolc a Beltane', 'from Imbolc to Beltane'),
    summer: L('de Beltane a Lughnasadh', 'from Beltane to Lughnasadh'), autumn: L('de Lughnasadh a Samhain', 'from Lughnasadh to Samhain')
  };
  /** Estações celtas: começam nas festas do meio (1 nov, 1 fev, 1 mai, 1 ago). */
  function seasonOf(d = new Date()) {
    const m = d.getMonth();
    return m >= 10 || m === 0 ? 'winter' : m <= 3 ? 'spring' : m <= 6 ? 'summer' : 'autumn';
  }
  function sunTimes(d = new Date()) {
    let lat = 39.05, lon = -8;
    try { lat = parseFloat(localStorage.getItem('druid_lat') || '39.05'); lon = parseFloat(localStorage.getItem('druid_lon') || '-8'); } catch { /* nada */ }
    const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
    const dec = 23.44 * Math.sin((360 / 365) * (doy - 81) * Math.PI / 180) * Math.PI / 180;
    const cosH = Math.max(-1, Math.min(1, -Math.tan(lat * Math.PI / 180) * Math.tan(dec)));
    const half = Math.acos(cosH) * 180 / Math.PI / 15;
    const B = (360 / 365) * (doy - 81) * Math.PI / 180;
    const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    const noon = 12 - lon / 15 - d.getTimezoneOffset() / 60 - eot / 60;
    return [noon - half, noon + half];
  }
  const LIGHTS = { day: L('Dia', 'Day'), dawn: L('Alvorada', 'Dawn'), dusk: L('Crepúsculo', 'Dusk'), night: L('Noite', 'Night') };
  function lightOf(d = new Date()) {
    const [rise, set] = sunTimes(d), h = d.getHours() + d.getMinutes() / 60;
    if (h < rise - 0.6 || h > set + 0.6) return 'night';
    if (h < rise + 0.8) return 'dawn';
    if (h > set - 0.8) return 'dusk';
    return 'day';
  }

  /* ——— Estado guardado ——— */
  const defaults = () => ({ n: 9, name: '', g: 'g'.repeat(81), h: '1'.repeat(81), seed: 0, o: [], avatar: 0, avCustom: {}, rot: 0, season: 'auto', light: 'auto', free: false, seen: [], feasts: null });
  const S = defaults();
  let undo = [];
  const validH = h => typeof h === 'string' && h.length === N * N && /^[0-3]+$/.test(h);
  function load() {
    Object.keys(S).forEach(k => delete S[k]);
    Object.assign(S, defaults());
    setN(9);
    try {
      const raw = localStorage.getItem(keyOf(SLOT));
      if (!raw) return false;
      const d = JSON.parse(raw);
      setN(d.n | 0); S.n = N;
      S.g = 'g'.repeat(N * N); S.h = '1'.repeat(N * N);
      if (typeof d.name === 'string') S.name = d.name.slice(0, 40);
      if (Array.isArray(d.feasts)) S.feasts = d.feasts;
      if (typeof d.g === 'string' && d.g.length === N * N) S.g = d.g;
      if (validH(d.h)) { S.h = d.h; S.seed = d.seed | 0; } 
      if (Array.isArray(d.o)) S.o = d.o.filter(o => Array.isArray(o) && o.length === 3 && (TREES[o[0]] || THINGS[o[0]]) && inside(o[1], o[2]));
      ['rot', 'season', 'light', 'free', 'seen', 'avatar', 'avCustom'].forEach(k => { if (d[k] !== undefined) S[k] = d[k]; });
      S.rot = ((S.rot | 0) % 4 + 4) % 4;
      if (!Array.isArray(S.seen)) S.seen = [];
      if (!validH(d.h)) relief((Math.random() * 1e9) | 0); // bosques de antes do relevo
      return true;
    } catch { return false; }
  }
  function save() { S.n = N; try { localStorage.setItem(keyOf(SLOT), JSON.stringify({ v: 2, ...S })); localStorage.setItem('druid_bosque_slot', String(SLOT)); } catch { /* sem armazenamento */ } }
  const slotName = k => {
    if (k === SLOT && S.name) return S.name;
    try { const d = JSON.parse(localStorage.getItem(keyOf(k)) || 'null'); if (d && d.name) return d.name; } catch { /* nada */ }
    return `${tr('Bosque')} ${k}`;
  };
  /** Muda para outro bosque (cria-o vazio, com relevo, se ainda não existir). */
  function switchSlot(k) {
    if (k === SLOT) return;
    save();
    SLOT = k;
    if (!load()) { relief((Math.random() * 1e9) | 0); S.feasts = null; }
    updateSeen(); newcomers = []; feastCheck(true);
    undo = []; selected = null; cursor = null; hover = null;
    save(); syncSettings(); renderItems(); showInfo(null); size(); describe();
  }
  /** Muda o tamanho da grelha, mantendo o que cabe. */
  let shrinkArm = 0;
  function resize(n) {
    if (n === N) return true;
    const lost = S.o.filter(o => cellsOf(o).some(([x, y]) => x >= n || y >= n) || o[1] >= n || o[2] >= n);
    if (n < N && lost.length && Date.now() - shrinkArm > 6000) {
      shrinkArm = Date.now();
      msg(`${tr('Ao encolher, saem')} ${lost.length} ${tr(lost.length === 1 ? 'peça' : 'peças')}. ${tr('Escolha outra vez para confirmar.')}`);
      return false;
    }
    shrinkArm = 0;
    const g = [], h = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const ok = x < N && y < N;
      g.push(ok ? gAt(x, y) : 'g'); h.push(ok ? hAt(x, y) : 1);
    }
    S.o = S.o.filter(o => !lost.includes(o));
    setN(n); S.n = n; S.g = g.join(''); S.h = h.join('');
    undo = []; selected = null; cursor = null; hover = null; showInfo(null);
    save(); size(); describe();
    return true;
  }
  function snapshot() { undo.push(JSON.stringify({ g: S.g, h: S.h, o: S.o })); if (undo.length > 60) undo.shift(); }
  const gAt = (x, y) => S.g[y * N + x];
  function setG(x, y, c) { const i = y * N + x; S.g = S.g.slice(0, i) + c + S.g.slice(i + 1); if (c === 'w') setH(x, y, 0); }
  /* ——— Relevo: 0 depressão, 1 chão, 2 elevação, 3 outeiro ——— */
  const hAt = (x, y) => +S.h[y * N + x];
  function setH(x, y, l) { const i = y * N + x; S.h = S.h.slice(0, i) + Math.max(0, Math.min(3, l)) + S.h.slice(i + 1); }
  /** Relevo aleatório mas fixo: a mesma semente dá sempre o mesmo terreno. */
  function relief(seed) {
    S.seed = seed;
    const r = rng(seed % 2147483646 + 1), C = 4, grid = [];
    for (let i = 0; i < C * C; i++) grid.push(r());
    const at = (i, j) => grid[Math.min(C - 1, j) * C + Math.min(C - 1, i)];
    const sm = t => t * t * (3 - 2 * t);
    let h = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x / (N - 1) * (C - 1), fy = y / (N - 1) * (C - 1), ix = Math.floor(fx), iy = Math.floor(fy), tx = sm(fx - ix), ty = sm(fy - iy);
      const a = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * tx, b = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * tx;
      const v = a + (b - a) * ty + (r() - .5) * .22;
      h += v < .24 ? 0 : v < .62 ? 1 : v < .82 ? 2 : 3;
    }
    S.h = h;
    flatten();
  }
  /** A água fica no fundo; o círculo e o que está no seu centro ficam ao mesmo nível. */
  function flatten() {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (gAt(x, y) === 'w') setH(x, y, 0);
    S.o.filter(o => o[0] === 'circle').forEach(o => { const l = Math.max(1, hAt(o[1], o[2])); [[0, 0], ...RING].forEach(([dx, dy]) => { if (inside(o[1] + dx, o[2] + dy)) setH(o[1] + dx, o[2] + dy, l); }); });
  }

  /* ——— Árvores que já chegaram ——— */
  function arrived(name) { return arrival(name) <= today0(); }
  function unlocked(name) { return S.free || S.seen.includes(name) || arrived(name); }
  let newcomers = [];
  function updateSeen() {
    newcomers = [];
    Object.keys(TREES).forEach(n => { if (arrived(n) && !S.seen.includes(n)) { S.seen.push(n); newcomers.push(n); } });
  }

  /** Uma festa que chegou deixa a sua peça no bosque (uma vez). No primeiro bosque só a mais recente. */
  function feastCheck(quiet) {
    const t = today0(), yearAgo = new Date(t.getFullYear() - 1, t.getMonth(), t.getDate());
    const passed = FEASTS.filter(f => feastDate(f) > yearAgo).sort((a, b) => feastDate(a) - feastDate(b));
    const first = !Array.isArray(S.feasts);
    if (first) S.feasts = [];
    const fresh = passed.filter(f => !S.feasts.includes(f.id));
    const toPlace = first ? fresh.slice(-1) : fresh;
    fresh.forEach(f => S.feasts.push(f.id));
    const placed = [];
    toPlace.forEach(f => {
      const spot = freeSpot([[6, 6], [2, 4], [6, 2], [2, 6], [7, 5], [1, 3]]);
      if (spot) { S.o.push(['f-' + f.id, spot[0], spot[1]]); placed.push(f); }
    });
    if (placed.length && !quiet) msg(`${placed.map(f => tr(f.name)).join(', ')}: ${tr('a festa deixou a sua peça no bosque')} (${placed.map(f => tr(f.item)).join(', ')}).`);
    return placed;
  }
  function freeSpot(pref = []) {
    const all = [...pref];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) all.push([x, y]);
    return all.find(([x, y]) => inside(x, y) && !objAt(x, y) && gAt(x, y) !== 'w') || null;
  }

  /* ——— Ocupação: cada objeto ocupa uma casa; o círculo ocupa as 8 à volta do centro ——— */
  const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  const cellsOf = o => o[0] === 'circle' ? RING.map(([dx, dy]) => [o[1] + dx, o[2] + dy]) : [[o[1], o[2]]];
  const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  function objAt(x, y) { return S.o.find(o => cellsOf(o).some(([a, b]) => a === x && b === y)) || null; }

  /* ——— Primeiro bosque: um círculo com fogo, um caminho, um lago e as árvores que já chegaram ——— */
  function starter() {
    S.o = [['circle', 4, 4], ['fire', 4, 4], ['menhir', 7, 6], ['shrooms', 1, 6], ['avatar', 5, 6]];
    [[4, 6], [4, 7], [4, 8], [3, 8]].forEach(([x, y]) => setG(x, y, 'p'));
    [[6, 1], [7, 1], [6, 2], [7, 2], [8, 2]].forEach(([x, y]) => setG(x, y, 'w'));
    [[1, 4], [2, 7], [6, 7], [0, 2]].forEach(([x, y]) => setG(x, y, 'f'));
    const spots = [[1, 2], [6, 4], [2, 1], [3, 0], [0, 5], [7, 4]];
    const order = Object.keys(MONTH_START).filter(arrived).sort((a, b) => arrival(b) - arrival(a));
    order.slice(0, spots.length).forEach((n, i) => S.o.push([n, spots[i][0], spots[i][1]]));
    if (arrived('Ngetal')) S.o.push(['Ngetal', 8, 1]);
    relief((Math.random() * 1e9) | 0);
  }

  /* ============================================================
     Desenho
     ============================================================ */
  // Rodar a vista: casa guardada (x,y) → casa vista (u,v) e o contrário
  const view = (x, y, r = S.rot) => r === 0 ? [x, y] : r === 1 ? [N - 1 - y, x] : r === 2 ? [N - 1 - x, N - 1 - y] : [y, N - 1 - x];
  const unview = (u, v, r = S.rot) => r === 0 ? [u, v] : r === 1 ? [v, N - 1 - u] : r === 2 ? [N - 1 - u, N - 1 - v] : [N - 1 - v, u];
  const OY = TOP;
  /** Vértice de cima da casa vista (u,v). */
  const iso = (u, v) => [OX + (u - v) * TW / 2, OY + (u + v) * TH / 2];
  const lift = (x, y) => (hAt(x, y) - 1) * LV;
  /** Vértice de cima da casa guardada (x,y), já com o relevo. */
  const top = (x, y) => { const [u, v] = view(x, y), [sx, sy] = iso(u, v); return [sx, sy - lift(x, y)]; };
  const centre = (x, y) => { const [sx, sy] = top(x, y); return [sx, sy + TH / 2]; };

  function diamond(ctx, sx, sy, inset = 0) {
    ctx.beginPath();
    ctx.moveTo(sx, sy + inset); ctx.lineTo(sx + TW / 2 - inset * 2, sy + TH / 2);
    ctx.lineTo(sx, sy + TH - inset); ctx.lineTo(sx - TW / 2 + inset * 2, sy + TH / 2); ctx.closePath();
  }
  const GRASS = { spring: '#7db556', summer: '#8fb04a', autumn: '#a39a4e', winter: '#8fa093' };
  const SOIL = '#6b4a30';
  const MOSS = { spring: '#5f9a3e', summer: '#6a9a34', autumn: '#6f8a3a', winter: '#6f8a72' };

  /* ——— Efeitos vivos: tempo, vento e meteorologia guardada pelo resto do site ——— */
  let liveT = null;
  /** «Bosque animado» é uma escolha deste aparelho (poupa bateria quando desligado). */
  const animPref = () => { try { return localStorage.getItem('druid_bosque_anim') !== '0'; } catch { return true; } };
  const animOn = () => !reduceMotion() && animPref(); // tempo da animação quando a cena está viva (null nos ícones e na imagem guardada)
  function weatherNow() {
    try {
      const c = JSON.parse(localStorage.getItem('druid_weather_cache') || 'null');
      if (!c || !c.data || !c.data.current || Date.now() - c.ts > 3 * 3600e3) return null;
      return { code: +c.data.current.weather_code, wind: +c.data.current.wind_speed_10m || 0 };
    } catch { return null; }
  }
  const FX = { rainbow: null, aurora: null, mist: null };
  function swayAmp() { const w = weatherNow(); return .018 + Math.min(w ? w.wind : 10, 45) / 45 * .05; }
  /** Caminho: uma faixa de terra que se liga às casas de caminho vizinhas, com curva quando vira. */
  function pathTile(ctx, x, y, sx, sy, r) {
    const [u0, v0] = view(x, y), [ix, iy] = iso(u0, v0);
    const cx = sx, cy = sy + TH / 2;
    const ends = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => inside(x + dx, y + dy) && gAt(x + dx, y + dy) === 'p').map(([dx, dy]) => {
      const [u, v] = view(x + dx, y + dy), [jx, jy] = iso(u, v);
      return [cx + (jx - ix) / 2, cy + (jy - iy) / 2];
    });
    ctx.save(); diamond(ctx, sx, sy); ctx.clip();
    const band = (w, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      if (!ends.length) { ctx.fillStyle = col; ctx.ellipse(cx, cy, w * .9, w * .5, 0, 0, Math.PI * 2); ctx.fill(); return; }
      if (ends.length === 2) { ctx.moveTo(ends[0][0], ends[0][1]); ctx.quadraticCurveTo(cx, cy, ends[1][0], ends[1][1]); }
      else ends.forEach(([ex, ey]) => { ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); });
      ctx.stroke();
      if (ends.length !== 2) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx, cy, w * .55, w * .32, 0, 0, Math.PI * 2); ctx.fill(); }
    };
    band(17, '#a88c5e'); band(13, shade('#b89a6a', (r() - .5) * .06));
    for (let i = 0; i < 4; i++) {
      const ox = cx + (r() - .5) * 20, oy = cy + (r() - .5) * 8;
      ctx.fillStyle = r() > .5 ? '#9c8a72' : '#c9b48c';
      ctx.beginPath(); ctx.ellipse(ox, oy, 2.2 + r() * 1.6, 1.2 + r() * .8, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  /** Reflexo, na água, das árvores que estão logo atrás. */
  function reflections(ctx, x, y, sx, sy, env, t) {
    const [u, v] = view(x, y);
    const behind = [[u - 1, v], [u, v - 1], [u - 1, v - 1]].filter(([a, b]) => a >= 0 && b >= 0).map(([a, b]) => unview(a, b));
    const trees = behind.map(([a, b]) => S.o.find(o => o[1] === a && o[2] === b && TREES[o[0]])).filter(Boolean);
    if (!trees.length) return;
    ctx.save(); diamond(ctx, sx, sy, 3); ctx.clip();
    ctx.globalAlpha = .2;
    trees.forEach(o => {
      const [tx] = centre(o[1], o[2]), wob = t == null ? 0 : Math.sin(t / 700 + o[1]) * .05;
      ctx.save(); ctx.translate(tx, sy + TH * .2); ctx.transform(1, 0, wob, -.55, 0, 0);
      const keep = liveT; liveT = null; drawTree(ctx, o[0], 0, 0, env, o[1] * 37 + o[2] * 11 + 5); liveT = keep;
      ctx.restore();
    });
    ctx.restore();
  }
  /** Bordas da ilha: relva a cair, raízes, pedras na terra e torrões por baixo. */
  function islandEdge(ctx, A, B, depth, env, r, dark) {
    const P = (a, d) => [A[0] + (B[0] - A[0]) * a, A[1] + (B[1] - A[1]) * a + d];
    const grass = shade(GRASS[env.season], dark ? -.38 : -.25);
    // torrões a pender por baixo
    ctx.fillStyle = shade(SOIL, dark ? -.42 : -.24);
    for (let i = 0; i < 2; i++) {
      // torrão redondo: meia-lua achatada por baixo da aresta
      const a = .15 + r() * .7, w = .1 + r() * .1, hh = 2.5 + r() * 3.5;
      const [x1, y1] = P(a - w, depth - .5), [x2, y2] = P(a + w, depth - .5), [xm, ym] = P(a, depth + hh);
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(x1 + (xm - x1) * .1, ym + hh * .2, x2 - (x2 - xm) * .1, ym + hh * .2, x2, y2);
      ctx.closePath(); ctx.fill();
    }
    // pedras metidas na terra
    for (let i = 0; i < 2; i++) {
      const [x1, y1] = P(.15 + r() * .7, 6 + r() * (depth - 9));
      ctx.fillStyle = shade('#8d8a82', dark ? -.35 : -.15 + r() * .1);
      ctx.beginPath(); ctx.ellipse(x1, y1, 2.6 + r() * 1.8, 1.8 + r(), 0, 0, Math.PI * 2); ctx.fill();
    }
    // raízes
    ctx.strokeStyle = shade('#6b4a2e', dark ? -.3 : -.05); ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    if (r() < .6) {
      const a = .2 + r() * .6, [x1, y1] = P(a, 2), [x2, y2] = P(a + (r() - .5) * .2, depth * (.55 + r() * .5));
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(x1 + 3, y1 + 5, x2 - 3, y2 - 5, x2, y2); ctx.stroke();
    }
    // relva a cair pela borda
    ctx.fillStyle = grass;
    for (let i = 0; i < 5; i++) {
      const a = r(), w = .03 + r() * .04, hh = 3 + r() * 5;
      const [x1, y1] = P(Math.max(0, a - w), 2), [x2, y2] = P(Math.min(1, a + w), 2), [xm, ym] = P(a, 2 + hh);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(xm, ym); ctx.lineTo(x2, y2); ctx.closePath(); ctx.fill();
    }
  }
  function drawGround(ctx, env, t = null) {
    // Sombra da ilha
    const [bx, by] = iso(N, N);
    ctx.fillStyle = 'rgba(0,0,0,.16)';
    ctx.beginPath(); ctx.ellipse(bx, by + DEPTH + 4, TW * N * .44, 12, 0, 0, Math.PI * 2); ctx.fill();
    const grass = GRASS[env.season];
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
      const [x, y] = unview(u, v), c = gAt(x, y), [sx, sy] = top(x, y), l = hAt(x, y);
      const r = rng(x * 31 + y * 17 + 7);
      // Encostas: os dois lados da frente descem até à casa vizinha (ou até à base da ilha)
      const floor = iso(u, v)[1] + DEPTH;
      const sideTo = (du, dv) => {
        const nu = u + du, nv = v + dv;
        if (nu >= N || nv >= N) return floor;
        const [nx, ny] = unview(nu, nv);
        return sy + (l - hAt(nx, ny)) * LV;
      };
      const dl = sideTo(0, 1) - sy, dr = sideTo(1, 0) - sy;
      const soilTop = c === 'w' ? '#5a4632' : SOIL;
      if (dl > 0) {
        ctx.fillStyle = shade(soilTop, -.1);
        ctx.beginPath(); ctx.moveTo(sx - TW / 2, sy + TH / 2); ctx.lineTo(sx, sy + TH); ctx.lineTo(sx, sy + TH + dl); ctx.lineTo(sx - TW / 2, sy + TH / 2 + dl); ctx.closePath(); ctx.fill();
        if (dl > 6) { ctx.fillStyle = shade(GRASS[env.season], -.25); ctx.beginPath(); ctx.moveTo(sx - TW / 2, sy + TH / 2); ctx.lineTo(sx, sy + TH); ctx.lineTo(sx, sy + TH + 3); ctx.lineTo(sx - TW / 2, sy + TH / 2 + 3); ctx.closePath(); ctx.fill(); }
        if (v === N - 1) islandEdge(ctx, [sx - TW / 2, sy + TH / 2], [sx, sy + TH], dl, env, rng(x * 7 + y * 131 + 3), false);
      }
      if (dr > 0) {
        ctx.fillStyle = shade(soilTop, -.32);
        ctx.beginPath(); ctx.moveTo(sx, sy + TH); ctx.lineTo(sx + TW / 2, sy + TH / 2); ctx.lineTo(sx + TW / 2, sy + TH / 2 + dr); ctx.lineTo(sx, sy + TH + dr); ctx.closePath(); ctx.fill();
        if (dr > 6) { ctx.fillStyle = shade(GRASS[env.season], -.38); ctx.beginPath(); ctx.moveTo(sx, sy + TH); ctx.lineTo(sx + TW / 2, sy + TH / 2); ctx.lineTo(sx + TW / 2, sy + TH / 2 + 3); ctx.lineTo(sx, sy + TH + 3); ctx.closePath(); ctx.fill(); }
        if (u === N - 1) islandEdge(ctx, [sx, sy + TH], [sx + TW / 2, sy + TH / 2], dr, env, rng(x * 13 + y * 71 + 9), true);
      }
      let base = shade(grass, (r() - .5) * .08 + (l - 1) * .05);
      if (c === 'w') base = env.season === 'winter' ? '#7fa6c2' : '#3f7fb4';
      if (c === 'm') base = shade(MOSS[env.season], (r() - .5) * .06 + (l - 1) * .04);
      if (c === 'l') base = shade(env.season === 'winter' ? '#8a8270' : '#8f7a4e', (r() - .5) * .08);
      diamond(ctx, sx, sy); ctx.fillStyle = base; ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.07)'; ctx.lineWidth = 1; ctx.stroke();
      if (c === 'w') {
        // margem, céu refletido, árvores refletidas e ondulação que se mexe
        const ice = env.season === 'winter';
        diamond(ctx, sx, sy, 3);
        const wg = ctx.createLinearGradient(sx, sy, sx, sy + TH);
        const deep = env.light === 'night' ? '#1d3656' : ice ? '#8fb3cc' : '#4a8bc0', light = env.light === 'night' ? '#2c4c72' : ice ? '#b8d3e3' : '#79b0d8';
        wg.addColorStop(0, light); wg.addColorStop(1, deep);
        ctx.fillStyle = wg; ctx.fill();
        reflections(ctx, x, y, sx, sy, env, t);
        ctx.save(); diamond(ctx, sx, sy, 3); ctx.clip();
        ctx.lineWidth = 1.1;
        for (let i = 0; i < 3; i++) {
          const ph = t == null ? 0 : t / 1400 + i * 2.1 + x * .7 + y * 1.3;
          const ox = sx + (r() - .5) * 26 + Math.sin(ph) * 4, oy = sy + TH / 2 + (r() - .5) * 10;
          const a = t == null ? .45 : .25 + .3 * (.5 + .5 * Math.sin(ph * 1.3));
          ctx.strokeStyle = `rgba(255,255,255,${a})`;
          ctx.beginPath(); ctx.moveTo(ox - 6, oy); ctx.quadraticCurveTo(ox, oy - 2, ox + 6, oy); ctx.stroke();
        }
        // brilho que desliza na água
        if (t != null && env.light !== 'night') {
          const k = (t / 5200 + x * .17 + y * .11) % 1;
          ctx.fillStyle = `rgba(255,255,255,${.22 * Math.sin(k * Math.PI)})`;
          ctx.beginPath(); ctx.ellipse(sx - 14 + k * 28, sy + TH * .35 + k * 6, 5, 1.2, -.45, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else if (c === 'p') {
        pathTile(ctx, x, y, sx, sy, r);
      } else if (c === 'm') {
        for (let i = 0; i < 7; i++) {
          const a = r(), b = r(), ox = sx + (a - b) * TW / 2 * .75, oy = sy + (a + b) * TH / 2 * .75 + TH * .12, rr = 2.6 + r() * 2.6;
          blob(ctx, ox + .8, oy + 1, rr, shade(MOSS[env.season], -.22));
          blob(ctx, ox, oy, rr, shade(MOSS[env.season], .06 + r() * .08));
          blob(ctx, ox - rr * .3, oy - rr * .35, rr * .4, shade(MOSS[env.season], .22));
        }
      } else if (c === 'l') {
        const cols = env.season === 'winter' ? ['#a39b86', '#8c7f66', '#b5ad98'] : ['#c46a2c', '#d99a3a', '#9a5a2a', '#b84a2a', '#e0b14a'];
        for (let i = 0; i < 14; i++) {
          const a = r(), b = r(), ox = sx + (a - b) * TW / 2 * .85, oy = sy + (a + b) * TH / 2 * .85 + TH * .07;
          ctx.fillStyle = cols[i % cols.length];
          ctx.beginPath(); ctx.ellipse(ox, oy, 2.6, 1.3, r() * Math.PI, 0, Math.PI * 2); ctx.fill();
        }
      } else if (c === 's') {
        for (let i = 0; i < 4; i++) {
          const a = .2 + r() * .6, b = .2 + r() * .6, ox = sx + (a - b) * TW / 2 * .8, oy = sy + (a + b) * TH / 2 * .8 + TH * .1, w = 4 + r() * 4;
          ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(ox + 1, oy + 1.5, w, w * .5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = shade('#8d8a82', (r() - .5) * .15); ctx.beginPath(); ctx.ellipse(ox, oy, w, w * .55, 0, Math.PI, 0); ctx.ellipse(ox, oy, w, w * .3, 0, 0, Math.PI); ctx.fill();
          ctx.fillStyle = MOSS[env.season]; ctx.beginPath(); ctx.ellipse(ox - w * .15, oy - w * .38, w * .6, w * .22, 0, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        // tufos de relva e flores
        const flowers = c === 'f';
        const n = flowers ? 9 : 3;
        for (let i = 0; i < n; i++) {
          const a = r(), b = r();
          const ox = sx + (a - b) * TW / 2 * .8, oy = sy + (a + b) * TH / 2 * .8 + TH * .1;
          if (flowers) {
            const cols = { spring: ['#fff6d8', '#f3c3d8', '#f6d65a'], summer: ['#e5484d', '#f6d65a', '#b38ce0'], autumn: ['#e08a3a', '#c75a8a'], winter: ['#ffffff'] }[env.season];
            ctx.fillStyle = cols[i % cols.length];
            ctx.beginPath(); ctx.arc(ox, oy, 1.9, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.strokeStyle = shade(grass, env.season === 'winter' ? .25 : -.2); ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(ox - 2, oy); ctx.lineTo(ox - 3, oy - 3); ctx.moveTo(ox, oy); ctx.lineTo(ox, oy - 4); ctx.moveTo(ox + 2, oy); ctx.lineTo(ox + 3, oy - 3); ctx.stroke();
          }
        }
        if (env.season === 'winter' && !flowers) {
          ctx.fillStyle = 'rgba(255,255,255,.55)';
          for (let i = 0; i < 4; i++) { const a = r(), b = r(); ctx.beginPath(); ctx.arc(sx + (a - b) * TW * .4, sy + (a + b) * TH * .4 + 3, 1.2, 0, Math.PI * 2); ctx.fill(); }
        }
      }
    }
  }

  /* ——— Peças de desenho ——— */
  function blob(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function cluster(ctx, cx, cy, rx, ry, col, seed, n = 7) {
    const r = rng(seed), pts = [];
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * .55;
      pts.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, Math.min(rx, ry) * (.5 + r() * .25)]);
    }
    pts.sort((a, b) => a[1] - b[1]);
    pts.forEach(([x, y, br]) => blob(ctx, x + 1.5, y + 2.5, br, shade(col, -.3)));
    pts.forEach(([x, y, br]) => blob(ctx, x, y, br, col));
    pts.forEach(([x, y, br]) => { if (y < cy + ry * .15) blob(ctx, x - br * .25, y - br * .3, br * .5, shade(col, .16)); });
    return pts;
  }
  function trunk(ctx, x, y, h, w, col) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x - w / 2 - 1, y); ctx.lineTo(x - w / 2 + .6, y - h); ctx.lineTo(x + w / 2 - .6, y - h); ctx.lineTo(x + w / 2 + 1, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(x + w * .1, y - h, w * .4, h);
  }
  function branches(ctx, x, y, len, ang, depth, col, w) {
    if (depth === 0) return;
    const x2 = x + Math.sin(ang) * len, y2 = y - Math.cos(ang) * len;
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
    branches(ctx, x2, y2, len * .7, ang - .5, depth - 1, col, w * .65);
    branches(ctx, x2, y2, len * .7, ang + .45, depth - 1, col, w * .65);
  }
  function dots(ctx, pts, col, seed, n = 6) {
    if (!col || !pts.length) return;
    const r = rng(seed + 99);
    for (let i = 0; i < n; i++) {
      const [x, y, br] = pts[Math.floor(r() * pts.length)];
      blob(ctx, x + (r() - .5) * br * 1.2, y + (r() - .5) * br * 1.1, 1.9, col);
    }
  }

  function drawTree(ctx, name, x, y, env, seed) {
    const T = TREES[name], s = env.season;
    const bare = !T.ever && s === 'winter';
    const leaf = T.ever ? (s === 'winter' ? shade(T.leaf, -.08) : T.leaf) : s === 'autumn' ? T.aut : s === 'spring' ? shade(T.leaf, .14) : T.leaf;
    const acc = T.acc ? T.acc[s] : null;
    const { h, r } = T;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(x + 3, y + 1, r * .95, r * .42, 0, 0, Math.PI * 2); ctx.fill();
    if (liveT != null) {
      // Vento: a copa baloiça devagar, cada árvore ao seu ritmo (o junco mais)
      const amp = swayAmp() * (T.water ? 2.2 : bare ? .6 : 1);
      const k = (Math.sin(liveT / (1500 + seed % 7 * 130) + seed * 1.7) * .75 + Math.sin(liveT / 610 + seed) * .25) * amp;
      ctx.translate(x, y); ctx.transform(1, 0, k, 1, 0, 0); ctx.translate(-x, -y);
    }
    let pts = [];
    switch (T.shape) {
      case 'round':
      case 'slender':
      case 'weeping': {
        const slender = T.shape === 'slender';
        const th = slender ? h * .72 : h * .5;
        trunk(ctx, x, y, th, slender ? 3.6 : 5, T.bark);
        if (name === 'Beith') { ctx.fillStyle = '#3a3330'; for (let i = 1; i < 5; i++) ctx.fillRect(x - 1.5, y - th * i / 5, 3, 1.2); }
        const cy = y - h * (slender ? .7 : .66);
        if (bare) branches(ctx, x, y - th * .8, h * .22, 0, 3, shade(T.bark, -.15), 2.4);
        else {
          pts = cluster(ctx, x, cy, slender ? r * .8 : r, slender ? r * 1.55 : r * .95, leaf, seed, slender ? 8 : 9);
          if (T.shape === 'weeping') {
            ctx.strokeStyle = shade(leaf, -.08); ctx.lineWidth = 1.4;
            const rr = rng(seed + 5);
            for (let i = 0; i < 12; i++) {
              const ax = x + (rr() - .5) * r * 1.9, ay = cy - r * .1 + rr() * r * .3;
              ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(ax + (ax - x) * .15, ay + r * .6, ax + (ax - x) * .1, ay + r * 1.05); ctx.stroke();
            }
          }
          if (name === 'Eadha' || name === 'Beith') dots(ctx, pts, shade(leaf, .35), seed, 8);
        }
        break;
      }
      case 'conifer': {
        trunk(ctx, x, y, h * .22, 5, T.bark);
        const tiers = name === 'Tinne' ? 3 : 4;
        for (let i = 0; i < tiers; i++) {
          const f = i / tiers, w = r * (1.05 - f * .55), by = y - h * (.15 + f * .62), ty = by - h * .42;
          ctx.fillStyle = shade(leaf, -.18 + f * .1);
          ctx.beginPath(); ctx.moveTo(x - w, by); ctx.lineTo(x, ty); ctx.lineTo(x + w, by); ctx.quadraticCurveTo(x, by + 6, x - w, by); ctx.fill();
          ctx.fillStyle = shade(leaf, .1 + f * .1);
          ctx.beginPath(); ctx.moveTo(x - w * .9, by - 1); ctx.lineTo(x, ty); ctx.lineTo(x - w * .05, by + 3); ctx.fill();
          pts.push([x - w * .4, by - 5, 4], [x + w * .4, by - 4, 4]);
        }
        if (s === 'winter') { ctx.fillStyle = 'rgba(255,255,255,.7)'; pts.forEach(([px, py]) => { ctx.beginPath(); ctx.ellipse(px, py - 2, 3, 1.2, 0, 0, Math.PI * 2); ctx.fill(); }); }
        break;
      }
      case 'shrub': {
        const rr = rng(seed + 3);
        for (let i = 0; i < 3; i++) trunk(ctx, x + (i - 1) * 4, y, h * .35, 2.4, T.bark);
        if (bare) { branches(ctx, x - 3, y - h * .25, h * .3, -.4, 3, shade(T.bark, -.1), 1.8); branches(ctx, x + 3, y - h * .25, h * .3, .4, 3, shade(T.bark, -.1), 1.8); void rr; }
        else pts = cluster(ctx, x, y - h * .58, r, r * .82, leaf, seed, 10);
        break;
      }
      case 'low': {
        pts = cluster(ctx, x, y - h * .55, r, h * .7, leaf, seed, 9);
        if (s === 'winter') { ctx.fillStyle = 'rgba(255,255,255,.55)'; pts.forEach(([px, py, br]) => { ctx.beginPath(); ctx.ellipse(px, py - br * .6, br * .5, 1.2, 0, 0, Math.PI * 2); ctx.fill(); }); }
        break;
      }
      case 'vine': {
        ctx.fillStyle = shade(T.bark, -.1); ctx.fillRect(x - 13, y - h, 3, h); ctx.fillRect(x + 10, y - h + 4, 3, h - 4);
        ctx.fillStyle = T.bark; ctx.fillRect(x - 15, y - h - 2, 30, 3);
        if (bare) branches(ctx, x, y, h * .45, .15, 3, '#5a3e28', 2);
        else pts = cluster(ctx, x, y - h * .82, r * 1.2, r * .55, leaf, seed, 8);
        break;
      }
      case 'ivy': {
        ctx.fillStyle = T.bark;
        ctx.beginPath(); ctx.ellipse(x, y - h * .4, r * .9, h * .5, 0, 0, Math.PI * 2); ctx.fill();
        pts = cluster(ctx, x - 2, y - h * .45, r * .95, h * .5, leaf, seed, 11);
        break;
      }
      case 'reed': {
        const rr = rng(seed + 11);
        for (let i = 0; i < 14; i++) {
          const ox = x + (rr() - .5) * r * 1.8, hh = h * (.6 + rr() * .4), bend = (rr() - .5) * 6;
          ctx.strokeStyle = bare ? '#b8a46a' : shade(leaf, (rr() - .5) * .2); ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(ox, y + (rr() - .5) * 4); ctx.quadraticCurveTo(ox, y - hh * .6, ox + bend, y - hh); ctx.stroke();
          if (i % 3 === 0) { ctx.fillStyle = '#6a4224'; ctx.beginPath(); ctx.ellipse(ox + bend, y - hh + 3, 1.8, 4.5, 0, 0, Math.PI * 2); ctx.fill(); }
        }
        break;
      }
    }
    if (!bare || T.ever) dots(ctx, pts, acc, seed, T.shape === 'low' ? 12 : 8);
    else if (acc && s === 'winter') dots(ctx, [[x, y - h * .6, r * .6]], acc, seed, 4);
    if (bare && T.shape !== 'reed') {
      // neve leve nos ramos
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.beginPath(); ctx.ellipse(x, y - h * .62, r * .5, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    return [x - r - 6, y - h - r * .6 - 6, x + r + 6, y + 6];
  }

  function stone(ctx, x, y, w, h, seed, rune) {
    const r = rng(seed);
    const lean = (r() - .5) * 3;
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(x + 2, y + 1, w * .9, w * .38, 0, 0, Math.PI * 2); ctx.fill();
    const body = '#4d5157';
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2 + 1 + lean, y - h * .8);
    ctx.quadraticCurveTo(x + lean, y - h - 3, x + w / 2 - 1 + lean, y - h * .78);
    ctx.lineTo(x + w / 2, y); ctx.quadraticCurveTo(x, y + 3, x - w / 2, y); ctx.fill();
    ctx.fillStyle = shade(body, -.28);
    ctx.beginPath(); ctx.moveTo(x + w * .08, y + 1.5); ctx.lineTo(x + w * .08 + lean, y - h * .92); ctx.quadraticCurveTo(x + w * .4 + lean, y - h * .88, x + w / 2 - 1 + lean, y - h * .78); ctx.lineTo(x + w / 2, y); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.09)';
    ctx.fillRect(x - w / 2 + 2 + lean * .5, y - h * .75, 2, h * .55);
    if (rune) {
      // Awen /|\ gravado a dourado
      ctx.strokeStyle = '#e6b84a'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      const cx = x - w * .18 + lean * .6, top = y - h * .7, bot = y - h * .28;
      ctx.beginPath();
      ctx.moveTo(cx - 4, bot); ctx.lineTo(cx - 1.5, top);
      ctx.moveTo(cx, bot); ctx.lineTo(cx, top - 1);
      ctx.moveTo(cx + 4, bot); ctx.lineTo(cx + 1.5, top);
      ctx.stroke();
      [cx - 2, cx, cx + 2].forEach(px => blob(ctx, px, top - 4, .9, '#e6b84a'));
    }
    return [x - w / 2 - 3, y - h - 6, x + w / 2 + 3, y + 4];
  }

  function candle(ctx, x, y, h, t, k, col = '#f2ead6') {
    ctx.fillStyle = col; ctx.fillRect(x - 1.6, y - h, 3.2, h);
    const f = 1 + Math.sin(t / 120 + k * 2) * .15;
    ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.ellipse(x, y - h - 3 * f, 1.6, 3 * f, 0, 0, Math.PI * 2); ctx.fill();
    blob(ctx, x, y - h - 2.2, .9, '#fff3c4');
  }
  function drawThing(ctx, kind, x, y, env, seed, t) {
    switch (kind) {
      case 'menhir': return stone(ctx, x, y, 15, 44, seed, true);
      case 'dolmen': {
        stone(ctx, x - 12, y - 2, 9, 22, seed);
        stone(ctx, x + 12, y + 2, 9, 22, seed + 1);
        ctx.fillStyle = '#5a5e64';
        ctx.beginPath(); ctx.moveTo(x - 22, y - 22); ctx.lineTo(x + 2, y - 30); ctx.lineTo(x + 24, y - 20); ctx.lineTo(x, y - 13); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#3e4146';
        ctx.beginPath(); ctx.moveTo(x - 22, y - 22); ctx.lineTo(x, y - 13); ctx.lineTo(x + 24, y - 20); ctx.lineTo(x + 24, y - 16); ctx.lineTo(x, y - 9); ctx.lineTo(x - 22, y - 18); ctx.closePath(); ctx.fill();
        return [x - 26, y - 36, x + 26, y + 6];
      }
      case 'circlestone': return stone(ctx, x, y, 11, 24, seed);
      case 'avatar': return drawPerson(ctx, x, y, avatarOf(), 1);
      case 'well': {
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 1, 17, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5d6168'; ctx.beginPath(); ctx.ellipse(x, y - 2, 15, 7.5, 0, 0, Math.PI); ctx.lineTo(x - 15, y - 12); ctx.ellipse(x, y - 12, 15, 7.5, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * 6, y - 11 + Math.abs(i) * -.5 + 7); ctx.lineTo(x + i * 6, y - 3 + 7 - Math.abs(i)); ctx.stroke(); }
        ctx.fillStyle = '#7a7e85'; ctx.beginPath(); ctx.ellipse(x, y - 12, 15, 7.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2f6d9e'; ctx.beginPath(); ctx.ellipse(x, y - 12, 10.5, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(x - 3, y - 13, 4, 1.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 12, y - 12); ctx.lineTo(x - 12, y - 34); ctx.lineTo(x + 12, y - 34); ctx.lineTo(x + 12, y - 12); ctx.stroke();
        ['#c8302a', '#f6d65a', '#4f7fc4'].forEach((c, i) => { ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 6 + i * 6, y - 34); ctx.lineTo(x - 7 + i * 6, y - 26); ctx.stroke(); });
        return [x - 18, y - 38, x + 18, y + 6];
      }
      case 'altar': {
        ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 1, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
        stone(ctx, x - 10, y - 1, 8, 12, seed); stone(ctx, x + 10, y + 1, 8, 12, seed + 1);
        ctx.fillStyle = '#6a6e75'; ctx.beginPath(); ctx.moveTo(x - 20, y - 12); ctx.lineTo(x, y - 20); ctx.lineTo(x + 20, y - 12); ctx.lineTo(x, y - 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#4a4e54'; ctx.beginPath(); ctx.moveTo(x - 20, y - 12); ctx.lineTo(x, y - 4); ctx.lineTo(x + 20, y - 12); ctx.lineTo(x + 20, y - 9); ctx.lineTo(x, y - 1); ctx.lineTo(x - 20, y - 9); ctx.closePath(); ctx.fill();
        [[-8, -13], [0, -16], [8, -12]].forEach(([dx, dy], i) => candle(ctx, x + dx, y + dy, 7 + i, t, i));
        return [x - 22, y - 34, x + 22, y + 6];
      }
      case 'bench': {
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 1, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5a3e26'; ctx.fillRect(x - 12, y - 8, 3, 9); ctx.fillRect(x + 9, y - 6, 3, 8);
        ctx.fillStyle = '#8a6440'; ctx.beginPath(); ctx.moveTo(x - 16, y - 9); ctx.lineTo(x + 2, y - 17); ctx.lineTo(x + 16, y - 10); ctx.lineTo(x - 2, y - 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6a4a2e'; ctx.beginPath(); ctx.moveTo(x - 16, y - 9); ctx.lineTo(x - 2, y - 2); ctx.lineTo(x + 16, y - 10); ctx.lineTo(x + 16, y - 8); ctx.lineTo(x - 2, y); ctx.lineTo(x - 16, y - 7); ctx.closePath(); ctx.fill();
        return [x - 18, y - 20, x + 18, y + 5];
      }
      case 'cauldron': {
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 1, 13, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3a3a3e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x - 10, y + 3); ctx.moveTo(x + 8, y); ctx.lineTo(x + 10, y + 3); ctx.stroke();
        ctx.fillStyle = '#2a2a2e'; ctx.beginPath(); ctx.ellipse(x, y - 9, 13, 11, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(x - 5, y - 11, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4a4a50'; ctx.beginPath(); ctx.ellipse(x, y - 17, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6a9a5a'; ctx.beginPath(); ctx.ellipse(x, y - 17, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 3; i++) { const k = ((t / 900 + i / 3) % 1); ctx.fillStyle = `rgba(230,240,230,${.45 * (1 - k)})`; ctx.beginPath(); ctx.arc(x - 3 + i * 3 + Math.sin(t / 400 + i) * 2, y - 20 - k * 18, 2.5 + k * 3, 0, Math.PI * 2); ctx.fill(); }
        return [x - 15, y - 34, x + 15, y + 6];
      }
      case 'clootie': {
        drawTree(ctx, 'Huath', x, y, { season: env.season === 'winter' ? 'autumn' : env.season }, seed);
        const r = rng(seed + 7), cols = ['#c8302a', '#f6d65a', '#4f7fc4', '#ffffff', '#b45aa8', '#e08a3a'];
        for (let i = 0; i < 9; i++) {
          const rx = x + (r() - .5) * 30, ry = y - 20 - r() * 18;
          ctx.strokeStyle = cols[i % cols.length]; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo(rx + 2, ry + 5, rx + Math.sin(t / 500 + i) * 1.5, ry + 9); ctx.stroke();
        }
        return [x - 24, y - 56, x + 24, y + 6];
      }
      case 'f-samhain': {
        [[-9, 2], [-4, 5], [-11, 6]].forEach(([dx, dy]) => { blob(ctx, x + dx, y + dy - 3, 3.4, '#b8302a'); blob(ctx, x + dx - 1, y + dy - 4, 1, 'rgba(255,255,255,.4)'); });
        ctx.fillStyle = '#d98a2a'; ctx.beginPath(); ctx.ellipse(x + 6, y - 6, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5a7a2a'; ctx.fillRect(x + 5, y - 15, 2, 4);
        ctx.fillStyle = '#ffd46a'; [[3, -8], [9, -8]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.moveTo(x + dx - 1.5, y + dy + 1); ctx.lineTo(x + dx, y + dy - 1.5); ctx.lineTo(x + dx + 1.5, y + dy + 1); ctx.fill(); });
        ctx.fillRect(x + 3.5, y - 4, 5, 1.6);
        if (env.light !== 'day') { const g = ctx.createRadialGradient(x + 6, y - 6, 2, x + 6, y - 6, 26); g.addColorStop(0, 'rgba(255,180,80,.45)'); g.addColorStop(1, 'rgba(255,180,80,0)'); ctx.fillStyle = g; ctx.fillRect(x - 20, y - 32, 52, 52); }
        return [x - 16, y - 18, x + 16, y + 6];
      }
      case 'f-arthan': {
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 2, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6a4a30'; ctx.beginPath(); ctx.ellipse(x, y - 4, 16, 5.5, -.35, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c9a06a'; ctx.beginPath(); ctx.ellipse(x + 14, y - 9, 3, 5, -.35, 0, Math.PI * 2); ctx.fill();
        blob(ctx, x - 6, y - 9, 3, '#2f6a3a'); blob(ctx, x - 2, y - 10, 2.6, '#3f7a3a'); blob(ctx, x - 4, y - 11, 1.2, '#d42a2a');
        [[-9, -6], [2, -10], [9, -12]].forEach(([dx, dy], i) => candle(ctx, x + dx, y + dy, 6, t, i, '#c8302a'));
        return [x - 18, y - 24, x + 20, y + 6];
      }
      case 'f-imbolc': {
        ctx.strokeStyle = '#c9b06a'; ctx.lineWidth = 2.6; ctx.lineCap = 'butt';
        const cx = x - 4, cy = y - 16;
        ctx.beginPath(); ctx.moveTo(cx - 9, cy - 1); ctx.lineTo(cx + 9, cy + 1); ctx.moveTo(cx - 1, cy - 10); ctx.lineTo(cx + 1, cy + 10); ctx.stroke();
        ctx.fillStyle = '#a88a4a'; ctx.fillRect(cx - 2.5, cy - 2.5, 5, 5);
        ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, y + 2); ctx.stroke();
        candle(ctx, x + 8, y - 1, 9, t, 1);
        return [x - 16, y - 30, x + 14, y + 6];
      }
      case 'f-eilir': {
        ctx.fillStyle = '#8a6a3a'; ctx.beginPath(); ctx.ellipse(x, y - 4, 12, 5.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(x, y - 4, 12 - i, 5.5 - i * .4, (i - 2) * .1, 0, Math.PI * 2); ctx.stroke(); }
        [['#f4ecd8', -4], ['#b8d4e8', 1], ['#f2d6a8', 5]].forEach(([c, dx]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x + dx, y - 8, 3, 4, 0, 0, Math.PI * 2); ctx.fill(); });
        ['#f6d65a', '#f3c3d8', '#ffffff', '#b38ce0'].forEach((c, i) => blob(ctx, x - 12 + i * 8, y + 1 + (i % 2) * 2, 2, c));
        return [x - 14, y - 14, x + 14, y + 6];
      }
      case 'f-beltane': {
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 1, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x - 1.5, y - 58, 3, 58);
        blob(ctx, x, y - 60, 4.5, '#4c8236'); ['#f6d65a', '#f3c3d8', '#ffffff'].forEach((c, i) => blob(ctx, x - 3 + i * 3, y - 62 + (i % 2), 1.4, c));
        ['#c8302a', '#f6d65a', '#4f7fc4', '#ffffff', '#3f7d3a', '#b45aa8'].forEach((c, i) => {
          const a = i / 6 * Math.PI * 2 + t / 3000, ex = x + Math.cos(a) * 15, ey = y + Math.sin(a) * 6;
          ctx.strokeStyle = c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y - 56); ctx.quadraticCurveTo((x + ex) / 2, (y - 56 + ey) / 2 + 4, ex, ey - 2); ctx.stroke();
        });
        return [x - 16, y - 66, x + 16, y + 6];
      }
      case 'f-hefin': {
        ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 14); ctx.stroke();
        const cy = y - 26;
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; blob(ctx, x + Math.cos(a) * 11, cy + Math.sin(a) * 11, 2.6, i % 2 ? '#f4c21a' : '#f6d65a'); }
        ctx.strokeStyle = '#d9a92a'; ctx.lineWidth = 1.4; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + Math.cos(a) * 9, cy + Math.sin(a) * 9); ctx.stroke(); }
        blob(ctx, x, cy, 3, '#e8b818');
        return [x - 15, y - 42, x + 15, y + 4];
      }
      case 'f-lughnasadh': {
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 1, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
        for (let i = -5; i <= 5; i++) {
          ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x + i * .6, y); ctx.lineTo(x + i * 2.2, y - 26); ctx.stroke();
          ctx.fillStyle = '#e6c46a'; ctx.beginPath(); ctx.ellipse(x + i * 2.4, y - 29, 1.6, 4, i * .08, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#a0402a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, y - 12); ctx.lineTo(x + 4, y - 12); ctx.stroke();
        return [x - 14, y - 36, x + 14, y + 5];
      }
      case 'f-elfed': {
        ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x + 1, y + 1, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
        blob(ctx, x - 4, y - 12, 4, '#d23a2e'); blob(ctx, x + 4, y - 13, 4, '#8ab83a'); blob(ctx, x, y - 15, 3.6, '#e08a2a');
        [[-1, -16], [1, -17], [0, -18.5]].forEach(([dx, dy]) => blob(ctx, x + 7 + dx, y + dy, 1.6, '#5a2a6a'));
        ctx.fillStyle = '#a07a40'; ctx.beginPath(); ctx.moveTo(x - 12, y - 10); ctx.lineTo(x + 12, y - 10); ctx.lineTo(x + 9, y); ctx.lineTo(x - 9, y); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#7a5a2a'; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 11 + i, y - 7 + i * 3); ctx.lineTo(x + 11 - i, y - 7 + i * 3); ctx.stroke(); }
        ctx.strokeStyle = '#8a6a30'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(x, y - 10, 10, 9, 0, Math.PI, 0); ctx.stroke();
        return [x - 14, y - 22, x + 14, y + 6];
      }
      case 'shrooms': {
        const r = rng(seed);
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * Math.PI * 2 + r(), ox = x + Math.cos(a) * 10, oy = y + Math.sin(a) * 5, s = 3 + r() * 2;
          ctx.fillStyle = '#efe6d2'; ctx.fillRect(ox - 1, oy - s * 1.4, 2, s * 1.4);
          ctx.fillStyle = '#c8302a'; ctx.beginPath(); ctx.ellipse(ox, oy - s * 1.4, s, s * .7, 0, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#fff'; blob(ctx, ox - s * .3, oy - s * 1.7, .8, '#fff'); blob(ctx, ox + s * .35, oy - s * 1.6, .7, '#fff');
        }
        return [x - 16, y - 14, x + 16, y + 8];
      }
      case 'fire': {
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; blob(ctx, x + Math.cos(a) * 12, y + Math.sin(a) * 5.5, 2.6, i % 2 ? '#6b6e73' : '#83868b'); }
        ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 8, y + 2); ctx.lineTo(x + 7, y - 3); ctx.moveTo(x - 7, y - 3); ctx.lineTo(x + 8, y + 2); ctx.stroke();
        flames(ctx, x, y, t);
        return [x - 16, y - 30, x + 16, y + 8];
      }
    }
    return [x - 10, y - 10, x + 10, y + 10];
  }
  function flames(ctx, x, y, t) {
    const f = k => 1 + Math.sin(t / 140 + k) * .12 + Math.sin(t / 67 + k * 2) * .06;
    const tongue = (w, h, col, dx) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x - w + dx, y - 2);
      ctx.quadraticCurveTo(x - w * .9 + dx, y - h * .55, x + dx + Math.sin(t / 110) * 1.5, y - h);
      ctx.quadraticCurveTo(x + w * .9 + dx, y - h * .55, x + w + dx, y - 2); ctx.closePath(); ctx.fill();
    };
    tongue(8, 24 * f(0), '#e2561e', 0);
    tongue(4.5, 16 * f(1), '#f39a1e', -3);
    tongue(4.5, 15 * f(2), '#f39a1e', 3.5);
    tongue(3, 9 * f(3), '#ffe38a', 0);
  }

  /* ——— Personagem (avatar) ——— */
  function drawPerson(ctx, x, y, a, k = 1) {
    const G = GRADES[a.grade], robe = G.robe, dark = shade(robe, -.28);
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(1, 0, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    // cajado atrás do corpo
    if (a.item === 'staff') { ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(12, 1); ctx.lineTo(10, -50); ctx.stroke(); blob(ctx, 10, -51, 2.6, '#8a6a3a'); }
    // capuz atrás da cabeça / cabelo comprido
    if (a.style === 'hood') { ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(0, -36, 8, 9, 0, 0, Math.PI * 2); ctx.fill(); }
    if (a.style === 'long' || a.style === 'braid') { ctx.fillStyle = a.hair; ctx.beginPath(); ctx.ellipse(0, -31, 7.2, 10, 0, 0, Math.PI * 2); ctx.fill(); }
    // manto
    ctx.fillStyle = robe;
    ctx.beginPath(); ctx.moveTo(-6.5, -30); ctx.quadraticCurveTo(-9, -14, -11, -1); ctx.quadraticCurveTo(0, 2.5, 11, -1); ctx.quadraticCurveTo(9, -14, 6.5, -30); ctx.quadraticCurveTo(0, -33, -6.5, -30); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.moveTo(1.5, -31); ctx.quadraticCurveTo(7, -15, 11, -1); ctx.quadraticCurveTo(6, 1.5, 2, 1.8); ctx.quadraticCurveTo(3, -14, 1.5, -31); ctx.fill();
    if (a.grade === 'druid') { ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-3, -26); ctx.lineTo(-5, -2); ctx.stroke(); }
    // cinto e orla
    ctx.strokeStyle = G.trim; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-8, -16); ctx.quadraticCurveTo(0, -14, 8, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10.6, -1.6); ctx.quadraticCurveTo(0, 1.8, 10.6, -1.6); ctx.stroke();
    // braços
    ctx.fillStyle = shade(robe, -.1);
    ctx.beginPath(); ctx.ellipse(-7.5, -20, 2.8, 7, .25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7.5, -20, 2.8, 7, -.35, 0, Math.PI * 2); ctx.fill();
    blob(ctx, -8.8, -13.5, 2, a.skin); blob(ctx, 9.6, -14, 2, a.skin);
    // cabeça
    blob(ctx, 0, -37, 5.6, a.skin);
    ctx.fillStyle = '#2a1a12'; blob(ctx, -2, -37.5, .7, '#2a1a12'); blob(ctx, 2, -37.5, .7, '#2a1a12');
    if (a.beard) { ctx.fillStyle = a.hair; ctx.beginPath(); ctx.moveTo(-4.8, -36); ctx.quadraticCurveTo(-4, -28 - (a.elder ? 2 : 0) + (a.elder ? 0 : 3), 0, -26 - (a.elder ? 1 : -3)); ctx.quadraticCurveTo(4, -28 + (a.elder ? 0 : 3), 4.8, -36); ctx.quadraticCurveTo(0, -33.5, -4.8, -36); ctx.fill(); }
    // cabelo
    ctx.fillStyle = a.hair;
    if (a.style === 'short' || a.style === 'long' || a.style === 'braid') { ctx.beginPath(); ctx.ellipse(0, -39.5, 5.9, 3.8, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-5.9, -40, 1.6, 4); ctx.fillRect(4.3, -40, 1.6, 4); }
    if (a.style === 'curly') [[-4.5, -40], [-1.5, -42.3], [2, -42.3], [4.8, -40], [-5.6, -37], [5.6, -37]].forEach(([px, py]) => blob(ctx, px, py, 2.2, a.hair));
    if (a.style === 'braid') { ctx.strokeStyle = shade(a.hair, -.2); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(5, -34); ctx.quadraticCurveTo(7, -27, 6, -21); ctx.stroke(); }
    if (a.style === 'bald') { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(-1.5, -40.5, 2.2, 1.2, 0, 0, Math.PI * 2); ctx.fill(); }
    if (a.style === 'hood') { ctx.fillStyle = robe; ctx.beginPath(); ctx.moveTo(-7, -33); ctx.quadraticCurveTo(-7.5, -44.5, 0, -45); ctx.quadraticCurveTo(7.5, -44.5, 7, -33); ctx.quadraticCurveTo(5, -42, 0, -42); ctx.quadraticCurveTo(-5, -42, -7, -33); ctx.fill(); }
    // coroa
    if (a.crown) {
      const cc = { flowers: ['#f6d65a', '#f3c3d8', '#ffffff'], ivy: ['#2f5e2e', '#3f7a36'], oak: ['#4c8236', '#6a9a3e'] }[a.crown];
      for (let i = 0; i < 7; i++) { const ang = Math.PI + i / 6 * Math.PI; blob(ctx, Math.cos(ang) * 5.6, -39.5 + Math.sin(ang) * 2.8, 1.5, cc[i % cc.length]); }
    }
    // objeto na mão
    const hx = 10, hy = -14;
    switch (a.item) {
      case 'harp':
        ctx.strokeStyle = '#d9a92a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(hx - 1, hy + 6); ctx.lineTo(hx + 2, hy - 10); ctx.quadraticCurveTo(hx + 8, hy - 8, hx + 8, hy + 4); ctx.lineTo(hx - 1, hy + 6); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,240,200,.8)'; ctx.lineWidth = .6; for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(hx + i * 1.8, hy - 8 + i * .5); ctx.lineTo(hx + i * 1.8 - .4, hy + 5.4 - i * .2); ctx.stroke(); }
        break;
      case 'book': ctx.fillStyle = '#7a2e12'; ctx.fillRect(hx - 2, hy - 3, 7, 8); ctx.fillStyle = '#e6d6b0'; ctx.fillRect(hx - 1, hy - 2, 5, 1.2); break;
      case 'horn': ctx.strokeStyle = '#d6c4a0'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + 6, hy - 2, hx + 6, hy - 8); ctx.stroke(); break;
      case 'herbs': ctx.strokeStyle = '#3f6a2e'; ctx.lineWidth = 1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hx, hy + 2); ctx.lineTo(hx + i * 2, hy - 8); ctx.stroke(); blob(ctx, hx + i * 2, hy - 8, 1.6, i % 2 ? '#7aa84a' : '#b38ce0'); } break;
      case 'raven':
        ctx.fillStyle = '#1a1a22'; ctx.beginPath(); ctx.ellipse(-7, -32.5, 3.6, 2.4, -.3, 0, Math.PI * 2); ctx.fill(); blob(ctx, -9.4, -34.4, 1.8, '#1a1a22');
        ctx.fillStyle = '#c9a03a'; ctx.beginPath(); ctx.moveTo(-11, -34.6); ctx.lineTo(-13, -34); ctx.lineTo(-11, -33.6); ctx.fill(); break;
      case 'lantern': ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx, hy + 3); ctx.stroke(); ctx.fillStyle = '#3a3a3a'; ctx.fillRect(hx - 2.5, hy + 3, 5, 6); blob(ctx, hx, hy + 6, 1.8, '#ffd46a'); break;
      case 'cauldron': ctx.fillStyle = '#2e2e32'; ctx.beginPath(); ctx.ellipse(hx + 4, -3, 5, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#5a8a5a'; ctx.beginPath(); ctx.ellipse(hx + 4, -6, 4, 1.2, 0, 0, Math.PI * 2); ctx.fill(); break;
      case 'sickle': ctx.strokeStyle = '#e6b84a'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(hx + 3, hy - 5, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.strokeStyle = '#6a4a2a'; ctx.beginPath(); ctx.moveTo(hx, hy + 2); ctx.lineTo(hx + 1, hy - 3); ctx.stroke(); break;
      case 'mistletoe': ctx.strokeStyle = '#7aa84a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 3, hy - 7); ctx.moveTo(hx + 1, hy - 3); ctx.lineTo(hx - 3, hy - 7); ctx.stroke(); [[hx + 3, hy - 7], [hx - 3, hy - 7], [hx, hy - 5]].forEach(([px, py]) => blob(ctx, px, py, 1.3, '#f4f2e4')); break;
    }
    ctx.restore();
    return [x - 14 * k, y - 52 * k, x + 18 * k, y + 5 * k];
  }
  const avatarBase = () => AVATARS[Math.max(0, Math.min(AVATARS.length - 1, S.avatar | 0))];
  /** O avatar escolhido, com o que a pessoa personalizou por cima. */
  const avatarOf = () => ({ ...avatarBase(), ...(S.avCustom || {}) });
  function avatarImgCur() {
    const a = avatarOf(), key = 'c:' + JSON.stringify(a);
    if (avatarCache[key]) return avatarCache[key];
    const c = document.createElement('canvas'); c.width = 132; c.height = 150;
    paintPortrait(c.getContext('2d'), a);
    return (avatarCache[key] = c.toDataURL());
  }
  function paintPortrait(g, a) {
    const bg = g.createRadialGradient(66, 70, 10, 66, 80, 90);
    bg.addColorStop(0, shade(GRADES[a.grade].robe, .62)); bg.addColorStop(1, shade(GRADES[a.grade].robe, .3));
    g.fillStyle = bg; g.fillRect(0, 0, 132, 150);
    g.fillStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.ellipse(66, 136, 46, 12, 0, 0, Math.PI * 2); g.fill();
    drawPerson(g, 60, 136, a, 2.45);
  }
  const avatarCache = {};
  function avatarImg(i) {
    if (avatarCache[i]) return avatarCache[i];
    const c = document.createElement('canvas'); c.width = 132; c.height = 150;
    paintPortrait(c.getContext('2d'), AVATARS[i]);
    return (avatarCache[i] = c.toDataURL());
  }

  /* ——— Céu da noite: a Lua de hoje, na fase verdadeira, e as estrelas ——— */
  function moonFrac(d = new Date()) {
    try { if (window.LunarCalc && typeof LunarCalc.dayFrac === 'function') return LunarCalc.dayFrac(d); } catch { /* sem cálculo */ }
    const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
    return (((d.getTime() - ref) / 864e5 / syn) % 1 + 1) % 1;
  }
  /** Parte iluminada: em crescente o lado direito, em minguante o esquerdo (como no resto do site). */
  function moonDisc(ctx, cx, cy, r, f) {
    // Desenha-se com destination-over: primeiro o que fica à frente (contorno, parte iluminada, depois a parte escura)
    ctx.save();
    ctx.strokeStyle = 'rgba(244,238,214,.35)'; ctx.lineWidth = .8;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    const waxing = f <= .5, g = waxing ? f : 1 - f;
    ctx.save();
    ctx.translate(cx, cy); if (!waxing) ctx.scale(-1, 1);
    const rx = r * Math.cos(2 * Math.PI * g);
    if (g > .005) {
      ctx.fillStyle = '#f4eed6';
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
      ctx.ellipse(0, 0, Math.abs(rx), r, 0, Math.PI / 2, -Math.PI / 2, rx > 0);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(40,48,78,.85)';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  /** Desenhado por trás de tudo (destination-over): só aparece onde não há bosque. */
  function drawSky(ctx, E, t = 0) {
    if (rainbowNow(E)) { ctx.save(); ctx.globalCompositeOperation = 'destination-over'; rainbow(ctx); ctx.restore(); }
    if (E.light !== 'night' && E.light !== 'dusk') return;
    const night = E.light === 'night', hgt = TOP + N * TH * .55;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    // As estrelas e a Lua primeiro (ficam por cima do céu porque o céu entra depois, por trás)
    const r = rng(((S.seed || 7) % 9973) + 3), n = Math.round(night ? 70 : 26);
    for (let i = 0; i < n; i++) {
      const x = 8 + r() * (LW - 16), y = 6 + Math.pow(r(), 1.4) * (hgt - 20), s = r();
      ctx.fillStyle = `rgba(255,250,235,${(night ? .45 : .25) + s * .5})`;
      ctx.fillRect(x, y, s > .9 ? 2 : 1.2, s > .9 ? 2 : 1.2);
    }
    const mx = LW * .84, my = 40, mr = 14, f = moonFrac();
    const halo = ctx.createRadialGradient(mx, my, mr * .6, mx, my, mr * 3.2);
    halo.addColorStop(0, `rgba(240,235,210,${.28 * Math.sin(Math.PI * f)})`); halo.addColorStop(1, 'rgba(240,235,210,0)');
    ctx.fillStyle = halo; ctx.fillRect(mx - mr * 3.4, my - mr * 3.4, mr * 6.8, mr * 6.8);
    moonDisc(ctx, mx, my, mr, f);
    if (auroraNow(E)) aurora(ctx, t);
    const g = ctx.createLinearGradient(0, 0, 0, hgt);
    g.addColorStop(0, night ? 'rgba(10,16,40,.95)' : 'rgba(58,40,84,.9)');
    g.addColorStop(.7, night ? 'rgba(16,26,58,.6)' : 'rgba(150,80,96,.45)');
    g.addColorStop(1, 'rgba(16,26,58,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, LW, hgt, 16); else ctx.rect(0, 0, LW, hgt);
    ctx.fill();
    ctx.restore();
  }

  /* ——— Animais de passagem (não ficam guardados: vêm e vão com a hora) ——— */
  const ANIMALS = {
    raven: { name: L('Corvo', 'Raven'), desc: L('O corvo de Bran e da Morrígan: mensageiro entre os mundos e guardião da memória. Quando aparece, convida a escutar.', 'The raven of Bran and the Morrígan: messenger between the worlds and keeper of memory. When it comes, it invites you to listen.') },
    deer: { name: L('Veado branco', 'White hart'), desc: L('O veado branco leva o caçador ao Outro Mundo; os chifres lembram Cernunnos, senhor dos animais. Sinal de busca e de renovação.', 'The white hart leads the hunter into the Otherworld; its antlers recall Cernunnos, lord of the animals. A sign of quest and renewal.') },
    salmon: { name: L('Salmão da Sabedoria', 'Salmon of Wisdom'), desc: L('Comeu as nove avelãs caídas no poço de Segais. Fionn queimou o polegar ao cozinhá-lo e ganhou todo o saber do mundo.', 'It ate the nine hazelnuts that fell into the well of Segais. Fionn burnt his thumb cooking it and gained all the knowledge of the world.') },
    owl: { name: L('Coruja', 'Owl'), desc: L('Blodeuwedd, a mulher feita de flores, tornou-se coruja. Ave da noite e da visão no escuro: ver o que está escondido.', 'Blodeuwedd, the woman made of flowers, became an owl. Bird of the night and of seeing in the dark: seeing what is hidden.') }
  };
  let animalForce = null;
  /** Um ou dois animais por hora, escolhidos pela data e pela hora (os mesmos durante essa hora). */
  function animalsNow(E, d = new Date()) {
    const r = rng(d.getFullYear() * 9001 + (d.getMonth() + 1) * 389 + d.getDate() * 31 + d.getHours() * 7 + SLOT);
    const trees = S.o.filter(o => TREES[o[0]] && o[0] !== 'Ngetal');
    const water = [], grass = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (objAt(x, y)) continue;
      if (gAt(x, y) === 'w') water.push([x, y]); else if (gAt(x, y) !== 'p') grass.push([x, y]);
    }
    const night = E.light === 'night';
    const cand = [];
    if (trees.length) cand.push('raven');
    if (grass.length && !night) cand.push('deer');
    if (water.length) cand.push('salmon');
    if (night && trees.length) cand.push('owl');
    let ids;
    if (animalForce) ids = animalForce.filter(id => cand.includes(id));
    else {
      if (r() < .3 || !cand.length) return [];
      const k = r() < .35 ? 2 : 1;
      ids = [];
      while (ids.length < Math.min(k, cand.length)) { const id = cand[Math.floor(r() * cand.length)]; if (!ids.includes(id)) ids.push(id); }
    }
    const pick = list => list[Math.floor(r() * list.length)];
    const used = new Set();
    return ids.map(id => {
      let at;
      if (id === 'raven' || id === 'owl') { const t = pick(trees.filter(o => !used.has(o))) || trees[0]; used.add(t); return { id, x: t[1], y: t[2], perch: t }; }
      at = pick(id === 'salmon' ? water : grass);
      return { id, x: at[0], y: at[1] };
    });
  }
  function drawAnimal(ctx, id, x, y, t) {
    ctx.save();
    if (id === 'raven') {
      ctx.fillStyle = '#16151c';
      ctx.beginPath(); ctx.ellipse(x, y, 7, 4.2, -.25, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 6, y - 4, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 8.5, y - 5); ctx.lineTo(x + 13, y - 3.4); ctx.lineTo(x + 8.6, y - 2.6); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 6, y + 1); ctx.lineTo(x - 12, y + 3.5); ctx.lineTo(x - 6, y - 1.5); ctx.fill();
      ctx.strokeStyle = '#16151c'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y + 7); ctx.moveTo(x + 2, y + 4); ctx.lineTo(x + 2, y + 7); ctx.stroke();
      ctx.fillStyle = '#e8e2c8'; ctx.fillRect(x + 6.3, y - 5, 1, 1);
      ctx.restore(); return [x - 13, y - 9, x + 14, y + 8];
    }
    if (id === 'owl') {
      ctx.fillStyle = '#7a5a3c';
      ctx.beginPath(); ctx.ellipse(x, y, 5.5, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e6d7b8'; ctx.beginPath(); ctx.ellipse(x, y + 1.5, 3.4, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a5a3c'; ctx.beginPath(); ctx.moveTo(x - 5, y - 6); ctx.lineTo(x - 4, y - 10); ctx.lineTo(x - 1.5, y - 6.5); ctx.moveTo(x + 5, y - 6); ctx.lineTo(x + 4, y - 10); ctx.lineTo(x + 1.5, y - 6.5); ctx.fill();
      const blink = (t % 5200) < 160;
      ctx.fillStyle = '#ffd25a';
      [-2.2, 2.2].forEach(dx => { ctx.beginPath(); if (blink) ctx.rect(x + dx - 1.6, y - 4, 3.2, .6); else ctx.arc(x + dx, y - 3.6, 1.6, 0, Math.PI * 2); ctx.fill(); });
      ctx.restore(); return [x - 8, y - 12, x + 8, y + 9];
    }
    if (id === 'deer') {
      const c = '#efe9dc', s = '#cfc6b4';
      ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = s; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      [[-8, 1], [-5, 2], [5, 1], [8, 2]].forEach(([dx]) => { ctx.beginPath(); ctx.moveTo(x + dx, y - 13); ctx.lineTo(x + dx + (dx > 0 ? 1 : -1) * .5, y); ctx.stroke(); });
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y - 15, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 7, y - 18); ctx.lineTo(x + 11, y - 28); ctx.lineTo(x + 14, y - 26); ctx.lineTo(x + 11, y - 15); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 14, y - 28, 4.2, 2.6, .35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a2420'; ctx.fillRect(x + 14.4, y - 29.6, 1.2, 1.2);
      ctx.strokeStyle = '#b89a6a'; ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + 12, y - 30); ctx.lineTo(x + 8, y - 38); ctx.moveTo(x + 10, y - 34); ctx.lineTo(x + 6, y - 35); ctx.moveTo(x + 9, y - 36.5); ctx.lineTo(x + 11, y - 41);
      ctx.moveTo(x + 14, y - 30.5); ctx.lineTo(x + 16, y - 39); ctx.moveTo(x + 15.2, y - 35); ctx.lineTo(x + 19, y - 37);
      ctx.stroke();
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x - 11, y - 17, 2, 1.4, -.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore(); return [x - 14, y - 42, x + 20, y + 3];
    }
    // Salmão a saltar, com salpicos na água
    const ph = (t / 1800) % 1, jump = Math.sin(ph * Math.PI);
    ctx.strokeStyle = 'rgba(230,245,255,.75)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(x - 7, y + 2, 6 + 3 * (1 - jump), 2.2, 0, 0, Math.PI * 2); ctx.stroke();
    const fy = y - 6 - jump * 9;
    ctx.translate(x, fy); ctx.rotate(-.5 + ph);
    ctx.fillStyle = '#c98a7a'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9dfe6'; ctx.beginPath(); ctx.ellipse(0, 1.2, 7.5, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c98a7a'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-13, -4); ctx.lineTo(-12, 0); ctx.lineTo(-13, 4); ctx.fill();
    ctx.fillStyle = '#1e2430'; ctx.fillRect(5.5, -1.2, 1.2, 1.2);
    ctx.restore(); return [x - 16, fy - 10, x + 12, y + 6];
  }

  /* ——— Faúlhas, nevoeiro, arco-íris e aurora ——— */
  function sparks(ctx, x, y, t, seed, glow) {
    for (let i = 0; i < 7; i++) {
      const ph = (t / (1300 + i * 90) + i / 7 + seed * .13) % 1;
      const sx = x + Math.sin(i * 2.3 + ph * 7) * (3 + ph * 7), sy = y - 18 - ph * 46;
      const a = (1 - ph) * (glow ? .95 : .7);
      ctx.fillStyle = `rgba(255,${190 + i * 8},${90 + i * 10},${a})`;
      ctx.fillRect(sx, sy, ph < .5 ? 1.8 : 1.2, ph < .5 ? 1.8 : 1.2);
    }
  }
  function mist(ctx, E, t) {
    const dawn = FX.mist != null ? FX.mist : E.light === 'dawn';
    const tt = liveT == null ? 0 : t;
    ctx.save();
    if (dawn) {
      const r = rng((S.seed || 3) % 7919 + 11);
      for (let i = 0; i < 9; i++) {
        const [cx, cy] = centre(Math.floor(r() * N), Math.floor(r() * N));
        const x = cx + Math.sin(tt / 9000 + i * 1.9) * 22, w = 70 + r() * 60;
        const g = ctx.createRadialGradient(x, cy, 4, x, cy, w);
        g.addColorStop(0, 'rgba(244,240,234,.42)'); g.addColorStop(1, 'rgba(244,240,234,0)');
        ctx.save(); ctx.translate(x, cy - 4); ctx.scale(1, .32); ctx.translate(-x, -cy);
        ctx.fillStyle = g; ctx.fillRect(x - w, cy - w, w * 2, w * 2);
        ctx.restore();
      }
    }
    if (E.light !== 'day' || dawn) {
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (gAt(x, y) !== 'w') continue;
        const [cx, cy] = centre(x, y), a = .16 + .08 * Math.sin(tt / 2600 + x + y * 2);
        const g = ctx.createRadialGradient(cx, cy - 5, 2, cx, cy - 5, 30);
        g.addColorStop(0, `rgba(235,240,245,${a})`); g.addColorStop(1, 'rgba(235,240,245,0)');
        ctx.save(); ctx.translate(cx, cy - 5); ctx.scale(1, .45); ctx.translate(-cx, -(cy - 5));
        ctx.fillStyle = g; ctx.fillRect(cx - 30, cy - 35, 60, 60);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  /** Arco-íris: de dia, quando choveu há pouco onde está (meteorologia do site) ou, de vez em quando, na primavera e no verão. */
  function rainbowNow(E, d = new Date()) {
    if (FX.rainbow != null) return FX.rainbow && E.light === 'day';
    if (E.light !== 'day') return false;
    const w = weatherNow();
    if (w && ((w.code >= 51 && w.code <= 67) || (w.code >= 80 && w.code <= 82))) return true;
    if (E.season !== 'spring' && E.season !== 'summer') return false;
    return rng(d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate() * 24 + d.getHours() + 17)() < .12;
  }
  /** Aurora: nas noites das oito festas da Roda. */
  const auroraNow = E => E.light === 'night' && (FX.aurora != null ? FX.aurora : !!feastToday());
  function rainbow(ctx) {
    const cx = LW / 2, cy = TOP + N * TH * .62, R = Math.min(LW * .5, cy - 12);
    ['#e5484d', '#f39a1e', '#f6d65a', '#5fb35a', '#4a8bd0', '#7a5ad0'].forEach((c, i) => {
      ctx.strokeStyle = c; ctx.globalAlpha = .22; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(cx, cy, R - i * 5, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }
  function aurora(ctx, t) {
    const tt = liveT == null ? 0 : t, hgt = TOP + N * TH * .3;
    [['rgba(90,230,160,', 0], ['rgba(150,110,230,', 1.7], ['rgba(80,200,210,', 3.1]].forEach(([c, ph], k) => {
      ctx.beginPath();
      const base = 26 + k * 16;
      for (let x = 0; x <= LW; x += 12) {
        const y = base + Math.sin(x / 70 + ph + tt / 4000) * 12 + Math.sin(x / 31 + ph * 2 + tt / 2500) * 5;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let x = LW; x >= 0; x -= 12) ctx.lineTo(x, base + 52 + Math.sin(x / 55 + ph) * 8);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, base - 12, 0, base + 60);
      g.addColorStop(0, c + '0)'); g.addColorStop(.35, c + '.32)'); g.addColorStop(1, c + '0)');
      ctx.fillStyle = g; ctx.fill();
    });
    void hgt;
  }

  /* ——— Cena inteira ——— */
  let beastAnim = false;
  let hits = [], cursor = null, hover = null, selected = null, tool = { kind: 'look' };
  function env() {
    const d = new Date();
    return { season: S.season === 'auto' ? seasonOf(d) : S.season, light: S.light === 'auto' ? lightOf(d) : S.light };
  }
  function drawScene(ctx, E, t, opts = {}) {
    hits = [];
    liveT = opts.clean || !animOn() ? null : t;
    drawGround(ctx, E, liveT);
    // Objetos, do fundo para a frente
    const items = [];
    S.o.forEach((o, idx) => {
      if (o[0] === 'circle') RING.forEach(([dx, dy], k) => { const x = o[1] + dx, y = o[2] + dy; if (inside(x, y)) items.push({ o, idx, x, y, kind: 'circlestone', seed: idx * 13 + k }); });
      else items.push({ o, idx, x: o[1], y: o[2], kind: o[0], seed: o[1] * 37 + o[2] * 11 + 5 });
    });
    const beasts = opts.clean ? [] : animalsNow(E);
    if (!opts.clean) beastAnim = beasts.some(a => a.id === 'salmon' || a.id === 'owl');
    beasts.filter(a => !a.perch).forEach(a => items.push({ x: a.x, y: a.y, kind: 'animal', animal: a.id }));
    items.forEach(it => { const [u, v] = view(it.x, it.y); it.depth = u + v + (it.kind === 'fire' || it.kind === 'shrooms' ? -.01 : 0); });
    items.sort((a, b) => a.depth - b.depth);
    // Marcas na relva (por baixo dos objetos)
    const mark = (x, y, col, w = 2) => { const [sx, sy] = top(x, y); diamond(ctx, sx, sy, 1); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
    if (!opts.clean) {
      if (selected) cellsOf(selected).filter(([x, y]) => inside(x, y)).forEach(([x, y]) => mark(x, y, '#f5c84a', 2.4));
      const tgt = cursor || hover;
      if (tgt) mark(tgt[0], tgt[1], tool.kind === 'erase' ? '#ff8a7a' : 'rgba(255,255,255,.85)', 2);
    }
    const fires = [];
    items.forEach(it => {
      const [cx, cy] = centre(it.x, it.y);
      let box;
      if (it.animal) { hits.push({ box: drawAnimal(ctx, it.animal, cx + (it.animal === 'salmon' ? 4 : 0), cy + 2, t), animal: it.animal }); return; }
      if (TREES[it.kind]) box = drawTree(ctx, it.kind, cx, cy, E, it.seed);
      else box = drawThing(ctx, it.kind, cx, cy, E, it.seed, t);
      hits.push({ box, o: it.o });
      beasts.filter(a => a.perch === it.o).forEach(a => {
        const TT = TREES[it.kind], R = TT.r, bare = !TT.ever && E.season === 'winter';
        // Nas árvores sem folhas pousa no tronco, onde nascem os ramos; nas outras, no alto da copa
        const px = bare ? cx + (a.id === 'owl' ? 1 : 3) : cx + (a.id === 'owl' ? -R * .35 : R * .3);
        const py = bare ? cy - TT.h + (a.id === 'owl' ? 3 : -2) : box[1] + (a.id === 'owl' ? 14 : 10);
        hits.push({ box: drawAnimal(ctx, a.id, px, py, t), animal: a.id });
      });
      if (it.kind === 'fire') fires.push([cx, cy, 110, .5]);
      else if (it.kind === 'altar' || it.kind === 'f-arthan' || it.kind === 'f-imbolc') fires.push([cx, cy, 48, .32]);
    });
    const nHits = hits.length;
    // Pré-visualização do que vai ser posto (rato)
    if (!opts.clean && hover && (tool.kind === 'tree' || tool.kind === 'thing') && !cursor) {
      const [cx, cy] = centre(hover[0], hover[1]);
      ctx.save(); ctx.globalAlpha = .45;
      if (tool.kind === 'tree') drawTree(ctx, tool.id, cx, cy, E, 1);
      else if (tool.id === 'circle') RING.forEach(([dx, dy], k) => { if (inside(hover[0] + dx, hover[1] + dy)) { const [a, b] = centre(hover[0] + dx, hover[1] + dy); stone(ctx, a, b, 11, 24, k); } });
      else drawThing(ctx, tool.id, cx, cy, E, 1, t);
      ctx.restore();
      hits.length = nHits;
    }
    // Faúlhas a subir das fogueiras
    if (liveT != null) items.filter(it => it.kind === 'fire').forEach(it => sparks(ctx, ...centre(it.x, it.y), t, it.seed));
    // Nevoeiro de madrugada e bruma sobre a água
    mist(ctx, E, t);
    // Luz
    const tint = { dawn: 'rgba(255,170,120,.16)', dusk: 'rgba(160,70,120,.24)', night: 'rgba(14,24,62,.46)' }[E.light];
    if (tint) {
      ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = tint; ctx.fillRect(0, 0, LW, LH); ctx.restore();
    }
    if (E.light === 'night' || E.light === 'dusk') {
      ctx.save(); ctx.globalCompositeOperation = 'source-atop';
      fires.forEach(([x, y, rad0, a0], i) => {
        // A luz treme: o raio e a força mudam um pouco, sem ritmo certo
        const fl = liveT == null ? 1 : 1 + Math.sin(t / 83 + i * 3) * .05 + Math.sin(t / 37 + i) * .03 + Math.sin(t / 211 + i * 7) * .05;
        const rad = rad0 * fl, a = Math.min(1, a0 * (fl * 1.1 - .1));
        const g = ctx.createRadialGradient(x, y - 8, 4, x, y - 8, rad);
        g.addColorStop(0, `rgba(255,170,70,${a})`); g.addColorStop(1, 'rgba(255,140,40,0)');
        ctx.fillStyle = g; ctx.fillRect(x - rad - 10, y - rad - 20, rad * 2 + 20, rad * 2 + 20);
      });
      ctx.restore();
      fires.forEach(([x, y, rad]) => { if (rad > 100) flames(ctx, x, y, t); });
      if (liveT != null) items.filter(it => it.kind === 'fire').forEach(it => sparks(ctx, ...centre(it.x, it.y), t, it.seed, true));
    }
    drawSky(ctx, E, t);
    liveT = null;
  }

  /* ============================================================
     Interface
     ============================================================ */
  reg('O meu bosque sagrado', 'My sacred grove');
  reg('Bosque', 'Grove');
  reg('Bosque sagrado', 'Sacred grove');
  const T_INTRO = L('Plante o seu nemeton: as árvores do Ogham, pedras, um círculo, água e fogo. As árvores chegam com a Roda do Ano, uma a cada lua arbórea, e o bosque muda com as estações e a hora do dia.',
    'Plant your nemeton: the Ogham trees, stones, a circle, water and fire. The trees arrive with the Wheel of the Year, one with each tree moon, and the grove changes with the seasons and the time of day.');
  const T_PRIVATE = L('O bosque fica só neste aparelho.', 'The grove stays on this device only.');
  const GROUPS = [['trees', L('Árvores', 'Trees')], ['stones', L('Avatar & pedras', 'Avatar & stones')], ['feasts', L('Festas', 'Festivals')], ['ground', L('Chão', 'Ground')]];
  [
    ['Ver', 'Look'], ['Apagar', 'Erase'], ['Desfazer', 'Undo'], ['Rodar', 'Rotate'], ['Aproximar', 'Zoom in'], ['Afastar', 'Zoom out'],
    ['Guardar imagem', 'Save image'], ['Chega com a festa', 'Arrives with the festival'], ['a festa deixou a sua peça no bosque', 'the festival left its piece in the grove'], ['Hoje é', 'Today is'], ['Tamanho', 'Size'], ['Pequeno · 9 × 9', 'Small · 9 × 9'], ['Grande · 12 × 12', 'Large · 12 × 12'], ['Nome deste bosque', 'Name of this grove'], ['Ao encolher, saem', 'Shrinking removes'], ['peça', 'piece'], ['peças', 'pieces'], ['Escolha outra vez para confirmar.', 'Choose again to confirm.'], ['Escolher avatar', 'Choose avatar'], ['45 personagens', '45 characters'], ['Personalizar', 'Customise'], ['Grau', 'Grade'], ['Pele', 'Skin'], ['Cabelo', 'Hair'], ['Penteado', 'Hairstyle'], ['Barba', 'Beard'], ['Coroa', 'Crown'], ['Objeto', 'Object'], ['Repor como era', 'Reset'], ['Bardos de azul, ovates de verde e druidas de branco, como nos três graus. Depois pode personalizar.', 'Bards in blue, ovates in green and druids in white, as in the three grades. You can customise it afterwards.'], ['Escolha o seu avatar', 'Choose your avatar'], ['Mudar de avatar', 'Change avatar'], ['O seu avatar', 'Your avatar'], ['Leva', 'Carries'], ['Bardos de azul, ovates de verde e druidas de branco, como nos três graus.', 'Bards in blue, ovates in green and druids in white, as in the three grades.'], ['Fechar', 'Close'], ['Novo relevo', 'New terrain'], ['O terreno não sobe nem desce mais aqui.', 'The ground cannot go higher or lower here.'], ['Aqui o chão tem de ficar plano.', 'The ground has to stay flat here.'], ['Estação', 'Season'], ['Luz', 'Light'], ['Pela Roda do Ano', 'By the Wheel of the Year'], ['Pela hora', 'By the time of day'],
    ['Todas as árvores', 'All trees'], ['Recomeçar o bosque', 'Start the grove again'], ['Tem a certeza? Tocar outra vez para apagar tudo', 'Are you sure? Tap again to clear everything'],
    ['Abrir a ficha', 'Open the card'], ['Ver na Roda das árvores', 'See on the Tree wheel'], ['Lua arbórea atual', 'Current tree moon'],
    ['Ainda não chegou', 'Not here yet'], ['Ferramenta', 'Tool'], ['Tirar do bosque', 'Remove from the grove'],
    ['Toque numa casa para pôr', 'Tap a square to place'], ['Toque numa árvore ou pedra para a ver', 'Tap a tree or stone to see it'],
    ['Toque no que quer tirar', 'Tap what you want to remove'], ['Esta planta não cresce dentro de água.', 'This plant does not grow in water.'],
    ['O círculo precisa de espaço à volta (3 × 3) e sem água.', 'The circle needs space around it (3 × 3) and no water.'],
    ['Só o junco cresce na água.', 'Only the reed grows in the water.'], ['Bosque guardado como imagem.', 'Grove saved as an image.'],
    ['Chegou ao seu bosque', 'Has arrived in your grove'], ['Chegaram ao seu bosque', 'Have arrived in your grove'],
    ['Liberta já as 20 árvores, sem esperar pela Roda.', 'Frees all 20 trees now, without waiting for the Wheel.'],
    ['Nada a desfazer.', 'Nothing to undo.'], ['Bosque sagrado em vista isométrica', 'Sacred grove in isometric view'],
    ['árvores', 'trees'], ['árvore', 'tree'], ['pedras e fogo', 'stones and fire'], ['Teclado: setas para mover, Enter para pôr.', 'Keyboard: arrows to move, Enter to place.']
  ].forEach(([p, e]) => reg(p, e));

  let zoom = 1, canvas, ctx, raf = 0, group = 'trees', clearArm = 0;
  function ensureSection() {
    let sec = $('tab-bosque');
    if (!sec) {
      const host = $('tab-grounding');
      if (!host) return null;
      sec = document.createElement('section');
      sec.id = 'tab-bosque'; sec.className = 'tab-content hidden space-y-5';
      host.after(sec);
    }
    return sec;
  }
  function build() {
    const sec = ensureSection();
    if (!sec || $('bq-canvas')) return;
    sec.insertAdjacentHTML('beforeend', `
      <div class="theme-card border rounded-2xl p-4 lg:p-6 space-y-4 bq-card">
        <div>
          <h2 class="font-cinzel text-2xl font-bold theme-title">O meu bosque sagrado</h2>
          <p class="text-sm theme-muted mt-1">${esc(T_INTRO)}</p>
        </div>
        <div class="bq-layout">
          <div class="bq-stage">
            <div class="bq-toolbar" role="toolbar" aria-label="Bosque">
              <button type="button" class="bq-tb" id="bq-undo" title="Desfazer" aria-label="Desfazer">${ico('redo')}<span>Desfazer</span></button>
              <button type="button" class="bq-tb" id="bq-rot" title="Rodar" aria-label="Rodar">${ico('compass')}<span>Rodar</span></button>
              <button type="button" class="bq-tb bq-tb-ic" id="bq-zout" title="Afastar" aria-label="Afastar"><span aria-hidden="true">−</span></button>
              <button type="button" class="bq-tb bq-tb-ic" id="bq-zin" title="Aproximar" aria-label="Aproximar"><span aria-hidden="true">+</span></button>
              <button type="button" class="bq-tb" id="bq-relief" title="Novo relevo" aria-label="Novo relevo">${ico('earth')}<span>Novo relevo</span></button>
              <button type="button" class="bq-tb" id="bq-png" title="Guardar imagem" aria-label="Guardar imagem">${ico('download')}<span>Guardar imagem</span></button>
              <button type="button" class="bq-tb bq-tb-med" id="bq-medbtn" title="Meditar no bosque" aria-label="Meditar no bosque">${ico('zen')}<span>Meditar</span></button>
            </div>
            <div class="bq-scroll" id="bq-scroll">
              <canvas id="bq-canvas" class="bq-canvas" tabindex="0" role="img" aria-label="Bosque sagrado em vista isométrica"></canvas>
            </div>
            <p class="bq-status theme-muted" id="bq-status"></p>
            <p class="bq-msg" id="bq-msg" aria-live="polite"></p>
            <div id="bq-info" class="bq-info" aria-live="polite"></div>
          </div>
          <aside class="bq-panel">
            <div class="bq-tools" role="radiogroup" aria-label="Ferramenta">
              <button type="button" class="bq-tool" data-tool="look" role="radio">${ico('search')}<span>Ver</span></button>
              <button type="button" class="bq-tool" data-tool="erase" role="radio">${ico('close')}<span>Apagar</span></button>
            </div>
            <div class="bq-groups" role="tablist" aria-label="Bosque">
              ${GROUPS.map(([k, l]) => `<button type="button" role="tab" data-group="${k}">${esc(l)}</button>`).join('')}
            </div>
            <p class="bq-hint theme-muted" id="bq-hint"></p>
            <div class="bq-items" id="bq-items" role="radiogroup" aria-label="Bosque"></div>
            <div class="bq-settings">
              <div class="bq-slotrow">
                <label><span>Bosque</span><select id="bq-slot" class="theme-inner border rounded-lg"></select></label>
                <label><span>Tamanho</span><select id="bq-size" class="theme-inner border rounded-lg">
                  <option value="9">Pequeno · 9 × 9</option><option value="12">Grande · 12 × 12</option></select></label>
              </div>
              <label><span>Nome deste bosque</span><input type="text" id="bq-name" maxlength="40" class="theme-inner border rounded-lg" autocomplete="off"></label>
              <label><span>Estação</span>
                <select id="bq-season" class="theme-inner border rounded-lg">
                  <option value="auto">Pela Roda do Ano</option>
                  ${Object.entries(SEASONS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}
                </select></label>
              <label><span>Luz</span>
                <select id="bq-light" class="theme-inner border rounded-lg">
                  <option value="auto">Pela hora</option>
                  ${Object.entries(LIGHTS).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}
                </select></label>
              <label class="bq-check"><input type="checkbox" id="bq-anim"> <span><strong>Bosque animado</strong><br><small class="theme-muted">Vento, água e faúlhas a mexer. Desligue para poupar bateria.</small></span></label>
              <label class="bq-check"><input type="checkbox" id="bq-free"> <span><strong>Todas as árvores</strong><br><small class="theme-muted">Liberta já as 20 árvores, sem esperar pela Roda.</small></span></label>
              <button type="button" class="btn-link bq-clear" id="bq-clear">Recomeçar o bosque</button>
            </div>
            <p class="text-xs theme-muted">${esc(T_PRIVATE)} <span class="bq-kbd">Teclado: setas para mover, Enter para pôr.</span></p>
          </aside>
        </div>
      </div>`);
    canvas = $('bq-canvas'); ctx = canvas.getContext('2d');
    syncSettings();
    $('bq-slot').addEventListener('change', e => switchSlot(+e.target.value));
    $('bq-size').addEventListener('change', e => { if (!resize(+e.target.value)) e.target.value = String(N); });
    $('bq-name').addEventListener('input', e => { S.name = e.target.value.trim().slice(0, 40); save(); fillSlots(); });
    $('bq-season').addEventListener('change', e => { S.season = e.target.value; save(); draw(); });
    $('bq-light').addEventListener('change', e => { S.light = e.target.value; save(); draw(); });
    $('bq-free').addEventListener('change', e => { S.free = e.target.checked; save(); renderItems(); });
    $('bq-anim').addEventListener('change', e => { try { localStorage.setItem('druid_bosque_anim', e.target.checked ? '1' : '0'); } catch { /* nada */ } touched(); draw(); });
    $('bq-medbtn').addEventListener('click', openMed);
    const bqSec = $('tab-bosque');
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll'].forEach(ev => bqSec.addEventListener(ev, touched, { passive: true, capture: true }));
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { onScreen = es.some(e => e.isIntersecting); if (onScreen) draw(); }).observe($('bq-canvas'));
    $('bq-undo').addEventListener('click', doUndo);
    $('bq-rot').addEventListener('click', () => { S.rot = (S.rot + 1) % 4; save(); draw(); });
    $('bq-zin').addEventListener('click', () => setZoom(zoom + .5));
    $('bq-zout').addEventListener('click', () => setZoom(zoom - .5));
    $('bq-png').addEventListener('click', exportPNG);
    $('bq-relief').addEventListener('click', () => { snapshot(); relief((Math.random() * 1e9) | 0); save(); draw(); });
    $('bq-clear').addEventListener('click', clearAll);
    sec.querySelectorAll('.bq-tool').forEach(b => b.addEventListener('click', () => setTool({ kind: b.dataset.tool })));
    sec.querySelectorAll('.bq-groups [data-group]').forEach(b => b.addEventListener('click', () => { group = b.dataset.group; renderItems(); }));
    bindCanvas();
    if ('ResizeObserver' in window) new ResizeObserver(() => size()).observe($('bq-scroll'));
    renderItems();
    setTool(tool);
  }

  function fillSlots() {
    const sel = $('bq-slot');
    if (!sel) return;
    sel.innerHTML = Array.from({ length: SLOTS }, (_, i) => `<option value="${i + 1}">${esc(slotName(i + 1))}</option>`).join('');
    sel.value = String(SLOT);
  }
  function syncSettings() {
    if (!$('bq-season')) return;
    $('bq-season').value = S.season; $('bq-light').value = S.light; $('bq-free').checked = !!S.free; $('bq-anim').checked = animPref(); $('bq-anim').disabled = reduceMotion();
    $('bq-size').value = String(N); $('bq-name').value = S.name || '';
    $('bq-name').placeholder = `${tr('Bosque')} ${SLOT}`;
    fillSlots();
  }

  /* ——— Ícones das peças (desenhados uma vez por estação) ——— */
  let icons = {};
  function iconFor(kind, id) {
    const k = kind + ':' + id;
    if (icons[k]) return icons[k];
    const c = document.createElement('canvas'), px = 120;
    c.width = c.height = px;
    const g = c.getContext('2d'), E = { season: 'summer', light: 'day' }; // ícones sempre em verão, para se reconhecerem
    const big = id === 'circle';
    g.scale(px / (big ? 150 : 96), px / (big ? 150 : 96));
    const cx = big ? 75 : 48, cy = big ? 100 : 74;
    if (kind === 'ground') {
      g.translate(cx, cy - TH / 2 - 10);
      const saved = S.g; void saved;
      const col = { g: GRASS[E.season], w: '#3f7fb4', p: '#b89a6a', f: GRASS[E.season], up: GRASS[E.season], down: GRASS[E.season], m: MOSS[E.season], l: '#8f7a4e', s: GRASS[E.season] }[id];
      for (const [dx, dy] of [[0, 0]]) {
        g.save(); g.translate(dx, dy); g.scale(1.25, 1.25);
        diamond(g, 0, 0); g.fillStyle = col; g.fill();
        if (id === 'w') { diamond(g, 0, 0, 3); g.fillStyle = '#5594c6'; g.fill(); }
        if (id === 'f') ['#f3c3d8', '#f6d65a', '#fff6d8', '#e5484d', '#b38ce0'].forEach((cc, i) => blob(g, -14 + i * 7, 14 + (i % 2) * 4, 2.4, cc));
        if (id === 'up' || id === 'down') {
          const d = id === 'up' ? -8 : 8;
          g.fillStyle = shade(SOIL, -.15); g.beginPath(); g.moveTo(-TW / 2, TH / 2); g.lineTo(0, TH); g.lineTo(0, TH + 8); g.lineTo(-TW / 2, TH / 2 + 8); g.fill();
          g.fillStyle = shade(SOIL, -.35); g.beginPath(); g.moveTo(0, TH); g.lineTo(TW / 2, TH / 2); g.lineTo(TW / 2, TH / 2 + 8); g.lineTo(0, TH + 8); g.fill();
          diamond(g, 0, 0); g.fillStyle = col; g.fill();
          g.strokeStyle = '#2f3a2a'; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(0, TH / 2 + 7 * Math.sign(d) * -1 + d * .2); g.lineTo(0, TH / 2 - d * .9); g.moveTo(-5, TH / 2 - d * .9 + (d < 0 ? 6 : -6)); g.lineTo(0, TH / 2 - d * .9); g.lineTo(5, TH / 2 - d * .9 + (d < 0 ? 6 : -6)); g.stroke();
        }
        if (id === 'm') [[-10, 14, 5], [3, 11, 6], [10, 18, 4], [-2, 21, 4]].forEach(([a, b, r]) => { blob(g, a + .8, b + 1, r, shade(MOSS.summer, -.22)); blob(g, a, b, r, shade(MOSS.summer, .1)); blob(g, a - r * .3, b - r * .35, r * .4, shade(MOSS.summer, .25)); });
        if (id === 'l') ['#c46a2c', '#d99a3a', '#9a5a2a', '#b84a2a', '#e0b14a', '#c46a2c', '#d99a3a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.ellipse(-14 + i * 5, 10 + (i * 7) % 12, 3.4, 1.7, i, 0, 7); g.fill(); });
        if (id === 's') [[-8, 16, 7], [8, 13, 6]].forEach(([a, b, w]) => { g.fillStyle = '#8d8a82'; g.beginPath(); g.ellipse(a, b, w, w * .55, 0, Math.PI, 0); g.ellipse(a, b, w, w * .3, 0, 0, Math.PI); g.fill(); g.fillStyle = MOSS.summer; g.beginPath(); g.ellipse(a - 1, b - w * .38, w * .6, w * .22, 0, 0, 7); g.fill(); });
        if (id === 'p') [[-8, 14], [4, 18], [10, 12]].forEach(([a, b]) => { g.fillStyle = '#9c8a72'; g.beginPath(); g.ellipse(a, b, 4, 2, 0, 0, 7); g.fill(); });
        g.restore();
      }
    } else {
      g.save(); g.translate(cx, cy); diamond(g, 0, -TH / 2); g.fillStyle = GRASS[E.season]; g.globalAlpha = .55; g.fill(); g.restore();
      if (kind === 'tree') drawTree(g, id, cx, cy, E, 3);
      else if (id === 'circle') RING.forEach(([dx, dy], i) => stone(g, cx + (dx - dy) * 22, cy + (dx + dy) * 11, 11, 24, i));
      else drawThing(g, id, cx, cy, E, 3, 0);
    }
    icons[k] = c.toDataURL();
    return icons[k];
  }

  function renderItems() {
    const host = $('bq-items');
    if (!host) return;
    document.querySelectorAll('.bq-groups [data-group]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.group === group)));
    const cur = currentMonthTree();
    const sel = (kind, id) => tool.kind === kind && tool.id === id;
    let html = '';
    if (group === 'trees') {
      html = OGHAM().filter(o => TREES[o.name]).map(o => {
        const open = unlocked(o.name), tname = String(o.tree || '').replace(/\s*\(.*\)\s*$/, '');
        return `<button type="button" class="bq-item${open ? '' : ' is-locked'}${o.name === cur ? ' is-current' : ''}" role="radio" aria-checked="${sel('tree', o.name)}" data-kind="tree" data-id="${o.name}"
            aria-label="${esc(`${o.name}, ${tname}${open ? '' : ` (${tr('Ainda não chegou')})`}`)}">
          <img src="${iconFor('tree', o.name)}" alt="" width="60" height="60">
          <span class="bq-glyph" aria-hidden="true">${esc(o.symbol)}</span>
          <span class="bq-name">${esc(o.name)}</span><span class="bq-sub">${esc(tname)}</span>
          ${open ? '' : `<span class="bq-lock" aria-hidden="true">${ico('lock')}</span>`}
        </button>`;
      }).join('');
    } else if (group === 'stones') {
      const av = avatarOf();
      html = `<button type="button" class="bq-item bq-item-av" role="radio" aria-checked="${sel('thing', 'avatar')}" data-kind="thing" data-id="avatar">
          <img src="${avatarImgCur()}" alt="" width="60" height="60"><span class="bq-name">${esc(av.name)}</span><span class="bq-sub">${esc(tr(GRADES[av.grade].name))}</span></button>` +
        Object.entries(THINGS).filter(([id]) => id !== 'avatar' && !id.startsWith('f-')).map(([id, th]) => `<button type="button" class="bq-item" role="radio" aria-checked="${sel('thing', id)}" data-kind="thing" data-id="${id}">
          <img src="${iconFor('thing', id)}" alt="" width="60" height="60"><span class="bq-name">${esc(th.name)}</span></button>`).join('') +
        `<button type="button" class="bq-item bq-item-pick" data-pick-avatar><span class="bq-pick-ic" aria-hidden="true">${ico('ancestors')}</span><span class="bq-name">Escolher avatar</span><span class="bq-sub">45 personagens</span></button>`;
    } else if (group === 'feasts') {
      const today = feastToday();
      html = FEASTS.map(f => {
        const id = 'f-' + f.id, open = feastUnlocked(f.id);
        return `<button type="button" class="bq-item${open ? '' : ' is-locked'}${today === f ? ' is-current' : ''}" role="radio" aria-checked="${sel('thing', id)}" data-kind="thing" data-id="${id}"
            aria-label="${esc(`${tr(f.item)}, ${tr(f.name)}${open ? '' : ` (${tr('Ainda não chegou')})`}`)}">
          <img src="${iconFor('thing', id)}" alt="" width="60" height="60"><span class="bq-name">${esc(tr(f.item))}</span><span class="bq-sub">${esc(tr(f.name))}</span>
          ${open ? '' : `<span class="bq-lock" aria-hidden="true">${ico('lock')}</span>`}</button>`;
      }).join('');
    } else {
      html = Object.entries(GROUNDS).map(([id, th]) => `<button type="button" class="bq-item" role="radio" aria-checked="${sel('ground', id)}" data-kind="ground" data-id="${id}">
          <img src="${iconFor('ground', id)}" alt="" width="60" height="60"><span class="bq-name">${esc(th.name)}</span></button>`).join('');
    }
    host.innerHTML = html;
    host.querySelectorAll('.bq-item').forEach(b => b.addEventListener('click', () => {
      if (b.hasAttribute('data-pick-avatar')) { openAvatars(); return; }
      const kind = b.dataset.kind, id = b.dataset.id;
      if (kind === 'tree' && !unlocked(id)) { showInfo({ tree: id, locked: true }); return; }
      if (id.startsWith('f-') && !feastUnlocked(id.slice(2))) { showInfo({ thing: id, locked: true }); return; }
      setTool({ kind, id });
    }));
  }
  function setTool(tl) {
    tool = tl;
    document.querySelectorAll('.bq-tool').forEach(b => b.setAttribute('aria-checked', String(b.dataset.tool === tool.kind)));
    document.querySelectorAll('.bq-item').forEach(b => b.setAttribute('aria-checked', String(b.dataset.kind === tool.kind && b.dataset.id === tool.id)));
    const h = $('bq-hint');
    if (h) h.textContent = tr(tool.kind === 'look' ? 'Toque numa árvore ou pedra para a ver' : tool.kind === 'erase' ? 'Toque no que quer tirar' : 'Toque numa casa para pôr');
    if (canvas) canvas.classList.toggle('is-placing', tool.kind !== 'look');
    draw();
  }

  /* ——— Ficha curta de uma peça ——— */
  function showInfo(sel) {
    const box = $('bq-info');
    if (!box) return;
    if (!sel) { box.innerHTML = ''; return; }
    if (sel.tree) {
      const o = OGHAM().find(x => x.name === sel.tree);
      if (!o) return;
      const tname = String(o.tree || '').replace(/\s*\(.*\)\s*$/, '');
      const isCur = currentMonthTree() === o.name && MONTH_START[o.name];
      box.innerHTML = `<article class="bq-card-tree theme-inner border rounded-xl">
        <span class="bq-big-glyph theme-glyph" aria-hidden="true">${esc(o.symbol)}</span>
        <div>
          <p class="eyebrow">${isCur ? 'Lua arbórea atual' : esc(o.aicme || '')}</p>
          <h3 class="font-cinzel text-lg font-bold theme-title">${esc(o.name)} · ${esc(tname)}</h3>
          <p class="text-sm theme-muted">${esc(o.meaning)}</p>
          ${sel.locked ? `<p class="bq-arrive">${ico('lock')}<span>${esc(arrivalText(o.name))}</span></p>` : ''}
          <div class="bq-actions">
            <button type="button" class="btn-sec theme-title" data-act="card">Abrir a ficha</button>
            ${MONTH_START[o.name] ? `<button type="button" class="btn-link" data-act="wheel">Ver na Roda das árvores</button>` : ''}
            ${sel.obj ? `<button type="button" class="btn-link bq-remove" data-act="remove">Tirar do bosque</button>` : ''}
          </div>
        </div>
      </article>`;
    } else if (sel.animal) {
      const A = ANIMALS[sel.animal];
      box.innerHTML = `<article class="bq-card-tree theme-inner border rounded-xl">
        <img src="${animalIcon(sel.animal)}" alt="" width="56" height="56">
        <div>
          <p class="eyebrow">${esc(tr('De passagem'))}</p>
          <h3 class="font-cinzel text-lg font-bold theme-title">${esc(tr(A.name))}</h3>
          <p class="text-sm theme-muted">${esc(tr(A.desc))}</p>
          <p class="text-xs theme-muted mt-1">${esc(tr('Os animais vêm e vão com a hora; não ficam guardados.'))}</p>
        </div>
      </article>`;
    } else if (sel.thing === 'avatar') {
      const a = avatarOf(), G = GRADES[a.grade];
      box.innerHTML = `<article class="bq-card-tree theme-inner border rounded-xl">
        <img src="${avatarImgCur()}" alt="" width="66" height="75" class="bq-av-portrait" id="bq-av-cur">
        <div>
          <p class="eyebrow">${esc(tr(G.name))}</p>
          <h3 class="font-cinzel text-lg font-bold theme-title">${esc(a.name)}</h3>
          <p class="text-sm theme-muted" id="bq-av-desc">${esc(tr(G.desc))} ${esc(tr('Leva'))} ${esc(tr(ITEM_NAMES[a.item]))}.</p>
          <div class="bq-actions">${sel.obj ? `<button type="button" class="btn-sec theme-title bq-sit" data-act="sit">${ico('zen')}<span>${esc(tr(S.o.some(o => o[0] === 'fire') ? 'Sentar junto ao fogo' : 'Meditar no bosque'))}</span></button>` : ''}
          <button type="button" class="btn-sec theme-title" data-act="custom" aria-expanded="false">Personalizar</button>
          <button type="button" class="btn-link" data-act="avatar">Mudar de avatar</button>
          ${sel.obj ? `<button type="button" class="btn-link bq-remove" data-act="remove">Tirar do bosque</button>` : ''}</div>
        </div>
      </article>
      <div id="bq-custom" class="bq-custom theme-inner border rounded-xl" hidden></div>`;
    } else {
      const th = THINGS[sel.thing];
      box.innerHTML = `<article class="bq-card-tree theme-inner border rounded-xl">
        <img src="${iconFor('thing', sel.thing)}" alt="" width="56" height="56">
        <div>
          <h3 class="font-cinzel text-lg font-bold theme-title">${esc(th.name)}</h3>
          ${th.feast ? `<p class="eyebrow">${esc(tr(th.feast.name))} · ${th.feast.d} ${MESES[th.feast.m - 1]}</p>` : ''}
          <p class="text-sm theme-muted">${esc(tr(th.desc))}</p>
          ${sel.locked ? `<p class="bq-arrive">${ico('lock')}<span>${esc(tr('Chega com a festa'))} · ${th.feast.d} ${MESES[th.feast.m - 1]}</span></p>` : ''}
          ${sel.thing === 'altar' || sel.obj ? `<div class="bq-actions">${sel.thing === 'altar' ? `<button type="button" class="btn-sec theme-title bq-sit" data-act="altar">${ico('altar')}<span>${esc(tr('Abrir o Altar'))}</span></button>` : ''}${sel.obj ? `<button type="button" class="btn-link bq-remove" data-act="remove">Tirar do bosque</button>` : ''}</div>` : ''}
        </div>
      </article>`;
    }
    box.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.act;
      if (a === 'card' && typeof window.openTreeInGuide === 'function') window.openTreeInGuide(sel.tree);
      if (a === 'avatar') openAvatars();
      if (a === 'sit') openMed();
      if (a === 'altar' && typeof window.switchTab === 'function') window.switchTab('altar');
      if (a === 'custom') { const c = $('bq-custom'); c.hidden = !c.hidden; b.setAttribute('aria-expanded', String(!c.hidden)); if (!c.hidden) renderCustom(); }
      if (a === 'wheel' && typeof window.openTreeMonth === 'function') window.openTreeMonth(sel.tree);
      if (a === 'remove' && sel.obj) { snapshot(); S.o = S.o.filter(o => o !== sel.obj); selected = null; save(); showInfo(null); draw(); }
    }));
  }
  let msgT = 0;
  function msg(text) {
    const m = $('bq-msg');
    if (!m) return;
    m.textContent = tr(text);
    clearTimeout(msgT); msgT = setTimeout(() => { m.textContent = ''; }, Math.max(4000, m.textContent.length * 70));
  }

  /* ——— Personalizar o avatar ——— */
  const STYLE_NAMES = { short: L('Curto', 'Short'), long: L('Comprido', 'Long'), braid: L('Trança', 'Braid'), curly: L('Encaracolado', 'Curly'), hood: L('Capuz', 'Hood'), bald: L('Careca', 'Bald') };
  const CROWN_NAMES = { none: L('Nenhuma', 'None'), flowers: L('Flores', 'Flowers'), ivy: L('Hera', 'Ivy'), oak: L('Carvalho', 'Oak') };
  const HAIR_ALL = [...HAIR.slice(0, 5), '#a8a29a', '#d9d4cc'];
  function renderCustom() {
    const box = $('bq-custom');
    if (!box) return;
    const a = avatarOf();
    const sw = (k, list) => list.map(c => `<button type="button" class="bq-sw" style="--c:${c}" data-k="${k}" data-v="${c}" aria-pressed="${a[k] === c}" aria-label="${c}"></button>`).join('');
    const chips = (k, obj, cur) => Object.entries(obj).map(([v, l]) => `<button type="button" class="bq-chip" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${esc(tr(l))}</button>`).join('');
    box.innerHTML = `
      <div class="bq-crow"><span>Grau</span><div>${chips('grade', Object.fromEntries(Object.entries(GRADES).map(([k, g]) => [k, g.name])), a.grade)}</div></div>
      <div class="bq-crow"><span>Pele</span><div>${sw('skin', SKIN)}</div></div>
      <div class="bq-crow"><span>Cabelo</span><div>${sw('hair', HAIR_ALL)}</div></div>
      <div class="bq-crow"><span>Penteado</span><div>${chips('style', STYLE_NAMES, a.style)}</div></div>
      <div class="bq-crow"><span>Barba</span><div>${chips('beard', { no: L('Sem barba', 'No beard'), yes: L('Com barba', 'Beard') }, a.beard ? 'yes' : 'no')}</div></div>
      <div class="bq-crow"><span>Coroa</span><div>${chips('crown', CROWN_NAMES, a.crown || 'none')}</div></div>
      <div class="bq-crow"><span>Objeto</span><div>${chips('item', ITEM_NAMES, a.item)}</div></div>
      <button type="button" class="btn-link" data-k="reset">Repor como era</button>`;
    box.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k, v = b.dataset.v;
      if (k === 'reset') S.avCustom = {};
      else {
        S.avCustom = { ...(S.avCustom || {}) };
        S.avCustom[k] = k === 'beard' ? v === 'yes' : k === 'crown' ? (v === 'none' ? null : v) : v;
      }
      save(); renderCustom();
      const img = $('bq-av-cur'); if (img) img.src = avatarImgCur();
      const cur = avatarOf(), dsc = $('bq-av-desc');
      if (dsc) dsc.textContent = `${tr(GRADES[cur.grade].desc)} ${tr('Leva')} ${tr(ITEM_NAMES[cur.item])}.`;
      const eb = dsc && dsc.parentElement.querySelector('.eyebrow'); if (eb) eb.textContent = tr(GRADES[cur.grade].name);
      renderItems(); draw();
    }));
  }

  /* ——— Galeria dos 45 avatares ——— */
  let avFilter = 'all';
  function openAvatars() {
    let d = $('bq-av-dialog');
    if (!d) {
      d = document.createElement('dialog');
      d.id = 'bq-av-dialog'; d.className = 'modal bq-av-dialog'; d.setAttribute('aria-labelledby', 'bq-av-title');
      d.innerHTML = `<div class="bq-av-head">
          <h2 id="bq-av-title" class="font-cinzel text-xl font-bold theme-title">Escolha o seu avatar</h2>
          <button type="button" class="sd-close" aria-label="Fechar" data-close>${ico('close')}</button>
        </div>
        <p class="text-sm theme-muted">Bardos de azul, ovates de verde e druidas de branco, como nos três graus. Depois pode personalizar.</p>
        <div class="bq-groups bq-av-filter" role="tablist" aria-label="Graus">
          ${[['all', L('Todos', 'All')], ['bard', L('Bardos', 'Bards')], ['ovate', L('Ovates', 'Ovates')], ['druid', L('Druidas', 'Druids')]].map(([k, l]) => `<button type="button" role="tab" data-f="${k}">${esc(l)}</button>`).join('')}
        </div>
        <div class="bq-av-grid" id="bq-av-grid" role="radiogroup" aria-labelledby="bq-av-title"></div>`;
      document.body.appendChild(d);
      d.addEventListener('click', e => {
        if (e.target === d || e.target.closest('[data-close]')) { d.close(); return; }
        const f = e.target.closest('[data-f]'); if (f) { avFilter = f.dataset.f; fillAvatars(); return; }
        const b = e.target.closest('[data-av]'); if (b) { chooseAvatar(+b.dataset.av); d.close(); }
      });
    }
    fillAvatars();
    if (!d.open) { try { d.showModal(); } catch { d.setAttribute('open', ''); } }
    const cur = d.querySelector('[aria-checked="true"]');
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  function fillAvatars() {
    const g = $('bq-av-grid');
    if (!g) return;
    document.querySelectorAll('.bq-av-filter [data-f]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.f === avFilter)));
    g.innerHTML = AVATARS.filter(a => avFilter === 'all' || a.grade === avFilter).map(a => `
      <button type="button" class="bq-av" role="radio" aria-checked="${a.i === (S.avatar | 0)}" data-av="${a.i}" aria-label="${esc(`${a.name}, ${tr(GRADES[a.grade].name)}, ${tr(ITEM_NAMES[a.item])}`)}">
        <img src="${avatarImg(a.i)}" alt="" width="88" height="100" loading="lazy">
        <span class="bq-name">${esc(a.name)}</span><span class="bq-sub">${esc(tr(GRADES[a.grade].name))} · ${esc(tr(ITEM_NAMES[a.item]))}</span>
      </button>`).join('');
  }
  function chooseAvatar(i) {
    snapshot();
    S.avatar = i; S.avCustom = {};
    if (!S.o.some(o => o[0] === 'avatar')) {
      // Põe-se à entrada do círculo, ou na primeira casa livre
      const spots = [[4, 6], [5, 6], [3, 6], [4, 7]];
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) spots.push([x, y]);
      const free = spots.find(([x, y]) => !objAt(x, y) && gAt(x, y) !== 'w');
      if (free) S.o.push(['avatar', free[0], free[1]]);
    }
    save(); renderItems(); draw(); describe();
    const o = S.o.find(x => x[0] === 'avatar');
    selected = o || null; showInfo({ thing: 'avatar', obj: o }); draw();
    msg(`${tr('O seu avatar')}: ${AVATARS[i].name}`);
  }

  /* ——— Ações na grelha ——— */
  function place(x, y) {
    if (!inside(x, y)) return;
    if (tool.kind === 'ground') {
      const o = objAt(x, y);
      if (tool.id === 'w' && o && o[0] !== 'Ngetal') { msg('Só o junco cresce na água.'); return; }
      if (tool.id === 'up' || tool.id === 'down') {
        const l = hAt(x, y) + (tool.id === 'up' ? 1 : -1);
        if (l < 0 || l > 3 || (gAt(x, y) === 'w' && tool.id === 'up') || S.o.some(o => o[0] === 'circle' && [[0, 0], ...RING].some(([dx, dy]) => o[1] + dx === x && o[2] + dy === y))) { msg(l < 0 || l > 3 ? 'O terreno não sobe nem desce mais aqui.' : 'Aqui o chão tem de ficar plano.'); return; }
        snapshot(); setH(x, y, l);
      } else {
        if (gAt(x, y) === tool.id) return;
        snapshot(); setG(x, y, tool.id);
      }
    } else if (tool.kind === 'tree' || tool.kind === 'thing') {
      const id = tool.id;
      if (id === 'circle') {
        const cells = RING.map(([dx, dy]) => [x + dx, y + dy]);
        if (cells.some(([a, b]) => !inside(a, b) || gAt(a, b) === 'w')) { msg('O círculo precisa de espaço à volta (3 × 3) e sem água.'); return; }
        snapshot();
        S.o = S.o.filter(o => !cellsOf(o).some(([a, b]) => cells.some(([c, d]) => a === c && b === d)) || (o[0] !== 'circle' && o[1] === x && o[2] === y));
        S.o.push(['circle', x, y]);
        flatten();
      } else {
        if (gAt(x, y) === 'w' && !(TREES[id] && TREES[id].water)) { msg('Esta planta não cresce dentro de água.'); return; }
        const cur = S.o.find(o => o[0] !== 'circle' && o[1] === x && o[2] === y);
        const ring = S.o.find(o => o[0] === 'circle' && cellsOf(o).some(([a, b]) => a === x && b === y));
        if (cur && cur[0] === id) return;
        snapshot();
        S.o = S.o.filter(o => o !== cur && o !== ring && !(id === 'avatar' && o[0] === 'avatar'));
        S.o.push([id, x, y]);
      }
    }
    save(); draw(); describe();
  }
  function hitObject(lx, ly) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const [a, b, c, d] = hits[i].box;
      if (lx >= a && lx <= c && ly >= b && ly <= d) return hits[i].o || null;
    }
    return null;
  }
  function hitAnimal(lx, ly) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const [a, b, c, d] = hits[i].box;
      if (lx >= a && lx <= c && ly >= b && ly <= d) return hits[i].animal || null;
    }
    return null;
  }
  function tileAt(lx, ly) {
    // Com relevo, procura-se da frente para trás a primeira casa que contém o ponto
    for (let d = 2 * N - 2; d >= 0; d--) for (let u = Math.max(0, d - N + 1); u <= Math.min(N - 1, d); u++) {
      const v = d - u, [x, y] = unview(u, v), [sx, sy] = top(x, y);
      const dx = Math.abs(lx - sx) / (TW / 2), dy = Math.abs(ly - (sy + TH / 2)) / (TH / 2);
      if (dx + dy <= 1) return [x, y];
    }
    return null;
  }
  function act(lx, ly) {
    const tile = tileAt(lx, ly);
    if (tool.kind === 'look') {
      const an = hitAnimal(lx, ly);
      if (an) { selected = null; showInfo({ animal: an }); draw(); return; }
      const o = hitObject(lx, ly) || (tile && objAt(tile[0], tile[1]));
      selected = o;
      if (!o) showInfo(null);
      else if (TREES[o[0]]) showInfo({ tree: o[0], obj: o });
      else showInfo({ thing: o[0], obj: o });
      draw();
    } else if (tool.kind === 'erase') {
      const o = hitObject(lx, ly) || (tile && objAt(tile[0], tile[1]));
      if (o) { snapshot(); S.o = S.o.filter(x => x !== o); if (selected === o) { selected = null; showInfo(null); } }
      else if (tile && gAt(tile[0], tile[1]) !== 'g') { snapshot(); setG(tile[0], tile[1], 'g'); }
      else return;
      save(); draw(); describe();
    } else if (tile) place(tile[0], tile[1]);
  }
  function doUndo() {
    const last = undo.pop();
    if (!last) { msg('Nada a desfazer.'); return; }
    const d = JSON.parse(last);
    S.g = d.g; if (d.h) S.h = d.h; S.o = d.o; selected = null; showInfo(null);
    save(); draw(); describe();
  }
  function clearAll() {
    const b = $('bq-clear');
    if (Date.now() - clearArm > 4000) {
      clearArm = Date.now();
      b.textContent = tr('Tem a certeza? Tocar outra vez para apagar tudo');
      setTimeout(() => { if (Date.now() - clearArm >= 4000) b.textContent = tr('Recomeçar o bosque'); }, 4100);
      return;
    }
    clearArm = 0; b.textContent = tr('Recomeçar o bosque');
    snapshot(); S.g = 'g'.repeat(N * N); S.o = []; relief((Math.random() * 1e9) | 0); selected = null; showInfo(null);
    save(); draw(); describe();
  }

  /* ——— Rato, toque e teclado ——— */
  function local(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * LW / r.width, (e.clientY - r.top) * LH / r.height];
  }
  function bindCanvas() {
    let down = null, lastPaint = null;
    canvas.addEventListener('pointerdown', e => {
      down = { x: e.clientX, y: e.clientY, type: e.pointerType };
      cursor = null;
      if (e.pointerType === 'mouse' && tool.kind === 'ground') { const [lx, ly] = local(e); const t = tileAt(lx, ly); if (t) { place(t[0], t[1]); lastPaint = t.join(); } }
    });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const [lx, ly] = local(e), t = tileAt(lx, ly);
      if (down && tool.kind === 'ground' && t && t.join() !== lastPaint) {
        // Pintar o chão a arrastar: um só «Desfazer» para o traço todo
        const keep = undo.length;
        place(t[0], t[1]);
        if (undo.length > keep) undo.pop();
        lastPaint = t.join();
      }
      const k = t ? t.join() : '';
      if (k !== (hover ? hover.join() : '')) { hover = t; draw(); }
    });
    canvas.addEventListener('pointerleave', () => { hover = null; draw(); });
    canvas.addEventListener('pointerup', e => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const painted = down.type === 'mouse' && tool.kind === 'ground';
      down = null; lastPaint = null;
      if (moved < 10 && !painted) { const [lx, ly] = local(e); act(lx, ly); }
    });
    canvas.addEventListener('pointercancel', () => { down = null; lastPaint = null; });
    canvas.addEventListener('keydown', e => {
      const keys = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      if (keys[e.key]) {
        e.preventDefault();
        // As setas movem-se na vista (como se vê no ecrã)
        const [u, v] = cursor ? view(cursor[0], cursor[1]) : [4, 4];
        const [du, dv] = keys[e.key];
        const nu = Math.max(0, Math.min(N - 1, u + du)), nv = Math.max(0, Math.min(N - 1, v + dv));
        cursor = unview(nu, nv); draw();
      } else if ((e.key === 'Enter' || e.key === ' ') && cursor) {
        e.preventDefault();
        const [cx, cy] = centre(cursor[0], cursor[1]);
        act(cx, cy);
      } else if (e.key === 'Escape') { cursor = null; draw(); }
    });
    canvas.addEventListener('blur', () => { cursor = null; draw(); });
  }

  /* ——— Tamanho, zoom e desenho ——— */
  function size() {
    if (!canvas) return;
    const host = $('bq-scroll');
    const w = host.clientWidth;
    if (!w) return;
    const cssW = Math.round(w * zoom), cssH = Math.round(cssW * LH / LW);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
    const pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    draw();
  }
  function setZoom(z) {
    const host = $('bq-scroll');
    const fx = host.scrollWidth > host.clientWidth ? (host.scrollLeft + host.clientWidth / 2) / host.scrollWidth : .5;
    const fy = host.scrollHeight > host.clientHeight ? (host.scrollTop + host.clientHeight / 2) / host.scrollHeight : .55;
    zoom = Math.max(1, Math.min(2.5, z));
    size();
    host.scrollLeft = fx * host.scrollWidth - host.clientWidth / 2;
    host.scrollTop = fy * host.scrollHeight - host.clientHeight / 2;
    $('bq-zout').disabled = zoom <= 1; $('bq-zin').disabled = zoom >= 2.5;
  }
  let lastT = 0;
  function draw(t = performance.now()) {
    if (!ctx || !canvas.width) return;
    lastT = t;
    ctx.setTransform(canvas.width / LW, 0, 0, canvas.height / LH, 0, 0);
    ctx.clearRect(0, 0, LW, LH);
    const E = env();
    drawScene(ctx, E, t);
    drawMed(t);
    status(E);
    loop();
  }
  const ANIMATED = new Set(['fire', 'altar', 'cauldron', 'clootie', 'f-arthan', 'f-imbolc', 'f-beltane']);
  function visible() { const s = $('tab-bosque'); return s && !s.classList.contains('hidden') && document.visibilityState !== 'hidden'; }
  /* Poupar bateria: só se anima com o bosque à vista; sem toques há 15 s, desenha-se mais devagar. */
  let lastTouch = Date.now(), onScreen = true;
  const touched = () => { const idle = Date.now() - lastTouch > 15000; lastTouch = Date.now(); if (idle) loop(); };
  function wantsAnim() {
    if (medOpen()) return true;
    if (!animOn() || !onScreen) return false;
    return beastAnim || S.g.includes('w') || S.o.some(o => ANIMATED.has(o[0]) || TREES[o[0]]);
  }
  function loop() {
    if (raf || !visible() || !wantsAnim()) return;
    raf = requestAnimationFrame(function step(t) {
      raf = 0;
      const gap = medOpen() || Date.now() - lastTouch < 15000 ? 70 : 180;
      if (t - lastT > gap) draw(t); else loop();
    });
  }
  function status(E) {
    const el = $('bq-status');
    if (!el) return;
    const nT = S.o.filter(o => TREES[o[0]]).length, nS = S.o.filter(o => !TREES[o[0]] && o[0] !== 'avatar').length;
    const season = `${tr(SEASONS[E.season])}${S.season === 'auto' ? ` (${tr(SEASON_SPAN[E.season])})` : ''}`;
    const txt = `${season} · ${tr(LIGHTS[E.light])} · ${nT} ${tr(nT === 1 ? 'árvore' : 'árvores')} · ${nS} ${tr('pedras e fogo')}`;
    if (el.textContent !== txt) el.textContent = txt;
  }
  function describe() {
    if (!canvas) return;
    const names = [...new Set(S.o.filter(o => TREES[o[0]]).map(o => o[0]))];
    canvas.setAttribute('aria-label', `${tr('Bosque sagrado em vista isométrica')}: ${names.join(', ') || '—'}`);
  }

  /* ——— Guardar como imagem ——— */
  function exportPNG() {
    const c = document.createElement('canvas'), k = 2;
    c.width = LW * k; c.height = LH * k;
    const g = c.getContext('2d');
    const bgc = getComputedStyle(document.body).getPropertyValue('--bg-card').trim() || '#121a2c';
    g.fillStyle = bgc; g.fillRect(0, 0, c.width, c.height);
    g.setTransform(k, 0, 0, k, 0, 0);
    const layer = document.createElement('canvas'); layer.width = c.width; layer.height = c.height;
    const lg = layer.getContext('2d'); lg.setTransform(k, 0, 0, k, 0, 0);
    const keep = hits;
    drawScene(lg, env(), performance.now(), { clean: true });
    hits = keep;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(layer, 0, 0);
    c.toBlob(async blob => {
      if (!blob) return;
      const file = new File([blob], 'bosque-sagrado.png', { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { await navigator.share({ files: [file], title: tr('O meu bosque sagrado') }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'bosque-sagrado.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      msg('Bosque guardado como imagem.');
    }, 'image/png');
  }

  function animalIcon(id) {
    const k = 'animal:' + id;
    if (icons[k]) return icons[k];
    const c = document.createElement('canvas'); c.width = c.height = 112;
    const g = c.getContext('2d'); g.scale(2.4, 2.4);
    drawAnimal(g, id, id === 'deer' ? 20 : 23, id === 'deer' ? 40 : 26, 600);
    return (icons[k] = c.toDataURL());
  }

  /* ——— Meditar no bosque: o bosque de fundo e os sons da natureza ——— */
  [['Sentar junto ao fogo', 'Sit by the fire'], ['Meditar no bosque', 'Meditate in the grove'], ['De passagem', 'Passing through'],
    ['Os animais vêm e vão com a hora; não ficam guardados.', 'Animals come and go with the hour; they are not saved.'],
    ['Meditação', 'Meditation'], ['Iniciar', 'Start'], ['Pausa', 'Pause'], ['Continuar', 'Continue'], ['Parar', 'Stop'],
    ['Som do bosque', 'Grove sounds'], ['Fogo', 'Fire'], ['Água', 'Water'], ['Vento', 'Wind'],
    ['Respire devagar. Quando estiver pronto, escolha uma meditação e carregue em Iniciar.', 'Breathe slowly. When you are ready, choose a meditation and press Start.'],
    ['Concluída. Fique um pouco mais junto ao fogo, se quiser.', 'Finished. Stay a little longer by the fire, if you like.'],
    ['Passo', 'Step'], ['de', 'of'], ['Meditar', 'Meditate'], ['Abrir o Altar', 'Open the Altar'], ['Bosque animado', 'Animated grove'],
    ['Vento, água e faúlhas a mexer. Desligue para poupar bateria.', 'Wind, water and sparks moving. Turn off to save battery.']].forEach(([p, e]) => reg(p, e));
  const GM = () => window.GuidedMeditations || null;
  let medEl = null, medCanvas = null, medCtx = null, medWas = false, medPrev = null;
  const medOpen = () => !!(medEl && !medEl.hidden);
  const soundsFor = () => {
    const s = [];
    if (S.o.some(o => o[0] === 'fire' || o[0] === 'cauldron')) s.push('fire');
    if (S.g.includes('w') || S.o.some(o => o[0] === 'well')) s.push('water');
    if (!s.length) s.push('wind');
    return s;
  };
  /* Sons feitos na hora com Web Audio (sem ficheiros): estalidos de lenha, água a correr, vento. */
  const nature = { ac: null, master: null, nodes: [], timer: 0, on: false };
  function noiseBuf(ac) {
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; d[i] = last * 3.5 * .6 + w * .4; }
    return b;
  }
  function natureStart() {
    if (nature.on) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = nature.ac || (nature.ac = new AC());
      if (ac.state === 'suspended') ac.resume();
      const master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      master.gain.linearRampToValueAtTime(.9, ac.currentTime + 2.5);
      nature.master = master; nature.nodes = []; nature.on = true;
      const buf = noiseBuf(ac);
      const loopSrc = () => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); nature.nodes.push(s); return s; };
      const kinds = soundsFor();
      if (kinds.includes('fire')) {
        const src = loopSrc(), lp = ac.createBiquadFilter(), g = ac.createGain();
        lp.type = 'lowpass'; lp.frequency.value = 380; g.gain.value = .22;
        src.connect(lp).connect(g).connect(master);
        // Estalidos: pequenos golpes de ruído agudo em tempos ao acaso
        const crackle = () => {
          if (!nature.on) return;
          const n = ac.createBufferSource(), hp = ac.createBiquadFilter(), eg = ac.createGain(), t0 = ac.currentTime;
          n.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 1800 + Math.random() * 2500;
          eg.gain.setValueAtTime(0, t0); eg.gain.linearRampToValueAtTime(.25 + Math.random() * .35, t0 + .004); eg.gain.exponentialRampToValueAtTime(.001, t0 + .05 + Math.random() * .08);
          n.connect(hp).connect(eg).connect(master); n.start(t0, Math.random() * 1.5); n.stop(t0 + .2);
          nature.timer = setTimeout(crackle, 60 + Math.random() * (Math.random() < .2 ? 900 : 260));
        };
        crackle();
      }
      if (kinds.includes('water')) {
        const src = loopSrc(), bp = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
        bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = .6; g.gain.value = .16;
        lfo.frequency.value = .21; lg.gain.value = 280; lfo.connect(lg).connect(bp.frequency); lfo.start();
        src.connect(bp).connect(g).connect(master); nature.nodes.push(lfo);
      }
      if (kinds.includes('wind')) {
        const src = loopSrc(), bp = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
        bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 1.4; g.gain.value = .3;
        lfo.frequency.value = .08; lg.gain.value = 220; lfo.connect(lg).connect(bp.frequency); lfo.start();
        src.connect(bp).connect(g).connect(master); nature.nodes.push(lfo);
      }
    } catch { nature.on = false; }
  }
  function natureStop() {
    if (!nature.on) return;
    nature.on = false; clearTimeout(nature.timer);
    const { ac, master, nodes } = nature;
    try {
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.setValueAtTime(master.gain.value, ac.currentTime);
      master.gain.linearRampToValueAtTime(0, ac.currentTime + 1.2);
      setTimeout(() => { nodes.forEach(n => { try { n.stop(); } catch { /* já parou */ } }); try { master.disconnect(); } catch { /* nada */ } }, 1300);
    } catch { /* nada */ }
  }
  let medSound = true;
  function buildMed() {
    if (medEl) return;
    document.body.insertAdjacentHTML('beforeend', `
      <div id="bq-med" class="bq-med" role="dialog" aria-modal="true" aria-labelledby="bq-med-title" hidden>
        <canvas id="bq-med-canvas" class="bq-med-canvas" aria-hidden="true"></canvas>
        <div class="bq-med-panel">
          <h2 id="bq-med-title" class="font-cinzel bq-med-title"></h2>
          <p id="bq-med-step" class="bq-med-step" aria-live="polite"></p>
          <div class="bq-med-bar"><span id="bq-med-prog"></span></div>
          <div class="bq-med-row">
            <label class="sr-only" for="bq-med-pick">Meditação</label>
            <select id="bq-med-pick" class="bq-select"></select>
          </div>
          <div class="bq-med-row bq-med-btns">
            <button type="button" class="bq-med-btn is-main" id="bq-med-go">Iniciar</button>
            <button type="button" class="bq-med-btn" id="bq-med-stop">Parar</button>
            <button type="button" class="bq-med-btn" id="bq-med-snd" aria-pressed="true"></button>
            <button type="button" class="bq-med-btn" id="bq-med-close">Fechar</button>
          </div>
        </div>
      </div>`);
    medEl = $('bq-med'); medCanvas = $('bq-med-canvas'); medCtx = medCanvas.getContext('2d');
    $('bq-med-go').addEventListener('click', () => {
      const G = GM(); if (!G) return;
      const st = G.state;
      if (st.running) G.pause();
      else if (st.index > 0 && st.current && st.current.id === $('bq-med-pick').value) G.resume();
      else { G.start($('bq-med-pick').value); medWas = true; }
      if (medSound) natureStart();
      medTick(true);
    });
    $('bq-med-stop').addEventListener('click', () => { const G = GM(); if (G) G.stop(); medWas = false; medTick(true); });
    $('bq-med-snd').addEventListener('click', () => { medSound = !medSound; if (medSound) natureStart(); else natureStop(); medTick(true); });
    $('bq-med-close').addEventListener('click', closeMed);
    medEl.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); closeMed(); }
      if (e.key === 'Tab') {
        const f = [...medEl.querySelectorAll('button, select')];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    window.addEventListener('resize', () => { if (medOpen()) medSize(); });
  }
  function medSize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const maxH = vh * (vw > vh ? .7 : .52), w = Math.min(vw - 16, maxH * LW / LH, 980), h = w * LH / LW;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    medCanvas.style.width = Math.round(w) + 'px'; medCanvas.style.height = Math.round(h) + 'px';
    medCanvas.width = Math.round(w * dpr); medCanvas.height = Math.round(h * dpr);
  }
  function openMed() {
    buildMed();
    const G = GM(), pick = $('bq-med-pick');
    const list = G ? G.list : [];
    pick.innerHTML = list.map(m => `<option value="${esc(m.id)}">${esc(tr(m.title))}</option>`).join('');
    const cur = G && G.state.current; if (cur) pick.value = cur.id;
    $('bq-med-title').textContent = tr(S.o.some(o => o[0] === 'fire') ? 'Sentar junto ao fogo' : 'Meditar no bosque');
    medPrev = document.activeElement;
    medEl.hidden = false; document.documentElement.classList.add('bq-med-on');
    medSize(); medWas = !!(G && (G.state.running || G.state.index > 0));
    if (!G) $('bq-med-go').disabled = true;
    medTick(true);
    $('bq-med-go').focus();
    if (medSound) natureStart();
    draw();
  }
  function closeMed() {
    if (!medEl || medEl.hidden) return;
    const G = GM(); if (G && (G.state.running || G.state.index > 0)) G.stop();
    natureStop(); medWas = false;
    medEl.hidden = true; document.documentElement.classList.remove('bq-med-on');
    if (medPrev && medPrev.focus) { try { medPrev.focus(); } catch { /* nada */ } }
  }
  let medTxt = '';
  function medTick(force) {
    if (!medOpen()) return;
    const G = GM(), st = G ? G.state : null;
    let text, p = 0;
    if (st && st.current && (st.running || st.index > 0)) { text = st.steps[st.index] ? tr(st.steps[st.index][0]) : ''; p = st.index / Math.max(1, st.steps.length); }
    else if (medWas) { text = tr('Concluída. Fique um pouco mais junto ao fogo, se quiser.'); p = 1; }
    else text = tr('Respire devagar. Quando estiver pronto, escolha uma meditação e carregue em Iniciar.');
    if (text !== medTxt || force) { medTxt = text; $('bq-med-step').textContent = text; }
    $('bq-med-prog').style.width = Math.round(p * 100) + '%';
    const go = $('bq-med-go'), lbl = tr(st && st.running ? 'Pausa' : st && st.index > 0 ? 'Continuar' : 'Iniciar');
    if (go.textContent !== lbl) go.textContent = lbl;
    const snd = $('bq-med-snd'), sl = `${tr('Som do bosque')}: ${medSound ? soundsFor().map(k => tr({ fire: 'Fogo', water: 'Água', wind: 'Vento' }[k])).join(' + ') : '—'}`;
    if (snd.textContent !== sl) snd.textContent = sl;
    snd.setAttribute('aria-pressed', String(medSound));
    $('bq-med-stop').disabled = !(st && (st.running || st.index > 0));
  }
  function drawMed(t) {
    if (!medOpen() || !medCanvas.width) return;
    medCtx.setTransform(medCanvas.width / LW, 0, 0, medCanvas.height / LH, 0, 0);
    medCtx.clearRect(0, 0, LW, LH);
    const keep = hits, E = env();
    drawScene(medCtx, E.light === 'day' ? { ...E, light: 'dusk' } : E, t, { clean: true, med: true });
    hits = keep;
    medTick();
  }

  /* ——— Arranque ——— */
  function open() {
    build();
    updateSeen();
    const notes = [];
    if (newcomers.length && S.o.length) notes.push(`${tr(newcomers.length === 1 ? 'Chegou ao seu bosque' : 'Chegaram ao seu bosque')}: ${newcomers.join(', ')}.`);
    newcomers = [];
    const placed = feastCheck(true);
    if (placed.length) notes.push(`${placed.map(f => tr(f.name)).join(', ')}: ${tr('a festa deixou a sua peça no bosque')} (${placed.map(f => tr(f.item)).join(', ')}).`);
    const today = feastToday();
    if (today && !placed.includes(today)) notes.push(`${tr('Hoje é')} ${tr(today.name)}.`);
    if (notes.length) msg(notes.join(' '));
    save();
    renderItems();
    requestAnimationFrame(() => { size(); describe(); });
  }
  function init() {
    const fresh = !load();
    updateSeen(); newcomers = [];
    if (fresh) starter();
    ensureSection();
    build();
    const prev = window.switchTab;
    if (typeof prev === 'function') {
      window.switchTab = function (id) {
        const r = prev.apply(this, arguments);
        if (id === 'bosque') open();
        return r;
      };
    }
    document.addEventListener('visibilitychange', () => { if (visible()) draw(); });
    setInterval(() => { if (visible()) draw(); }, 5 * 60 * 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.DruidGrove = { AVATARS, chooseAvatar: i => chooseAvatar(i), openAvatars: () => openAvatars(), relief, hAt, TREES, arrival, unlocked, seasonOf, lightOf, state: S, tileAt, centre: (x, y) => centre(x, y), act: (lx, ly) => act(lx, ly), setTool: t => setTool(t), FX, wantsAnim: () => wantsAnim(), showInfo: sel => showInfo(sel), GROUNDS, setGround: (x, y, c) => { setG(x, y, c); save(); draw(); }, gAt: (x, y) => gAt(x, y), rainbowNow: () => rainbowNow(env()), auroraNow: () => auroraNow(env()),
    SIZES, resize: n => resize(n), switchSlot: k => switchSlot(k), get slot() { return SLOT; }, get n() { return N; }, FEASTS, feastCheck: q => feastCheck(q), feastUnlocked, THINGS,
    ANIMALS, animalsNow: () => animalsNow(env()), forceAnimals: ids => { animalForce = ids; draw(); }, moonFrac, openMed: () => openMed(), closeMed: () => closeMed(), medOpen: () => medOpen(), soundsFor, place: (id, x, y) => { setTool(TREES[id] ? { kind: 'tree', id } : { kind: 'thing', id }); place(x, y); } };
})();
