/* ============================================================
   Campo 3D das constelações (Prática › Constelações & antepassados)
   Pedido do RG a 2026-12-07; escolheu «A + B: livre e guiada».
   - Um campo em 3D (uma clareira com 12 pedras e um tabuleiro em anéis com o centro livre)
     onde se colocam as pessoas do círculo como bonecos.
   - Cada boneco tem frente e costas bem diferentes: à frente, rosto,
     mãos e um sinal dourado neutro (círculo com ponto, pedido do RG
     a 2026-12-08, sem runas); atrás, manto e capuz castanhos. Uma cunha
     dourada no chão mostra para onde olha. Quem já partiu fica deitado
     de costas (Hellinger, «O Amor do Espírito»).
   - Modo livre: arrastar, rodar pelo anel dourado, postura e notas.
   - Modo guiado: 6 passos (pergunta, representantes, colocar, sentir o
     campo, movimentos, imagem de solução), com pistas tiradas de
     Hellinger e de Michel Diviné; fecha com «podem sair dos papéis».
   As pessoas são as mesmas do círculo (AncAPI em js/34); o lugar no
   campo fica em p.f = {x, z, dir} (metros e graus; dir 0 = para o fundo).
   O Three.js (js/vendor-three.js) só é carregado quando o campo abre.
   ============================================================ */
