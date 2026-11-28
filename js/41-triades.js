/* ============================================================
   Tríades: mais tríades tradicionais, cada uma com a sua origem
   ------------------------------------------------------------
   • Tríades da Irlanda (Trecheng breth Féne, séc. IX), na
     tradução de Kuno Meyer (1906), em domínio público.
   • Tríades da Ilha da Bretanha (Trioedd Ynys Prydein, galês,
     manuscritos dos sécs. XIII–XV).
   • Barddas, de Iolo Morganwg (1747–1826), publicado em 1862:
     a base do druidismo moderno, mas não é antigo.
   • Tradição moderna: tríades escritas para a prática atual.
   As tríades novas juntam-se a TRIADS_DATA (js/03), por isso a
   «Tríade do dia», Saber › Tríades e a pesquisa usam-nas logo.
   ============================================================ */
(() => {
  const EN = () => (document.documentElement.lang || '').startsWith('en');
  const SRC = {
    irl: { pt: 'Tríades da Irlanda · séc. IX (trad. Kuno Meyer, 1906)', en: 'Triads of Ireland · 9th century (tr. Kuno Meyer, 1906)', tag: 'antigo' },
    gal: { pt: 'Tríades da Ilha da Bretanha · galês medieval', en: 'Triads of the Island of Britain · medieval Welsh', tag: 'medieval' },
    iolo: { pt: 'Barddas · Iolo Morganwg (1747–1826)', en: 'Barddas · Iolo Morganwg (1747–1826)', tag: 'moderno' },
    mod: { pt: 'Tradição moderna', en: 'Modern tradition', tag: 'moderno' }
  };
  // As seis que já existiam: só ganham a origem
  const OLD = [
    'mod', 'irl', 'mod', 'mod', 'iolo', 'mod'
  ];
  const NEW = [
    ['irl', 'Três coisas que fazem um médico: uma cura completa, não deixar marca e um exame sem dor.', 'Three things that constitute a physician: a complete cure, leaving no blemish behind, a painless examination.'],
    ['irl', 'Três coisas delgadas que melhor sustentam o mundo: o fio de leite da vaca para o balde, a folha delgada do trigo verde sobre a terra e o fio delgado na mão de uma mulher habilidosa.', 'Three slender things that best support the world: the slender stream of milk from the cow into the pail, the slender blade of green corn upon the ground, the slender thread over the hand of a skilled woman.'],
    ['irl', 'Três sinais de um vaidoso: o rasto do pente no cabelo, o rasto dos dentes na comida e o rasto da bengala atrás dele.', 'Three signs of a fop: the track of his comb in his hair, the track of his teeth in his food, the track of his stick behind him.'],
    ['irl', 'Três glórias de uma assembleia: uma mulher bela, um bom cavalo e um cão veloz.', 'Three glories of a gathering: a beautiful wife, a good horse, a swift hound.'],
    ['irl', 'Três ruínas de um povo: um chefe mentiroso, um juiz falso e um sacerdote sem freio.', 'Three ruins of a tribe: a lying chief, a false judge, a lustful priest.'],
    ['irl', 'Três fechaduras que guardam segredos: a vergonha, o silêncio e a discrição.', 'Three locks that lock up secrets: shame, silence, closeness.'],
    ['irl', 'Três irmãs da mentira: «talvez», «pode ser» e «suponho que sim».', 'Three sisters of falsehood: perhaps, may be, I dare say.'],
    ['irl', 'Três coisas que arruínam a sabedoria: a ignorância, o saber inexato e o esquecimento.', 'Three things that ruin wisdom: ignorance, inaccurate knowledge, forgetfulness.'],
    ['irl', 'Três chaves que abrem os pensamentos: a embriaguez, a confiança e o amor.', 'Three keys that unlock thoughts: drunkenness, trustfulness, love.'],
    ['irl', 'Três motivos de riso do mundo: um homem zangado, um homem ciumento e um avarento.', 'Three laughing-stocks of the world: an angry man, a jealous man, a niggard.'],
    ['irl', 'Três coisas que a justiça pede: julgamento, medida e consciência.', 'Three things which justice demands: judgment, measure, conscience.'],
    ['irl', 'Três coisas que o julgamento pede: sabedoria, discernimento e conhecimento.', 'Three things which judgment demands: wisdom, penetration, knowledge.'],
    ['irl', 'Três silêncios melhores do que a palavra: o silêncio na instrução, o silêncio na música e o silêncio na pregação.', 'Three silences that are better than speech: silence during instruction, silence during music, silence during preaching.'],
    ['irl', 'Três palavras melhores do que o silêncio: incitar um rei à batalha, espalhar o conhecimento e o louvor depois da recompensa.', 'Three speeches that are better than silence: inciting a king to battle, spreading knowledge, praise after reward.'],
    ['irl', 'Três poucos que valem mais do que muito: poucas palavras bonitas, poucas vacas no pasto e poucos amigos à volta da cerveja.', 'Three fewnesses that are better than plenty: a fewness of fine words, a fewness of cows in grass, a fewness of friends around ale.'],
    ['gal', 'Três Ocultações Afortunadas da Ilha da Bretanha: a cabeça de Bendigeidfran, enterrada em Londres; os dragões de Dinas Emrys; e os ossos de Gwerthefyr nos portos da ilha.', 'Three Fortunate Concealments of the Island of Britain: the head of Bendigeidfran, buried in London; the dragons in Dinas Emrys; and the bones of Gwerthefyr in the chief ports of the island.'],
    ['gal', 'Três Batalhas Fúteis da Ilha da Bretanha: Arfderydd, Goddeu e Camlan.', 'Three Futile Battles of the Island of Britain: Arfderydd, Goddeu and Camlan.'],
    ['gal', 'Três Homens Generosos da Ilha da Bretanha: Nudd, Mordaf e Rhydderch.', 'Three Generous Men of the Island of Britain: Nudd, Mordaf and Rhydderch.'],
    ['gal', 'Três Sapateiros de Ouro da Ilha da Bretanha: Caswallawn, Manawydan e Lleu.', 'Three Golden Shoemakers of the Island of Britain: Caswallawn, Manawydan and Lleu.'],
    ['iolo', 'Três círculos da existência: Ceugant, o círculo do infinito; Abred, o círculo da mudança; e Gwynfyd, o círculo da luz.', 'Three circles of existence: Ceugant, the circle of infinity; Abred, the circle of change; and Gwynfyd, the circle of light.'],
    ['iolo', 'Três unidades, e de cada uma só pode haver uma: um Deus, uma verdade e um ponto de liberdade.', 'Three unities, and of each there can be only one: one God, one truth and one point of liberty.'],
    ['iolo', 'Três deveres de cada homem: honrar a Deus, ser justo com todos e morrer pela sua terra.', 'Three duties of every man: to worship God, to be just to all men, and to die for his country.']
  ];

  const list = window.TRIADS_DATA;
  if (!Array.isArray(list)) return;
  const SOURCE_OF = new Map();
  list.forEach((t, i) => SOURCE_OF.set(t, OLD[i] || 'mod'));
  NEW.forEach(([s, pt, en]) => {
    if (SOURCE_OF.has(pt)) return;
    list.push(pt);
    SOURCE_OF.set(pt, s);
    if (window.I18N_EN) window.I18N_EN[pt] = en;
  });
  window.triadSource = t => {
    const s = SRC[SOURCE_OF.get(String(t).replace(/^"|"$/g, ''))];
    return s ? (EN() ? s.en : s.pt) : '';
  };
  const tr = t => (EN() && typeof window.t === 'function' ? window.t(t) : t);

  /** Mostra a tríade e, por baixo, a origem. */
  function show(el, t) {
    if (!el) return;
    el.textContent = `"${tr(t)}"`;
    let src = el.nextElementSibling && el.nextElementSibling.classList.contains('triad-src') ? el.nextElementSibling : null;
    if (!src) { src = document.createElement('p'); src.className = 'triad-src'; el.after(src); }
    const s = SRC[SOURCE_OF.get(t)];
    src.innerHTML = s ? `<span class="origin-tag origin-${s.tag}">${EN() ? { antigo: 'Ancient', medieval: 'Medieval', moderno: 'Modern' }[s.tag] : s.tag}</span> ${EN() ? s.en : s.pt}` : '';
  }
  const pick = () => list[Math.floor(Math.random() * list.length)];
  window.drawRandomTriad = function () { show(document.getElementById('triad-text'), pick()); };
  const baseDaily = window.drawDailyTriad;
  window.drawDailyTriad = function () {
    const box = document.getElementById('daily-triad-box');
    if (!box) return baseDaily && baseDaily.apply(this, arguments);
    const t = pick();
    box.textContent = `"${tr(t)}"`;
    const s = SRC[SOURCE_OF.get(t)];
    if (s) { const p = document.createElement('span'); p.className = 'triad-src triad-src-inline'; p.textContent = `— ${EN() ? s.en : s.pt}`; box.appendChild(p); }
    box.classList.add('reveal-in');
  };
  // Saber › Tríades: quantas há
  function count() {
    const c = document.getElementById('triad-container');
    if (!c || document.getElementById('triad-count')) return;
    const p = document.createElement('p');
    p.id = 'triad-count';
    p.className = 'triad-count';
    const n = list.length, by = k => list.filter(t => SOURCE_OF.get(t) === k).length;
    p.textContent = EN()
      ? `${n} triads: ${by('irl')} Irish, ${by('gal')} Welsh, ${by('iolo')} from Barddas and ${by('mod')} modern.`
      : `${n} tríades: ${by('irl')} irlandesas, ${by('gal')} galesas, ${by('iolo')} do Barddas e ${by('mod')} modernas.`;
    c.after(p);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', count); else count();
})();
