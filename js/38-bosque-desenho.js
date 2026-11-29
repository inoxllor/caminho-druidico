/* ============================================================
   Prática › Bosque — desenho: árvores, peças, personagens, animais e Lua
   (parte do bosque; o resto está em js/38-bosque.js)
   ============================================================ */
(() => {
  const P = window.BosqueParts;
  const {
    TW, TH, DEPTH, TOP, PADX, PADB, LV, rgb,
    shade, mix, rng, TREES, MONTH_START, FEAST_START, MESES, today0,
    cycleStart, arrival, currentMonthTree, arrivalText, THINGS, FEASTS, feastDate, feastToday,
    GRADES, AV_NAMES, SKIN, HAIR, STYLES, ITEMS, CROWNS, AVATARS,
    ITEM_NAMES, GROUNDS, SEASONS, SEASON_SPAN, seasonOf, sunTimes, LIGHTS, lightOf,
    GRASS, SOIL, MOSS, ANIMALS
  } = P;
  /* O que muda com o bosque e a hora chega por aqui (posto por js/38-bosque.js) */
  const live = P.live = { t: null, amp: () => .03, avatar: () => P.AVATARS[0] };

  /* ——— Peças de desenho ———
     Vitral celta (como o tarot, js/42): cada peça leva um contorno de «chumbo» escuro. */
  const LEAD = 'rgba(26,18,6,.85)';
  function blob(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function cluster(ctx, cx, cy, rx, ry, col, seed, n = 7) {
    const r = rng(seed), pts = [];
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * .55;
      pts.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, Math.min(rx, ry) * (.5 + r() * .25)]);
    }
    pts.sort((a, b) => a[1] - b[1]);
    pts.forEach(([x, y, br]) => blob(ctx, x, y, br + 1.4, LEAD));
    pts.forEach(([x, y, br]) => blob(ctx, x + 1.5, y + 2.5, br, shade(col, -.3)));
    pts.forEach(([x, y, br]) => blob(ctx, x, y, br, col));
    pts.forEach(([x, y, br]) => { if (y < cy + ry * .15) blob(ctx, x - br * .25, y - br * .3, br * .5, shade(col, .16)); });
    return pts;
  }
  function trunk(ctx, x, y, h, w, col) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(x - w / 2 - 1, y); ctx.lineTo(x - w / 2 + .6, y - h); ctx.lineTo(x + w / 2 - .6, y - h); ctx.lineTo(x + w / 2 + 1, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = LEAD; ctx.lineWidth = 1.1; ctx.lineJoin = 'round'; ctx.stroke();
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
    if (live.t != null) {
      // Vento: a copa baloiça devagar, cada árvore ao seu ritmo (o junco mais)
      const amp = live.amp() * (T.water ? 2.2 : bare ? .6 : 1);
      const k = (Math.sin(live.t / (1500 + seed % 7 * 130) + seed * 1.7) * .75 + Math.sin(live.t / 610 + seed) * .25) * amp;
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
          ctx.strokeStyle = LEAD; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.stroke();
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
    ctx.strokeStyle = LEAD; ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.stroke();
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
      case 'avatar': return drawPerson(ctx, x, y, live.avatar(), 1);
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

  function sparks(ctx, x, y, t, seed, glow) {
    for (let i = 0; i < 7; i++) {
      const ph = (t / (1300 + i * 90) + i / 7 + seed * .13) % 1;
      const sx = x + Math.sin(i * 2.3 + ph * 7) * (3 + ph * 7), sy = y - 18 - ph * 46;
      const a = (1 - ph) * (glow ? .95 : .7);
      ctx.fillStyle = `rgba(255,${190 + i * 8},${90 + i * 10},${a})`;
      ctx.fillRect(sx, sy, ph < .5 ? 1.8 : 1.2, ph < .5 ? 1.8 : 1.2);
    }
  }

  Object.assign(P, {
    blob, cluster, trunk, branches, dots, drawTree, stone, candle,
    drawThing, flames, drawPerson, paintPortrait, avatarCache, avatarImg, moonFrac, moonDisc,
    drawAnimal, sparks
  });
})();