(() => {
const A = window.AncAPI;
if (!A) return;
const $ = id => document.getElementById(id);
const { esc, T, RELS } = A;
const toast = m => A.toast(m);
const S = () => A.S;
const R = 4.6; // raio útil do campo, em metros

RELS.destino = ['O meu destino', 0, 'o'];
RELS.esquecido = ['Alguém esquecido', 2, 'o'];
RELS.partiu = ['Alguém que partiu', 2, 'o'];
RELS.crianca = ['Uma criança', -1, 'o'];
RELS.bebe = ['Um bebé', -1, 'o'];

/* Emoções: pequenas esferas que se põem no campo quando é preciso constelar
   um sentimento (o medo da família, um luto por fazer, um segredo que pesa). */
const EMOS = [['Medo', '#8fa3b8'], ['Raiva', '#e07a5f'], ['Tristeza', '#6f8fc9'], ['Culpa', '#a08a6c'], ['Vergonha', '#c98aa0'],
  ['Luto', '#6b6880'], ['Saudade', '#a596cc'], ['Amor', '#f0a5b8'], ['Alegria', '#f2d16b'], ['Paz', '#9fd3b5']];
/* Assuntos (pedido do RG, 2026-12-10): pequenas pirâmides para pôr no campo o que pesa na família
   sem ser uma pessoa nem uma emoção: um divórcio, o dinheiro, uma morte, um suicídio, um segredo…
   Os temas difíceis (TEMAS_CARE) mostram na ficha uma palavra de cuidado e as linhas de ajuda. */
const TEMAS = [['Relacionamento', '#d98ba0'], ['Divórcio', '#9c7bb5'], ['Dinheiro', '#d9b44a'], ['Trabalho', '#b08355'],
  ['Casa', '#a8664a'], ['Herança', '#c7a26a'], ['Doença', '#7fa38a'], ['Morte', '#5d5a6e'], ['Suicídio', '#46557a'],
  ['Perda de gravidez', '#c4a3b8'], ['Adoção', '#8fb3c9'], ['Migração', '#5f9ea0'], ['Guerra', '#9b4a3c'],
  ['Segredo', '#4b5563'], ['Vício', '#6e7f3a'], ['Abuso', '#7a4a5a']];
const TEMAS_CARE = {
  'Suicídio': 'Um suicídio na família é um peso grande e não é culpa de quem ficou. Dê a quem partiu um lugar no campo, com respeito, e vá ao seu ritmo. Se este tema lhe toca de perto, ou se pensa em fazer-se mal, fale hoje com alguém:',
  'Abuso': 'Olhe para isto ao seu ritmo e só até onde lhe fizer bem. Nada aqui obriga a perdoar nem a reconciliar: pôr o assunto no campo é só dar-lhe um lugar. Se precisar, fale com alguém:',
  'Vício': 'Um vício costuma ser a forma que alguém encontrou para aguentar uma dor. Olhe com respeito, sem julgar. Se precisar de ajuda, fale com alguém:',
  'Perda de gravidez': 'As crianças que não chegaram a nascer também pertencem à família. Pode dar-lhes um lugar no campo, com ternura. Se a dor pesar, fale com alguém:'
};

/* ——— Frases de solução (Hellinger e Diviné) ——— */
const SOL_PHRASES = [
  'Eu vejo-te.', 'Por favor.', 'Obrigado/a.', 'Sinto muito.',
  'Tu és o grande e eu sou o pequeno. Tu dás, eu tomo.',
  'Eu tomo a vida pelo preço que te custou.',
  'Tens um lugar no meu coração.', 'Tu pertences.',
  'O que é teu deixo contigo, com respeito.', 'Abençoa-me se eu ficar.'
];
const STEPS = ['Pergunta', 'Representantes', 'Colocar', 'Sentir o campo', 'Movimentos', 'Imagem de solução'];

/* ——— Lugar de cada pessoa no campo ——— */
const ME = 'eu';
function fOf(p) {
  if (p.id === ME) {
    const s = S();
    if (!s.meF) s.meF = { x: ((s.meX ?? 50) - 50) / 50 * 3.6, z: ((s.meY ?? 74) - 50) / 50 * 3.6, dir: 0 };
    return s.meF;
  }
  if (!p.f) {
    const x = ((p.x ?? 50) - 50) / 50 * 3.6, z = ((p.y ?? 50) - 50) / 50 * 3.6;
    const m = fOf(meP());
    // por omissão olha para mim
    p.f = { x, z, dir: norm(Math.atan2(m.x - x, -(m.z - z)) * 180 / Math.PI) };
  }
  return p.f;
}
const meP = () => ({ id: ME, rel: 'eu', name: '', side: 'me', pose: S().mePose, head: S().meHead || 0, gest: S().meGest || '', note: S().meNote || '' });
const poseOf = p => p.pose || (p.dead ? 'lie' : 'stand');
// para onde olha: o corpo (dir) mais a cabeça, que pode rodar à parte
const gazeOf = p => { const f = posOf(p); return ((Math.round(f.dir + (p.head || 0)) % 360) + 360) % 360; };
const FEM = ['mae', 'avo_mf', 'avo_pf', 'bisavo_f', 'tia', 'irma', 'filha', 'mae_bio'];
const MASC = ['pai', 'avo_mm', 'avo_pm', 'bisavo_m', 'tio', 'irmao', 'filho', 'pai_bio'];
// tamanho: adulto, criança ou bebé (p.small vem da versão anterior)
const ageOf = p => p.age || (p.small === true ? 'child' : p.small === false ? 'adult' : p.rel === 'bebe' ? 'baby' : ['filha', 'filho', 'crianca'].includes(p.rel) ? 'child' : 'adult');
const scaleOf = p => p.id === ME ? 1 : ({ adult: 1, child: .72, baby: .5 })[ageOf(p)] || 1;
const emos = () => S().emos || (S().emos = []);
// as emoções que se veem agora (no «Antes», só as que estavam na imagem guardada)
const emosNow = () => peek ? emos().filter(e => G() && G()[peek] && G()[peek][e.id]) : emos();
// isEmo: tudo o que não é pessoa (emoções e assuntos); isTema: só os assuntos (pirâmides)
const isEmo = p => !!p && (p.kind === 'emo' || p.kind === 'tema');
const isTema = p => !!p && p.kind === 'tema';
const listOf = e => isTema(e) ? TEMAS : EMOS;
const dotOf = (e, col) => `<i class="cf-emo-dot${isTema(e) ? ' is-tema' : ''}" style="background:${esc(col)}" aria-hidden="true"></i>`;
const nameOf = p => p.id === ME ? T('Eu') : isEmo(p) ? emoName(p) : (p.name || A.roleName(p));
const G = () => S().guide;
const guided = () => mode === 'guide' && G() && G().active;
function shown() {
  const all = [meP(), ...S().people];
  if (!guided()) return all;
  const who = new Set(G().who || []);
  return all.filter(p => p.id === ME || who.has(p.id));
}
const findF = id => id === ME ? meP() : S().people.find(p => p.id === id) || emos().find(e => e.id === id);
const clampR = (x, z) => { const d = Math.hypot(x, z); return d > R ? [x / d * R, z / d * R] : [x, z]; };
const norm = a => ((Math.round(a) % 360) + 360) % 360;
const dirTo = (a, b) => norm(Math.atan2(b.x - a.x, -(b.z - a.z)) * 180 / Math.PI);

let mode = 'free', sel = null, peek = null, emoPop = false, temaPop = false; // peek: 'init' | 'sol' mostra uma imagem guardada

/* ——— Three.js a pedido ——— */
let threeP = null;
function loadThree() {
  if (window.THREE) return Promise.resolve(window.THREE);
  if (threeP) return threeP;
  threeP = new Promise((ok, fail) => {
    const inline = document.querySelector('script[type="text/x-lazy"][data-src="js/vendor-three.js"]');
    const s = document.createElement('script');
    if (inline) { s.textContent = inline.textContent; document.head.appendChild(s); return window.THREE ? ok(window.THREE) : fail(new Error('three')); }
    s.src = 'js/vendor-three.js';
    s.onload = () => window.THREE ? ok(window.THREE) : fail(new Error('three'));
    s.onerror = () => { threeP = null; fail(new Error('three')); };
    document.head.appendChild(s);
  });
  return threeP;
}

/* ============================================================
   Cena
   ============================================================ */
const COL = { m: 0xa78bfa, p: 0x60a5fa, o: 0x4ade80, me: 0xf2c14e, fate: 0xfff1c2 };
let K = null; // tudo o que é do Three.js
function colorOf(p) { return p.rel === 'destino' ? COL.fate : COL[p.id === ME ? 'me' : (p.side || 'o')] || COL.o; }

/* Chão como um tabuleiro de constelações: anéis concêntricos em cores suaves
   (amarelo-claro por fora, verde-oliva, lilás, índigo e o centro dourado),
   divididos em quartos por linhas finas. Exemplo enviado pelo RG a 2026-12-07. */
const RINGS = [[5.2, '#ece4bd'], [4.5, '#ddd29e'], [3.85, '#bcc08e'], [3.2, '#a3a872'], [2.55, '#c4b8de'], [1.95, '#a596cc'], [1.35, '#5e52a3'], [.7, '#dcb550']];
function groundTex(THREE) {
  const s = 1024, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  const k = s / 2 / (R + .6), m = s / 2;
  for (const [r, col] of RINGS) { g.fillStyle = col; g.beginPath(); g.arc(m, m, r * k, 0, 7); g.fill(); }
  // um pouco de textura, para não parecer plástico
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '40,30,20'},${.03 + rnd() * .04})`; g.beginPath(); g.arc(rnd() * s, rnd() * s, 1 + rnd() * 4, 0, 7); g.fill(); }
  // contornos finos dos anéis e borda
  g.strokeStyle = 'rgba(60,45,25,.35)'; g.lineWidth = 2;
  for (const [r] of RINGS.slice(1)) { g.beginPath(); g.arc(m, m, r * k, 0, 7); g.stroke(); }
  g.strokeStyle = 'rgba(120,80,30,.55)'; g.lineWidth = 3; g.beginPath(); g.arc(m, m, 4.95 * k, 0, 7); g.stroke();
  // quartos: linhas finas do centro à borda, nos pontos cardeais
  g.strokeStyle = 'rgba(60,45,25,.35)'; g.lineWidth = 2;
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; g.beginPath(); g.moveTo(m + Math.cos(a) * .7 * k, m + Math.sin(a) * .7 * k); g.lineTo(m + Math.cos(a) * 4.95 * k, m + Math.sin(a) * 4.95 * k); g.stroke(); }
  // N, E, S e O junto às marcas dos pontos cardeais
  g.fillStyle = 'rgba(70,52,25,.8)'; g.font = `700 ${Math.round(.42 * k)}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], [T('O'), -1, 0]].forEach(([t, x, z]) => g.fillText(t, m + x * 3.72 * k, m + z * 3.72 * k));
  // círculo dourado no centro
  g.strokeStyle = 'rgba(120,80,20,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(m, m, .5 * k, 0, 7); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function chestTex(THREE, hex) {
  const s = 128, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  g.fillStyle = hex; g.fillRect(0, 0, s, s);
  const cx = s / 2, cy = s * .42; // sinal neutro: círculo dourado com ponto (o RG não quis runas nos bonecos)
  const n = parseInt(hex.slice(1), 16), lum = (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255;
  const ink = lum > .6 ? '#6b4a12' : '#f2c14e'; // numa túnica clara (o «Eu» dourado) o sinal fica castanho para se ver
  g.strokeStyle = ink; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, 22, 0, Math.PI * 2); g.stroke();
  g.fillStyle = ink; g.beginPath(); g.arc(cx, cy, 7, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* Pontos cardeais e elementos. O Norte fica ao fundo do campo (-z). */
const CARDINALS = [
  { key: 'N', name: 'Norte', x: 0, z: -1, el: 'Terra' },
  { key: 'E', name: 'Este', x: 1, z: 0, el: 'Ar' },
  { key: 'S', name: 'Sul', x: 0, z: 1, el: 'Fogo' },
  { key: 'O', name: 'Oeste', x: -1, z: 0, el: 'Água' }
];
/* Marcas dos pontos cardeais (N, E, S, O). «runas» é a escolha do RG (2026-12-07):
   Isa a Norte (o gelo), Dagaz a Este (a aurora), Sowilo a Sul (o Sol), Laguz a Oeste (a água). */
const CARD_SETS = {
  runas: { label: 'Runas: Isa, Dagaz, Sowilo, Laguz', guide: 'rune', marks: [['ᛁ', 'Isa', 'isa'], ['ᛞ', 'Dagaz', 'dagaz'], ['ᛊ', 'Sowilo', 'sowilo'], ['ᛚ', 'Laguz', 'laguz']] },
  runas2: { label: 'Outras runas: Algiz, Dagaz, Sowilo, Othala', guide: 'rune', marks: [['ᛉ', 'Algiz', 'algiz'], ['ᛞ', 'Dagaz', 'dagaz'], ['ᛊ', 'Sowilo', 'sowilo'], ['ᛟ', 'Othala', 'othala']] },
  ogham: { label: 'Ogham: Ioho, Beith, Duir, Saille', guide: 'tree', marks: [['ᚔ', 'Ioho', 'ioho'], ['ᚁ', 'Beith', 'beith'], ['ᚇ', 'Duir', 'duir'], ['ᚄ', 'Saille', 'saille']] }
};
const cardSet = () => CARD_SETS[S().cardSet] || CARD_SETS.runas;
const markOf = i => { const m = cardSet().marks[i]; return { glyph: m[0], name: m[1], stroke: m[2] }; };
// Traços de cada marca numa grelha de 0 a 1 (desenhados à mão: o canvas pode não ter letra rúnica nem Ogham)
const ogh = (side, n) => Array.from({ length: n }, (_, i) => { const y = .28 + i * .11; return side === 'r' ? [[.5, y], [.8, y]] : side === 'l' ? [[.2, y], [.5, y]] : [[.22, y], [.78, y]]; });
const RUNE_STROKES = {
  isa: [[[.5, .05], [.5, .95]]],
  laguz: [[[.38, .05], [.38, .95]], [[.38, .05], [.74, .4]]],
  dagaz: [[[.18, .1], [.18, .9], [.82, .1], [.82, .9], [.18, .1]]],
  sowilo: [[[.68, .05], [.3, .42], [.7, .58], [.32, .95]]],
  algiz: [[[.5, .05], [.5, .95]], [[.5, .45], [.18, .1]], [[.5, .45], [.82, .1]]],
  othala: [[[.5, .05], [.8, .4], [.22, .95]], [[.5, .05], [.2, .4], [.78, .95]]],
  // Ogham: um tronco vertical com os traços (Beith 1 à direita, Saille 4 à direita, Duir 3 à esquerda, Ioho 5 a atravessar)
  beith: [[[.5, .02], [.5, .98]], ...ogh('r', 1)],
  saille: [[[.5, .02], [.5, .98]], ...ogh('r', 4)],
  duir: [[[.5, .02], [.5, .98]], ...ogh('l', 3)],
  ioho: [[[.5, .02], [.5, .98]], ...ogh('x', 5)]
};
function runeGlyphTex(THREE, key, plate) {
  const s = 128, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  if (plate) { g.fillStyle = '#4a4e55'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = 'rgba(242,193,78,.5)'; g.lineWidth = 3; g.stroke(); }
  g.strokeStyle = '#f2c14e'; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(242,193,78,.6)'; g.shadowBlur = 8;
  for (const line of RUNE_STROKES[key]) { g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo : g.moveTo).call(g, 14 + x * 100, 14 + y * 100)); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/* Em que quarto está um lugar: um dos pontos cardeais, ou o centro dourado */
function quarterOf(f) {
  if (Math.hypot(f.x, f.z) < .7) return null;
  const a = Math.atan2(f.x, -f.z) * 180 / Math.PI; // 0 = Norte, 90 = Este
  return CARDINALS[Math.round((((a % 360) + 360) % 360) / 90) % 4];
}
const quarterWord = f => { const q = quarterOf(f); return q ? `${T('no')} ${T(q.name)} (${T(q.el)})` : T('no centro'); };
/* Abre a ficha da marca: a runa no guia das runas, a letra Ogham no guia das árvores */
function openMark(i) {
  const m = markOf(i);
  if (cardSet().guide === 'tree') { if (typeof window.openTreeInGuide === 'function') window.openTreeInGuide(m.name); return; }
  switchTab('runelore');
  const find = (n = 0) => {
    const card = [...document.querySelectorAll('#tab-runelore .rl-card')].find(c => c.querySelector('.rl-name')?.textContent.trim() === m.name);
    if (!card) { if (n < 20) setTimeout(() => find(n + 1), 100); return; }
    // abre a ficha completa da runa (o mesmo painel da grelha do guia)
    if (typeof window.openFichaFor === 'function') window.openFichaFor(card); else card.scrollIntoView({ block: 'center' });
  };
  requestAnimationFrame(() => find());
}

function initScene(THREE) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  } catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.className = 'cf-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', T('Campo da constelação em 3D. Toque numa pessoa para a escolher e arraste-a; rode-a pelo anel dourado. Com o teclado: Tab escolhe, setas movem, Q e E rodam.'));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c1511);
  scene.fog = new THREE.Fog(0x0c1511, 16, 32);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 100);
  scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x2a2014, 0.9));
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.1);
  sun.position.set(-4, 9, 5); sun.castShadow = true;
  const small = matchMedia('(max-width: 640px)').matches;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 }); sun.shadow.bias = -0.0004;
  scene.add(sun);
  // luz quente e suave sobre o centro dourado (o centro fica livre para pôr pessoas)
  const glow = new THREE.PointLight(0xffd27a, 3, 7, 1.6); glow.position.set(0, 1.6, 0); scene.add(glow);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(R + .6, 96), new THREE.MeshStandardMaterial({ map: groundTex(THREE), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + .65, R + .95, .25, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x2b2a22, roughness: 1, side: THREE.DoubleSide }));
  rim.position.y = -.12; scene.add(rim);
  const outer = new THREE.Mesh(new THREE.CircleGeometry(40, 32), new THREE.MeshStandardMaterial({ color: 0x0f1a13, roughness: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -.25; scene.add(outer);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f7270, roughness: .95, flatShading: true });
  const stoneGeo = new THREE.DodecahedronGeometry(.28, 0);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, rr = R + .65, card = i % 3 === 0;
    if (card) continue;
    const h = .45 + ((i * 37) % 7) / 20;
    const st = new THREE.Mesh(stoneGeo, stoneMat);
    st.scale.set(.75, h / .28 * .5 + .6, .55); st.position.set(Math.cos(a) * rr, h * .45, Math.sin(a) * rr);
    st.rotation.y = -a; st.castShadow = true; scene.add(st);
  }
  const cardG = new THREE.Group(); scene.add(cardG);
  const treeMat = new THREE.MeshStandardMaterial({ color: 0x14261a, roughness: 1, flatShading: true });
  const trees = [];
  for (let i = 0; i < 30; i++) {
    const a = i / 30 * Math.PI * 2, d = R + 3.6 + (i * 53 % 5) * .6, h = 3 + (i * 31 % 4);
    const tr = new THREE.Mesh(new THREE.ConeGeometry(.9 + (i % 3) * .2, h, 7), treeMat);
    tr.position.set(Math.cos(a) * d, h / 2 - .2, Math.sin(a) * d); tr.userData.a = a; scene.add(tr); trees.push(tr);
  }
  // anel de rotação da pessoa escolhida
  const sr = new THREE.Group(); sr.visible = false;
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xf2c14e });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.62, .03, 8, 64), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = .03; sr.add(ring);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.11, 20, 12), new THREE.MeshStandardMaterial({ color: 0xf2c14e, emissive: 0xf2c14e, emissiveIntensity: .6 }));
  knob.position.set(0, .07, -.62); sr.add(knob);
  // zona larga e invisível para apanhar o anel com o dedo
  const grab = new THREE.Mesh(new THREE.RingGeometry(.48, .95, 48), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
  grab.rotation.x = -Math.PI / 2; grab.position.y = .04; sr.add(grab);
  ring.userData.ring = knob.userData.ring = grab.userData.ring = true;
  scene.add(sr);

  const geo = {
    base: new THREE.CylinderGeometry(.32, .36, .08, 40),
    torso: new THREE.CylinderGeometry(.15, .26, .95, 40),
    cloak: new THREE.CylinderGeometry(.18, .31, 1.0, 40, 1, true, -Math.PI * .62, Math.PI * 1.24),
    hood: new THREE.SphereGeometry(.2, 32, 16, -Math.PI * .08, Math.PI * 1.16, 0, Math.PI * .62),
    head: new THREE.SphereGeometry(.16, 32, 20), eye: new THREE.SphereGeometry(.022, 12, 8), nose: new THREE.ConeGeometry(.03, .09, 10),
    hand: new THREE.SphereGeometry(.05, 12, 8), chest: new THREE.PlaneGeometry(.24, .24), clasp: new THREE.TorusGeometry(.045, .012, 8, 20),
    wedge: new THREE.CircleGeometry(1.05, 24, Math.PI / 2 - .34, .68), tip: new THREE.CircleGeometry(.14, 3),
    lieMark: new THREE.RingGeometry(.7, .76, 48), hit: new THREE.CylinderGeometry(.42, .42, 1.4, 12),
    skirt: new THREE.CylinderGeometry(.27, .38, .32, 40, 1, true), braid: new THREE.CapsuleGeometry(.055, .42, 6, 12),
    shoulders: new THREE.CapsuleGeometry(.07, .3, 6, 12), beard: new THREE.SphereGeometry(.11, 20, 12, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5),
    gazeDot: new THREE.SphereGeometry(.028, 8, 6), staff: new THREE.CylinderGeometry(.018, .022, 1.35, 8), arm: new THREE.CapsuleGeometry(.045, .3, 6, 10)
  };
  const mat = {
    cloak: new THREE.MeshStandardMaterial({ color: 0x5a3f2a, roughness: .9, side: THREE.DoubleSide }),
    cloakOld: new THREE.MeshStandardMaterial({ color: 0x8d877e, roughness: .9, side: THREE.DoubleSide }),
    hair: new THREE.MeshStandardMaterial({ color: 0x4a2e1c, roughness: .8 }), beard: new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: .9 }),
    hairOld: new THREE.MeshStandardMaterial({ color: 0xdedad2, roughness: .8 }), staff: new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: .8 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xe9cfae, roughness: .6 }),
    eye: new THREE.MeshStandardMaterial({ color: 0x1c140c, roughness: .4 }),
    clasp: new THREE.MeshStandardMaterial({ color: 0xc9a54a, metalness: .6, roughness: .35 }),
    wedge: new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: .3, depthWrite: false }),
    tip: new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: .85, depthWrite: false }),
    hit: new THREE.MeshBasicMaterial({ visible: false }),
    gaze: new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: .9 }),
    fate: new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xf2c14e, emissiveIntensity: .35, transparent: true, opacity: .8 }),
    cache: {}
  };
  // brilho suave no quarto onde está a pessoa escolhida
  const qGlow = new THREE.Mesh(new THREE.RingGeometry(.72, R + .3, 48, 1, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide }));
  qGlow.rotation.x = -Math.PI / 2; qGlow.position.y = .011; qGlow.visible = false; scene.add(qGlow);
  const cGlow = new THREE.Mesh(new THREE.CircleGeometry(.7, 40), qGlow.material);
  cGlow.rotation.x = -Math.PI / 2; cGlow.position.y = .011; cGlow.visible = false; scene.add(cGlow);
  K = { THREE, renderer, canvas, scene, camera, sun, sr, knob, trees, geo, mat, figs: new Map(), lines: [], cardG, qGlow, cGlow,
    cam: { az: .32, el: .78, dist: 12.5, tx: 0, tz: .2 }, ray: new THREE.Raycaster(), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0) };
  buildCardinals();
  wireInput();
  return K;
}
/* Pedras dos pontos cardeais: cinzento-escuro, com a marca em dourado nas duas faces e numa placa no chão */
function buildCardinals() {
  const { THREE, cardG } = K;
  while (cardG.children.length) cardG.remove(cardG.children[0]);
  const cardMat = new THREE.MeshStandardMaterial({ color: 0x555a61, roughness: .85 });
  const slab = new THREE.CylinderGeometry(.34, .42, 1.15, 7);
  CARDINALS.forEach((c, i) => {
    const m = markOf(i), a = Math.atan2(c.z, c.x), rr = R + .7;
    const st = new THREE.Mesh(slab, cardMat);
    st.scale.set(1, 1, .55); st.position.set(c.x * rr, .55, c.z * rr); st.rotation.y = -a + Math.PI / 2; st.castShadow = st.receiveShadow = true; cardG.add(st);
    const tex = runeGlyphTex(THREE, m.stroke);
    for (const side of [1, -1]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      pl.position.set(c.x * (rr - side * .2), .62, c.z * (rr - side * .2));
      pl.lookAt(side > 0 ? 0 : c.x * 99, .62, side > 0 ? 0 : c.z * 99);
      cardG.add(pl);
    }
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(.6, .6), new THREE.MeshStandardMaterial({ map: runeGlyphTex(THREE, m.stroke, true), transparent: true, roughness: .8, depthWrite: false }));
    gl.rotation.x = -Math.PI / 2; gl.rotation.z = -a - Math.PI / 2; gl.position.set(c.x * (R + .05), .02, c.z * (R + .05)); cardG.add(gl);
    cardG.children.slice(-4).forEach(o => { o.userData.card = i + 1; });
  });
  requestRender();
}
function matFor(kind, hex, dead) {
  const key = kind + hex + (dead ? 'd' : '');
  const { THREE, mat } = K;
  if (mat.cache[key]) return mat.cache[key];
  const c = new THREE.Color(hex);
  let m;
  if (kind === 'base') m = new THREE.MeshStandardMaterial({ color: c, roughness: .5, metalness: .1, emissive: c, emissiveIntensity: .12 });
  else if (kind === 'tunic') { const t = c.clone().lerp(new THREE.Color(0xffffff), .15); if (dead) t.lerp(new THREE.Color(0x9aa39e), .45); m = new THREE.MeshStandardMaterial({ color: t, roughness: .7 }); }
  else if (kind === 'chest') { const t = c.clone().lerp(new THREE.Color(0xffffff), .15); if (dead) t.lerp(new THREE.Color(0x9aa39e), .45); m = new THREE.MeshStandardMaterial({ map: chestTex(THREE, '#' + t.getHexString()), roughness: .7 }); }
  else if (kind === 'mark') m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, side: THREE.DoubleSide });
  return (mat.cache[key] = m);
}
function makeFigure(p) {
  const { THREE, geo, mat } = K;
  const fig = new THREE.Group(), body = new THREE.Group();
  fig.add(body);
  const col = colorOf(p), fate = p.rel === 'destino', pose = poseOf(p), dead = !!p.dead;
  body.scale.setScalar(scaleOf(p));
  const add = (g, m, pos, shadow = true) => { const x = new THREE.Mesh(g, m); if (pos) x.position.set(...pos); if (shadow) { x.castShadow = true; x.receiveShadow = true; } body.add(x); return x; };
  const base = add(geo.base, matFor('base', col), [0, .04, 0]);
  const tunic = fate ? mat.fate : matFor('tunic', col, dead);
  add(geo.torso, tunic, [0, .55, 0]);
  add(geo.head, fate ? mat.fate : mat.skin, [0, 1.18, 0]);
  // a cabeça roda à parte do corpo (p.head, em graus)
  const headG = new THREE.Group(); body.add(headG);
  const addH = (g, m, pos, shadow = true) => { const x = add(g, m, pos, shadow); body.remove(x); headG.add(x); return x; };
  const old = !fate && p.id !== ME && A.genOf(p) >= 2, fem = FEM.includes(p.rel), masc = MASC.includes(p.rel);
  if (!fate) {
    const cloak = old ? mat.cloakOld : mat.cloak;
    const ch = add(geo.chest, matFor('chest', col, dead), [0, .72, -.205], false); ch.rotation.set(-.09, Math.PI, 0);
    add(geo.cloak, cloak, [0, .54, 0]);
    addH(geo.hood, cloak, [0, 1.2, 0]);
    add(geo.clasp, mat.clasp, [0, .98, .2], false);
    for (const sx of [-.055, .055]) addH(geo.eye, mat.eye, [sx, 1.2, -.148], false);
    const n = addH(geo.nose, mat.skin, [0, 1.16, -.18], false); n.rotation.x = -Math.PI / 2;
    // mulher: saia mais aberta e trança; homem: ombros largos e barba curta
    if (fem) {
      add(geo.skirt, matFor('tunic', col, dead), [0, .2, 0]);
      const hair = addH(geo.braid, old ? mat.hairOld : mat.hair, [0, .93, .2]); hair.rotation.x = .12;
    } else if (masc) {
      const sh = add(geo.shoulders, matFor('tunic', col, dead), [0, .97, 0]); sh.rotation.z = Math.PI / 2;
      addH(geo.beard, old ? mat.hairOld : mat.beard, [0, 1.12, -.08]);
    }
    // os mais velhos: bordão e o corpo um pouco curvado
    if (old) { const st = add(geo.staff, mat.staff, [.3, .68, -.1]); st.rotation.z = -.05; }
    // gestos: mãos ao lado, no coração, estendidas para a frente ou no rosto
    const gest = p.gest || '';
    const hands = gest === 'heart' ? [[-.1, .55, -.2], [-.04, .84, -.22]] : gest === 'face' ? [[-.075, 1.13, -.2], [.075, 1.13, -.2]] : gest === 'reach' ? [[-.1, .55, -.2], [.13, .9, -.62]] : [[-.1, .55, -.2], [.1, .55, -.2]];
    for (const h of hands) (gest === 'face' ? addH : add)(geo.hand, mat.skin, h, false);
    if (gest === 'reach') { const arm = add(geo.arm, matFor('tunic', col, dead), [.12, .9, -.36]); arm.rotation.x = Math.PI / 2; }
  }
  headG.rotation.y = -(p.head || 0) * Math.PI / 180;
  const hit = new THREE.Mesh(geo.hit, mat.hit); hit.position.y = .7; body.add(hit);
  const wedge = new THREE.Mesh(geo.wedge, mat.wedge); wedge.rotation.x = -Math.PI / 2; wedge.position.y = .012; fig.add(wedge);
  const tip = new THREE.Mesh(geo.tip, mat.tip); tip.rotation.set(-Math.PI / 2, 0, Math.PI / 2); tip.position.set(0, .014, -.52 * scaleOf(p) - .1); fig.add(tip);
  if (pose === 'lie') {
    body.rotation.x = Math.PI / 2; body.position.set(0, .24, -.6); base.visible = false; wedge.visible = tip.visible = false;
    const mk = new THREE.Mesh(geo.lieMark, matFor('mark', col)); mk.rotation.x = -Math.PI / 2; mk.position.set(0, .015, -.6); mk.scale.set(.75, 1.25, 1); fig.add(mk);
    hit.rotation.x = 0;
  } else if (pose === 'kneel') {
    // de joelhos: o corpo desce e a base fica no chão
    body.remove(base); fig.add(base); base.scale.setScalar(scaleOf(p));
    body.position.y = -.3 * scaleOf(p);
  } else if (pose === 'bow') {
    // a vénia inclina o corpo para a frente; a base fica no chão
    body.remove(base); fig.add(base); base.scale.setScalar(scaleOf(p));
    body.rotation.x = -.5; body.position.set(0, .06, .12);
  }
  if (old && pose === 'stand') body.rotation.x = -.08;
  // quem partiu e está de pé fica meio transparente, como uma presença suave
  if (dead && pose !== 'lie') body.traverse(o => { if (o.isMesh && o.material !== mat.hit) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .5; o.castShadow = false; } });
  fig.traverse(o => { o.userData.fid = p.id; });
  K.scene.add(fig);
  return fig;
}
const sig = p => isEmo(p) ? `${p.kind}|${p.col}` : [colorOf(p), poseOf(p), !!p.dead, scaleOf(p), p.rel === 'destino', p.rel, p.of || '', p.head || 0, p.gest || ''].join('|');
/* Uma emoção: esfera pequena, na sua cor, a pairar um pouco acima do chão */
function makeOrb(p) {
  if (isTema(p)) return makePyramid(p);
  const { THREE, geo } = K;
  if (!geo.orb) { geo.orb = new THREE.SphereGeometry(.19, 28, 18); geo.orbFoot = new THREE.CircleGeometry(.26, 28); geo.orbHit = new THREE.SphereGeometry(.38, 10, 8); }
  const fig = new THREE.Group(), c = new THREE.Color(p.col || '#a596cc');
  const ball = new THREE.Mesh(geo.orb, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .4, roughness: .3, transparent: true, opacity: .93 }));
  ball.position.y = .36; ball.castShadow = true; fig.add(ball);
  const foot = new THREE.Mesh(geo.orbFoot, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .4, depthWrite: false }));
  foot.rotation.x = -Math.PI / 2; foot.position.y = .013; fig.add(foot);
  const hit = new THREE.Mesh(geo.orbHit, K.mat.hit); hit.position.y = .36; fig.add(hit);
  fig.traverse(o => { o.userData.fid = p.id; });
  K.scene.add(fig);
  return fig;
}
/* Um assunto: pirâmide de pedra pequena, na sua cor, com o vértice dourado */
function makePyramid(p) {
  const { THREE, geo } = K;
  if (!geo.pyr) {
    geo.pyr = new THREE.ConeGeometry(.24, .4, 4, 1); geo.pyr.rotateY(Math.PI / 4);
    geo.pyrTip = new THREE.ConeGeometry(.064, .1, 4, 1); geo.pyrTip.rotateY(Math.PI / 4);
    geo.pyrFoot = new THREE.PlaneGeometry(.5, .5); geo.pyrHit = new THREE.SphereGeometry(.38, 10, 8);
  }
  const fig = new THREE.Group(), c = new THREE.Color(p.col || '#c7a26a');
  const body = new THREE.Mesh(geo.pyr, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .18, roughness: .75, flatShading: true }));
  body.position.y = .2; body.castShadow = true; fig.add(body);
  const tip = new THREE.Mesh(geo.pyrTip, new THREE.MeshStandardMaterial({ color: 0xf2c14e, emissive: 0xf2c14e, emissiveIntensity: .35, roughness: .35, metalness: .4, flatShading: true }));
  tip.position.y = .35; fig.add(tip);
  const foot = new THREE.Mesh(geo.pyrFoot, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .35, depthWrite: false }));
  foot.rotation.x = -Math.PI / 2; foot.position.y = .013; fig.add(foot);
  const hit = new THREE.Mesh(geo.pyrHit, K.mat.hit); hit.position.y = .25; fig.add(hit);
  fig.traverse(o => { o.userData.fid = p.id; });
  K.scene.add(fig);
  return fig;
}
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function syncFigures(animate = false) {
  if (!K) return;
  const list = [...shownNow(), ...emosNow()];
  const keep = new Set(), moves = [];
  if (K.tween) { cancelAnimationFrame(K.tween.raf); K.tween = null; }
  for (const p of list) {
    const s = sig(p);
    let e = K.figs.get(p.id);
    if (e && e.sig !== s) { const o = e.obj; K.scene.remove(o); e = { obj: isEmo(p) ? makeOrb(p) : makeFigure(p), sig: s }; e.obj.position.copy(o.position); e.obj.rotation.y = o.rotation.y; K.figs.set(p.id, e); }
    const isNew = !e;
    if (!e) { e = { obj: isEmo(p) ? makeOrb(p) : makeFigure(p), sig: s }; K.figs.set(p.id, e); }
    const f = posOf(p), r = isEmo(p) ? 0 : -f.dir * Math.PI / 180;
    // movimento suave: desliza do lugar antigo para o novo (menos de 1 s)
    if (animate && !isNew && !reduceMotion() && (Math.hypot(e.obj.position.x - f.x, e.obj.position.z - f.z) > .02 || Math.abs(e.obj.rotation.y - r) > .01)) {
      let dr = r - e.obj.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      moves.push({ o: e.obj, fx: e.obj.position.x, fz: e.obj.position.z, fr: e.obj.rotation.y, tx: f.x, tz: f.z, dr });
    } else { e.obj.position.set(f.x, 0, f.z); e.obj.rotation.y = r; }
    keep.add(p.id);
  }
  for (const [id, e] of K.figs) if (!keep.has(id)) { K.scene.remove(e.obj); K.figs.delete(id); }
  if (moves.length) {
    const t0 = performance.now(), dur = 850, ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    K.sr.visible = false; if (K.gaze) K.gaze.visible = false;
    const step = now => {
      const k = ease(Math.min(1, (now - t0) / dur));
      for (const m of moves) { m.o.position.set(m.fx + (m.tx - m.fx) * k, 0, m.fz + (m.tz - m.fz) * k); m.o.rotation.y = m.fr + m.dr * k; }
      draw();
      if (k < 1) K.tween.raf = requestAnimationFrame(step); else { K.tween = null; syncFigures(); }
    };
    K.tween = { raf: requestAnimationFrame(step) };
    return;
  }
  drawGaze(list);
  const sp = sel && list.find(p => p.id === sel);
  K.sr.visible = !!sp && !peek;
  if (sp) { const f = posOf(sp); K.sr.position.set(f.x, 0, f.z); K.sr.rotation.y = -f.dir * Math.PI / 180; K.knob.visible = !isEmo(sp) && poseOf(sp) !== 'lie'; K.sr.scale.setScalar(isEmo(sp) ? .6 : 1); }
  const q = sp && !peek ? quarterOf(posOf(sp)) : undefined;
  K.qGlow.visible = !!q; K.cGlow.visible = q === null;
  // no plano do chão, o ângulo θ vai para (cos θ, -sin θ): o Norte (-z) é θ = 90°
  if (q) K.qGlow.rotation.z = Math.atan2(-q.z, q.x) - Math.PI / 4;
  requestRender();
}
/* Linha dourada do olhar: do rosto de cada um até quem ele olha */
const headY = p => poseOf(p) === 'lie' ? .3 : poseOf(p) === 'kneel' ? .9 * scaleOf(p) : .1 + 1.1 * scaleOf(p);
function drawGaze(list) {
  if (K.gaze) K.scene.remove(K.gaze);
  K.gaze = new K.THREE.Group(); K.scene.add(K.gaze);
  K.gaze.visible = S().gazeLines !== false;
  if (!K.gaze.visible) return;
  const people = list.filter(p => !isEmo(p));
  for (const p of people) {
    const b = looksAt(p, people); if (!b) continue;
    const a = posOf(p), c = posOf(b.q);
    // contas douradas ao longo do olhar (uma linha de WebGL tem sempre 1 px e quase não se vê)
    const A0 = new K.THREE.Vector3(a.x, headY(p), a.z), B0 = new K.THREE.Vector3(c.x, isTema(b.q) ? .28 : isEmo(b.q) ? .36 : headY(b.q), c.z);
    const n = Math.max(2, Math.round(A0.distanceTo(B0) / .2));
    for (let i = 1; i < n; i++) { const d = new K.THREE.Mesh(K.geo.gazeDot, K.mat.gaze); d.position.lerpVectors(A0, B0, i / n); K.gaze.add(d); }
  }
}
/* Com «Antes/Depois» mostra-se uma imagem guardada, sem mexer nos lugares atuais */
function posOf(p) {
  if (peek && G() && G()[peek] && G()[peek][p.id]) return G()[peek][p.id];
  return fOf(p);
}
function shownNow() {
  const list = shown();
  if (peek && G() && G()[peek]) return list.filter(p => G()[peek][p.id]);
  return list;
}

