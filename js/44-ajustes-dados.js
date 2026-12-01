/* ============================================================
   Sobre mais curto (revisão de densidade)
   A instalação da app, o perfil (com o lembrete e as exportações)
   e a interpretação IA saem de «Sobre & apoio» e passam para os
   Ajustes, cada um num bloco recolhido. Os painéis continuam a ser
   criados pelos seus próprios ficheiros (js/11, 12, 14 e 20); aqui
   só se mudam de sítio, com o mesmo id, quando aparecem.
   Também: com um diálogo aberto, os avisos (toasts) aparecem por
   cima dele.
   ============================================================ */
(() => {
  const $ = id => document.getElementById(id);
  const FOLDS = [
    { id: 'app-panel', key: 'app', title: 'Aplicação', hint: 'Instalar e modo offline' },
    { id: 'profile-panel', key: 'perfil', title: 'Perfil, lembrete e exportações', hint: 'Nome, grau, .ics e PDF' },
    { id: 'ai-config-box', key: 'ia', title: 'Interpretação IA', hint: 'Opcional' }
  ];

  function fold(f) {
    const host = $('st-data');
    let d = host && host.querySelector(`details[data-key="${f.key}"]`);
    if (!host) return null;
    if (!d) {
      d = document.createElement('details');
      d.className = 'today-more st-fold';
      d.dataset.key = f.key;
      d.innerHTML = `<summary><span class="tm-title">${f.title}</span><span class="tm-hint">${f.hint}</span></summary><div class="tm-body"></div>`;
      // A ordem dos blocos segue a lista, mesmo que os painéis cheguem fora de ordem
      const after = FOLDS.slice(FOLDS.indexOf(f) + 1).map(x => host.querySelector(`details[data-key="${x.key}"]`)).find(Boolean);
      host.insertBefore(d, after || null);
    }
    return d;
  }

  function move() {
    FOLDS.forEach(f => {
      const el = $(f.id);
      // Já no seu bloco? (a IA nasce dentro do perfil e também sai de lá)
      if (!el || (el.parentElement && el.parentElement.closest('details.st-fold')?.dataset.key === f.key)) return;
      const d = fold(f);
      if (!d) return;
      el.classList.add('st-panel');
      el.classList.remove('theme-card', 'border', 'rounded-2xl');
      d.querySelector('.tm-body').appendChild(el);
    });
  }

  /** Abre os Ajustes já no bloco pedido ('app', 'perfil' ou 'ia'). */
  window.openSettingsAt = function (key) {
    if (typeof openSettings === 'function') openSettings();
    const d = document.querySelector(`#st-data details[data-key="${key}"]`);
    if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'start' }), 50); }
  };

  /* Avisos por cima de um diálogo aberto: o diálogo modal fica numa
     camada própria; o contentor dos avisos entra nele enquanto está aberto. */
  const toastHome = () => $('toast-container');
  if (typeof window.showToast === 'function') {
    const orig = window.showToast;
    window.showToast = function () {
      const c = toastHome();
      if (c) {
        const open = [...document.querySelectorAll('dialog[open]')].find(d => { try { return d.matches(':modal'); } catch { return false; } });
        const target = open || document.body;
        if (c.parentElement !== target) target.appendChild(c);
      }
      return orig.apply(this, arguments);
    };
    document.addEventListener('close', e => {
      const c = toastHome();
      if (c && e.target.tagName === 'DIALOG' && c.parentElement === e.target) document.body.appendChild(c);
    }, true);
  }

  const done = () => FOLDS.every(f => { const el = $(f.id); return el && el.parentElement.closest('details.st-fold')?.dataset.key === f.key; });
  const start = () => {
    move();
    if (done()) return;
    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; move(); if (done()) mo.disconnect(); });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
