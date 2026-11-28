/* ============================================================
   Prática › Bosque — dados: árvores, peças, festas, avatares, estações e cores
   (parte do bosque; o resto está em js/38-bosque.js)
   ============================================================ */
(() => {
  const reg = (pt, en) => { if (window.I18N_EN && pt && en) window.I18N_EN[String(pt).replace(/\s+/g, ' ').trim()] = en; return pt; };
  const L = reg;
  const tr = s => (typeof window.t === 'function' ? window.t(s) : s);
  const TW = 64, TH = 32, DEPTH = 16, TOP = 112, PADX = 6, PADB = 14, LV = 7; // LV: altura de um degrau de relevo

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

  const GRASS = { spring: '#7db556', summer: '#8fb04a', autumn: '#a39a4e', winter: '#8fa093' };
  const SOIL = '#6b4a30';
  const MOSS = { spring: '#5f9a3e', summer: '#6a9a34', autumn: '#6f8a3a', winter: '#6f8a72' };

  const ANIMALS = {
    raven: { name: L('Corvo', 'Raven'), desc: L('O corvo de Bran e da Morrígan: mensageiro entre os mundos e guardião da memória. Quando aparece, convida a escutar.', 'The raven of Bran and the Morrígan: messenger between the worlds and keeper of memory. When it comes, it invites you to listen.') },
    deer: { name: L('Veado branco', 'White hart'), desc: L('O veado branco leva o caçador ao Outro Mundo; os chifres lembram Cernunnos, senhor dos animais. Sinal de busca e de renovação.', 'The white hart leads the hunter into the Otherworld; its antlers recall Cernunnos, lord of the animals. A sign of quest and renewal.') },
    salmon: { name: L('Salmão da Sabedoria', 'Salmon of Wisdom'), desc: L('Comeu as nove avelãs caídas no poço de Segais. Fionn queimou o polegar ao cozinhá-lo e ganhou todo o saber do mundo.', 'It ate the nine hazelnuts that fell into the well of Segais. Fionn burnt his thumb cooking it and gained all the knowledge of the world.') },
    owl: { name: L('Coruja', 'Owl'), desc: L('Blodeuwedd, a mulher feita de flores, tornou-se coruja. Ave da noite e da visão no escuro: ver o que está escondido.', 'Blodeuwedd, the woman made of flowers, became an owl. Bird of the night and of seeing in the dark: seeing what is hidden.') }
  };

  window.BosqueParts = Object.assign(window.BosqueParts || {}, {
    TW, TH, DEPTH, TOP, PADX, PADB, LV, rgb,
    shade, mix, rng, TREES, MONTH_START, FEAST_START, MESES, today0,
    cycleStart, arrival, currentMonthTree, arrivalText, THINGS, FEASTS, feastDate, feastToday,
    GRADES, AV_NAMES, SKIN, HAIR, STYLES, ITEMS, CROWNS, AVATARS,
    ITEM_NAMES, GROUNDS, SEASONS, SEASON_SPAN, seasonOf, sunTimes, LIGHTS, lightOf,
    GRASS, SOIL, MOSS, ANIMALS
  });
})();