/* ——— Câmara e desenho ——— */
let raf = 0;
function requestRender() { if (!raf) raf = requestAnimationFrame(draw); }
function placeCamera() {
  const { camera, cam } = K;
  const ce = Math.cos(cam.el);
  camera.position.set(cam.tx + cam.dist * Math.sin(cam.az) * ce, cam.dist * Math.sin(cam.el), cam.tz + cam.dist * Math.cos(cam.az) * ce);
  camera.lookAt(cam.tx, .3, cam.tz);
  // as árvores entre a câmara e o campo escondem-se
  for (const t of K.trees) { const d = Math.cos(t.userData.a) * Math.sin(cam.az) + Math.sin(t.userData.a) * Math.cos(cam.az); t.visible = d < .5; }
}
function draw() {
  raf = 0;
  if (!K || !K.canvas.isConnected) return;
  const st = K.canvas.parentElement, w = st.clientWidth, h = st.clientHeight;
  if (!w || !h) return;
  const sz = K.renderer.getSize(new K.THREE.Vector2());
  if (sz.x !== w || sz.y !== h) { K.renderer.setSize(w, h, false); }
  K.camera.aspect = w / h;
  K.camera.fov = w / h < .9 ? 46 : 38;
  K.camera.updateProjectionMatrix();
  placeCamera();
  const t0 = performance.now();
  K.renderer.render(K.scene, K.camera);
  watchSpeed(performance.now() - t0);
  drawLabels(w, h);
}
/* Modo leve: se o desenho for lento (telemóveis mais fracos), tiram-se as sombras e baixa-se a resolução */
function watchSpeed(ms) {
  if (K.lite || window.__cfNoLite) return;
  K.frames = (K.frames || 0) + 1;
  if (K.frames < 4) return; // os primeiros desenhos compilam os sombreadores
  K.slow = (K.slow || []).concat(ms).slice(-6);
  if (K.slow.length === 6 && K.slow.reduce((a, b) => a + b, 0) / 6 > 60) setLite(true);
}
function setLite(on) {
  if (!K || !!K.lite === on) return;
  K.lite = on;
  K.renderer.shadowMap.enabled = !on;
  K.renderer.setPixelRatio(on ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  K.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
  const st = K.canvas.parentElement; if (st) st.classList.toggle('is-lite', on);
  if (on) toast(T('Modo leve: o campo deixou de desenhar sombras para andar mais depressa neste aparelho.'));
  requestRender();
}
function drawLabels(w, h) {
  const host = $('cf-labels');
  if (!host) return;
  const { THREE, camera } = K;
  const html = [];
  for (const p of shownNow()) {
    const fo = K.figs.get(p.id), f = fo ? { x: fo.obj.position.x, z: fo.obj.position.z, dir: -fo.obj.rotation.y * 180 / Math.PI } : posOf(p), lie = poseOf(p) === 'lie';
    const v = new THREE.Vector3(f.x + (lie ? Math.sin(f.dir * Math.PI / 180) * .6 : 0), lie ? .55 : poseOf(p) === 'kneel' ? 1.08 * scaleOf(p) : .1 + 1.38 * scaleOf(p), f.z - (lie ? Math.cos(f.dir * Math.PI / 180) * .6 : 0)).project(camera);
    if (v.z > 1) continue;
    html.push(`<button type="button" class="cf-lab${p.id === sel ? ' is-sel' : ''}${p.id === ME ? ' is-me' : ''}" data-fid="${esc(p.id)}" style="left:${((v.x * .5 + .5) * w).toFixed(1)}px;top:${((-v.y * .5 + .5) * h).toFixed(1)}px" aria-pressed="${p.id === sel}"><span translate="no">${esc(nameOf(p))}</span></button>`);
  }
  for (const p of emosNow()) {
    const eo = K.figs.get(p.id), ef = eo ? eo.obj.position : posOf(p), v = new THREE.Vector3(ef.x, isTema(p) ? .7 : .78, ef.z).project(camera);
    if (v.z > 1) continue;
    html.push(`<button type="button" class="cf-lab is-emo${isTema(p) ? ' is-tema' : ''}${p.id === sel ? ' is-sel' : ''}" data-fid="${esc(p.id)}" style="left:${((v.x * .5 + .5) * w).toFixed(1)}px;top:${((-v.y * .5 + .5) * h).toFixed(1)}px" aria-pressed="${p.id === sel}"><i style="background:${esc(p.col)}" aria-hidden="true"></i><span>${esc(emoName(p))}</span></button>`);
  }
  host.innerHTML = html.join('');
  spreadLabels(host, w, h);
}
/* Os nomes não se tapam: os de trás sobem por cima dos da frente; e nenhum sai do quadro */
function spreadLabels(host, W, H) {
  const ls = [...host.children].map(el => ({ el, x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: el.offsetWidth, h: el.offsetHeight }));
  ls.sort((a, b) => b.y - a.y); // os mais perto da câmara (mais abaixo) ficam no sítio
  const placed = [];
  // os botões do campo são obstáculos: os nomes não ficam por baixo deles
  const st = host.parentElement.getBoundingClientRect();
  const obst = [...host.parentElement.querySelectorAll('.cf-hud-tr > *, .cf-hud-tl > *, .cf-hint')].map(e => { const r = e.getBoundingClientRect(); return { l: r.left - st.left, t: r.top - st.top, r: r.right - st.left, b: r.bottom - st.top }; }).filter(o => o.r > o.l);
  for (const l of ls) {
    l.x = Math.max(l.w / 2 + 4, Math.min(W - l.w / 2 - 4, l.x));
    for (const o of obst) {
      if (l.x + l.w / 2 < o.l - 2 || l.x - l.w / 2 > o.r + 2 || l.y < o.t - 2 || l.y - l.h > o.b + 2) continue;
      if (o.l > W * .6) l.x = o.l - l.w / 2 - 6; // coluna de botões à direita
      else if (o.t < H * .3) l.y = o.b + l.h + 4; // botões em cima
      else l.y = o.t - 4; // dica em baixo
    }
    for (let k = 0; k < 8; k++) {
      const hit = placed.find(o => Math.abs(o.x - l.x) < (o.w + l.w) / 2 + 2 && l.y > o.y - o.h - 2 && l.y - l.h < o.y + 2);
      if (!hit) break;
      l.y = hit.y - hit.h - 3;
    }
    l.y = Math.max(l.h + 4, Math.min(H - 4, l.y));
    placed.push(l);
    l.el.style.left = l.x.toFixed(1) + 'px'; l.el.style.top = l.y.toFixed(1) + 'px';
  }
}

/* ——— Toque, rato e teclado ——— */
function pick(ev) {
  const { THREE, canvas, camera, ray } = K;
  const r = canvas.getBoundingClientRect();
  const v = new THREE.Vector2((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(v, camera);
  return ray;
}
function groundAt(ev) { const p = new K.THREE.Vector3(); return pick(ev).ray.intersectPlane(K.plane, p) ? p : null; }
function wireInput() {
  const { canvas } = K;
  const ptrs = new Map();
  let act = null;
  canvas.addEventListener('pointerdown', ev => {
    canvas.focus({ preventScroll: true });
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    try { canvas.setPointerCapture(ev.pointerId); } catch { /* nada */ }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; act = { kind: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), dist0: K.cam.dist }; return; }
    const ray = pick(ev);
    // o mais perto da câmara: o corpo de uma pessoa ganha ao anel que está no chão atrás dele
    const h = ray.intersectObjects(K.scene.children, true).find(x => (x.object.userData.ring && K.sr.visible) || x.object.userData.fid || x.object.userData.card);
    const x0 = ev.clientX, y0 = ev.clientY;
    if (h && h.object.userData.ring && !peek) act = { kind: 'rotate', x0, y0 };
    else if (h && h.object.userData.fid) {
      const id = h.object.userData.fid, g = groundAt(ev), f = fOf(findF(id));
      act = { kind: 'drag', id, x0, y0, dx: g ? f.x - g.x : 0, dz: g ? f.z - g.z : 0, moved: false };
      if (sel !== id) choose(id);
    } else act = { kind: 'orbit', x0, y0, lx: x0, ly: y0, moved: false, pan: ev.button === 2 || ev.shiftKey, card: h && h.object.userData.card };
  });
  canvas.addEventListener('pointermove', ev => {
    if (!ptrs.has(ev.pointerId) || !act) return;
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (act.kind === 'pinch' && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      K.cam.dist = Math.max(5, Math.min(20, act.dist0 * act.d0 / Math.max(10, Math.hypot(a.x - b.x, a.y - b.y))));
      requestRender(); return;
    }
    if (act.kind === 'rotate') {
      const p = findF(sel), g = groundAt(ev); if (!p || !g) return;
      const f = fOf(p);
      f.dir = Math.round(norm(Math.atan2(g.x - f.x, -(g.z - f.z)) * 180 / Math.PI) / 5) * 5 % 360;
      syncFigures(); updateCompass(); return;
    }
    if (act.kind === 'drag') {
      if (peek) return;
      if (!act.moved && Math.hypot(ev.clientX - act.x0, ev.clientY - act.y0) < 5) return;
      act.moved = true;
      const g = groundAt(ev); if (!g) return;
      const f = fOf(findF(act.id));
      [f.x, f.z] = clampR(+(g.x + act.dx).toFixed(2), +(g.z + act.dz).toFixed(2));
      syncFigures(); const qq = $('cf-quarter'); if (qq && sel === act.id) { const it = findF(act.id); qq.textContent = `${T('Está')} ${isEmo(it) ? emoWhere(it) : quarterWord(f)}.`; } return;
    }
    if (act.kind === 'orbit') {
      const dx = ev.clientX - act.lx, dy = ev.clientY - act.ly; act.lx = ev.clientX; act.ly = ev.clientY;
      if (!act.moved && Math.hypot(ev.clientX - act.x0, ev.clientY - act.y0) < 5) return;
      act.moved = true;
      if (north.on) setNorth(false);
      if (act.pan) { const s = K.cam.dist / 600, c = Math.cos(K.cam.az), si = Math.sin(K.cam.az); K.cam.tx = Math.max(-4, Math.min(4, K.cam.tx - (dx * c - dy * si) * s)); K.cam.tz = Math.max(-4, Math.min(4, K.cam.tz - (dx * si + dy * c) * s)); }
      else { K.cam.az -= dx * .008; K.cam.el = Math.max(.22, Math.min(1.52, K.cam.el + dy * .006)); }
      requestRender();
    }
  });
  const up = ev => {
    if (!ptrs.has(ev.pointerId)) return;
    ptrs.delete(ev.pointerId);
    if (!act) return;
    if (act.kind === 'drag' || act.kind === 'rotate') { A.save(); if (act.kind === 'drag' && act.moved) renderSide(); }
    if (act.kind === 'orbit' && !act.moved && ev.type === 'pointerup') { if (act.card) openMark(act.card - 1); else choose(null); }
    if (act.kind !== 'pinch' || ptrs.size === 0) act = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', ev => { ev.preventDefault(); K.cam.dist = Math.max(5, Math.min(20, K.cam.dist * (ev.deltaY > 0 ? 1.1 : .9))); requestRender(); }, { passive: false });
  canvas.addEventListener('keydown', ev => {
    const list = shownNow();
    if (ev.key === 'Tab' && !ev.altKey && list.length) {
      const i = list.findIndex(p => p.id === sel);
      const n = i + (ev.shiftKey ? -1 : 1);
      if (n < 0 || n >= list.length) { choose(null); return; } // deixa o Tab sair do campo
      ev.preventDefault(); choose(list[n].id); return;
    }
    const p = sel && findF(sel); if (!p || peek) return;
    const f = fOf(p), st = ev.shiftKey ? .5 : .15;
    const mv = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[ev.key];
    if (mv) { ev.preventDefault(); [f.x, f.z] = clampR(+(f.x + mv[0]).toFixed(2), +(f.z + mv[1]).toFixed(2)); }
    else if (/^[qQeE]$/.test(ev.key)) { ev.preventDefault(); f.dir = norm(f.dir + (/[qQ]/.test(ev.key) ? -15 : 15)); updateCompass(); }
    else if (ev.key === 'Escape') { choose(null); return; }
    else return;
    A.save(); syncFigures(); sayWhere(p.id, true);
  });
  if ('ResizeObserver' in window) new ResizeObserver(() => requestRender()).observe(canvas);
}

/* ——— Alinhar o campo com o Norte verdadeiro (bússola do aparelho) ——— */
const north = { on: false, got: false };
function onHeading(e) {
  const h = e.webkitCompassHeading ?? (e.absolute || e.type === 'deviceorientationabsolute' ? (360 - (e.alpha || 0)) % 360 : null);
  if (h == null || !K) return;
  north.got = true;
  K.cam.az = -h * Math.PI / 180;
  requestRender();
}
async function setNorth(on) {
  if (on === north.on) return;
  north.on = on;
  document.querySelector('[data-cam="north"]')?.setAttribute('aria-pressed', String(on));
  if (!on) { window.removeEventListener('deviceorientationabsolute', onHeading); window.removeEventListener('deviceorientation', onHeading); return; }
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function' && await DeviceOrientationEvent.requestPermission() !== 'granted') throw new Error('perm');
  } catch { toast(T('Sem autorização para usar a bússola.')); return setNorth(false); }
  north.got = false;
  window.addEventListener('deviceorientationabsolute', onHeading);
  window.addEventListener('deviceorientation', onHeading);
  toast(T('Segure o telemóvel deitado: o campo roda com o Norte verdadeiro.'));
  setTimeout(() => { if (north.on && !north.got) { toast(T('Este aparelho não tem bússola.')); setNorth(false); } }, 2500);
}

/* ============================================================
   Interface
   ============================================================ */
function choose(id) {
  histRecord();
  const changed = id !== sel;
  sel = id;
  syncFigures();
  renderSide();
  if (changed && id) sayWhere(id);
}
/* Leitor de ecrã: em vez de ler o painel inteiro a cada toque, diz só uma frase
   curta sobre quem ficou escolhido (ou para onde se moveu). */
let sayT = 0;
function sayWhere(id, later) {
  if (typeof window.announce !== 'function') return;
  const go = () => {
    const p = findF(id); if (!p) return;
    const f = fOf(p);
    window.announce(isEmo(p) ? `${emoName(p)}, ${emoWhere(p)}` : `${nameOf(p)}, ${quarterWord(f)}. ${looksWord(p)}`);
  };
  clearTimeout(sayT);
  if (later) sayT = setTimeout(go, 700); else go();
}
function setMode(m) {
  mode = m; peek = null; sel = null;
  if (m === 'guide' && !(G() && G().active)) S().guide = { active: true, step: 1, q: '', who: S().people.filter(p => ['mae', 'pai'].includes(p.rel)).map(p => p.id), log: [], feel: '' };
  A.save(); renderField();
}

function renderField() {
  const host = $('anc-view');
  if (!host) return;
  host.innerHTML = `
    <div class="cf">
      <div class="cf-modes" role="group" aria-label="${esc(T('Modo'))}">
        <button type="button" data-mode="free" aria-pressed="${mode === 'free'}">${esc(T('Livre'))}</button>
        <button type="button" data-mode="guide" aria-pressed="${mode === 'guide'}">${esc(T('Guiada'))}</button>
      </div>
      <div class="cf-grid">
        <div class="cf-stage" id="cf-stage">
          <div class="cf-labels" id="cf-labels"></div>
          <div class="cf-hud cf-hud-tl" id="cf-hud-tl"></div>
          <div class="cf-hud cf-hud-tr" role="group" aria-label="${esc(T('Vista'))}">
            <button type="button" class="cf-ib" data-cam="reset" aria-label="${esc(T('Repor a vista'))}" title="${esc(T('Repor a vista'))}">⟲</button>
            <button type="button" class="cf-ib cf-ib-n" data-cam="north" aria-pressed="false" aria-label="${esc(T('Alinhar com o Norte verdadeiro'))}" title="${esc(T('Alinhar com o Norte verdadeiro'))}">N</button>
            <button type="button" class="cf-ib" data-cam="gaze" aria-pressed="${S().gazeLines !== false}" aria-label="${esc(T('Mostrar para onde cada um olha'))}" title="${esc(T('Mostrar para onde cada um olha'))}">⤳</button>
            <button type="button" class="cf-ib" data-cam="undo" aria-label="${esc(T('Desfazer'))}" title="${esc(T('Desfazer'))} (Ctrl+Z)">↶</button>
            <button type="button" class="cf-ib" data-cam="redo" aria-label="${esc(T('Refazer'))}" title="${esc(T('Refazer'))} (Ctrl+Shift+Z)">↷</button>
            <button type="button" class="cf-ib" data-cam="fit" aria-label="${esc(T('Enquadrar todos'))}" title="${esc(T('Enquadrar todos'))}">⤢</button>
            <button type="button" class="cf-ib" data-cam="top" aria-label="${esc(T('Ver de cima'))}" title="${esc(T('Ver de cima'))}">▣</button>
            <button type="button" class="cf-ib" data-cam="in" aria-label="${esc(T('Aproximar'))}" title="${esc(T('Aproximar'))}">＋</button>
            <button type="button" class="cf-ib" data-cam="out" aria-label="${esc(T('Afastar'))}" title="${esc(T('Afastar'))}">−</button>
          </div>
          <p class="cf-hint" id="cf-hint">${esc(T('A abrir o campo…'))}</p>
        </div>
        <div class="theme-card border rounded-2xl cf-panel" id="cf-panel"></div>
      </div>
    </div>`;
  host.querySelector('.cf-modes').onclick = e => { const b = e.target.closest('[data-mode]'); if (b && b.dataset.mode !== mode) setMode(b.dataset.mode); };
  host.querySelector('.cf-hud-tr').onclick = e => {
    const b = e.target.closest('[data-cam]'); if (!b || !K) return;
    const c = K.cam;
    if (b.dataset.cam === 'north') { setNorth(!north.on); return; }
    if (b.dataset.cam === 'gaze') { S().gazeLines = S().gazeLines === false; A.save(); b.setAttribute('aria-pressed', String(S().gazeLines)); syncFigures(); return; }
    if (b.dataset.cam === 'undo' || b.dataset.cam === 'redo') { histGo(b.dataset.cam === 'undo' ? -1 : 1); return; }
    if (north.on) setNorth(false);
    ({ reset: () => Object.assign(c, { az: .32, el: .78, dist: 12.5, tx: 0, tz: .2 }), top: () => Object.assign(c, { el: 1.5, az: 0, dist: Math.max(c.dist, 15), tx: 0, tz: 0 }),
      fit: () => fitAll(),
      in: () => { c.dist = Math.max(5, c.dist * .85); }, out: () => { c.dist = Math.min(20, c.dist * 1.15); } })[b.dataset.cam]();
    requestRender();
  };
  $('cf-labels').onclick = e => { const b = e.target.closest('[data-fid]'); if (b) choose(b.dataset.fid); };
  renderSide();
  loadThree().then(THREE => {
    if (!$('cf-stage')) return;
    if (!K && !initScene(THREE)) throw new Error('webgl');
    $('cf-stage').prepend(K.canvas);
    $('cf-hint').textContent = matchMedia('(pointer: coarse)').matches ? T('Arraste para mover · rode pelo anel · dois dedos para aproximar') : T('Arraste para mover · rode pelo anel dourado · arraste o chão para girar o campo');
    $('cf-stage').classList.add('is-ready');
    histReset(); syncFigures();
    bringIntoView();
  }).catch(err => {
    const h = $('cf-hint'); if (!h) return;
    h.classList.add('is-error');
    // Sem rede e sem cópia guardada do Three.js (só fica guardado depois da primeira abertura)
    const off = err && err.message === 'three' && navigator.onLine === false;
    h.innerHTML = `${esc(T(off ? 'O campo em 3D precisa de rede na primeira vez que abre.' : 'Este aparelho não consegue mostrar o campo em 3D.'))} <button type="button" class="anc-btn" onclick="ancView('circle')">${esc(T('Usar o círculo'))}</button>`;
  });
}

/* Enquadrar: a vista ajusta-se a quem está no campo */
function fitAll() {
  const ps = [...shownNow(), ...emosNow()].map(posOf); if (!ps.length || !K) return;
  const xs = ps.map(f => f.x), zs = ps.map(f => f.z);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const r = Math.max(1.2, ...ps.map(f => Math.hypot(f.x - cx, f.z - cz))) + .9;
  Object.assign(K.cam, { tx: Math.max(-4, Math.min(4, cx)), tz: Math.max(-4, Math.min(4, cz)), dist: Math.max(6, Math.min(20, r * 2.5 + 3)) });
  requestRender();
}
/* No PC, ao abrir o campo, ele sobe para o topo do ecrã (por baixo do cabeçalho e do aviso não se via) */
let scrolledOnce = false;
function bringIntoView() {
  const c = document.querySelector('#anc-view .cf');
  if (!c || scrolledOnce || innerWidth < 1024) return;
  scrolledOnce = true;
  // depois de a navegação voltar ao topo da página, e só se a pessoa ainda não desceu
  setTimeout(() => { if (c.isConnected && scrollY < 40 && c.getBoundingClientRect().top > innerHeight * .4) c.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, 300);
}

/* ——— Desfazer e refazer: cada mudança no campo guarda um retrato ——— */
const histState = () => { const s = S(); return JSON.stringify({ people: s.people, meF: s.meF, mePose: s.mePose, meHead: s.meHead, meGest: s.meGest, emos: s.emos || [] }); };
let hist = [], hi = -1, histT = 0;
function histReset() { hist = [histState()]; hi = 0; histBtns(); }
function histRecord() {
  const now = histState();
  if (!hist.length) { hist = [now]; hi = 0; return; }
  if (now === hist[hi]) return;
  hist = hist.slice(0, hi + 1);
  // escrever um nome ou uma nota não enche o histórico: junta-se ao passo anterior
  if (Date.now() - histT < 900 && hi > 0) hist[hi] = now; else { hist.push(now); hi++; }
  histT = Date.now();
  if (hist.length > 80) { hist.shift(); hi--; }
  histBtns();
}
function histGo(d) {
  const n = hi + d; if (n < 0 || n >= hist.length) return;
  hi = n; histT = 0;
  const st = JSON.parse(hist[hi]), s = S();
  Object.assign(s, { people: st.people, meF: st.meF, emos: st.emos });
  for (const k of ['mePose', 'meHead', 'meGest']) { if (st[k] === undefined) delete s[k]; else s[k] = st[k]; }
  if (G() && G().who) G().who = G().who.filter(id => s.people.some(p => p.id === id));
  if (sel && !findF(sel)) sel = null;
  saveRaw(); syncFigures(true); renderSide(); histBtns();
  toast(T(d < 0 ? 'Desfeito.' : 'Refeito.'));
}
function histBtns() {
  const u = document.querySelector('#cf-stage [data-cam="undo"]'), r = document.querySelector('#cf-stage [data-cam="redo"]');
  if (u) u.disabled = hi <= 0; if (r) r.disabled = hi >= hist.length - 1;
}
// todas as gravações do campo passam pelo histórico
const saveRaw = A.save.bind(A);
A.save = () => { saveRaw(); histRecord(); };
document.addEventListener('keydown', e => {
  if (!$('cf-stage') || !(e.ctrlKey || e.metaKey) || e.altKey) return;
  if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
  const k = e.key.toLowerCase();
  if (k === 'z' || k === 'y') { e.preventDefault(); histGo(k === 'y' || e.shiftKey ? 1 : -1); }
});
/* Insert junta uma pessoa (Shift+Insert abre as emoções); Delete tira quem está escolhido (pedido do RG, 2026-12-09) */
function removeSel() {
  const p = sel && findF(sel); if (!p || p.id === ME || peek) return false;
  if (isEmo(p)) { S().emos = emos().filter(x => x.id !== p.id); A.save(); choose(null); toast(T('Tirado do campo.')); return true; }
  A.remove(p.id); if (G() && G().who) G().who = G().who.filter(x => x !== p.id); choose(null); toast(T('Tirado da constelação.')); return true;
}
/* Limpar o campo todo (pedido do RG, 2026-12-09): tira todas as pessoas e emoções; o «Eu» fica. Desfaz-se com ↶. */
async function clearField() {
  if (!S().people.length && !emos().length) { toast(T('O campo já está vazio.')); return; }
  const msg = { title: T('Limpar o campo todo?'), text: T('Saem todas as pessoas, emoções e assuntos; fica só o «Eu». Pode desfazer com ↶.'), options: [{ value: 'ok', label: T('Limpar'), danger: true }, { value: '', label: T('Cancelar') }] };
  const ok = typeof window.themedChoice === 'function' ? (await window.themedChoice(msg)) === 'ok' : true;
  if (!ok) return;
  S().people = []; S().emos = []; if (G() && G().who) G().who = [];
  sel = null; emoPop = false; temaPop = false; A.save(); syncFigures(); choose(null); toast(T('Campo limpo.'));
}
document.addEventListener('keydown', e => {
  const st = $('cf-stage');
  if (!st || !st.offsetParent || e.ctrlKey || e.metaKey) return;
  if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
  if (e.altKey && e.key !== 'Insert') return;
  if (e.key === 'Insert') {
    if (guided() || S().exampleBak) return;
    e.preventDefault();
    if (e.altKey) { temaPop = true; emoPop = false; hud(); const b = document.querySelector('#cf-hud-tl .cf-tema-pop button'); if (b) b.focus(); }
    else if (e.shiftKey) { emoPop = true; hud(); const b = document.querySelector('#cf-hud-tl .cf-emo-pop button'); if (b) b.focus(); }
    else { const q = A.add(nextRel()); fOf(q); choose(q.id); }
  } else if (e.key === 'Delete' || e.key === 'Del') {
    if (removeSel()) e.preventDefault();
  }
});

/* ——— Painel lateral ——— */
function renderSide() {
  const host = $('cf-panel');
  if (!host) return;
  hud();
  const p = sel && findF(sel);
  // no telemóvel, a ficha de quem está escolhido sobe por cima do campo, como uma folha
  host.classList.toggle('is-sheet', !!p && (isEmo(p) || !guided()));
  if (guided()) return isEmo(p) ? renderEmo(host, p) : renderGuide(host);
  if (!p) return renderList(host);
  if (isEmo(p)) return renderEmo(host, p);
  renderPerson(host, p);
}
function hud() {
  const h = $('cf-hud-tl'); if (!h) return;
  const g = guided() && G();
  let x = '';
  if (!g) x = `<button type="button" class="cf-chip" data-hud="add" title="${esc(T('Juntar pessoa'))} (Insert)">＋ ${esc(T('Juntar pessoa'))}</button><button type="button" class="cf-chip" data-hud="emo" title="${esc(T('Juntar emoção'))} (Shift+Insert)" aria-expanded="${emoPop}">＋ ${esc(T('Juntar emoção'))}</button><button type="button" class="cf-chip" data-hud="tema" title="${esc(T('Juntar assunto'))} (Alt+Insert)" aria-expanded="${temaPop}">＋ ${esc(T('Juntar assunto'))}</button>`
    + (emoPop ? `<div class="cf-emo-pop" role="group" aria-label="${esc(T('Emoções'))}">${EMOS.map(([nm, c]) => `<button type="button" class="cf-chip" data-emo="${esc(nm)}"><i class="cf-emo-dot" style="background:${c}" aria-hidden="true"></i>${esc(T(nm))}</button>`).join('')}<button type="button" class="cf-chip" data-emo="">＋ ${esc(T('Outra'))}</button></div>` : '')
    + (temaPop ? `<div class="cf-emo-pop cf-tema-pop" role="group" aria-label="${esc(T('Assuntos'))}">${TEMAS.map(([nm, c]) => `<button type="button" class="cf-chip" data-tema="${esc(nm)}"><i class="cf-emo-dot is-tema" style="background:${c}" aria-hidden="true"></i>${esc(T(nm))}</button>`).join('')}<button type="button" class="cf-chip" data-tema="">＋ ${esc(T('Outro'))}</button></div>` : '');
  if (S().exampleBak) x = `<span class="cf-chip is-gold">${esc(T('Exemplo'))}: ${esc(T((EXAMPLES[S().example] || {}).t || ''))}</span><button type="button" class="cf-chip" data-hud="mine">↩ ${esc(T('Voltar à minha constelação'))}</button>`;
  else if (g.init) x = `<span class="cf-chip is-gold">${esc(T('Imagem inicial guardada'))}</span>`;
  if (g && g.init && g.sol) x = `<span class="cf-seg" role="group" aria-label="${esc(T('Antes e depois'))}"><button type="button" data-peek="init" aria-pressed="${peek === 'init'}">${esc(T('Antes'))}</button><button type="button" data-peek="" aria-pressed="${!peek}">${esc(T('Agora'))}</button></span>`;
  // barra rápida da pessoa escolhida no modo guiado
  const p = g && sel && findF(sel);
  if (p && !peek && !isEmo(p)) x += `<span class="cf-quick" role="group" aria-label="${esc(nameOf(p))}">
      <button type="button" data-q="-45" aria-label="${esc(T('Rodar para a esquerda'))}">↺</button><button type="button" data-q="45" aria-label="${esc(T('Rodar para a direita'))}">↻</button>
      <button type="button" data-pose="stand" aria-pressed="${poseOf(p) === 'stand'}">${esc(T('De pé'))}</button><button type="button" data-pose="bow" aria-pressed="${poseOf(p) === 'bow'}">${esc(T('Vénia'))}</button><button type="button" data-pose="lie" aria-pressed="${poseOf(p) === 'lie'}">${esc(T('Deitado'))}</button></span>`;
  h.innerHTML = x;
  h.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.hud === 'mine') { backToMine(); return; }
    if (b.dataset.hud === 'add') { const q = A.add(nextRel()); fOf(q); choose(q.id); return; }
    if (b.dataset.hud === 'emo') { emoPop = !emoPop; temaPop = false; hud(); return; }
    if (b.dataset.hud === 'tema') { temaPop = !temaPop; emoPop = false; hud(); return; }
    if ('emo' in b.dataset) { emoPop = false; addEmo(b.dataset.emo); hud(); return; }
    if ('tema' in b.dataset) { temaPop = false; addEmo(b.dataset.tema, 'tema'); hud(); return; }
    if ('peek' in b.dataset) { peek = b.dataset.peek || null; sel = null; syncFigures(true); renderSide(); return; }
    if (b.dataset.q) turn(+b.dataset.q);
    if (b.dataset.pose) setPose(b.dataset.pose);
  };
}
function nextRel() { const has = r => S().people.some(p => p.rel === r); return !has('mae') ? 'mae' : !has('pai') ? 'pai' : 'outro'; }
function turn(d) { const p = sel && findF(sel); if (!p) return; const f = fOf(p); f.dir = norm(f.dir + d); A.save(); syncFigures(); updateCompass(); }
function headWord(p) {
  const h = p.head || 0;
  return h === 0 ? T('em frente') : `${Math.abs(h)}° ${T(h < 0 ? 'à esquerda' : 'à direita')}`;
}
function setHead(p, d) {
  const h = d === 0 ? 0 : Math.max(-90, Math.min(90, (p.head || 0) + d));
  if (p.id === ME) S().meHead = h; else p.head = h;
  A.save(); syncFigures(); renderSide();
}
function setPose(pose) {
  const p = sel && findF(sel); if (!p) return;
  if (p.id === ME) S().mePose = pose; else p.pose = pose;
  A.save(); syncFigures(); renderSide();
}
function compassSVG(dir) {
  return `<svg class="cf-compass" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" class="cf-c-ring"/>
    ${[0, 90, 180, 270].map(a => `<circle cx="${50 + 40 * Math.sin(a * Math.PI / 180)}" cy="${50 - 40 * Math.cos(a * Math.PI / 180)}" r="3" class="cf-c-dot"/>`).join('')}
    <g class="cf-c-needle" style="transform:rotate(${dir}deg)"><path d="M50 12 L56 50 L44 50 Z"/></g><circle cx="50" cy="50" r="13" class="cf-c-hub"/>
    <text x="50" y="54.5" text-anchor="middle" class="cf-c-txt">${dir}°</text></svg>`;
}
function updateCompass() {
  const p = sel && findF(sel), c = $('cf-compass'); if (!p || !c) return;
  c.innerHTML = compassSVG(fOf(p).dir);
  const lt = $('cf-looks'); if (lt) lt.textContent = looksWord(p);
}

