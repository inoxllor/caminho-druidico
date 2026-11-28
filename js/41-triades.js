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
    ['irl', 'Três coisas que fazem um médico: uma cura completa, não deixar marca e um exame sem dor.', 'Three things that constitute a physician: a complete cure, leaving no blemish behind, a painless examination.', 119],
    ['irl', 'Três coisas delgadas que melhor sustentam o mundo: o fio de leite da vaca para o balde, a folha delgada do trigo verde sobre a terra e o fio delgado na mão de uma mulher habilidosa.', 'Three slender things that best support the world: the slender stream of milk from the cow into the pail, the slender blade of green corn upon the ground, the slender thread over the hand of a skilled woman.', 75],
    ['irl', 'Três sinais de um vaidoso: o rasto do pente no cabelo, o rasto dos dentes na comida e o rasto da bengala atrás dele.', 'Three signs of a fop: the track of his comb in his hair, the track of his teeth in his food, the track of his stick behind him.', 103],
    ['irl', 'Três glórias de uma assembleia: uma mulher bela, um bom cavalo e um cão veloz.', 'Three glories of a gathering: a beautiful wife, a good horse, a swift hound.', 88],
    ['irl', 'Três ruínas de um povo: um chefe mentiroso, um juiz falso e um sacerdote sem freio.', 'Three ruins of a tribe: a lying chief, a false judge, a lustful priest.', 96],
    ['irl', 'Três fechaduras que guardam segredos: a vergonha, o silêncio e a discrição.', 'Three locks that lock up secrets: shame, silence, closeness.', 203],
    ['irl', 'Três irmãs da mentira: «talvez», «pode ser» e «suponho que sim».', 'Three sisters of falsehood: perhaps, may be, I dare say.', 136],
    ['irl', 'Três coisas que arruínam a sabedoria: a ignorância, o saber inexato e o esquecimento.', 'Three things that ruin wisdom: ignorance, inaccurate knowledge, forgetfulness.', 245],
    ['irl', 'Três chaves que abrem os pensamentos: a embriaguez, a confiança e o amor.', 'Three keys that unlock thoughts: drunkenness, trustfulness, love.', 204],
    ['irl', 'Três motivos de riso do mundo: um homem zangado, um homem ciumento e um avarento.', 'Three laughing-stocks of the world: an angry man, a jealous man, a niggard.', 95],
    ['irl', 'Três coisas que a justiça pede: julgamento, medida e consciência.', 'Three things which justice demands: judgment, measure, conscience.', 77],
    ['irl', 'Três coisas que o julgamento pede: sabedoria, discernimento e conhecimento.', 'Three things which judgment demands: wisdom, penetration, knowledge.', 78],
    ['irl', 'Três silêncios melhores do que a palavra: o silêncio na instrução, o silêncio na música e o silêncio na pregação.', 'Three silences that are better than speech: silence during instruction, silence during music, silence during preaching.', 111],
    ['irl', 'Três palavras melhores do que o silêncio: incitar um rei à batalha, espalhar o conhecimento e o louvor depois da recompensa.', 'Three speeches that are better than silence: inciting a king to battle, spreading knowledge, praise after reward.', 112],
    ['irl', 'Três poucos que valem mais do que muito: poucas palavras bonitas, poucas vacas no pasto e poucos amigos à volta da cerveja.', 'Three fewnesses that are better than plenty: a fewness of fine words, a fewness of cows in grass, a fewness of friends around ale.', 93],
    ['irl', "Três infortúnios de um homem: um gole magro de água, sede numa estalagem e um assento apertado ao ar livre.", "Three misfortunes of a man: a meagre drink of water, thirst in an alehouse, a cramped seat in the open.", 64],
    ['irl', "Três alegrias que acabam em tristeza: a do galanteador, a do ladrão e a do mexeriqueiro.", "Three joys that end in sorrow: the wooer's, the thief's and the tale-bearer's.", 67],
    ['irl', "Três alegrias piores do que a tristeza: a que se ganha enganando outro, a que se ganha com perjúrio e a que se ganha matando um parente.", "Three joys worse than sorrow: one gained by cheating another, one gained by perjury, one gained by killing a kinsman.", 69],
    ['irl', "Três piores boas-vindas: trabalho de ofício feito dentro de casa, água a ferver nos pés e comida salgada sem bebida.", "Three worst welcomes: craftwork done among the household, scalding water on the feet, salted food without a drink.", 70],
    ['irl', "Três infortúnios de um dono de casa: cortejar uma má mulher, servir um mau senhor e trocar por má terra.", "Three misfortunes of a householder: courting a bad woman, serving a bad lord, bartering for bad land.", 72],
    ['irl', "Três venturas de um dono de casa: cortejar uma boa mulher, servir um bom senhor e trocar por boa terra.", "Three good fortunes of a householder: courting a good woman, serving a good lord, bartering for good land.", 73],
    ['irl', "Três melhores mãos do mundo: a de um bom carpinteiro, a de uma mulher habilidosa e a de um bom ferreiro.", "Three best hands in the world: a good carpenter's, a skilled woman's, a good smith's.", 76],
    ['irl', "Três razões por que se ama um inimigo: riqueza, beleza e valor.", "Three things for which an enemy is loved: wealth, beauty, worth.", 80],
    ['irl', "Três razões por que se odeia um amigo: a ofensa, o afastamento e o descuido.", "Three things for which a friend is hated: trespassing, keeping aloof, fecklessness.", 81],
    ['irl', "Três malcriados do mundo: o jovem que troça do velho, o são que troça do doente e o sábio que troça do tolo.", "Three rude ones of the world: a youngster mocking an old man, a robust person mocking an invalid, a wise man mocking a fool.", 82],
    ['irl', "Três belezas que escondem a fealdade: bons modos em quem é feio, habilidade num servo e sabedoria num corpo disforme.", "Three fair things that hide ugliness: good manners in the ill-favoured, skill in a serf, wisdom in the misshapen.", 84],
    ['irl', "Três fealdades que escondem a beleza: uma vaca de mugido doce sem leite, um belo cavalo sem velocidade e uma pessoa bonita sem substância.", "Three ugly things that hide fairness: a sweet-lowing cow without milk, a fine horse without speed, a fine person without substance.", 85],
    ['irl', "Três faíscas que acendem o amor: o rosto, o porte e a palavra.", "Three sparks that kindle love: a face, demeanour, speech.", 86],
    ['irl', "Três preparativos da casa de um homem bom: cerveja, um banho e uma grande fogueira.", "Three preparations of a good man's house: ale, a bath, a large fire.", 97],
    ['irl', "Três preparativos da casa de um homem mau: discussões à chegada, queixas contra quem chega e o cão atiçado contra ele.", "Three preparations of a bad man's house: strife before you, complaining to you, his hound taking hold of you.", 98],
    ['irl', "Três seres vivos que largam o que neles está morto: o veado as hastes, o bosque as folhas e o gado o pelo.", "Three live ones that put away dead things: a deer shedding its antlers, a wood shedding its leaves, cattle shedding their coat.", 105],
    ['irl', "Três donzelas que trazem o ódio ao infortúnio: a tagarelice, a preguiça e a falsidade.", "Three maidens that bring hatred upon misfortune: talking, laziness, insincerity.", 109],
    ['irl', "Três donzelas que trazem o amor à boa sorte: o silêncio, a diligência e a sinceridade.", "Three maidens that bring love to good fortune: silence, diligence, sincerity.", 110],
    ['irl', "Três pedidos impossíveis: «vai, mesmo que não possas ir», «traz o que não tens» e «faz o que não consegues fazer».", "Three impossible demands: go though you cannot go, bring what you have not got, do what you cannot do.", 113],
    ['irl', "Três pecados principais: a avareza, a gula e a luxúria.", "Three chief sins: avarice, gluttony, lust.", 115],
    ['irl', "Três marcas de um poeta: o saber que ilumina, o teinm laeda (o «quebrar da medula», visão pela palavra) e a improvisação.", "Three things that characterise a poet: illuminating knowledge, teinm laeda, improvisation.", 123],
    ['irl', "Três gotas de uma mulher casada: uma gota de sangue, uma lágrima e uma gota de suor.", "Three drops of a wedded woman: a drop of blood, a tear-drop, a drop of sweat.", 126],
    ['irl', "Três amas do roubo: um bosque, um manto e a noite.", "Three nurses of theft: a wood, a cloak, night.", 130],
    ['irl', "Três qualidades que anunciam o infortúnio: o cansaço, a velhice antes do tempo e o queixume.", "Three qualities that bespeak misfortune: weariness, early old age, reproachfulness.", 132],
    ['irl', "Duas irmãs: o cansaço e a miséria. E dois irmãos: a prosperidade e o bom amanho da terra.", "Two sisters: weariness and wretchedness. Two brothers: prosperity and husbandry.", 133],
    ['irl', "Três irmãos tímidos: «calado!», «para!» e «escuta!».", "Three timid brothers: hush, stop, listen.", 137],
    ['irl', "Três coisas mortas que dão testemunho das vivas: a balança, o alqueire e a vara de medir.", "Three dead things that give evidence on live things: a pair of scales, a bushel, a measuring-rod.", 138],
    ['irl', "Três coisas frias que fervem: um poço, o mar e a cerveja nova.", "Three cold things that seethe: a well, the sea, new ale.", 145],
    ['irl', "Três sons da abundância: o mugido de uma vaca com leite, o bater de uma forja e o rasgar de um arado.", "Three sounds of increase: the lowing of a cow in milk, the din of a smithy, the swish of a plough.", 146],
    ['irl', "Três riquezas em lugares áridos: uma nascente na montanha, o fogo tirado da pedra e a riqueza nas mãos de um homem duro.", "Three wealths in barren places: a well on a mountain, fire out of a stone, wealth in the possession of a hard man.", 147],
    ['irl', "Três renovadores do mundo: o ventre da mulher, o úbere da vaca e o molde do ferreiro.", "Three renovators of the world: the womb of woman, a cow's udder, a smith's moulding-block.", 148],
    ['irl', "Três posições que arruínam os povos quando mentem: o rei, o cronista e o juiz.", "Three ranks that ruin tribes in their falsehood: the falsehood of a king, of a historian, of a judge.", 166],
    ['irl', "Três portas da falsidade: a defesa irada, o saber que muda de base e a informação dada sem memória.", "Three doors of falsehood: an angry pleading, a shifting foundation of knowledge, giving information without memory.", 173],
    ['irl', "Três portas por onde se reconhece a verdade: a resposta paciente, a defesa firme e o apelo às testemunhas.", "Three doors through which truth is recognised: a patient answer, a firm pleading, appealing to witnesses.", 174],
    ['irl', "Três glórias de uma assembleia: um juiz que não se perturba, uma sentença sem insulto e um acordo sem fraude.", "Three glories of a gathering: a judge without perturbation, a decision without reviling, terms agreed without fraud.", 175],
    ['irl', "Três ondas sem sabedoria: a defesa agressiva, o julgamento sem conhecimento e a assembleia tagarela.", "Three waves without wisdom: hard pleading, judgment without knowledge, a talkative assembly.", 176],
    ['irl', "Três glórias da palavra: firmeza, sabedoria e brevidade.", "Three glories of speech: steadiness, wisdom, brevity.", 177],
    ['irl', "Três ornamentos da sabedoria: muito saber, muitos precedentes e o uso do bom conselho.", "Three ornaments of wisdom: abundance of knowledge, a number of precedents, employing a good counsel.", 178],
    ['irl', "Três coisas odiosas na palavra: a rigidez, a obscuridade e o mau dizer.", "Three hateful things in speech: stiffness, obscurity, a bad delivery.", 179],
    ['irl', "Três excelências do vestuário: elegância, conforto e durabilidade.", "Three excellences of dress: elegance, comfort, lastingness.", 182],
    ['irl', "Três coisas que arruínam todo o chefe: a falsidade, a ambição desmedida e matar os da sua família.", "Three things that ruin every chief: falsehood, overreaching, kin-slaying.", 186],
    ['irl', "Três marcas de toda a pessoa casta: firmeza, modéstia e sobriedade.", "Three things that characterise every chaste person: steadiness, modesty, sobriety.", 187],
    ['irl', "Três sinais de toda a pessoa irada: o rompante, o tremor e a palidez.", "Three things by which every angry person is known: an outburst of passion, trembling, growing pale.", 188],
    ['irl', "Três marcas de toda a pessoa paciente: a serenidade, o silêncio e o rubor.", "Three things that characterise every patient person: repose, silence, blushing.", 189],
    ['irl', "Três marcas de toda a pessoa altiva: a pompa, a ostentação na elegância e a exibição da riqueza.", "Three things that characterise every haughty person: pompousness, elegance, display of wealth.", 190],
    ['irl', "Três sinais de sabedoria: paciência, reserva e o dom da profecia.", "Three signs of wisdom: patience, closeness, the gift of prophecy.", 192],
    ['irl', "Três sinais de insensatez: a contenda, a discussão sem fim e agarrar-se a toda a gente.", "Three signs of folly: contention, wrangling, attachment to everybody.", 193],
    ['irl', "Três coisas que tornam sábio o tolo: o estudo, a firmeza e a docilidade.", "Three things that make a fool wise: learning, steadiness, docility.", 194],
    ['irl', "Três coisas que tornam tolo o sábio: a discussão, a ira e a embriaguez.", "Three things that make a wise man foolish: quarrelling, anger, drunkenness.", 195],
    ['irl', "Três coisas que mostram um homem bom: um dom especial, a coragem e a devoção.", "Three things that show every good man: a special gift, valour, piety.", 196],
    ['irl', "Três coisas que mostram um homem mau: a amargura, o ódio e a cobardia.", "Three things that show a bad man: bitterness, hatred, cowardice.", 197],
    ['irl', "Três coisas que põem os errantes a vaguear: a perseguição, a perda e a pobreza.", "Three things that set waifs a-wandering: persecution, loss, poverty.", 198],
    ['irl', "Três correntes que prendem a má inclinação: um pacto, uma regra e a lei.", "Three chains by which evil propensity is bound: a covenant, a rule, law.", 199],
    ['irl', "Três rochas a que se ata o bom comportamento: o mosteiro, o chefe e a família.", "Three rocks to which lawful behaviour is tied: a monastery, a chieftain, the family.", 200],
    ['irl', "Três coisas que fazem um rei: um pacto com outros reis, a festa de Tara e a abundância no seu reinado.", "Three things that constitute a king: a contract with other kings, the feast of Tara, abundance during his reign.", 202],
    ['irl', "Três irmãs da juventude: o desejo, a beleza e a generosidade.", "Three youthful sisters: desire, comeliness, generosity.", 206],
    ['irl', "Três irmãs bem-nascidas: a constância, a eloquência e a bondade.", "Three well-bred sisters: constancy, well-spokenness, kindliness.", 208],
    ['irl', "Três irmãs mal-nascidas: a ferocidade, a luxúria e a teimosia.", "Three ill-bred sisters: fierceness, lustfulness, obstinacy.", 209],
    ['irl', "Três irmãs da boa sorte: a boa educação, a generosidade e a alegria.", "Three sisters of good fortune: good breeding, liberality, mirth.", 210],
    ['irl', "Três irmãs da boa fama: a diligência, a prudência e a generosidade.", "Three sisters of good repute: diligence, prudence, bountifulness.", 211],
    ['irl', "Três irmãs da má fama: a preguiça, a mesquinhez e a avareza.", "Three sisters of ill repute: sloth, grudging, closefistedness.", 212],
    ['irl', "Três irmãs iradas: a blasfémia, a contenda e a linguagem grosseira.", "Three angry sisters: blasphemy, strife, foul-mouthedness.", 213],
    ['irl', "Três irmãs irreverentes: a insistência, a frivolidade e a leviandade.", "Three irreverent sisters: importunity, frivolity, flightiness.", 214],
    ['irl', "Três irmãs reverentes: a utilidade, a serenidade e a firmeza.", "Three reverent sisters: usefulness, an easy bearing, firmness.", 215],
    ['irl', "Três boas-vindas de uma estalagem: fartura, amabilidade e arte.", "Three welcomes of an alehouse: plenty, kindliness, art.", 225],
    ['irl', "Três piores serviços que se podem prestar: servir uma má mulher, um mau senhor e um mau ferreiro.", "Three services the worst a man can serve: serving a bad woman, a bad lord, a bad smith.", 226],
    ['irl', "Três melhores coisas numa casa: bois, gente e machados.", "Three things that are best in a house: oxen, men, axes.", 227],
    ['irl', "Três filhos que a castidade dá à sabedoria: a coragem, a generosidade e o riso.", "Three sons whom chastity bears to wisdom: valour, generosity, laughter.", 240],
    ['irl', "Três melhores coisas para um chefe: justiça, paz e um exército.", "Three things that are best for a chief: justice, peace, an army.", 242],
    ['irl', "Três piores coisas para um chefe: a preguiça, a traição e o mau conselho.", "Three things that are worst for a chief: sloth, treachery, evil counsel.", 243],
    ['irl', "Quatro mortes do julgamento: julgar com falsidade, julgar sem pena, julgar sem precedente e julgar sem conhecimento.", "Four deaths of judgment: giving it falsely, giving it without forfeiture, giving it without precedent, giving it without knowledge.", 244],
    ['irl', "Três amas da dignidade: uma bela figura, uma boa memória e a devoção.", "Three nurses of dignity: a fine figure, a good memory, piety.", 246],
    ['irl', "Três amas do ânimo exaltado: o orgulho, o galanteio e a embriaguez.", "Three nurses of high spirits: pride, wooing, drunkenness.", 247],
    ['irl', "Três coisas obscuras do mundo: guardar o que é de outro, ser fiador e criar o filho de outrem.", "Three dark things of the world: giving a thing into keeping, guaranteeing, fosterage.", 249],
    ['irl', "Três proibições da comida: comer sem dar graças, comer antes da hora e comer depois de um hóspede.", "Three prohibitions of food: eating it without giving thanks, eating it before its time, eating it after a guest.", 250],
    ['irl', "Quatro elementos da sabedoria: paciência, docilidade, sobriedade e eloquência.", "Four elements of wisdom: patience, docility, sobriety, well-spokenness.", 251],
    ['irl', "Quatro elementos da insensatez: a tolice, a parcialidade, a discussão e a linguagem grosseira.", "Four elements of folly: silliness, partiality, wrangling, foul language.", 252],
    ['irl', "Três interditos de um chefe: uma estalagem sem histórias, uma tropa sem arauto e uma grande companhia sem cães de caça.", "Three tabus of a chief: an alehouse without storytelling, a troop without a herald, a great company without wolfhounds.", 253],
    ['irl', "Três sinais de dignidade numa pessoa: uma bela figura, um porte livre e a eloquência.", "Three indications of dignity in a person: a fine figure, a free bearing, eloquence.", 254],
    ['irl', "Três cofres de fundo desconhecido: o de um chefe, o da Igreja e o de um poeta privilegiado.", "Three coffers whose depth is not known: the coffer of a chieftain, of the Church, of a privileged poet.", 255],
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
  const NUM_OF = new Map([[list[1], 201]]); // «Três velas» é a n.º 201 de Meyer
  NEW.forEach(([s, pt, en, num]) => {
    if (SOURCE_OF.has(pt)) return;
    list.push(pt);
    SOURCE_OF.set(pt, s);
    if (num) NUM_OF.set(pt, num);
    if (window.I18N_EN) window.I18N_EN[pt] = en;
  });
  /** Origem de uma tríade, com o número na edição de Meyer quando é irlandesa. */
  const label = t => {
    const s = SRC[SOURCE_OF.get(t)];
    if (!s) return '';
    const n = NUM_OF.get(t);
    return (EN() ? s.en : s.pt) + (n ? (EN() ? ` · no. ${n}` : ` · n.º ${n}`) : '');
  };
  window.triadSource = t => label(String(t).replace(/^"|"$/g, ''));
  const tr = t => (EN() && typeof window.t === 'function' ? window.t(t) : t);

  /** Mostra a tríade e, por baixo, a origem. */
  function show(el, t) {
    if (!el) return;
    el.textContent = `"${tr(t)}"`;
    let src = el.nextElementSibling && el.nextElementSibling.classList.contains('triad-src') ? el.nextElementSibling : null;
    if (!src) { src = document.createElement('p'); src.className = 'triad-src'; el.after(src); }
    const s = SRC[SOURCE_OF.get(t)];
    src.innerHTML = s ? `<span class="origin-tag origin-${s.tag}">${EN() ? { antigo: 'Ancient', medieval: 'Medieval', moderno: 'Modern' }[s.tag] : s.tag}</span> ${label(t)}` : '';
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
    if (s) { const p = document.createElement('span'); p.className = 'triad-src triad-src-inline'; p.textContent = `— ${label(t)}`; box.appendChild(p); }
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
