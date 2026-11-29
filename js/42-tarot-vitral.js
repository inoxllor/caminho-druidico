/* ============================================================
   Tarot em vitral celta (escolha do RG, 2026-11-29)
   Cores planas separadas por «chumbo» escuro, como uma janela.
   Substitui o desenho pixel de js/02 (renderNordic16BitSVG) para
   as 78 cartas; as descrições (TAROT_ART_DESC) continuam a valer.
   Sem <defs>/ids: as cartas repetem-se na página às dezenas.
   ============================================================ */
(() => {
  const LEAD = '#1a1206';
  const SKIN = '#f0c9a0';
  const n = v => Math.round(v * 10) / 10;

  // ——— Peças de vidro ———
  const P = (d, f, w = 2.4) => `<path d="${d}" fill="${f}" stroke="${LEAD}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const PE = (d, f, w = 2.4) => `<path d="${d}" fill="${f}" fill-rule="evenodd" stroke="${LEAD}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const C = (x, y, r, f, w = 2.4) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}" stroke="${LEAD}" stroke-width="${w}"/>`;
  const E = (x, y, rx, ry, f, w = 2.4) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}" stroke="${LEAD}" stroke-width="${w}"/>`;
  // Fio colorido com chumbo dos dois lados
  const L = (d, col, w = 3) => `<path d="${d}" fill="none" stroke="${LEAD}" stroke-width="${w + 2.6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const G = (x, y, s, inner, flip = false) => `<g transform="translate(${n(x)} ${n(y)}) scale(${flip ? -s : s} ${s})">${inner}</g>`;
  const ring = (x, y, R, r, f, w = 2.4) => PE(`M${x - R} ${y}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`, f, w);

  // ——— Fundos ———
  // Raios a partir de um centro (vitral de rosácea)
  function rays(cx, cy, cols, k = 12) {
    let o = '';
    for (let i = 0; i < k; i++) {
      const a0 = i / k * Math.PI * 2 - Math.PI / 2, a1 = (i + 1) / k * Math.PI * 2 - Math.PI / 2;
      o += `<path d="M${cx} ${cy}L${n(cx + Math.cos(a0) * 420)} ${n(cy + Math.sin(a0) * 420)}L${n(cx + Math.cos(a1) * 420)} ${n(cy + Math.sin(a1) * 420)}Z" fill="${cols[i % cols.length]}" stroke="${LEAD}" stroke-width="2.2"/>`;
    }
    return o;
  }
  // Losangos (vidraça de quadrículas)
  function quarry(cols, w = 34, h = 44) {
    let o = '';
    for (let j = -1; j * h / 2 < 300; j++) for (let i = -1; i * w < 230; i++) {
      const x = i * w + (j % 2 ? w / 2 : 0), y = j * h / 2;
      o += `<path d="M${n(x)} ${n(y - h / 2)}L${n(x + w / 2)} ${n(y)}L${n(x)} ${n(y + h / 2)}L${n(x - w / 2)} ${n(y)}Z" fill="${cols[(i + j * 3 + 99) % cols.length]}" stroke="${LEAD}" stroke-width="1.8"/>`;
    }
    return o;
  }
  // Faixas onduladas (água, prado)
  function bands(y0, y1, cols, amp = 5) {
    let o = '';
    const k = cols.length, hh = (y1 - y0) / k;
    for (let i = 0; i < k; i++) {
      const a = y0 + i * hh, b = a + hh + 2;
      o += P(`M-10 ${n(a)}Q50 ${n(a - amp)} 100 ${n(a)}T210 ${n(a)}L210 ${n(b + 40)}L-10 ${n(b + 40)}Z`, cols[i], 2);
    }
    return o;
  }
  const sheen = `<path d="M24 0L74 0L0 150L0 70Z" fill="#fff" opacity=".07"/><path d="M150 0L172 0L80 280L58 280Z" fill="#fff" opacity=".04"/>`;
  const star4 = (x, y, r, f) => P(`M${x} ${y - r}L${n(x + r * .28)} ${n(y - r * .28)}L${x + r} ${y}L${n(x + r * .28)} ${n(y + r * .28)}L${x} ${y + r}L${n(x - r * .28)} ${n(y + r * .28)}L${x - r} ${y}L${n(x - r * .28)} ${n(y - r * .28)}Z`, f, 1.4);
  const flame = (x, y, s, outer = '#f97316', inner = '#fde047') => G(x, y, s, P('M0 -40Q14 -24 9 -8Q5 0 0 0Q-5 0 -9 -8Q-14 -24 0 -40Z', outer, 2.2) + P('M0 -24Q6 -14 4 -6Q2 -2 0 -2Q-2 -2 -4 -6Q-6 -14 0 -24Z', inner, 1.4));

  // ——— Símbolos dos naipes (centrados em 0,0; ~70 de altura) ———
  const SYM = {
    wands: () => P('M0 -44Q13 -30 8 -14Q4 -8 0 -10Q-4 -8 -8 -14Q-13 -30 0 -44Z', '#f97316', 2.2) + P('M0 -32Q5 -24 3 -17L-3 -17Q-5 -24 0 -32Z', '#fde047', 1.2) +
      P('M-3 -6L3 -6L3 32L-3 32Z', '#8a5a2b', 2.2) + P('M0 -26L7 -10L0 -4L-7 -10Z', '#e8e8f0', 2.2),
    cups: () => P('M-17 -22Q-17 3 0 6Q17 3 17 -22Z', '#d9a520') + P('M-17 -22Q0 -13 17 -22Q0 -28 -17 -22Z', '#f08a24', 2) +
      P('M-3 6L3 6L3.5 20L-3.5 20Z', '#b8860b', 2) + P('M-13 27Q0 16 13 27Z', '#d9a520', 2),
    swords: () => P('M-4 12L-4 -28L0 -38L4 -28L4 12Z', '#e8eef5', 2.2) + P('M-15 12L15 12L15 18L-15 18Z', '#d9a520', 2) +
      P('M-3 18L3 18L3 30L-3 30Z', '#7a4a2a', 2) + C(0, 33, 4, '#d9a520', 2),
    pentacles: () => ring(0, 0, 22, 13, '#f2c84b') + `<circle r="17.5" fill="none" stroke="#a87a1a" stroke-width="1.4"/>` +
      [0, 1, 2, 3].map(i => C(Math.cos(i * Math.PI / 2 + Math.PI / 4) * 17.5, Math.sin(i * Math.PI / 2 + Math.PI / 4) * 17.5, 2.6, '#fff3c4', 1.2)).join('')
  };
  const PAL = {
    wands:     { bg: ['#7a2a12', '#a8401a', '#5e1f0e', '#c2561f'], halo: '#f2a03a', cloak: '#ea7a24', robe: '#7a3a14', ground: ['#5a3214', '#6e3e18'] },
    cups:      { bg: ['#14425e', '#1c5a7e', '#103650', '#24709a'], halo: '#9fd3ea', cloak: '#3aa0d8', robe: '#1f4f7a', ground: ['#2a7fb0', '#1f6a96', '#3a94c4'] },
    swords:    { bg: ['#2c3a5c', '#3c4f78', '#222d48', '#4a5f8c'], halo: '#c8d4e4', cloak: '#7c8ca6', robe: '#3a4660', ground: ['#5a6884', '#4a5872'] },
    pentacles: { bg: ['#3a2a0c', '#4e3a12', '#2e2109', '#5e4616'], halo: '#f2c84b', cloak: '#d9a520', robe: '#6b4a14', ground: ['#3f7a35', '#2f5a2a'] }
  };

  // ——— Figura (coordenadas locais: centro x=0, cabeça em y≈86, pés em 256) ———
  function figure(o) {
    const skin = o.skin || SKIN, ey = o.eyes || ['#3a2a1a', '#3a2a1a'];
    let s = '';
    const it = (side) => {
      const kind = o[side]; if (!kind) return '';
      const hx = side === 'R' ? 42 : -42, hy = 150;
      if (kind === 'spear') return P(`M${hx - 2.5} 36L${hx + 2.5} 36L${hx + 2.5} 256L${hx - 2.5} 256Z`, o.shaft || '#d9a520', 2) + P(`M${hx} 12L${hx + 8} 34L${hx} 42L${hx - 8} 34Z`, '#f1f5f9', 2);
      if (kind === 'staff') return P(`M${hx - 3} 52L${hx + 3} 52L${hx + 3} 256L${hx - 3} 256Z`, '#8a5a2b', 2) + C(hx, 50, 6, '#6b4220', 2);
      if (kind === 'flame') return flame(hx, hy - 6, .9);
      if (kind === 'fsword') return P(`M${hx - 4} ${hy - 8}L${hx - 4} ${hy - 96}L${hx} ${hy - 108}L${hx + 4} ${hy - 96}L${hx + 4} ${hy - 8}Z`, '#f2c84b', 2) +
        flame(hx - 7, hy - 40, .55) + flame(hx + 7, hy - 70, .5) + P(`M${hx - 14} ${hy - 8}L${hx + 14} ${hy - 8}L${hx + 14} ${hy - 2}L${hx - 14} ${hy - 2}Z`, '#7a2a12', 2);
      if (kind === 'lantern') return `<circle cx="${hx}" cy="${hy + 22}" r="26" fill="#fef08a" opacity=".28"/>` + L(`M${hx} ${hy}L${hx} ${hy + 8}`, '#a87a1a', 1.6) +
        P(`M${hx - 9} ${hy + 8}L${hx + 9} ${hy + 8}L${hx + 9} ${hy + 34}L${hx - 9} ${hy + 34}Z`, '#d9a520', 2) + P(`M${hx - 5} ${hy + 13}L${hx + 5} ${hy + 13}L${hx + 5} ${hy + 29}L${hx - 5} ${hy + 29}Z`, '#fef08a', 1.4);
      if (SYM[kind]) {
        const up = kind === 'cups' || kind === 'pentacles';
        return G(hx, up ? hy - 24 : hy - 14, .8, SYM[kind]());
      }
      return '';
    };
    const arm = (side, col) => {
      const k = side === 'R' ? 1 : -1;
      return P(`M${18 * k} 112Q${38 * k} 118 ${46 * k} 146L${36 * k} 152Q${30 * k} 134 ${16 * k} 128Z`, col, 2.2) + C(42 * k, 150, 5.5, skin, 2);
    };
    // Atrás: cabelo comprido e capa
    if (o.hairLong) s += P('M-19 78Q-27 120 -30 156Q0 164 30 156Q27 120 19 78Q0 60 -19 78Z', o.hair || '#d9a520');
    if (o.wings) s += P('M-14 64Q-36 58 -40 36Q-26 46 -13 54Z', '#f1f5f9', 2) + P('M14 64Q36 58 40 36Q26 46 13 54Z', '#f1f5f9', 2);
    if (o.cloak) s += P('M-34 112Q-52 180 -56 256L56 256Q52 180 34 112Q0 100 -34 112Z', o.cloak);
    // Itens que passam por trás da mão
    s += it('L') + it('R');
    s += P('M-22 110Q-28 180 -30 256L30 256Q28 180 22 110Q0 102 -22 110Z', o.robe || '#7a3a14');
    if (o.stripe) s += P('M-7 108L7 108L9 256L-9 256Z', o.stripe, 2);
    if (o.belt) s += P('M-25 160Q0 166 25 160L26 168Q0 174 -26 168Z', o.belt, 2);
    // Cabeça
    s += E(0, 86, 14, 17, skin);
    if (o.hair && !o.hat) s += P('M-15 82Q-16 64 0 63Q16 64 15 82Q8 71 0 71Q-8 71 -15 82Z', o.hair, 2);
    if (o.beard) s += P('M-13 90Q-15 122 0 138Q15 122 13 90Q7 100 0 100Q-7 100 -13 90Z', o.beard, 2);
    if (o.patch) s += `<path d="M-14 80L13 76" stroke="${LEAD}" stroke-width="2"/>` + E(-5.5, 84, 4.5, 3.5, LEAD, 1);
    else s += C(-5.5, 84, 1.9, ey[0], .9);
    s += C(5.5, 84, 1.9, ey[1], .9);
    if (o.smile) s += `<path d="M-5 94Q0 98 6 93" fill="none" stroke="${LEAD}" stroke-width="1.4" stroke-linecap="round"/>`;
    // Chapéus e coroas
    const hc = o.hatCol || '#3b5f8a';
    if (o.hat === 'brim') s += P('M-15 70Q-12 42 4 38Q14 46 16 70Z', hc) + P('M-36 72Q0 62 36 72Q0 82 -36 72Z', o.brimCol || hc);
    if (o.hat === 'helm' || o.hat === 'horns' || o.wings) {
      s += P('M-16 79Q-17 56 0 55Q17 56 16 79Q0 72 -16 79Z', hc) + P('M-17 76Q0 70 17 76L17 81Q0 75 -17 81Z', o.rimCol || '#d9a520', 2) + P('M-2 76L2 76L1.5 92L-1.5 92Z', hc, 1.6);
      if (o.hat === 'horns') s += P('M-14 64Q-32 58 -32 36Q-24 52 -11 57Z', o.hornCol || '#f2c84b', 2) + P('M14 64Q32 58 32 36Q24 52 11 57Z', o.hornCol || '#f2c84b', 2);
    }
    if (o.hat === 'crown') s += P('M-15 72L-15 56L-8 63L0 50L8 63L15 56L15 72Q0 68 -15 72Z', '#f2c84b', 2) + C(0, 64, 2.4, '#dc2626', 1);
    if (o.hat === 'diadem') s += P('M-15 72Q0 65 15 72L15 76Q0 69 -15 76Z', '#e2e8f0', 2) + C(0, 68, 3, '#7dd3fc', 1.2);
    if (o.hat === 'cap') s += P('M-16 81Q-18 60 0 58Q18 60 16 81Q0 71 -16 81Z', hc, 2);
    if (o.hat === 'hood') s += P('M-25 106Q-29 60 0 53Q29 60 25 106Q21 80 13 76Q0 68 -13 76Q-21 80 -25 106Z', hc);
    // Braços à frente
    if (o.R) s += arm('R', o.sleeve || o.cloak || o.robe);
    if (o.L) s += arm('L', o.sleeve || o.cloak || o.robe);
    if (o.extra) s += o.extra;
    return s;
  }

  // ——— Bichos e coisas ———
  const raven = (x, y, s, flip) => G(x, y, s, P('M-14 4Q-10 -6 0 -6L8 -10L5 -3Q10 2 4 8Q-6 12 -14 4Z', '#20232e', 2) + P('M-6 0Q-16 -14 -26 -10Q-18 -4 -10 4Z', '#2b2f3d', 1.8) + C(3, -4, 1, '#f2c84b', .5), flip);
  const cat = (x, y, s, flip) => G(x, y, s, `<path d="M14 -6Q32 -12 26 -34" fill="none" stroke="${LEAD}" stroke-width="7" stroke-linecap="round"/><path d="M14 -6Q32 -12 26 -34" fill="none" stroke="#9ca3af" stroke-width="4" stroke-linecap="round"/>` +
    P('M-16 0Q-19 -26 -6 -33Q9 -35 14 -20Q18 -8 16 0Z', '#9ca3af') + P('M-12 -44L-12 -60L-3 -50Z', '#9ca3af', 2) + P('M8 -44L9 -60L0 -50Z', '#9ca3af', 2) + C(-2, -42, 12, '#9ca3af') +
    C(-6.5, -43, 1.8, '#fde047', .8) + C(2.5, -43, 1.8, '#fde047', .8) + `<path d="M-4 -37L0 -37L-2 -35Z" fill="#f472b6"/>`, flip);
  const goat = (x, y, s, flip) => G(x, y, s, [[-12], [-4], [6], [13]].map(([lx]) => P(`M${lx - 2} -12L${lx + 2} -12L${lx + 2} 6L${lx - 2} 6Z`, '#6b7280', 1.6)).join('') +
    E(0, -20, 21, 13, '#9ca3af') + E(-22, -36, 8, 11, '#9ca3af') + P('M-21 -26Q-22 -16 -26 -14Q-26 -20 -24 -26Z', '#e7e5e4', 1.6) +
    L('M-20 -46Q-32 -64 -12 -62', '#e7dcc0', 3) + C(-25, -38, 1.6, '#fde047', .8), flip);
  const bolt = (x, y, s) => G(x, y, s, P('M0 0L16 0L10 18L22 18L-4 46L4 24L-8 24Z', '#fde047', 2));
  const heart = (x, y, s) => G(x, y, s, P('M0 16C-20 0 -18 -18 -6 -16Q-1 -15 0 -9Q1 -15 6 -16C18 -18 20 0 0 16Z', '#f43f5e', 2));
  const ground = cols => bands(232, 284, cols, 6);

  // ——— Os 22 Arcanos Maiores ———
  const MAJOR = {
    loki: () => quarry(['#1b1430', '#2a1f45', '#22183a']) + C(100, 86, 40, '#3a2a5e', 2) +
      G(100, 10, .92, figure({ hat: 'horns', hatCol: '#d9a520', hornCol: '#f2c84b', rimCol: '#a87a1a', robe: '#1f7a4a', cloak: '#145a36', stripe: '#2fa866', eyes: ['#22c55e', '#22c55e'], smile: true, R: 'flame' })),
    odin: () => rays(100, 86, ['#3b2a6e', '#4b3a8a', '#2e2158', '#5a479c']) + C(100, 86, 40, '#f2c84b') + C(100, 86, 30, '#f7dc7a', 1.6) + ground(['#2f7a3e', '#24602f']) +
      G(100, 0, 1, figure({ hat: 'brim', hatCol: '#3b5f8a', brimCol: '#2b4566', beard: '#e9eef5', cloak: '#2a5d9e', robe: '#8a96b0', belt: '#d9a520', patch: true, eyes: ['#38bdf8', '#38bdf8'], R: 'spear' })) +
      raven(42, 104, 1.1) + raven(30, 150, .95),
    frigga: () => rays(100, 86, ['#3a1f5e', '#4c2a7a', '#2e174a', '#5c3690']) + C(100, 86, 36, '#c4b5fd', 2) +
      G(100, 0, 1, figure({ hairLong: true, hair: '#e0b030', robe: '#6d28d9', cloak: '#4c1d95', stripe: '#c4b5fd', belt: '#f2c84b' })) +
      L('M36 70L164 236', '#38bdf8', 3.4) + L('M164 70L36 236', '#f2c84b', 3.4),
    freyja: () => rays(100, 86, ['#5e1f3e', '#7a2a52', '#4a1730', '#923a66']) + C(100, 86, 36, '#f9a8d4', 2) + ground(['#3f6a35', '#2f5a2a']) +
      G(100, 0, 1, figure({ hairLong: true, hair: '#e8b830', robe: '#db2777', cloak: '#9d174d', belt: '#f2c84b',
        extra: L('M-15 106Q0 124 15 106', '#f2c84b', 4) + C(0, 118, 4, '#f59e0b', 1.6) })) +
      cat(38, 254, .95) + cat(162, 254, .95, true),
    tyr: () => rays(100, 86, ['#5e1414', '#7a1f1f', '#4a1010', '#922a2a']) + C(100, 86, 36, '#fca5a5', 2) + ground(['#4a3a2a', '#3a2e22']) +
      G(100, 0, 1, figure({ hat: 'helm', hatCol: '#94a3b8', rimCol: '#d9a520', beard: '#7a4a2a', robe: '#b91c1c', cloak: '#7f1d1d', belt: '#d9a520',
        extra: P('M-4 224L-4 122L0 110L4 122L4 224Z', '#f8fafc', 2.2) + P('M-18 224L18 224L18 231L-18 231Z', '#d9a520', 2) + P('M-3 231L3 231L3 248L-3 248Z', '#7a4a2a', 2) +
          P('M-20 114Q-34 180 -8 236L0 232Q-16 180 -8 122Z', '#7f1d1d', 2) + P('M20 114Q34 180 8 236L0 232Q16 180 8 122Z', '#7f1d1d', 2) + C(0, 238, 6, SKIN, 2) })),
    mimir: () => rays(100, 150, ['#0b3a4a', '#0f4f63', '#082c3a', '#13627a']) +
      P('M24 206Q26 262 100 266Q174 262 176 206Z', '#6b7280') +
      P('M62 150Q60 104 100 98Q140 104 138 150Q140 196 100 206Q60 196 62 150Z', '#e2e8f0') +
      P('M66 120Q70 92 100 90Q130 92 134 120Q118 106 100 106Q82 106 66 120Z', '#f8fafc', 2) +
      P('M74 160Q80 210 100 222Q120 210 126 160Q112 176 100 176Q88 176 74 160Z', '#f1f5f9', 2) +
      E(86, 146, 6, 4, '#38bdf8', 1.6) + E(114, 146, 6, 4, '#38bdf8', 1.6) + C(86, 146, 1.8, LEAD, .5) + C(114, 146, 1.8, LEAD, .5) +
      E(100, 208, 74, 15, '#0284c7') + E(100, 208, 74, 15, 'none', 1) + `<ellipse cx="100" cy="208" rx="66" ry="11" fill="none" stroke="#7dd3fc" stroke-width="2.4" opacity=".8"/>`,
    lovers: () => rays(100, 80, ['#5e3a14', '#7a4a1a', '#4a2e10', '#926020']) + C(100, 80, 30, '#f7dc7a', 2) + ground(['#3f7a35', '#2f5a2a']) +
      G(60, 38, .82, figure({ hair: '#c2561f', beard: '#c2561f', robe: '#dc2626', cloak: '#991b1b', belt: '#d9a520' })) +
      G(140, 38, .82, figure({ hairLong: true, hair: '#e8b830', robe: '#2563eb', cloak: '#1e40af', belt: '#f2c84b' })) +
      heart(100, 150, 1.1),
    chariot: () => rays(100, 40, ['#0c1a3a', '#13244d', '#0a1530', '#1a2f60']) + bolt(28, 22, 1) + bolt(150, 30, .9) + ground(['#4a3a2a', '#3a2e22']) +
      G(100, 30, .72, figure({ hair: '#c2561f', beard: '#c2561f', robe: '#dc2626', cloak: '#991b1b', belt: '#d9a520' })) +
      P('M46 166L154 166L146 218L54 218Z', '#8a5a2b') + `<path d="M50 184L150 184M52 200L148 200" stroke="${LEAD}" stroke-width="1.6"/>` + P('M46 166L154 166L154 172L46 172Z', '#d9a520', 2) +
      [64, 136].map(x => C(x, 228, 19, '#6b4220') + C(x, 228, 13, '#a87a4a', 1.6) + C(x, 228, 4, '#d9a520', 1.4) +
        `<path d="M${x - 13} 228H${x + 13}M${x} 215V241" stroke="${LEAD}" stroke-width="1.6"/>`).join('') +
      goat(36, 244, .95) + goat(164, 244, .95, true),
    fenrir: () => rays(100, 140, ['#1f2430', '#2a303e', '#171b24', '#3b2030']) +
      P('M68 96L56 40L92 82Z', '#374151') + P('M132 96L144 40L108 82Z', '#374151') + P('M68 92L62 58L84 84Z', '#9ca3af', 1.6) + P('M132 92L138 58L116 84Z', '#9ca3af', 1.6) +
      P('M100 72L132 92L152 140L132 196L100 216L68 196L48 140L68 92Z', '#4b5563') +
      P('M100 92L120 112L112 140L100 146L88 140L80 112Z', '#6b7280', 1.8) +
      P('M84 150L116 150L112 196L100 206L88 196Z', '#9ca3af') + E(100, 154, 7, 5, LEAD, 1) +
      P('M70 122L84 116L88 126L74 130Z', '#ef4444', 2) + P('M130 122L116 116L112 126L126 130Z', '#ef4444', 2) +
      P('M88 194L94 194L91 208Z', '#f8fafc', 1.4) + P('M106 194L112 194L109 208Z', '#f8fafc', 1.4) +
      P('M22 170Q100 150 178 170L178 182Q100 162 22 182Z', '#d9a520') + `<path d="M22 176Q100 156 178 176" stroke="#fef08a" stroke-width="1.2" fill="none" opacity=".8"/>`,
    hermit: () => quarry(['#0b1328', '#121d3a', '#0e1830']) + star4(30, 34, 8, '#fde047') + star4(168, 54, 6, '#fde047') + star4(150, 20, 4, '#fef9c3') + ground(['#273449', '#1e293b']) +
      G(100, 4, 1, figure({ hat: 'hood', hatCol: '#64748b', beard: '#e5e7eb', robe: '#475569', cloak: '#334155', belt: '#7a5a2a', L: 'staff', R: 'lantern' })),
    norns: () => rays(100, 60, ['#14233f', '#1d3157', '#101c33', '#26406e']) + ground(['#2a3a5a', '#22304a']) +
      L('M36 52L100 250', '#d9a520', 2.4) + L('M164 52L100 250', '#d9a520', 2.4) +
      G(46, 74, .6, figure({ hairLong: true, hair: '#e5e7eb', robe: '#0ea5e9', cloak: '#0369a1' })) +
      G(100, 70, .62, figure({ hairLong: true, hair: '#e8b830', robe: '#10b981', cloak: '#047857' })) +
      G(154, 74, .6, figure({ hairLong: true, hair: '#3a2a1a', robe: '#8b5cf6', cloak: '#5b21b6' })) +
      L('M18 52L182 52', '#f2c84b', 3.4),
    forseti: () => rays(100, 86, ['#4a3a12', '#5e4a18', '#3a2e0e', '#7a6020']) + ground(['#4a3a2a', '#3a2e22']) +
      P('M96 16L104 16L104 256L96 256Z', '#f8fafc', 2.2) + C(100, 16, 6, '#f2c84b', 2) +
      G(100, 0, 1, figure({ hair: '#7a4a2a', beard: '#7a4a2a', robe: '#eab308', cloak: '#a16207', stripe: '#fef08a',
        extra: P('M-64 124L64 124L64 131L-64 131Z', '#94a3b8', 2) + C(-26, 128, 5.5, SKIN, 2) + C(26, 128, 5.5, SKIN, 2) +
          `<path d="M-60 131L-70 160M-60 131L-50 160M60 131L50 160M60 131L70 160" stroke="${LEAD}" stroke-width="1.4"/>` +
          P('M-76 160Q-60 178 -44 160Z', '#38bdf8', 2) + P('M44 160Q60 178 76 160Z', '#38bdf8', 2) })),
    hanged: () => rays(100, 40, ['#0d2e1a', '#134226', '#0a2414', '#1a5632']) + ground(['#2f5a2a', '#24482a']) +
      P('M92 70L108 70L110 280L90 280Z', '#78350f') + P('M30 74L170 64L170 72L30 82Z', '#78350f', 2) +
      [[40, 44, 26], [80, 30, 30], [124, 32, 30], [162, 48, 24], [100, 56, 24], [60, 62, 20], [142, 62, 20]].map(([x, y, r], i) => C(x, y, r, i % 2 ? '#15803d' : '#22a052')).join('') +
      L('M124 68L124 96', '#d6c08a', 2) + C(124, 231, 22, '#f2c84b', 2) +
      `<g transform="translate(124 300) scale(.8 -.8)">${figure({ hair: '#c2561f', robe: '#2563eb', cloak: '#1e40af', belt: '#d9a520' })}</g>`,
    hel: () => quarry(['#5a6a7a', '#4a5a6a', '#64748b']) + `<path d="M100 0H200V280H100Z" fill="#0b0f17" opacity=".78"/><path d="M100 0V280" stroke="${LEAD}" stroke-width="3"/>` +
      G(100, 0, 1,
        P('M-19 78Q-27 120 -30 156L0 160L0 64Q-12 64 -19 78Z', '#e5e7eb') + P('M19 78Q27 120 30 156L0 160L0 64Q12 64 19 78Z', '#111827') +
        P('M-34 112Q-52 180 -56 256L0 256L0 104Q-20 104 -34 112Z', '#64748b') + P('M34 112Q52 180 56 256L0 256L0 104Q20 104 34 112Z', '#0b0f17') +
        P('M-22 110Q-28 180 -30 256L0 256L0 104Z', '#94a3b8') + P('M22 110Q28 180 30 256L0 256L0 104Z', '#1e293b') +
        P('M0 69A14 17 0 0 0 0 103Z', '#e5e7eb') + P('M0 69A14 17 0 0 1 0 103Z', '#334155') +
        C(-5.5, 84, 2.2, '#10b981', .9) + C(5.5, 84, 2.2, '#38bdf8', .9) +
        P('M-15 72Q0 65 15 72L15 76Q0 69 -15 76Z', '#4b5563', 2)),
    idunn: () => rays(100, 86, ['#1f4a1a', '#2a6224', '#183a14', '#347a2e']) + C(100, 86, 36, '#f7dc7a', 2) + ground(['#3f7a35', '#2f5a2a']) +
      G(100, 0, 1, figure({ hairLong: true, hair: '#e8b830', robe: '#16a34a', cloak: '#166534', belt: '#f2c84b',
        extra: P('M-20 114Q-38 160 -26 186L-18 182Q-26 160 -14 124Z', '#166534', 2) + P('M20 114Q38 160 26 186L18 182Q26 160 14 124Z', '#166534', 2) +
          `<path d="M-22 172Q0 140 22 172" fill="none" stroke="${LEAD}" stroke-width="6"/><path d="M-22 172Q0 140 22 172" fill="none" stroke="#92400e" stroke-width="3"/>` +
          C(-9, 166, 8.5, '#facc15', 2) + C(9, 166, 8.5, '#dc2626', 2) + P('M9 158Q14 150 18 154Q14 158 9 158Z', '#22c55e', 1.2) +
          P('M-27 172L27 172L21 202L-21 202Z', '#92400e') + `<path d="M-25 182L25 182M-23 192L23 192" stroke="${LEAD}" stroke-width="1.4"/>` +
          C(-26, 186, 5.5, SKIN, 2) + C(26, 186, 5.5, SKIN, 2) })),
    surt: () => rays(100, 86, ['#5e0f0a', '#8a1a10', '#4a0c08', '#b0301a']) +
      G(100, 0, 1, figure({ skin: '#dc2626', hat: 'horns', hatCol: '#7f1d1d', hornCol: '#f97316', rimCol: '#f97316', beard: '#f97316', eyes: ['#fde047', '#fde047'], robe: '#7f1d1d', cloak: '#450a0a', belt: '#f97316', R: 'fsword' })) +
      [20, 52, 84, 116, 148, 180].map((x, i) => flame(x, 284, i % 2 ? 1.2 : 1.5)).join(''),
    tower: () => quarry(['#1a1530', '#251d42', '#1f1838']) + ground(['#2a2438', '#211c2e']) +
      P('M70 252L76 92L124 92L130 252Z', '#64748b') +
      [116, 140, 164, 188, 212, 236].map(y => `<path d="M${n(72.5 + (252 - y) * .03)} ${y}H${n(127.5 - (252 - y) * .03)}" stroke="${LEAD}" stroke-width="1.4"/>`).join('') +
      P('M68 72L132 72L132 94L68 94Z', '#94a3b8') + P('M68 72L68 60L80 60L80 72M92 72L92 60L108 60L108 72M120 72L120 60L132 60L132 72', '#94a3b8', 2) +
      P('M92 190Q92 176 100 176Q108 176 108 190L108 214L92 214Z', '#1e1b2e', 2) +
      flame(84, 74, 1.1) + flame(118, 70, 1.3) + flame(100, 150, .9) + flame(76, 200, .7, '#dc2626') +
      P('M20 0L60 0L50 34L84 30L62 62L104 84L48 70L62 44L30 50Z', '#fde047', 2.2),
    star: () => rays(100, 82, ['#0b1530', '#14224a', '#0a1228', '#1a2c5e']) +
      [[30, 30, 5], [168, 36, 6], [40, 150, 4], [170, 140, 5], [150, 190, 3.5], [24, 98, 3.5]].map(([x, y, r]) => star4(x, y, r, '#fef9c3')).join('') +
      star4(100, 82, 58, '#fde047') + star4(100, 82, 24, '#fef9c3') + bands(208, 284, ['#0369a1', '#0284c7', '#0ea5e9', '#0369a1'], 6),
    moon: () => quarry(['#0a0f1e', '#111a30', '#0d1426']) + star4(40, 40, 4, '#e2e8f0') + star4(160, 150, 4, '#e2e8f0') + star4(150, 30, 3, '#e2e8f0') +
      P('M100 40A48 48 0 1 0 100 136A36 48 0 1 1 100 40Z', '#e2e8f0') +
      bands(236, 284, ['#1e3a5f', '#172e4a'], 4) +
      P('M8 284L18 196L44 168L70 192L82 284Z', '#1e293b') + P('M192 284L182 190L154 172L130 194L118 284Z', '#273449') +
      P('M88 262L90 238L84 220L91 214L94 200L99 212L104 214L106 226Q114 240 112 262Z', '#7c8ca6', 2),
    sun: () => rays(100, 100, ['#a16207', '#ca8a04', '#854d0e', '#d9a520'], 16) +
      P('M100 20L112 62L88 62Z', '#fef08a') + P('M100 180L112 138L88 138Z', '#fef08a') + P('M20 100L62 88L62 112Z', '#fef08a') + P('M180 100L138 88L138 112Z', '#fef08a') +
      C(100, 100, 38, '#facc15') + C(100, 100, 28, '#fde047', 1.6) +
      bands(206, 284, ['#22a052', '#15803d', '#166534'], 6) + [[40, 228], [76, 244], [130, 232], [166, 252], [104, 264]].map(([x, y]) => C(x, y, 3.6, '#fef08a', 1.4)).join(''),
    heimdall: () => rays(100, 86, ['#1e3a5f', '#27507a', '#172e4a', '#2f6090']) +
      ['#dc2626', '#f97316', '#facc15', '#22c55e', '#3b82f6'].map((c, i) => `<path d="M${-10 + i * 9} 284A${110 - i * 9} ${170 - i * 9} 0 0 1 ${210 - i * 9} 284" fill="none" stroke="${LEAD}" stroke-width="11"/><path d="M${-10 + i * 9} 284A${110 - i * 9} ${170 - i * 9} 0 0 1 ${210 - i * 9} 284" fill="none" stroke="${c}" stroke-width="7.4"/>`).join('') +
      G(100, 0, 1, figure({ hat: 'hood', hatCol: '#e2e8f0', robe: '#f8fafc', cloak: '#cbd5e1', stripe: '#eab308', belt: '#eab308',
        extra: P('M6 98Q40 100 54 66L66 72Q50 112 8 106Z', '#f2c84b') + E(60, 69, 8, 4, '#a87a1a', 1.8) +
          P('M20 114Q40 112 36 102L28 100Q30 108 16 106Z', '#cbd5e1', 2) + C(32, 102, 5.5, SKIN, 2) })),
    world: () => rays(100, 140, ['#06281a', '#0b3a24', '#052012', '#0f4a2e']) +
      ring(100, 140, 88, 76, '#22c55e') +
      L('M100 216Q84 232 64 234M100 216Q116 232 136 234M100 214Q98 234 92 246', '#78350f', 4) +
      P('M93 220L95 112L105 112L107 220Z', '#78350f') +
      [[100, 84, 26], [70, 98, 22], [130, 98, 22], [80, 70, 18], [120, 70, 18], [100, 112, 18]].map(([x, y, r], i) => C(x, y, r, i % 2 ? '#15803d' : '#16a34a')).join('') +
      C(100, 140, 7, '#facc15', 2)
  };

  // ——— Menores ———
  const PIPS = {
    2: [[16, 9], [16, 23]],
    3: [[16, 7], [16, 16], [16, 25]],
    4: [[10, 9], [22, 9], [10, 23], [22, 23]],
    5: [[10, 8], [22, 8], [10, 24], [22, 24], [16, 16]],
    6: [[10, 7], [22, 7], [10, 16], [22, 16], [10, 25], [22, 25]],
    7: [[10, 7], [22, 7], [10, 16], [22, 16], [10, 25], [22, 25], [16, 11.5]],
    8: [[10, 7], [22, 7], [10, 16], [22, 16], [10, 25], [22, 25], [16, 11.5], [16, 20.5]],
    9: [[10, 6], [22, 6], [10, 12.7], [22, 12.7], [10, 19.3], [22, 19.3], [10, 26], [22, 26], [16, 16]],
    10: [[10, 6], [22, 6], [10, 12.7], [22, 12.7], [10, 19.3], [22, 19.3], [10, 26], [22, 26], [16, 9.3], [16, 22.7]]
  };
  const PIP_SCALE = { 2: 1.2, 3: 1, 4: 1.1, 5: 1, 6: .9, 7: .8, 8: .8, 9: .72, 10: .72 };
  const COURT = {
    11: { hat: 'cap', hatCol: '#9ca3af' },
    12: { wings: true, hatCol: '#cbd5e1', rimCol: '#d9a520' },
    13: { hat: 'diadem', hairLong: true, hair: '#e8b830' },
    14: { hat: 'crown', beard: '#7a4a2a', hair: '#7a4a2a' }
  };
  function minorArt(card) {
    const key = card.suitObj ? card.suitObj.key : card.suit, pal = PAL[key], r = Number(card.rank);
    if (!pal) return '';
    if (r === 1) {
      let o = rays(100, 140, pal.bg, 16) + C(100, 140, 62, pal.halo, 2.2) + C(100, 140, 52, pal.bg[1], 1.6);
      if (key === 'pentacles') o += P('M96 40L104 40L104 240L96 240Z', '#f2c84b', 2);
      return o + G(100, 142, 2.2, SYM[key]());
    }
    if (r >= 11) {
      const c = COURT[r] || {};
      return rays(100, 86, pal.bg) + C(100, 86, 36, pal.halo, 2) + ground(pal.ground) +
        G(100, 0, 1, figure({ ...c, robe: pal.robe, cloak: pal.cloak, belt: '#d9a520', R: key }));
    }
    let o = rays(100, 140, pal.bg, 12);
    if (r <= 3) o += ring(100, 140, 84, 78, pal.halo, 1.6);
    (PIPS[r] || []).forEach(([x, y]) => { o += G(58 + (x - 10) * 7, 52 + (y - 6) * 9, PIP_SCALE[r], SYM[key]()); });
    return o;
  }

  const BG = { wands: '#5e1f0e', cups: '#103650', swords: '#222d48', pentacles: '#2e2109' };
  const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function vitralSVG(card) {
    const desc = typeof describeTarotArt === 'function' ? describeTarotArt(card) : '';
    const inner = card.suit === 'major' ? (MAJOR[card.art] || MAJOR.world)() : minorArt(card);
    return `<svg viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice" class="pixel-svg vitral-svg" role="img" aria-label="${esc(desc)}"><title>${esc(card.name)}</title>${inner}${sheen}</svg>`;
  }

  window.renderNordic16BitSVG = vitralSVG;
  window.tarotArtBg = card => card.suit === 'major' ? '#120d1c' : (BG[card.suit] || '#0a0c14');
  // js/02 força «meet» (pensado para o quadrado pixel); o vitral enche o arco
  const baseFace = window.tarotFaceInner;
  if (typeof baseFace === 'function') window.tarotFaceInner = (card, rev) => baseFace(card, rev).replace('preserveAspectRatio="xMidYMid meet" ', '');
  window.TarotVitral = { svg: vitralSVG, majors: Object.keys(MAJOR) };
})();