/* Para quem olha (a mais próxima dentro de 25°), ou «para fora do campo» */
function looksAt(p, list = shown()) {
  const f = posOf(p);
  if (isEmo(p) || poseOf(p) === 'lie') return null;
  let best = null;
  for (const q of [...list, ...emosNow()]) {
    if (q.id === p.id) continue;
    const g = posOf(q), d = Math.hypot(g.x - f.x, g.z - f.z);
    let diff = Math.abs(dirTo(f, g) - gazeOf(p)); diff = Math.min(diff, 360 - diff);
    if (diff <= 25 && d < 9 && (!best || d < best.d)) best = { q, d, diff };
  }
  return best;
}
function looksWord(p) {
  if (poseOf(p) === 'lie') return T('Deitado/a, de rosto para cima.');
  const b = looksAt(p);
  if (!b) return T('Olha para fora do campo.');
  return b.q.id === ME ? T('Olha para mim.') : `${T('Olha para')} ${nameOf(b.q)}.`;
}
/* Onde está, em palavras, visto por mim */
function whereWord(p) {
  const m = posOf(meP()), f = posOf(p), d = Math.hypot(f.x - m.x, f.z - m.z);
  const dist = d < 1.4 ? T('perto de mim') : d < 3 ? T('a meia distância') : T('longe de mim');
  let a = dirTo(m, f) - m.dir; a = ((a % 360) + 540) % 360 - 180;
  const side = Math.abs(a) < 35 ? T('à minha frente') : Math.abs(a) > 145 ? T('atrás de mim') : a > 0 ? T('à minha direita') : T('à minha esquerda');
  return `${side}, ${dist}`;
}

