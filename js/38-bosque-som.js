/* ============================================================
   Prática › Bosque — som da natureza (fogo, água, vento) feito com Web Audio
   (parte do bosque; o resto está em js/38-bosque.js)
   ============================================================ */
(() => {
  const P = window.BosqueParts;
  /* Sons feitos na hora com Web Audio (sem ficheiros): estalidos de lenha, água a correr, vento. */
  const nature = { ac: null, master: null, nodes: [], timer: 0, on: false };
  function noiseBuf(ac) {
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + .02 * w) / 1.02; d[i] = last * 3.5 * .6 + w * .4; }
    return b;
  }
  function natureStart(kinds) {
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

  P.sound = { start: natureStart, stop: natureStop, get on() { return nature.on; } };
})();
