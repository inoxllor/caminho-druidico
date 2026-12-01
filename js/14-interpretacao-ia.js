/* ============================================================
   Interpretação híbrida: local + API opcional (OpenAI-compatible)
   ============================================================ */
(() => {
  const $ = id => document.getElementById(id);
  const esc = window.esc || (s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
  let lastInterpretationText = '';

  const CFG_KEY = 'druid_ai_config';
  function getAIConfig() {
    try { return JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); } catch { return {}; }
  }
  function setAIConfig(c) {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch {}
  }

  function collectReading(type) {
    const qId = { tarot: 'tarot-question', runes: 'rune-question', ogham: 'ogham-question' }[type];
    const q = qId && $(qId) ? $(qId).value.trim() : '';
    if (type === 'runes' && typeof lastRuneReading !== 'undefined' && lastRuneReading?.length) {
      const S = window.lastRuneSpreadInfo;
      return {
        type: 'runes',
        question: q,
        spread: S ? S.name : '',
        guide: S ? S.how : '',
        items: lastRuneReading.map((r, i) => ({
          pos: r.pos || ['Conselho', 'Passado', 'Presente', 'Futuro'][i] || `Posição ${i + 1}`,
          hint: r.hint || '',
          label: `${r.symbol} ${r.name}`,
          text: r.meaning + ((window.RUNE_MESSAGES || {})[r.baseName || r.name] ? ` Mensagem: ${window.RUNE_MESSAGES[r.baseName || r.name]}` : '')
        }))
      };
    }
    if (type === 'ogham' && typeof lastOghamReading !== 'undefined' && lastOghamReading?.length) {
      return {
        type: 'ogham',
        question: q,
        items: lastOghamReading.map((o, i) => ({
          pos: ['Conselho', 'Tríade 1', 'Tríade 2', 'Tríade 3', 'Roda'][i] || `Letra ${i + 1}`,
          label: `${o.symbol} ${o.name}${o.tree ? ' (' + o.tree + ')' : ''}`,
          text: o.meaning
        }))
      };
    }
    if (type === 'tarot' && typeof lastTarotReading !== 'undefined' && lastTarotReading?.length) {
      const meta = typeof lastTarotMeta !== 'undefined' ? lastTarotMeta : {};
      const S = typeof TAROT_SPREADS !== 'undefined' ? TAROT_SPREADS[meta.key] : null;
      const sig = meta.sig && typeof NORDIC_TAROT_DECK !== 'undefined' ? NORDIC_TAROT_DECK.find(c => c.id === meta.sig) : null;
      const items = lastTarotReading.map((t, i) => ({
        pos: t.pos || ['Oráculo', 'Urd', 'Verdandi', 'Skuld'][i] || `Carta ${i + 1}`,
        hint: t.hint || '',
        label: `${t.card?.name || ''}${t.isReversed ? ' (invertida)' : ''}`,
        text: (t.isReversed ? (t.card?.reversed || '') : (t.card?.upright || '')) + (t.card?.person ? `\nComo pessoa: ${t.card.person}` : ''),
        art: t.card?.artDesc || '',
        card: t.card,
        rev: !!t.isReversed
      }));
      return {
        sig: sig ? { label: sig.name, text: sig.upright || '' } : null,
        type: 'tarot',
        question: q || meta.question || '',
        spread: meta.spread || '',
        guide: S && S.how ? S.how : '',
        items
      };
    }
    if (type === 'daily' && typeof lastDailyOracle === 'string' && lastDailyOracle) {
      return { type: 'daily', question: '', items: [{ pos: 'Oráculo de hoje', label: 'Símbolo do dia', text: lastDailyOracle }] };
    }
    return null;
  }

  window.collectReading = collectReading; // usado pelo atalho «Enviar para o Diário» (js/40)

  // ——— Local heuristic engine ———
  function localInterpret(reading) {
    const n = reading.items.length;
    const lines = [];
    const q = reading.question;

    lines.push(q
      ? `À luz da pergunta «${q}», esta tiragem sugere o seguinte.`
      : `Esta tiragem oferece um espelho do momento presente.`);

    if (reading.sig) lines.push(`\nSignificador — ${reading.sig.label}\n${reading.sig.text}`);

    // Per card
    reading.items.forEach((it, i) => {
      lines.push(`\n${it.pos} — ${it.label}${it.hint ? `\n(${it.hint})` : ''}\n${it.text}`);
      if (it.art) lines.push(`Imagem: ${it.art}`);
    });

    // Synthesis by count
    lines.push('\n— Síntese —');
    if (reading.guide && n > 1) {
      lines.push(`Tiragem «${reading.spread}».`);
      lines.push(reading.guide);
      lines.push(`O fio da leitura vai de ${reading.items[0].label} (${reading.items[0].pos.toLowerCase()}) até ${reading.items[n - 1].label} (${reading.items[n - 1].pos.toLowerCase()}): leia ${reading.type === 'tarot' ? 'as cartas' : 'as runas'} em diálogo, cada uma à luz da sua casa.`);
    } else if (n === 1) {
      lines.push(`O núcleo da mensagem concentra-se em «${reading.items[0].label}». Trate este símbolo como um conselho único: uma qualidade a cultivar ou um aviso a respeitar nas próximas decisões.`);
    } else if (n === 3) {
      const [a, b, c] = reading.items;
      lines.push(`O fio entre ${a.label}, ${b.label} e ${c.label} descreve uma passagem: o que veio de ${a.pos.toLowerCase()} condiciona o ${b.pos.toLowerCase()}, e aponta para ${c.pos.toLowerCase()} se nada for conscientemente redireccionado.`);
      lines.push('Pergunte-se: que hábito do “passado” ainda alimenta o presente — e que pequena acção hoje deslocaria o “futuro”?');
    } else if (n >= 5) {
      lines.push('Na cruz ou roda elemental, leia primeiro o centro (a situação). Depois cruze desafio (norte/terra) com conselho (leste/ar); a força (sul/fogo) diz com que energia actuar, e o oeste/água indica o tom emocional do desfecho.');
      lines.push('Procure uma palavra que se repita em espírito entre as posições — esse é muitas vezes o verdadeiro tema.');
    } else {
      lines.push('Leia as peças em diálogo, não isoladas. O sentido emerge da relação entre elas.');
    }

    // Tarot: técnicas de leitor experiente (js/36)
    if (reading.type === 'tarot' && typeof window.tarotAnalysis === 'function') {
      const extra = window.tarotAnalysis(reading.items);
      if (extra.length) {
        lines.push(window.APP_LANG === 'en-GB' ? '\n— The spread as a whole —' : '\n— A tiragem no seu todo —');
        extra.forEach(t => lines.push('• ' + t));
      }
    }

    // Keywords heuristic
    const blob = reading.items.map(i => i.text).join(' ').toLowerCase();
    const tips = [];
    if (/protec|defesa|alerta|limite/.test(blob)) tips.push('Há um pedido de fronteira ou protecção: diga não onde for preciso.');
    if (/colheita|abund|recompensa|sucesso/.test(blob)) tips.push('Algo amadureceu: reconheça e colha sem precipitação.');
    if (/mudança|ruptura|libert|transform/.test(blob)) tips.push('A mudança já está em curso; resistir gasta mais do que atravessar.');
    if (/silêncio|pausa|quiet|espera/.test(blob)) tips.push('O momento pede pausa contemplativa mais do que acção forçada.');
    if (/união|parceria|laço|amor/.test(blob)) tips.push('A relação — consigo ou com outros — é parte central da resposta.');
    if (tips.length) {
      lines.push('\n— Notas práticas —');
      tips.slice(0, 3).forEach(t => lines.push('• ' + t));
    }

    lines.push('\n— Fecho —');
    lines.push('Escolha uma acção pequena e concreta nas próximas 24 horas que honre esta leitura. Depois, se quiser, registe no Diário.');

    return {
      mode: 'local',
      title: 'Interpretação local',
      text: lines.join('\n')
    };
  }

  // ——— OpenAI-compatible API ———
  async function apiInterpret(reading) {
    const cfg = getAIConfig();
    if (!cfg.apiKey || !cfg.apiKey.trim()) {
      throw new Error('Configure a chave API em Ajustes → Interpretação IA.');
    }
    const base = (cfg.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
    const model = cfg.model || 'gpt-4o-mini';

    const system = `És um intérprete experiente de oráculos (Tarot nórdico, Runas Elder Futhark e Ogham), com linguagem clara em português europeu.
Não decides o destino: orientas com respeito, praticidade e profundidade simbólica.
Estrutura a resposta em: 1) Síntese (4-6 frases), 2) Leitura posição a posição (breve), 3) Conselho prático (2-3 acções), 4) Pergunta de reflexão final.
Evita fatalismo e diagnósticos médicos/legais.`;
    const systemFinal = window.APP_LANG === 'en-GB'
      ? `You are an experienced interpreter of oracles (Norse Tarot, Elder Futhark Runes and Ogham), writing clearly in British English.
You do not decide fate: you guide with respect, practicality and symbolic depth.
Structure the answer as: 1) Synthesis (4-6 sentences), 2) Position-by-position reading (brief), 3) Practical advice (2-3 actions), 4) A closing question for reflection.
Avoid fatalism and medical or legal diagnoses. The reading below is in Portuguese; answer in British English.`
      : system;

    const user = `Sistema: ${reading.type}
Pergunta: ${reading.question || '(não formulada)'}
Tiragem${reading.spread ? ' «' + reading.spread + '»' : ''}:${reading.guide ? '\nComo ler: ' + reading.guide : ''}${reading.sig ? '\nSignificador: ' + reading.sig.label : ''}
${reading.items.map(it => `- ${it.pos}${it.hint ? ' (' + it.hint + ')' : ''}: ${it.label}\n  ${it.text}${it.art ? '\n  Arte: ' + it.art : ''}${it.card && window.tarotCorrespondences ? '\n  Correspondências: ' + window.tarotCorrespondences(it.card).map(([k, v]) => k + ': ' + v.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).join('; ') : ''}`).join('\n')}${reading.type === 'tarot' && window.tarotAnalysis ? '\nAnálise: ' + window.tarotAnalysis(reading.items).join(' ') : ''}`;

    const res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + cfg.apiKey.trim()
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [
          { role: 'system', content: systemFinal },
          { role: 'user', content: user }
        ]
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error('API ' + res.status + (errText ? ': ' + errText.slice(0, 180) : ''));
    }
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content || data.choices?.[0]?.text || '';
    if (!text) throw new Error('Resposta vazia da API.');
    return { mode: 'api', title: 'Interpretação IA', text: text.trim() };
  }

  function showInterpretation(result) {
    lastInterpretationText = result.text;
    const dlg = $('ai-interpret-dialog');
    const body = $('ai-interpret-body');
    const eye = $('ai-interpret-eyebrow');
    const title = $('ai-interpret-title');
    if (eye) eye.textContent = result.mode === 'api' ? 'IA · aprofundamento' : 'Motor local · offline';
    if (title) title.textContent = result.title;
    if (body) {
      const html = result.text
        .split(/\n\n+/).map(para => {
          const lines = para.split('\n').map(l => esc(l)).join('<br>');
          return `<p>${lines}</p>`;
        }).join('');
      body.innerHTML = html;
    }
    if (dlg?.showModal) dlg.showModal();
    else if (dlg) dlg.setAttribute('open', '');
  }

  window.interpretReading = async function (type, opts = {}) {
    const reading = collectReading(type);
    if (!reading || !reading.items.length) {
      showToast('Não há tiragem activa para interpretar.');
      return;
    }
    const deep = !!(opts && opts.deep);
    try {
      if (deep) {
        showToast('A consultar a IA…');
        const result = await apiInterpret(reading);
        showInterpretation(result);
      } else {
        const result = localInterpret(reading);
        showInterpretation(result);
      }
    } catch (e) {
      console.error(e);
      // fallback to local if API fails
      const local = localInterpret(reading);
      local.text = 'Não foi possível usar a IA (' + (e.message || e) + ').\n\nSegue-se a interpretação local:\n\n' + local.text;
      local.title = 'Interpretação local (fallback)';
      showInterpretation(local);
      showToast('IA indisponível — mostrou-se a leitura local.');
    }
  };

  window.saveInterpretationToJournal = function () {
    if (!lastInterpretationText) return;
    const block = `\n--- Interpretação (${new Date().toLocaleString('pt-PT')}) ---\n${lastInterpretationText}\n`;
    if (typeof appendToJournal === 'function') appendToJournal(block);
    else {
      const area = $('journal-input');
      if (area) {
        area.value = (area.value + block).trimStart();
        if (typeof autoSaveJournal === 'function') autoSaveJournal();
      }
    }
    showToast('Interpretação guardada no Diário.');
  };

  window.saveAIConfig = function () {
    const apiKey = $('ai-api-key')?.value?.trim() || '';
    const baseUrl = $('ai-base-url')?.value?.trim() || 'https://api.openai.com/v1';
    const model = $('ai-model')?.value?.trim() || 'gpt-4o-mini';
    setAIConfig({ apiKey, baseUrl, model });
    showToast(apiKey ? 'Configuração IA guardada neste dispositivo.' : 'Chave removida — só interpretação local.');
  };

  // Configuração rápida: serviços grátis compatíveis com OpenAI (revisto a 2026-11-29:
  // o Groq desligou o llama-3.3-70b-versatile em agosto de 2026)
  const AI_PRESETS = {
    groq: { name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b', keyUrl: 'https://console.groq.com/keys', prefix: 'gsk_' },
    gemini: { name: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-3.8-flash', keyUrl: 'https://aistudio.google.com/apikey', prefix: 'AIza' },
    openrouter: { name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-oss-120b:free', keyUrl: 'https://openrouter.ai/settings/keys', prefix: 'sk-or-' },
    openai: { name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', keyUrl: 'https://platform.openai.com/api-keys', prefix: 'sk-' }
  };
  const PRESET_STEPS = {
    groq: ['Abra console.groq.com e entre com Google ou e-mail (não pede cartão).', 'Carregue em «Create API Key», dê-lhe um nome e copie a chave (começa por gsk_).', 'Cole a chave aqui em baixo e carregue em «Testar e guardar».'],
    gemini: ['Abra o Google AI Studio e entre com a sua conta Google (não pede cartão).', 'Carregue em «Create API key» e copie a chave (começa por AIza).', 'Cole a chave aqui em baixo e carregue em «Testar e guardar».'],
    openrouter: ['Abra openrouter.ai e crie uma conta com Google ou e-mail (não pede cartão).', 'Em «Keys», carregue em «Create Key» e copie a chave (começa por sk-or-).', 'Cole a chave aqui em baixo e carregue em «Testar e guardar».'],
    openai: ['Abra a página de chaves da OpenAI (é paga: precisa de créditos).', 'Crie uma chave nova e copie-a (começa por sk-).', 'Cole a chave aqui em baixo e carregue em «Testar e guardar».']
  };
  function presetFromKey(k) {
    if (!k) return null;
    if (k.startsWith('gsk_')) return 'groq';
    if (k.startsWith('AIza')) return 'gemini';
    if (k.startsWith('sk-or-')) return 'openrouter';
    if (k.startsWith('sk-') && !k.startsWith('sk-or-')) return 'openai';
    return null;
  }
  function fillPreset(id, quiet) {
    const p = AI_PRESETS[id]; if (!p) return;
    if ($('ai-base-url')) $('ai-base-url').value = p.baseUrl;
    if ($('ai-model')) $('ai-model').value = p.model;
    document.querySelectorAll('#ai-config-box .ai-preset').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.preset === id)));
    const steps = $('ai-preset-steps');
    if (steps) {
      steps.hidden = false;
      steps.innerHTML = `<ol>${PRESET_STEPS[id].map(t => `<li>${esc(t)}</li>`).join('')}</ol><a href="${p.keyUrl}" target="_blank" rel="noopener" class="ai-key-link">Abrir a página da chave ↗</a>`;
    }
    if (!quiet) $('ai-api-key')?.focus();
  }
  window.chooseAIPreset = id => fillPreset(id, false);

  // Testa com um pedido mínimo e só depois guarda
  window.testAIConfig = async function () {
    const out = $('ai-test-result');
    const apiKey = $('ai-api-key')?.value?.trim() || '';
    const say = (t, ok) => { if (out) { out.textContent = t; out.className = 'ai-test ' + (ok ? 'is-ok' : 'is-err'); } };
    if (!apiKey) { say('Falta a chave: cole-a no campo «Chave API».', false); return; }
    const guess = presetFromKey(apiKey);
    if (guess && !$('ai-base-url').value.trim()) fillPreset(guess, true);
    const base = ($('ai-base-url')?.value?.trim() || 'https://api.openai.com/v1').replace(/\/$/, '');
    const model = $('ai-model')?.value?.trim() || 'gpt-4o-mini';
    say('A testar a ligação…', true);
    try {
      const res = await fetch(base + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
        body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Responde só: ok' }], max_tokens: 32 })
      });
      if (res.ok) { saveAIConfig(); say('Ligação a funcionar. Configuração guardada.', true); return; }
      say(res.status === 401 || res.status === 403 ? 'A chave não foi aceite. Confirme que a copiou toda.'
        : res.status === 404 ? 'O modelo ou o endereço não existe (os serviços retiram modelos antigos). Carregue de novo no botão do serviço para repor o modelo recomendado.'
        : res.status === 429 ? 'Limite de pedidos atingido. Espere um minuto e tente outra vez.'
        : `O serviço respondeu com erro ${res.status}.`, false);
    } catch {
      say('Sem ligação ao serviço. Verifique a internet e o endereço.', false);
    }
  };

  function injectAISettings() {
    const host = $('profile-panel') || $('tab-about');
    if (!host || $('ai-config-box')) return;
    const cfg = getAIConfig();
    const box = document.createElement('div');
    box.id = 'ai-config-box';
    box.className = 'theme-card border rounded-2xl p-5 space-y-3 mt-4';
    box.innerHTML = `
      <h3 class="font-cinzel text-lg font-bold theme-title">Interpretação IA (opcional)</h3>
      <p class="text-sm theme-muted">A interpretação local funciona sempre offline. Para «Aprofundar IA», use uma API compatível com OpenAI (a chave fica só neste browser).</p>
      <div class="ai-presets" role="group" aria-labelledby="ai-presets-h">
        <p id="ai-presets-h" class="text-sm font-semibold theme-title">Configuração rápida</p>
        <div class="ai-preset-row">
          <button type="button" class="ai-preset" data-preset="groq" aria-pressed="false" onclick="chooseAIPreset('groq')"><b>Groq</b><span>Grátis · recomendado</span></button>
          <button type="button" class="ai-preset" data-preset="gemini" aria-pressed="false" onclick="chooseAIPreset('gemini')"><b>Google Gemini</b><span>Grátis · conta Google</span></button>
          <button type="button" class="ai-preset" data-preset="openrouter" aria-pressed="false" onclick="chooseAIPreset('openrouter')"><b>OpenRouter</b><span>Grátis · modelos «free»</span></button>
          <button type="button" class="ai-preset" data-preset="openai" aria-pressed="false" onclick="chooseAIPreset('openai')"><b>OpenAI</b><span>Pago</span></button>
        </div>
        <div id="ai-preset-steps" class="ai-preset-steps" hidden></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="sm:col-span-2">
          <label class="text-xs theme-muted block mb-1" for="ai-api-key">Chave API</label>
          <input id="ai-api-key" type="password" autocomplete="off" placeholder="Cole aqui a chave" class="w-full theme-inner border rounded-lg px-3 py-2 text-sm" value="${esc(cfg.apiKey || '')}">
        </div>
        <div>
          <label class="text-xs theme-muted block mb-1" for="ai-base-url">Base URL</label>
          <input id="ai-base-url" type="url" placeholder="https://api.openai.com/v1" class="w-full theme-inner border rounded-lg px-3 py-2 text-sm" value="${esc(cfg.baseUrl || 'https://api.openai.com/v1')}">
        </div>
        <div>
          <label class="text-xs theme-muted block mb-1" for="ai-model">Modelo</label>
          <input id="ai-model" type="text" placeholder="gpt-4o-mini" class="w-full theme-inner border rounded-lg px-3 py-2 text-sm" value="${esc(cfg.model || 'gpt-4o-mini')}">
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="testAIConfig()" class="bg-[var(--btn-primary)] text-[var(--on-primary)] font-semibold text-sm px-4 py-2 rounded-lg cursor-pointer">Testar e guardar</button>
        <button type="button" onclick="saveAIConfig()" class="theme-inner theme-title border border-[var(--border-color)] font-semibold text-sm px-4 py-2 rounded-lg cursor-pointer">Guardar configuração IA</button>
      </div>
      <p id="ai-test-result" class="ai-test" role="status" aria-live="polite"></p>
      <p class="text-xs theme-muted">A chave nunca é enviada para os servidores desta app — só para o endpoint que indicar, quando usar «Aprofundar IA».</p>
      <p class="text-xs bot-warn" role="note">⚠ A chave fica guardada <strong>sem cifra</strong> neste browser: quem usar este aparelho pode vê-la. Use uma chave com limite de gastos e apague-a em aparelhos partilhados. As leituras enviadas para a IA saem do aparelho.</p>
      <button type="button" onclick="document.getElementById('ai-api-key').value='';saveAIConfig()" class="theme-inner theme-title border border-[var(--border-color)] font-semibold text-sm px-4 py-2 rounded-lg cursor-pointer">Apagar a chave</button>`;
    host.appendChild(box);
    // Ao colar a chave, reconhece o serviço pelo início e preenche o resto
    $('ai-api-key')?.addEventListener('input', e => {
      const id = presetFromKey(e.target.value.trim());
      if (id && $('ai-base-url').value.trim() !== AI_PRESETS[id].baseUrl) fillPreset(id, true);
    });
    const cur = Object.keys(AI_PRESETS).find(k => AI_PRESETS[k].baseUrl === (cfg.baseUrl || '').replace(/\/$/, ''));
    if (cfg.apiKey && cur) document.querySelector(`#ai-config-box .ai-preset[data-preset="${cur}"]`)?.setAttribute('aria-pressed', 'true');
  }
  window.AI_PRESETS = AI_PRESETS;
  // Modelos que os serviços já desligaram: troca-os pelo recomendado, sem pedir nada
  const RETIRED = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'meta-llama/llama-3.3-70b-instruct:free'];
  (function migrateRetiredModel() {
    const cfg = getAIConfig();
    if (!cfg.model || !RETIRED.includes(cfg.model)) return;
    const id = Object.keys(AI_PRESETS).find(k => AI_PRESETS[k].baseUrl === (cfg.baseUrl || '').replace(/\/$/, ''));
    if (id) setAIConfig({ ...cfg, model: AI_PRESETS[id].model });
  })();

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(injectAISettings, 400);
  });
})();