/* Botões para juntar gente: os papéis que só existem uma vez desaparecem quando já estão
   no campo; «Outra pessoa», «Ex-companheiro/a», criança e bebé podem repetir-se. */
const MANY = ['outro', 'ex_par', 'crianca', 'bebe'];
function addChips(attr, once) {
  const chip = k => `<button type="button" class="anc-chip" data-${attr}="${k}">＋ <span>${esc(T(RELS[k][0]))}</span></button>`;
  const left = once.filter(k => !S().people.some(q => q.rel === k));
  return `${left.length ? `<div class="anc-quick" role="group" aria-label="${esc(T('Juntar depressa'))}">${left.map(chip).join('')}</div>` : ''}
    <div class="anc-quick" role="group" aria-label="${esc(T('Outras pessoas'))}">${MANY.map(chip).join('')}</div>`;
}
function emoChips() {
  return `<div class="cf-emos"><p class="cf-sub">${esc(T('Emoções'))} <span>${esc(T('(pequenas esferas para pôr no campo)'))}</span></p>
      <div class="anc-quick" role="group" aria-label="${esc(T('Emoções'))}">${EMOS.map(([nm, c]) => `<button type="button" class="anc-chip cf-emo-chip" data-emo="${esc(nm)}"><i class="cf-emo-dot" style="background:${c}" aria-hidden="true"></i><span>${esc(T(nm))}</span></button>`).join('')}<button type="button" class="anc-chip" data-emo="">＋ <span>${esc(T('Outra'))}</span></button></div></div>
    <div class="cf-emos"><p class="cf-sub">${esc(T('Assuntos'))} <span>${esc(T('(pequenas pirâmides para o que pesa na família)'))}</span></p>
      <div class="anc-quick" role="group" aria-label="${esc(T('Assuntos'))}">${TEMAS.map(([nm, c]) => `<button type="button" class="anc-chip cf-emo-chip" data-tema="${esc(nm)}"><i class="cf-emo-dot is-tema" style="background:${c}" aria-hidden="true"></i><span>${esc(T(nm))}</span></button>`).join('')}<button type="button" class="anc-chip" data-tema="">＋ <span>${esc(T('Outro'))}</span></button></div></div>`;
}
function renderList(host) {
  const s = S(), n = s.people.length;
  host.innerHTML = `
    <h3 class="font-cinzel anc-panel-title">${esc(T('O campo'))}</h3>
    <p class="anc-how">${esc(T('Coloque cada pessoa a partir do que sente, sem pensar muito. Para onde olha conta tanto como o lugar: a frente tem rosto e o sinal dourado, as costas têm o manto.'))}</p>
    <ul class="cf-cardinals" aria-label="${esc(T('Pontos cardeais'))}">${CARDINALS.map((c, i) => { const m = markOf(i); return `<li><button type="button" data-mark="${i}" title="${esc(T('Abrir a ficha'))}"><span class="cf-rune" aria-hidden="true">${m.glyph}</span><span><b>${esc(T(c.name))}</b> · <span translate="no">${m.name}</span> · ${esc(T(c.el))}</span></button></li>`; }).join('')}</ul>
    <label class="cf-lookat">${esc(T('Marcas dos pontos cardeais'))}<select id="cf-set">${Object.entries(CARD_SETS).map(([k, v]) => `<option value="${k}"${cardSet() === v ? ' selected' : ''}>${esc(T(v.label))}</option>`).join('')}</select></label>
    ${n || emos().length ? `<ol class="anc-roll">${[meP(), ...s.people].map(q => `<li><button type="button" data-pick="${esc(q.id)}"><i class="dot-${q.id === ME ? 'me' : q.side || 'o'}" aria-hidden="true"></i><span class="anc-roll-rel">${esc(q.id === ME ? T('Eu') : A.roleName(q))}</span>${q.name ? `<span class="anc-roll-name" translate="no">${esc(q.name)}</span>` : ''}<span class="cf-roll-look">${esc(looksWord(q))}</span></button></li>`).join('')}${emos().map(e => `<li><button type="button" data-pick="${esc(e.id)}">${dotOf(e, e.col)}<span class="anc-roll-rel">${esc(emoName(e))}</span><span class="cf-roll-look">${esc(T(isTema(e) ? 'Assunto' : 'Emoção'))} ${esc(quarterWord(e.f))}</span></button></li>`).join('')}</ol>` : ''}
    ${addChips('quick', ['mae', 'pai', 'avo_mf', 'avo_pm', 'par', 'destino'])}
    ${emoChips()}
    ${savedBlock()}
    ${examplesBlock()}
    <div class="anc-panel-actions">
      <button type="button" class="anc-btn anc-btn-primary" data-act="guide">${esc(T('Começar uma constelação guiada'))}</button>
      ${n || emos().length ? `<button type="button" class="anc-btn anc-btn-danger" data-act="clear">${esc(T('Limpar o campo'))}</button>` : ''}
      ${n ? `<button type="button" class="anc-btn" data-act="png">${esc(T('Guardar imagem'))}</button>
      <button type="button" class="anc-btn" data-act="journal"><svg class="ic" aria-hidden="true"><use href="#i-journal"></use></svg>${esc(T('Guardar no Diário'))}</button>` : ''}
    </div>
    <p class="anc-privacy">${esc(T('Fica só neste aparelho.'))}</p>`;
  $('cf-set').addEventListener('change', e => { S().cardSet = e.target.value; A.save(); if (K) buildCardinals(); renderSide(); });
  host.onclick = e => {
    const mk = e.target.closest('[data-mark]'); if (mk) { openMark(+mk.dataset.mark); return; }
    const pk = e.target.closest('[data-pick]'); if (pk) { choose(pk.dataset.pick); return; }
    const q = e.target.closest('[data-quick]'); if (q) { const p = A.add(q.dataset.quick); placeNew(p); choose(p.id); return; }
    const em = e.target.closest('[data-emo]'); if (em) { addEmo(em.dataset.emo); return; }
    const tm = e.target.closest('[data-tema]'); if (tm) { addEmo(tm.dataset.tema, 'tema'); return; }
    const ex = e.target.closest('[data-ex]'); if (ex) { loadExample(+ex.dataset.ex); return; }
    const sv = e.target.closest('[data-open], [data-cmp], [data-del], [data-act="save-as"]');
    if (sv) {
      if (sv.dataset.open) openSaved(sv.dataset.open);
      else if (sv.dataset.cmp) compareSaved(sv.dataset.cmp);
      else if (sv.dataset.del) { S().saved = saves().filter(v => v.id !== sv.dataset.del); A.save(); renderSide(); toast(T('Apagada.')); }
      else saveAs(($('cf-save-name').value || '').trim());
      return;
    }
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'guide') setMode('guide');
    if (a.dataset.act === 'clear') clearField();
    if (a.dataset.act === 'png') savePNG();
    if (a.dataset.act === 'journal') A.toJournal(journalText(false));
  };
}
/* Lugar inicial de uma pessoa nova: o destino à minha frente, os outros pela linha */
function placeNew(p) {
  const m = fOf(meP());
  if (p.rel === 'destino') { const a = m.dir * Math.PI / 180; const [x, z] = clampR(m.x + Math.sin(a) * 2.2, m.z - Math.cos(a) * 2.2); p.f = { x, z, dir: norm(m.dir + 180) }; }
  else {
    const f = fOf(p);
    // não ficar em cima de outra pessoa: desviar para o lado
    const x0 = f.x, z0 = f.z;
    const busy = () => shown().some(q => q.id !== p.id && Math.hypot(fOf(q).x - f.x, fOf(q).z - f.z) < .7);
    for (const dx of [.8, -.8, 1.6, -1.6, 2.4, -2.4]) { if (!busy()) break; [f.x, f.z] = clampR(+(x0 + dx).toFixed(2), z0); }
  }
  A.save();
}

