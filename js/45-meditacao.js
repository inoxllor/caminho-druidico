/* ============================================================
   Prática › Meditação mais curta (revisão de densidade, proposta 2)
   As meditações guiadas vêm primeiro. Os sons e o canto do Awen,
   os chakras, a respiração e o temporizador do Nemeton ficam em
   blocos recolhidos, cada um com um resumo. O estado aberto/fechado
   fica guardado. Os conteúdos continuam a ser criados pelos seus
   ficheiros (index.html, js/22 e js/35); aqui só mudam de sítio.
   ============================================================ */
(() => {
  const $ = id => document.getElementById(id);
  const ls = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* nada */ } }
  };
  const BLOCKS = [
    ['sons', 'Sons e canto do Awen', 'Chuva, vento e drones'],
    ['chakras', 'Chakras', '7 frequências · 396–963 Hz'],
    ['respiracao', 'Respiração', 'Ciclo guiado 4-4'],
    ['nemeton', 'Temporizador do Nemeton', '5 a 30 min, com taça']
  ];

  function block(key, title, hint) {
    const d = document.createElement('details');
    d.className = 'today-more med-fold theme-card border rounded-2xl';
    d.dataset.key = key;
    d.innerHTML = `<summary><span class="tm-title">${title}</span><span class="tm-hint">${hint}</span></summary><div class="tm-body"></div>`;
    const k = 'druid_med_open_' + key;
    if (ls.get(k) === '1') d.open = true;
    d.addEventListener('toggle', () => ls.set(k, d.open ? '1' : '0'));
    return d;
  }

  function init() {
    const tab = $('tab-grounding');
    const guided = $('guided-meditations');
    const chakras = $('chakra-freqs');
    if (!tab || !guided || !chakras || tab.querySelector('.med-folds')) return !!(tab && tab.querySelector('.med-folds'));
    const grid = tab.querySelector(':scope > .grid');
    if (!grid) return true;
    const [sound, nemeton] = grid.querySelectorAll(':scope > .theme-card');
    const breath = $('breath-circle') && $('breath-circle').parentElement;
    if (!sound || !nemeton || !breath) return true;

    // 1) As meditações guiadas passam para o topo
    grid.before(guided);

    // 2) Blocos recolhidos
    const wrap = document.createElement('div');
    wrap.className = 'med-folds space-y-3';
    const B = Object.fromEntries(BLOCKS.map(([k, t, h]) => [k, block(k, t, h)]));
    BLOCKS.forEach(([k]) => wrap.appendChild(B[k]));
    guided.after(wrap);

    const body = k => B[k].querySelector('.tm-body');
    // Respiração e chakras saem do cartão dos sons
    breath.classList.remove('pt-4', 'border-t');
    body('respiracao').appendChild(breath);
    body('chakras').appendChild(chakras);
    // O cartão dos sons (com «Silenciar Áudio») e o do Nemeton entram inteiros
    [sound, nemeton].forEach(c => c.classList.add('med-folded'));
    body('sons').appendChild(sound);
    body('nemeton').appendChild(nemeton);
    grid.remove();
    return true;
  }

  const start = () => {
    if (init()) return;
    // Os painéis das meditações e dos chakras podem chegar depois
    const mo = new MutationObserver(() => { if (init()) mo.disconnect(); });
    mo.observe(document.body, { childList: true, subtree: true });
  };
  window.MeditationFolds = { init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