function renderPerson(host, p) {
  const isMe = p.id === ME, f = fOf(p), others = shown().filter(q => q.id !== p.id);
  host.innerHTML = `
    <div class="anc-panel-top">
      <h3 class="font-cinzel anc-panel-title">${esc(isMe ? T('Eu') : A.roleName(p))}</h3>
      <button type="button" class="sd-close" aria-label="${esc(T('Fechar'))}" data-act="close"><svg class="ic" aria-hidden="true"><use href="#i-close"></use></svg></button>
    </div>
    <div class="cf-dir">
      <div id="cf-compass">${compassSVG(f.dir)}</div>
      <div class="cf-dir-tools">
        <p class="cf-sub">${esc(T('Para onde olha'))}</p>
        <div class="cf-row"><button type="button" class="anc-chip" data-turn="-45">↺ 45°</button><button type="button" class="anc-chip" data-turn="-15">↺ 15°</button><button type="button" class="anc-chip" data-turn="15">↻ 15°</button><button type="button" class="anc-chip" data-turn="45">↻ 45°</button></div>
        <p class="cf-sub">${esc(T('Cabeça'))} <span class="cf-head-now">${esc(headWord(p))}</span></p>
        <div class="cf-row" role="group" aria-label="${esc(T('Cabeça'))}"><button type="button" class="anc-chip" data-head="-30" aria-label="${esc(T('Rodar a cabeça para a esquerda'))}">↺ ${esc(T('cabeça'))}</button><button type="button" class="anc-chip" data-head="0"${(p.head || 0) === 0 ? ' aria-pressed="true"' : ''}>${esc(T('Em frente'))}</button><button type="button" class="anc-chip" data-head="30" aria-label="${esc(T('Rodar a cabeça para a direita'))}">${esc(T('cabeça'))} ↻</button></div>
        <label class="cf-lookat">${esc(T('Olhar para…'))}<select id="cf-lookat"><option value="">—</option>${[...others, ...emos()].map(q => `<option value="${esc(q.id)}">${esc(nameOf(q))}</option>`).join('')}<option value="out">${esc(T('Para fora do campo'))}</option></select></label>
        <p class="cf-looks" id="cf-looks">${esc(looksWord(p))}</p>
        <p class="cf-quarter" id="cf-quarter">${esc(T('Está'))} ${esc(quarterWord(f))}.</p>
      </div>
    </div>
    <div class="anc-form">
      ${isMe ? '' : `<label>${esc(T('Nome (opcional)'))}<input id="cf-f-name" type="text" maxlength="60" autocomplete="off" value="${esc(p.name)}" placeholder="${esc(T('Como o/a chama'))}" translate="no"></label>
      <label>${esc(T('Quem é'))}<select id="cf-f-rel">${Object.entries(RELS).map(([k, r]) => `<option value="${k}"${k === p.rel ? ' selected' : ''}>${esc(T(r[0]))}</option>`).join('')}</select></label>
      ${A.OF_RELS.includes(p.rel) ? `<label>${esc(T('De quem é'))}<select id="cf-f-of">${Object.entries(A.OF).map(([k, o]) => `<option value="${k}"${(p.of || 'eu') === k ? ' selected' : ''}>${esc(T(o[0]))}</option>`).join('')}</select></label>` : ''}
      <label>${esc(T('Linha'))}<select id="cf-f-side">${Object.entries(A.SIDES).map(([k, n]) => `<option value="${k}"${k === p.side ? ' selected' : ''}>${esc(T(n))}</option>`).join('')}</select></label>
      <label class="anc-check"><input id="cf-f-dead" type="checkbox"${p.dead ? ' checked' : ''}> ${esc(T('Já partiu'))}</label>`}
      <div class="anc-wide"><p class="cf-sub">${esc(T('Postura'))}</p>
        <div class="cf-row" role="group">${[['stand', 'De pé'], ['bow', 'Vénia'], ['kneel', 'De joelhos'], ['lie', 'Deitado/a']].map(([k, n]) => `<button type="button" class="anc-chip" data-pose="${k}" aria-pressed="${poseOf(p) === k}">${esc(T(n))}</button>`).join('')}</div></div>
      <div class="anc-wide"><p class="cf-sub">${esc(T('Gesto'))}</p>
        <div class="cf-row" role="group">${[['', 'Mãos ao lado'], ['heart', 'Mão no coração'], ['reach', 'Braço estendido'], ['face', 'Mãos no rosto']].map(([k, n]) => `<button type="button" class="anc-chip" data-gest="${k}" aria-pressed="${(p.gest || '') === k}">${esc(T(n))}</button>`).join('')}
</div></div>
      ${isMe ? '' : `<div class="anc-wide"><p class="cf-sub">${esc(T('Tamanho'))}</p>
        <div class="cf-row" role="group">${[['adult', 'Adulto/a'], ['child', 'Criança'], ['baby', 'Bebé']].map(([k, n]) => `<button type="button" class="anc-chip" data-age="${k}" aria-pressed="${ageOf(p) === k}">${esc(T(n))}</button>`).join('')}</div></div>`}
      <label class="anc-wide">${esc(T('O que sinto neste lugar'))}<textarea id="cf-f-note" rows="3" maxlength="2000" placeholder="${esc(T('Ao olhar daqui, sinto…'))}" translate="no">${esc(p.note || '')}</textarea></label>
      <div class="anc-wide"><p class="anc-ph-title">${esc(T('Palavras que pode dizer'))} <span>${esc(T('(toque para juntar às notas)'))}</span></p>
        <div class="anc-phrases">${SOL_PHRASES.slice(0, 7).map(t => `<button type="button" class="anc-chip" data-phrase="${esc(t)}">${esc(T(t))}</button>`).join('')}</div></div>
    </div>
    <div class="anc-panel-actions">
      <button type="button" class="anc-btn anc-btn-primary" data-act="close">${esc(T('Feito'))}</button>
      ${isMe ? '' : `<button type="button" class="anc-btn anc-btn-danger" data-act="remove">${esc(T('Tirar da constelação'))}</button>`}
    </div>`;
  const upd = () => {
    if (isMe) { S().meNote = $('cf-f-note').value; A.save(); return; }
    p.name = $('cf-f-name').value.trim();
    const rel = $('cf-f-rel').value;
    if (rel !== p.rel) { p.rel = rel; $('cf-f-side').value = p.side = (RELS[rel] || RELS.outro)[2]; host.querySelector('.anc-panel-title').textContent = A.roleName(p); }
    const of = $('cf-f-of'); if (of && of.value !== (p.of || 'eu')) { p.of = of.value; if (A.OF[p.of][2]) $('cf-f-side').value = A.OF[p.of][2]; host.querySelector('.anc-panel-title').textContent = A.roleName(p); }
    p.side = $('cf-f-side').value;
    const wasDead = !!p.dead; p.dead = $('cf-f-dead').checked;
    if (p.dead !== wasDead && !p.poseSet) delete p.pose;
    p.note = $('cf-f-note').value;
    A.save(); syncFigures();
  };
  ['cf-f-name', 'cf-f-note'].forEach(id => $(id) && $(id).addEventListener('input', upd));
  ['cf-f-rel', 'cf-f-of', 'cf-f-side', 'cf-f-dead'].forEach(id => $(id) && $(id).addEventListener('change', () => { upd(); renderSide(); }));
  $('cf-lookat').addEventListener('change', e => {
    const v = e.target.value; if (!v) return;
    if (v === 'out') f.dir = norm(Math.atan2(f.x, -f.z) * 180 / Math.PI);
    else f.dir = norm(dirTo(f, posOf(findF(v))) - (p.head || 0));
    A.save(); syncFigures(); updateCompass();
  });
  host.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.turn) turn(+b.dataset.turn);
    else if (b.dataset.pose) { if (!isMe) p.poseSet = true; setPose(b.dataset.pose); }
    else if (b.dataset.head !== undefined) setHead(p, +b.dataset.head);
    else if (b.dataset.gest !== undefined) { if (isMe) S().meGest = b.dataset.gest; else p.gest = b.dataset.gest; A.save(); syncFigures(); renderSide(); }
    else if (b.dataset.age) { p.age = b.dataset.age; delete p.small; A.save(); syncFigures(); renderSide(); }
    else if (b.dataset.phrase) { const ta = $('cf-f-note'); ta.value = (ta.value.trim() ? ta.value.replace(/\s*$/, '\n') : '') + T(b.dataset.phrase); upd(); ta.focus(); }
    else if (b.dataset.act === 'close') choose(null);
    else if (b.dataset.act === 'remove') removeSel();
  };
}

/* ——— Emoções ——— */
const emoName = e => e.name ? (listOf(e).some(([n]) => n === e.name) ? T(e.name) : e.name) : T(isTema(e) ? 'Assunto' : 'Emoção');
function addEmo(name, kind = 'emo') {
  const col = kind === 'tema' ? (TEMAS.find(([n]) => n === name) || TEMAS[5])[1] : (EMOS.find(([n]) => n === name) || EMOS[6])[1];
  // aparece à frente de quem está escolhido; senão, perto do centro
  const by = sel && findF(sel);
  let x, z;
  if (by && !isEmo(by)) { const f = fOf(by), a = f.dir * Math.PI / 180; [x, z] = clampR(f.x + Math.sin(a) * .9, f.z - Math.cos(a) * .9); }
  else { const a = emos().length * 2.4 + .6; x = Math.cos(a) * 1.3; z = Math.sin(a) * 1.3; }
  const e = { id: (kind === 'tema' ? 't' : 'e') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), kind, name, col, note: '', f: { x: +x.toFixed(2), z: +z.toFixed(2), dir: 0 } };
  emos().push(e); A.save(); choose(e.id);
  if (!name) setTimeout(() => $('cf-e-name') && $('cf-e-name').focus(), 0);
}
function nearestTo(f) {
  let best = null, d0 = Infinity;
  for (const p of shown()) { const g = fOf(p), d = Math.hypot(g.x - f.x, g.z - f.z); if (d < d0) { d0 = d; best = p; } }
  return best && d0 < 1.6 ? best : null;
}
function emoWhere(e) {
  const n = nearestTo(e.f);
  return `${quarterWord(e.f)}${n ? `, ${T('junto de')} ${nameOf(n)}` : ''}`;
}
function careOf(e) {
  const k = isTema(e) && TEMAS_CARE[e.name];
  return k ? `<div class="cf-care" role="note"><p>${esc(T(k))}</p>${A.helpLines ? A.helpLines() : ''}</div>` : '';
}
function renderEmo(host, e) {
  const tema = isTema(e), L = listOf(e), word = T(tema ? 'Assunto' : 'Emoção');
  host.innerHTML = `
    <div class="anc-panel-top">
      <h3 class="anc-panel-title cf-emo-title">${dotOf(e, e.col)}${esc(word)}</h3>
      <button type="button" class="sd-close" aria-label="${esc(T('Fechar'))}" data-act="close"><svg class="ic" aria-hidden="true"><use href="#i-close"></use></svg></button>
    </div>
    <p class="cf-quarter" id="cf-quarter">${esc(T('Está'))} ${esc(emoWhere(e))}.</p>
    <p class="anc-how">${esc(T(tema ? 'Ponha o assunto onde o sente: junto de quem o viveu, entre duas pessoas ou fora do círculo. Depois veja quem olha para ele e quem lhe vira as costas.' : 'Ponha a emoção onde a sente: junto de quem a carrega, entre duas pessoas ou fora do círculo. Depois veja quem olha para ela.'))}</p>
    <div id="cf-care-slot">${careOf(e)}</div>
    <div class="anc-form">
      <label class="anc-wide">${esc(T(tema ? 'Que assunto é' : 'Que emoção é'))}<input id="cf-e-name" type="text" maxlength="40" autocomplete="off" list="cf-e-list" value="${esc(emoName(e) === word ? '' : emoName(e))}" placeholder="${esc(T(tema ? 'Dinheiro, divórcio, doença…' : 'Medo, raiva, luto…'))}"><datalist id="cf-e-list">${L.map(([n]) => `<option value="${esc(T(n))}"></option>`).join('')}</datalist></label>
      <div class="anc-wide"><p class="cf-sub">${esc(T('Cor'))}</p>
        <div class="cf-row cf-swatches${tema ? ' is-tema' : ''}" role="group" aria-label="${esc(T('Cor'))}">${L.map(([n, c]) => `<button type="button" class="cf-swatch" data-col="${c}" style="background:${c}" aria-label="${esc(T(n))}" aria-pressed="${e.col === c}"></button>`).join('')}</div></div>
      <div class="anc-wide cf-row cf-give"><label class="cf-lookat">${esc(T('Pertence a'))}<select id="cf-e-to">${shown().map(q => `<option value="${esc(q.id)}">${esc(nameOf(q))}</option>`).join('')}</select></label>
        <button type="button" class="anc-btn" data-act="give">${esc(T('Devolver com respeito'))}</button></div>
      <label class="anc-wide">${esc(T(tema ? 'O que sei e o que sinto' : 'O que sinto'))}<textarea id="cf-e-note" rows="3" maxlength="2000" translate="no">${esc(e.note || '')}</textarea></label>
    </div>
    <div class="anc-panel-actions">
      <button type="button" class="anc-btn anc-btn-primary" data-act="close">${esc(T('Feito'))}</button>
      <button type="button" class="anc-btn anc-btn-danger" data-act="remove">${esc(T('Tirar do campo'))}</button>
    </div>`;
  $('cf-e-name').addEventListener('input', ev => {
    const v = ev.target.value.trim(), known = L.find(([n]) => T(n).toLowerCase() === v.toLowerCase());
    e.name = known ? known[0] : v;
    if (known) { e.col = known[1]; syncFigures(); host.querySelectorAll('.cf-swatch').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.col === e.col))); host.querySelector('.cf-emo-title .cf-emo-dot').style.background = e.col; }
    const cs = $('cf-care-slot'); if (cs) { const c = careOf(e); if (cs.innerHTML !== c) cs.innerHTML = c; }
    A.save(); requestRender();
  });
  $('cf-e-note').addEventListener('input', ev => { e.note = ev.target.value; A.save(); });
  host.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.col) { e.col = b.dataset.col; A.save(); syncFigures(); host.querySelectorAll('.cf-swatch').forEach(x => x.setAttribute('aria-pressed', String(x === b))); host.querySelector('.cf-emo-title .cf-emo-dot').style.background = e.col; }
    else if (b.dataset.act === 'give') {
      const to = findF($('cf-e-to').value); if (!to) return;
      const from = nearestTo(fOf(e)), f = fOf(to);
      [e.f.x, e.f.z] = clampR(+(f.x + .45).toFixed(2), +(f.z + .35).toFixed(2));
      if (guided() && from && from.id !== to.id) G().log.push(`${nameOf(from)} → ${nameOf(to)}: «${T('O que é teu deixo contigo, com respeito.')}» (${emoName(e)})`);
      A.save(); syncFigures(); toast(`${emoName(e)} ${T('volta para junto de')} ${nameOf(to)}.`); choose(null);
    }
    else if (b.dataset.act === 'close') choose(null);
    else if (b.dataset.act === 'remove') { S().emos = emos().filter(x => x.id !== e.id); A.save(); choose(null); toast(T('Tirado do campo.')); }
  };
}

/* ——— Constelação guiada ——— */
function snapshot() {
  const o = {};
  for (const p of [...shown(), ...emos()]) { const f = fOf(p); o[p.id] = { x: f.x, z: f.z, dir: f.dir }; }
  return o;
}
/* Geometria das pistas */
const segInfo = (a, b, c) => { // c em relação ao segmento a–b: t (0..1 ao longo) e distância
  const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
  const t = ((c.x - a.x) * dx + (c.z - a.z) * dz) / L2;
  return { t, d: Math.hypot(a.x + t * dx - c.x, a.z + t * dz - c.z) };
};
const between = (a, b, c) => { const i = segInfo(posOf(a), posOf(b), posOf(c)); return i.t > .15 && i.t < .85 && i.d < .75; };
const sameWay = (p, q) => { let d = Math.abs(gazeOf(p) - gazeOf(q)); d = Math.min(d, 360 - d); return d <= 30; };
const who = p => p.id === ME ? T('Você') : nameOf(p); // nas pistas, «eu» é «você»
const lookedBy = (t, list) => list.filter(q => q.id !== t.id && looksAt(q, list)?.q.id === t.id);
const isKid = p => ['filha', 'filho', 'crianca', 'bebe'].includes(p.rel) && (p.of || 'eu') === 'eu';
const PARENTS_OF = { mae: ['avo_mf', 'avo_mm'], pai: ['avo_pf', 'avo_pm'] };

/* Pistas do campo (pertença, olhar, pais, filhos, destino, emoções), segundo Hellinger e Diviné.
   São pistas, não diagnósticos: cada uma traz a frase que costuma ajudar. */
function hints() {
  const list = shown(), out = [], me = list.find(p => p.id === ME);
  const standing = list.filter(p => poseOf(p) !== 'lie');
  const mae = list.find(p => p.rel === 'mae'), pai = list.find(p => p.rel === 'pai');
  // quem olha para fora; mas quem olha na mesma direção que eu, à minha frente ou ao meu lado, olha para a vida
  const parentsBehindMe = me && [mae, pai].some(q => q && looksAt(q, list)?.q.id === ME);
  for (const p of standing) {
    if (p.rel === 'destino' || looksAt(p, list)) continue;
    const life = p.id === ME ? parentsBehindMe : me && sameWay(p, me);
    if (life) out.push({ id: p.id, kind: 'life', text: p.id === ME ? T('Você olha em frente, para a vida, com os pais atrás de si.') : `${nameOf(p)} ${T('olha em frente, para a vida, na mesma direção que você.')}` });
    else out.push({ id: p.id, kind: 'out', text: p.id === ME ? T('Você olha para fora do campo. Quando alguém olha fixo numa direção, pode faltar alguém ali.') : `${nameOf(p)} ${T('olha para fora do campo. Quando alguém olha fixo numa direção, pode faltar alguém ali.')}`, btn: T('Pôr alguém onde olha') });
  }
  // quem ninguém vê: deitado, ou de pé e afastado de todos
  for (const p of list) {
    if (p.id === ME || p.rel === 'destino' || lookedBy(p, list).length) continue;
    const f = posOf(p), alone = Math.hypot(f.x, f.z) > R * .8 || list.every(q => q.id === p.id || Math.hypot(posOf(q).x - f.x, posOf(q).z - f.z) > 2.5);
    if (poseOf(p) === 'lie') out.push({ id: p.id, kind: 'unseen', text: `${T('Ninguém olha para')} ${nameOf(p)}. ${T('Todos têm o mesmo direito de pertencer, também quem partiu ou foi esquecido.')}`, say: 'Tu pertences.' });
    else if (alone) out.push({ id: p.id, kind: 'excluded', text: `${T('Ninguém olha para')} ${nameOf(p)}, ${T('que está afastado/a de todos. Pode ser alguém de quem a família não fala.')}`, say: 'Eu vejo-te. Tens um lugar no meu coração.' });
  }
  // pais de costas um para o outro
  if (mae && pai && poseOf(mae) !== 'lie' && poseOf(pai) !== 'lie') {
    const a = fOf(mae).dir * Math.PI / 180, b = fOf(pai).dir * Math.PI / 180;
    const dot = Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b);
    const fm = fOf(mae), fp = fOf(pai);
    const away = Math.sin(a) * (fp.x - fm.x) - Math.cos(a) * (fp.z - fm.z) < 0 && Math.sin(b) * (fm.x - fp.x) - Math.cos(b) * (fm.z - fp.z) < 0;
    if (away && dot < .5) out.push({ kind: 'parents', text: T('A mãe e o pai estão de costas um para o outro.') });
  }
  // uma criança entre os pais, e os pais olham para ela e não um para o outro
  const couples = [];
  if (mae && pai) couples.push([mae, pai, list.filter(q => q.id === ME || ['irma', 'irmao'].includes(q.rel) || (['crianca', 'bebe'].includes(q.rel) && q.of === 'mae'))]);
  if (me) for (const c of list.filter(q => q.rel === 'par' || (q.rel === 'ex_par' && (q.of || 'eu') === 'eu'))) couples.push([me, c, list.filter(isKid)]);
  for (const [a, b, kids] of couples) for (const k of kids) {
    if (poseOf(k) === 'lie' || !between(a, b, k)) continue;
    const seen = [a, b].filter(x => looksAt(x, list)?.q.id === k.id).length;
    out.push({ id: k.id, kind: 'triangle', text: `${who(k)} ${T(k.id === ME ? 'está entre' : 'está entre')} ${who(a)} ${T('e')} ${who(b)}${seen ? `, ${T('e os pais olham para a criança e não um para o outro')}` : ''}. ${T('Uma criança no meio do casal costuma carregar o que é dos dois.')}`, say: 'O que é entre vocês fica convosco. Eu sou só a criança.' });
  }
  // um filho no lugar de um dos pais: entre o pai/mãe e os pais dele, ou de frente para ele
  const pairs = [];
  for (const [r, gp] of Object.entries(PARENTS_OF)) { const par = list.find(q => q.rel === r); if (par && me) for (const g of list.filter(q => gp.includes(q.rel))) pairs.push([me, par, g]); }
  if (me) for (const k of list.filter(isKid)) { if (mae) pairs.push([k, me, mae]); if (pai) pairs.push([k, me, pai]); }
  for (const [kid, par, g] of pairs) {
    if (poseOf(kid) === 'lie' || !between(par, g, kid)) continue;
    out.push({ id: kid.id, kind: 'parentified', text: `${who(kid)} ${T('está entre')} ${who(par)} ${T('e')} ${who(g)}, ${T('no lugar de quem veio antes. Pode estar a cuidar dos pais como se fosse pai ou mãe deles.')}`, say: 'Tu és o grande e eu sou o pequeno. Tu dás, eu tomo.' });
  }
  // de costas para o destino
  const fate = list.find(q => q.rel === 'destino');
  if (me && fate) {
    let a = dirTo(posOf(me), posOf(fate)) - gazeOf(me); a = Math.abs(((a % 360) + 540) % 360 - 180);
    if (a > 120) out.push({ id: ME, kind: 'fate', text: T('Você está de costas para o seu destino. O que fica atrás pode ser o que ainda não se pode olhar.'), say: 'Eu olho para o que me espera.' });
  }
  // emoções: quem olha para elas, e as que ninguém vê
  for (const e of emosNow()) {
    const by = lookedBy(e, list), near = nearestTo(posOf(e));
    if (by.length) out.push({ id: e.id, kind: 'emo', text: `${by.map(who).join(' ' + T('e') + ' ')} ${T(by.length > 1 ? 'olham para' : 'olha para')} ${T(isTema(e) ? 'o assunto' : 'a emoção')} ${emoName(e)}${near ? `, ${T('que está junto de')} ${who(near)}` : ''}.${near && !by.includes(near) ? ` ${T('Pode estar a carregá-lo/a por')} ${who(near)}.` : ''}`, say: near && !by.includes(near) ? 'O que é teu deixo contigo, com respeito.' : '' });
    else out.push({ id: e.id, kind: 'emo', text: `${T('Ninguém olha para')} ${T(isTema(e) ? 'o assunto' : 'a emoção')} ${emoName(e)}${near ? `, ${T('junto de')} ${who(near)}` : ''}. ${T(isTema(e) ? 'Um assunto de que ninguém fala costuma pesar em silêncio sobre quem vem depois.' : 'Uma emoção que ninguém vê costuma passar para a geração seguinte.')}` });
  }
  return out;
}
function renderGuide(host) {
  const g = G(), st = g.step;
  const people = S().people;
  const stepper = `<ol class="cf-steps" aria-label="${esc(T('Passos'))}">${STEPS.map((n, i) => `<li class="${i + 1 < st ? 'is-done' : i + 1 === st ? 'is-now' : ''}"${i + 1 === st ? ' aria-current="step"' : ''}><button type="button" data-go="${i + 1}"${i + 1 > (g.max || st) ? ' disabled' : ''}>${i + 1} ${esc(T(n))}</button></li>`).join('')}</ol>`;
  let body = '';
  if (st === 1) body = `
    <h3 class="cf-h">${esc(T('O que quer olhar?'))}</h3>
    <p class="anc-how">${esc(T('Uma pergunta curta e verdadeira. Por exemplo: «Porque me custa separar-me da minha mãe?»'))}</p>
    <div class="anc-form"><label class="anc-wide">${esc(T('A minha pergunta'))}<textarea id="cf-g-q" rows="3" maxlength="500" translate="no">${esc(g.q || '')}</textarea></label></div>
    ${examplesBlock()}`;
  else if (st === 2) body = `
    <h3 class="cf-h">${esc(T('Quem entra no campo?'))}</h3>
    <p class="anc-how">${esc(T('Comece com poucos: você e uma ou duas pessoas. Outras podem entrar depois, quando o campo o mostrar.'))}</p>
    <div class="cf-who">${people.map(p => `<label class="anc-check"><input type="checkbox" data-who="${esc(p.id)}"${g.who.includes(p.id) ? ' checked' : ''}> <span>${esc(A.roleName(p))}${p.name ? ` · <span translate="no">${esc(p.name)}</span>` : ''}</span></label>`).join('') || `<p class="cf-muted">${esc(T('Ainda não há ninguém. Junte a mãe e o pai, ou quem sentir.'))}</p>`}</div>
    ${addChips('gadd', ['mae', 'pai', 'avo_mf', 'avo_pm', 'irma', 'irmao', 'par', 'destino'])}
    ${emoChips()}`;
  else if (st === 3) body = `
    <h3 class="cf-h">${esc(T('Coloque cada pessoa'))}</h3>
    <p class="note cf-note">${esc(T('Segure cada pessoa, sinta onde ela quer estar e para onde quer olhar, e pouse-a. Sem pensar muito: o corpo sabe antes da cabeça.'))}</p>
    <p class="anc-how">${esc(T('Quando estiver como sente, guarde a imagem inicial.'))}</p>`;
  else if (st === 4) {
    const hs = hints();
    body = `
    <h3 class="cf-h">${esc(T('Sentir o campo'))}</h3>
    ${S().exampleBak && EXAMPLES[S().example] ? `<p class="note cf-note cf-learn"><b>${esc(T('Neste exemplo'))}:</b> ${esc(T(EXAMPLES[S().example].learn))}</p>` : ''}
    <p class="anc-how">${esc(T('Olhe para cada pessoa, ou entre no lugar dela, e note o que se mostra: calor, frio, peso, vontade de se virar.'))}</p>
    ${hs.length ? `<ul class="cf-hints">${hs.map((h, i) => `<li class="note cf-note${h.kind === 'life' ? ' is-calm' : ''}">${esc(h.text)}${h.say ? ` <span class="cf-say-hint">${esc(T('Frase que costuma ajudar:'))} «${esc(T(h.say))}»</span>` : ''}${h.btn ? ` <button type="button" class="anc-btn" data-hint="${i}">${esc(h.btn)}</button>` : ''}</li>`).join('')}</ul>` : `<p class="cf-muted">${esc(T('O campo não mostra pistas fortes. Confie no que sente.'))}</p>`}
    <details class="cf-where"><summary>${esc(T('Onde está cada um'))}</summary><ul>${shown().map(p => `<li><b>${esc(nameOf(p))}</b> ${esc(quarterWord(posOf(p)))}</li>`).join('')}</ul></details>
    <div class="cf-row cf-floor"><label class="cf-lookat">${esc(T('Alguém olha para o chão?'))}<select id="cf-g-floor"><option value="">—</option>${shown().filter(p => poseOf(p) !== 'lie').map(p => `<option value="${esc(p.id)}">${esc(nameOf(p))}</option>`).join('')}</select></label></div>
    <p class="cf-cite">${esc(T('Quando um representante olha para o chão, costuma estar a olhar para alguém que já partiu (Hellinger).'))}</p>
    <div class="anc-form"><label class="anc-wide">${esc(T('O que se mostra'))}<textarea id="cf-g-feel" rows="3" maxlength="2000" translate="no">${esc(g.feel || '')}</textarea></label></div>`;
  } else if (st === 5) {
    const list = shown();
    body = `
    <h3 class="cf-h">${esc(T('Movimentos'))}</h3>
    <ul class="cf-tips"><li>${esc(T('Mova uma pessoa de cada vez, devagar. Os movimentos do espírito são lentos.'))}</li><li>${esc(T('Toque numa pessoa para a rodar, fazer uma vénia ou deitar.'))}</li></ul>
    <div class="cf-say">
      <label class="cf-lookat">${esc(T('Quem diz'))}<select id="cf-g-from">${list.map(p => `<option value="${esc(p.id)}">${esc(nameOf(p))}</option>`).join('')}</select></label>
      <label class="cf-lookat">${esc(T('A quem'))}<select id="cf-g-to">${list.map((p, i) => `<option value="${esc(p.id)}"${i === 1 ? ' selected' : ''}>${esc(nameOf(p))}</option>`).join('')}</select></label>
    </div>
    <div class="anc-phrases">${SOL_PHRASES.map(t => `<button type="button" class="anc-chip" data-say="${esc(t)}">${esc(T(t))}</button>`).join('')}</div>
    ${g.log.length ? `<ol class="cf-log">${g.log.map(l => `<li>${esc(l)}</li>`).join('')}</ol>` : ''}`;
  } else body = `
    <h3 class="cf-h">${esc(T('Imagem de solução'))}</h3>
    <p class="anc-how">${esc(T('Mova as pessoas até sentir paz no campo: cada um no seu lugar, quem veio antes atrás de quem veio depois.'))}</p>
    <div class="cf-row"><button type="button" class="anc-btn" data-act="order">${esc(T('Sugerir pela ordem do amor'))}</button>
      <button type="button" class="anc-btn" data-act="sol">${esc(g.sol ? T('Guardar outra vez') : T('Guardar a imagem de solução'))}</button></div>
    <p class="cf-cite">${esc(T('«Agradeço-vos, podem sair dos papéis.» Assim se fecha uma constelação (Michel Diviné, segundo Hellinger).'))}</p>`;
  const nextLabel = st === 3 ? T('Guardar imagem inicial e seguir') : st < 6 ? `${T('Seguinte')}: ${T(STEPS[st])}` : T('Fechar e agradecer');
  host.innerHTML = `${stepper}${body}
    <div class="anc-panel-actions cf-nav">
      ${st > 1 ? `<button type="button" class="anc-btn" data-act="back">← ${esc(T('Voltar'))}</button>` : `<button type="button" class="anc-btn" data-act="quit">${esc(T('Sair do modo guiado'))}</button>`}
      <button type="button" class="anc-btn anc-btn-primary" data-act="next">${esc(nextLabel)}${st < 6 ? ' →' : ''}</button>
      ${st === 6 ? `<button type="button" class="anc-btn" data-act="journal"><svg class="ic" aria-hidden="true"><use href="#i-journal"></use></svg>${esc(T('Guardar no Diário'))}</button>` : ''}
    </div>`;
  const q = $('cf-g-q'); if (q) q.addEventListener('input', () => { g.q = q.value; A.save(); });
  const fe = $('cf-g-feel'); if (fe) fe.addEventListener('input', () => { g.feel = fe.value; A.save(); });
  host.querySelectorAll('[data-who]').forEach(c => c.addEventListener('change', () => {
    g.who = c.checked ? [...new Set([...g.who, c.dataset.who])] : g.who.filter(x => x !== c.dataset.who); A.save(); syncFigures();
  }));
  const fl = $('cf-g-floor'); if (fl) fl.addEventListener('change', () => { const p = findF(fl.value); if (p) addInFront(p, 'partiu', 1.3); });
  host.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.go) { go(+b.dataset.go); return; }
    if ('emo' in b.dataset) { addEmo(b.dataset.emo); return; }
    if ('tema' in b.dataset) { addEmo(b.dataset.tema, 'tema'); return; }
    if (b.dataset.ex) { loadExample(+b.dataset.ex); return; }
    if (b.dataset.gadd) { const p = A.add(b.dataset.gadd); placeNew(p); g.who.push(p.id); A.save(); syncFigures(); renderSide(); return; }
    if (b.dataset.hint) { const h = hints()[+b.dataset.hint]; if (h && h.kind === 'out') addInFront(findF(h.id), 'esquecido', 1.8); return; }
    if (b.dataset.say) {
      const from = findF($('cf-g-from').value), to = findF($('cf-g-to').value);
      g.log.push(`${nameOf(from)} → ${nameOf(to)}: «${T(b.dataset.say)}»`); A.save(); renderSide(); return;
    }
    const a = b.dataset.act;
    if (a === 'back') go(st - 1);
    else if (a === 'quit') { mode = 'free'; sel = null; peek = null; renderField(); }
    else if (a === 'order') { orderOfLove(); toast(T('Uma sugestão: ajuste ao que sente.')); }
    else if (a === 'sol') { g.sol = snapshot(); A.save(); toast(T('Imagem de solução guardada.')); renderSide(); }
    else if (a === 'journal') A.toJournal(journalText(true));
    else if (a === 'next') {
      if (st === 3) { g.init = snapshot(); toast(T('Imagem inicial guardada.')); }
      if (st < 6) go(st + 1);
      else {
        if (!g.sol) g.sol = snapshot();
        g.active = false; A.save();
        toast(T('Agradeço-vos, podem sair dos papéis.'));
        mode = 'free'; sel = null; peek = null; renderField();
      }
    }
  };
}
function go(n) { const g = G(); g.step = Math.max(1, Math.min(6, n)); g.max = Math.max(g.max || 1, g.step); peek = null; A.save(); syncFigures(); renderSide(); $('cf-panel')?.scrollTo?.(0, 0); }
/* Junta alguém na direção do olhar de p (deitado, se partiu), virado para p */
function addInFront(p, rel, dist) {
  const f = fOf(p), a = f.dir * Math.PI / 180;
  const q = A.add(rel, rel === 'partiu' ? { dead: true } : {});
  const [x, z] = clampR(f.x + Math.sin(a) * dist, f.z - Math.cos(a) * dist);
  q.f = { x: +x.toFixed(2), z: +z.toFixed(2), dir: norm(f.dir + 180) };
  if (G() && G().active) G().who.push(q.id);
  A.save(); sel = q.id; syncFigures(); renderSide();
  toast(`${T(RELS[rel][0])}: ${T('toque para lhe dar um nome.')}`);
}
/* Uma imagem segundo as ordens do amor: os pais atrás de mim, lado a lado,
   os mais antigos mais atrás, os irmãos ao meu lado, os filhos e o destino à frente. */
function orderOfLove() {
  const list = shown().filter(p => p.id !== ME);
  // cada emoção acompanha quem a carrega (quem está mais perto antes de mudar)
  const holders = emos().map(e => [e, nearestTo(fOf(e))]);
  const me = fOf(meP()); Object.assign(me, { x: 0, z: 1.1, dir: 180 });
  const rowZ = { 3: -2.8, 2: -1.8, 1: -.6, 0: 1.1, '-1': 2.3 };
  const rows = {}, exes = [];
  for (const p of list) {
    if (p.rel === 'destino') { p.f = { x: 0, z: 3.5, dir: 0 }; continue; }
    if (p.rel === 'ex_par') { exes.push(p); continue; }
    const g = Math.max(-1, Math.min(3, A.genOf(p))), side = p.side || 'o';
    (rows[`${g}|${side}`] = rows[`${g}|${side}`] || []).push(p);
  }
  for (const [k, ps] of Object.entries(rows)) {
    const [g, side] = k.split('|');
    const z = rowZ[g] ?? .9;
    ps.forEach((p, i) => {
      let x;
      if (+g === 0) x = (side === 'p' ? 1 : -1) * (1 + i * .9) * (p.rel === 'par' ? -1 : 1);
      else if (+g === -1) x = (i - (ps.length - 1) / 2) * .9 + .4;
      else if (side === 'o') x = (i % 2 ? 1 : -1) * (2.3 + Math.floor(i / 2) * .9);
      else x = (side === 'm' ? -1 : 1) * (.75 + i * .95);
      const [cx, cz] = clampR(x, z);
      // todos olham na mesma direção: os de trás apoiam, os da frente olham para a vida
      p.f = { x: +cx.toFixed(2), z: +cz.toFixed(2), dir: 180 };
    });
  }
  // ex-companheiros: ao lado de quem foi o par, um pouco atrás (vieram antes)
  exes.forEach((p, i) => {
    const o = p.of || 'eu', g = A.genOf(p), z = (rowZ[Math.max(-1, Math.min(3, g))] ?? .9) - .55;
    const sx = o === 'mae' || o === 'avos_m' ? -1 : o === 'pai' || o === 'avos_p' ? 1 : -1;
    const [cx, cz] = clampR(sx * (o === 'eu' ? 1.4 + i * .8 : 2.2 + i * .8), z);
    p.f = { x: +cx.toFixed(2), z: +cz.toFixed(2), dir: 180 };
  });
  for (const [e, h] of holders) if (h) { const f = fOf(h); const [cx, cz] = clampR(f.x + .45, f.z + .35); e.f = { x: +cx.toFixed(2), z: +cz.toFixed(2), dir: 0 }; }
  A.save(); syncFigures(true);
}

/* ——— Exemplos para aprender: os 12 casos da simulação de 2026-12-07 ———
   Abrem com as pessoas já colocadas; a constelação da pessoa fica guardada e volta com um toque. */
const xp = (id, rel, name, side, x, z, dir, extra = {}) => ({ id: 'x' + id, rel, name, side, dead: false, note: '', x: 50, y: 50, f: { x, z, dir }, ...extra });
const xe = (id, name, x, z) => ({ id: 'xe' + id, kind: 'emo', name, col: (EMOS.find(([n]) => n === name) || EMOS[6])[1], note: '', f: { x, z, dir: 0 } });
const EXAMPLES = [
  { t: 'Pais de costas, eu no meio', q: 'Porque sinto que tenho de escolher entre o pai e a mãe?', me: { x: 0, z: .4, dir: 0 },
    learn: 'Repare nos pais de costas um para o outro e em quem fica no meio. Na solução, os pais ficam lado a lado, atrás do filho.',
    people: [xp('m', 'mae', 'Maria', 'm', -1.4, -.6, 270), xp('p', 'pai', 'João', 'p', 1.4, -.6, 90)] },
  { t: 'Irmão que morreu cedo', q: 'De onde vem a tristeza da minha mãe?', me: { x: 0, z: 1.8, dir: 0 },
    learn: 'A mãe olha para o chão, para o filho que partiu. Quando ele é visto por todos, a mãe pode voltar a olhar para os vivos.',
    people: [xp('m', 'mae', 'Maria', 'm', -.8, -.4, 160), xp('p', 'pai', 'João', 'p', .9, -.4, 0), xp('i', 'irmao', 'Rui', 'o', -.6, .9, 0, { dead: true })] },
  { t: 'A primeira mulher do pai', q: 'Porque é que o meu pai nunca está presente?', me: { x: 0, z: 2, dir: 0 },
    learn: 'O pai olha para a ex-companheira. Quem veio antes tem o seu lugar; quando ela é reconhecida, o pai fica livre para a família de agora.',
    people: [xp('p', 'pai', 'João', 'p', .5, -.5, 300), xp('m', 'mae', 'Maria', 'm', -.6, .2, 0), xp('x', 'ex_par', 'Ana', 'p', -2.6, -2.4, 120, { of: 'pai' })] },
  { t: 'Um bebé que partiu antes de mim', q: 'Porque sinto que não tenho direito ao meu lugar?', me: { x: .4, z: 1.2, dir: 0 },
    learn: 'O bebé da mãe que partiu é da minha geração e veio antes de mim. Dar-lhe o lugar de primeiro alivia o lugar de quem veio depois.',
    people: [xp('m', 'mae', 'Maria', 'm', -.5, -1.4, 180), xp('p', 'pai', 'João', 'p', .9, -1.4, 180), xp('b', 'bebe', '', 'm', -1.3, .6, 0, { dead: true, of: 'mae' })] },
  { t: 'A criança entre os pais', q: 'Porque é que o meu filho anda tão agitado?', me: { x: -1.2, z: -.2, dir: 90 },
    learn: 'O filho está no meio do casal e os dois olham para ele. Na solução, os pais olham um para o outro e o filho fica à frente deles.',
    people: [xp('par', 'par', 'Pedro', 'o', 1.2, -.2, 270), xp('f', 'filho', 'Tomás', 'o', 0, -.2, 0, { age: 'child' })] },
  { t: 'A filha no lugar da mãe', q: 'Porque me sinto responsável pela minha mãe?', me: { x: 0, z: -.9, dir: 180 },
    learn: 'A filha está entre a mãe e a avó, como se fosse mãe da própria mãe. Volta ao seu lugar com «Tu és a grande e eu sou a pequena».',
    people: [xp('m', 'mae', 'Maria', 'm', 0, .5, 0), xp('av', 'avo_mf', 'Rosa', 'm', 0, -2.6, 180)] },
  { t: 'Um medo herdado do avô', q: 'De onde vem o meu medo sem razão?', me: { x: .8, z: 1.6, dir: 330 },
    learn: 'O medo está junto do neto, mas é do avô que viveu a guerra. Devolvê-lo com respeito («Devolver com respeito», na ficha da emoção) liberta quem veio depois.',
    people: [xp('a', 'avo_pm', 'Joaquim', 'p', -.9, -1.4, 180), xp('p', 'pai', 'João', 'p', 1.2, -.3, 270)], emos: [xe('1', 'Medo', .3, .95)] },
  { t: 'De costas para o destino', q: 'Porque não avanço na minha vida profissional?', me: { x: 0, z: .3, dir: 180 },
    learn: 'Quem está de costas para o destino costuma estar a olhar para trás, para a família. Com os pais atrás, pode virar-se para a frente.',
    people: [xp('d', 'destino', '', 'o', 0, -2, 180), xp('m', 'mae', 'Maria', 'm', 0, 2, 0)] },
  { t: 'Divórcio: o ex, o novo par e os filhos', q: 'Como dou um bom lugar aos meus filhos depois do divórcio?', me: { x: 0, z: 0, dir: 0 },
    learn: 'O primeiro companheiro tem o seu lugar como pai dos filhos. Os filhos ficam à frente, livres de escolher.',
    people: [xp('x', 'ex_par', 'Paulo', 'o', 1.8, -1.6, 225), xp('np', 'par', 'Miguel', 'o', -1, .3, 45), xp('f1', 'filha', 'Inês', 'o', 1.5, 1.2, 315, { age: 'child' }), xp('f2', 'filho', 'Rui', 'o', 2.2, .7, 300, { age: 'child' })] },
  { t: 'Adoção: as duas mães', q: 'Que lugar dou à minha mãe biológica?', me: { x: 0, z: 1, dir: 0 },
    learn: 'A mãe biológica deu a vida; a mãe adotiva deu o cuidado. As duas têm lugar, atrás de quem foi adotado.',
    people: [xp('ma', 'mae', 'Teresa', 'm', .9, -.5, 200), xp('mb', 'mae_bio', '', 'm', -2.5, -2.4, 135)] },
  { t: 'O excluído de quem ninguém fala', q: 'Porque é que na família ninguém fala do tio Alberto?', me: { x: 0, z: 1.2, dir: 0 },
    learn: 'Ninguém olha para o tio-avô, longe de todos. Quando volta a pertencer, o que se repetia na família pode descansar.',
    people: [xp('m', 'mae', 'Maria', 'm', -.7, -.2, 180), xp('p', 'pai', 'João', 'p', .7, -.2, 180), xp('t', 'outro', 'Tio-avô Alberto', 'p', 3.9, -2.2, 60, { of: 'avos_p' })] },
  { t: 'Raiva entre gerações', q: 'Como paro a raiva que passa de pai para filho?', me: { x: 0, z: 1.3, dir: 0 },
    learn: 'A raiva fica junto do avô e desce pela linha. Cada um devolve o que não é seu, de pai para filho.',
    people: [xp('b1', 'bisavo_m', 'Manuel', 'p', -.2, -3.4, 180), xp('a', 'avo_pm', 'Joaquim', 'p', -.1, -2.4, 180), xp('p', 'pai', 'João', 'p', 0, -1.2, 180), xp('m', 'mae', 'Maria', 'm', -1.3, -.9, 90),
      xp('i', 'irma', 'Ana', 'o', -1.1, 1.4, 0), xp('i2', 'irmao', 'Luís', 'o', 1.1, 1.4, 0), xp('f', 'filho', 'Tiago', 'o', 0, 2.6, 0, { age: 'child' }), xp('ab', 'avo_pf', 'Lurdes', 'p', 1.4, -2.4, 270)],
    emos: [xe('1', 'Raiva', .1, -1.8), xe('2', 'Culpa', -.9, .3)] }
];
/* ——— As minhas constelações: guardar com nome e data, abrir e comparar ——— */
const saves = () => S().saved || (S().saved = []);
const workCopy = () => { const s = S(); return JSON.parse(JSON.stringify({ people: s.people, meF: s.meF, mePose: s.mePose, meHead: s.meHead, meGest: s.meGest, meNote: s.meNote, emos: s.emos || [], guide: s.guide || null })); };
function thumb() {
  if (!K) return '';
  draw();
  const src = K.canvas, c = document.createElement('canvas'), w = 360, h = Math.round(w * src.height / src.width);
  c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h);
  try { return c.toDataURL('image/jpeg', .72); } catch { return ''; }
}
const fmtDate = t => new Date(t).toLocaleDateString(document.documentElement.lang || 'pt-PT', { day: 'numeric', month: 'short', year: 'numeric' });
function savedBlock() {
  const list = saves();
  return `<details class="cf-saved"${list.length ? '' : ''}><summary>${esc(T('As minhas constelações'))}${list.length ? ` (${list.length})` : ''}</summary>
    <div class="cf-row cf-save-row"><input id="cf-save-name" type="text" maxlength="60" autocomplete="off" placeholder="${esc(T('Nome, por exemplo «A minha mãe, dezembro»'))}" aria-label="${esc(T('Nome da constelação'))}" translate="no">
      <button type="button" class="anc-btn" data-act="save-as">${esc(T('Guardar esta'))}</button></div>
    ${list.length ? `<ol class="cf-saved-list">${list.map(x => `<li><span><b translate="no">${esc(x.name)}</b> <small>${esc(fmtDate(x.at))} · ${x.data.people.length + 1} ${esc(T('pessoas'))}</small></span>
      <span class="cf-row"><button type="button" class="anc-chip" data-open="${esc(x.id)}">${esc(T('Abrir'))}</button><button type="button" class="anc-chip" data-cmp="${esc(x.id)}">${esc(T('Comparar'))}</button><button type="button" class="anc-chip" data-del="${esc(x.id)}" aria-label="${esc(T('Apagar'))} ${esc(x.name)}">✕</button></span></li>`).join('')}</ol>` : `<p class="cf-muted">${esc(T('Guarde a constelação de hoje para a abrir mais tarde ou comparar com outra.'))}</p>`}
  </details>`;
}
function saveAs(name) {
  const list = saves();
  if (list.length >= 20) { toast(T('Já tem 20 constelações guardadas. Apague uma para guardar outra.')); return; }
  list.unshift({ id: 's' + Date.now().toString(36), name: name || `${T('Constelação')} ${fmtDate(Date.now())}`, at: Date.now(), img: thumb(), data: workCopy() });
  A.save(); renderSide(); toast(T('Constelação guardada.'));
}
function openSaved(id) {
  const x = saves().find(v => v.id === id); if (!x) return;
  // o que está no campo não se perde: se não estiver guardado, guarda-se antes de abrir
  const now = JSON.stringify(workCopy().people);
  if (S().people.length && !saves().some(v => JSON.stringify(v.data.people) === now)) saveAs(`${T('Antes de abrir')} «${x.name}»`);
  const d = JSON.parse(JSON.stringify(x.data)), s = S();
  Object.assign(s, { people: d.people, meF: d.meF, meNote: d.meNote || '', emos: d.emos || [] });
  for (const k of ['mePose', 'meHead', 'meGest']) { if (d[k] === undefined) delete s[k]; else s[k] = d[k]; }
  if (d.guide) s.guide = d.guide; else delete s.guide;
  delete s.exampleBak; delete s.example;
  A.save(); peek = null; sel = null; mode = s.guide && s.guide.active ? 'guide' : 'free';
  renderField(); histReset(); toast(`${T('Aberta')}: ${x.name}`);
}
function compareSaved(id) {
  const x = saves().find(v => v.id === id), host = $('cf-panel'); if (!x || !host) return;
  const lines = d => [`${T('Eu')}: ${quarterWord(d.meF || { x: 0, z: 0 })}`, ...d.people.map(p => `${A.lineName(p)}: ${quarterWord(p.f || { x: 0, z: 0 })}`), ...(d.emos || []).map(e => `${emoName(e)}: ${quarterWord(e.f)}`)];
  const now = workCopy(), img = thumb();
  const col = (title, src, d) => `<figure class="cf-cmp-col"><figcaption><b>${esc(title)}</b></figcaption>${src ? `<img src="${src}" alt="${esc(title)}">` : ''}<ul>${lines(d).map(l => `<li>${esc(l)}</li>`).join('')}</ul></figure>`;
  host.innerHTML = `<div class="anc-panel-top"><h3 class="anc-panel-title">${esc(T('Comparar'))}</h3><button type="button" class="sd-close" aria-label="${esc(T('Fechar'))}" data-act="close"><svg class="ic" aria-hidden="true"><use href="#i-close"></use></svg></button></div>
    <div class="cf-cmp">${col(`${x.name} · ${fmtDate(x.at)}`, x.img, x.data)}${col(T('Agora'), img, now)}</div>
    <div class="anc-panel-actions"><button type="button" class="anc-btn" data-act="close">${esc(T('Feito'))}</button></div>`;
  host.onclick = e => { if (e.target.closest('[data-act="close"]')) renderSide(); };
}
function examplesBlock() {
  return `<details class="cf-examples"${S().exampleBak ? ' open' : ''}><summary>${esc(T('Exemplos para aprender'))} (${EXAMPLES.length})</summary>
    <p class="anc-how">${esc(T('Abrem já colocados, para ver como o campo mostra cada caso. A sua constelação fica guardada e volta com um toque.'))}</p>
    <ol class="cf-ex-list">${EXAMPLES.map((x, i) => `<li><button type="button" data-ex="${i}">${esc(T(x.t))}</button></li>`).join('')}</ol></details>`;
}
function loadExample(i) {
  const x = EXAMPLES[i], s = S(); if (!x) return;
  if (!s.exampleBak) s.exampleBak = JSON.parse(JSON.stringify({ people: s.people, meF: s.meF, mePose: s.mePose, meNote: s.meNote, emos: s.emos || [], guide: s.guide || null }));
  const copy = JSON.parse(JSON.stringify(x));
  s.people = copy.people; s.meF = copy.me; delete s.mePose; s.meNote = ''; s.emos = copy.emos || [];
  s.example = i;
  s.guide = { active: true, step: 4, max: 6, q: T(x.q), who: s.people.map(p => p.id), log: [], feel: '' };
  A.save(); peek = null; sel = null; mode = 'guide';
  renderField(); histReset(); toast(T('Exemplo aberto. A sua constelação ficou guardada.'));
}
function backToMine() {
  const s = S(), b = s.exampleBak; if (!b) return;
  Object.assign(s, { people: b.people, meF: b.meF, meNote: b.meNote || '', emos: b.emos || [] });
  if (b.guide) s.guide = b.guide; else delete s.guide;
  if (b.mePose) s.mePose = b.mePose; else delete s.mePose;
  delete s.exampleBak; delete s.example;
  A.save(); peek = null; sel = null; mode = s.guide && s.guide.active ? 'guide' : 'free';
  renderField(); histReset(); toast(T('Voltou à sua constelação.'));
}

/* ——— Diário e imagem ——— */
function journalText(withGuide) {
  const g = withGuide && G();
  const list = withGuide ? shown() : [meP(), ...S().people];
  const lines = list.filter(p => p.id !== ME).map(p => `• ${A.lineName(p)}: ${whereWord(p)}, ${quarterWord(posOf(p))}. ${looksWord(p)}${p.note ? `\n  ${p.note.trim().replace(/\n/g, '\n  ')}` : ''}`);
  const meLook = looksWord(meP());
  const parts = [`${T('CONSTELAÇÃO NO CAMPO')}`];
  if (g && g.q) parts.push(`${T('Pergunta')}: ${g.q.trim()}`);
  parts.push(`${T('Eu')}: ${quarterWord(posOf(meP()))}. ${meLook}${S().meNote ? `\n  ${S().meNote.trim()}` : ''}`, ...lines);
  const its = (h, l) => l.length ? parts.push(`${T(h)}:\n${l.map(e => `  • ${emoName(e)}: ${emoWhere(e)}.${e.note ? `\n    ${e.note.trim().replace(/\n/g, '\n    ')}` : ''}`).join('\n')}`) : 0;
  its('Emoções no campo', emos().filter(e => !isTema(e))); its('Assuntos no campo', emos().filter(isTema));
  if (g && g.feel) parts.push(`${T('O que se mostrou')}: ${g.feel.trim()}`);
  if (g && g.log && g.log.length) parts.push(`${T('Palavras ditas')}:\n${g.log.map(l => '  ' + l).join('\n')}`);
  return parts.join('\n');
}
function savePNG() {
  if (!K) return;
  draw();
  const src = K.canvas, c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const g = c.getContext('2d'), k = src.width / src.clientWidth;
  g.drawImage(src, 0, 0);
  g.font = `600 ${12 * k}px Inter, system-ui, sans-serif`; g.textAlign = 'center';
  document.querySelectorAll('#cf-labels .cf-lab').forEach(l => {
    const x = parseFloat(l.style.left) * k, y = parseFloat(l.style.top) * k, t = l.textContent, w = g.measureText(t).width + 16 * k;
    g.fillStyle = 'rgba(10,16,12,.75)'; g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - 22 * k, w, 20 * k, 10 * k) : g.rect(x - w / 2, y - 22 * k, w, 20 * k); g.fill();
    g.fillStyle = '#f8faf8'; g.fillText(t, x, y - 8 * k);
  });
  const a = document.createElement('a');
  a.download = 'constelacao.png'; a.href = c.toDataURL('image/png');
  document.body.appendChild(a); a.click(); a.remove();
}

A.view('field', 'Campo 3D', () => { scrolledOnce = false; sel = null; peek = null; if (mode === 'guide' && !(G() && G().active)) mode = 'free'; renderField(); }, true);
window.CampoField = { get K() { return K; }, choose, clearField, removeSel, setMode, hints, loadExample, backToMine, EXAMPLES, fitAll, setLite, histGo, saveAs, openSaved, compareSaved, gazeOf, orderOfLove, looksWord, journalText, get sel() { return sel; } };
})();
