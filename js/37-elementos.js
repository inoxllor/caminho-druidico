/* ============================================================
   Saber › Elementos: Terra, Água, Fogo, Ar e Espírito
   ------------------------------------------------------------
   Liga as correspondências que já existem no site (direções da
   Bússola, elemento de cada dia, naipes do Tarot nórdico, vogais
   Ogham das quatro estações) num só sítio. Tudo isto é tradição
   moderna (marca ✦ Tradição): os antigos celtas não usavam os
   quatro elementos gregos; o druidismo moderno herdou-os da
   Golden Dawn e da OBOD.
   Cada texto tem o português e o inglês ao lado (entram no
   dicionário en-GB quando a app está em inglês).
   ============================================================ */
(() => {
  const reg = (pt, en) => { if (window.I18N_EN && pt && en) window.I18N_EN[String(pt).replace(/\s+/g, ' ').trim()] = en; return pt; };
  const L = (pt, en) => {
    // «ᚑ Onn, …»: a letra fica num elemento à parte, por isso regista-se também o texto sem ela
    const m = /^[\u1680-\u169C] (.*)$/.exec(pt), n = /^[\u1680-\u169C] (.*)$/.exec(en);
    if (m && n) reg(m[1], n[1]);
    return reg(pt, en);
  };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ELEMENTS = [
    {
      key: 'air', icon: 'air', color: 'var(--elem-air)', name: L('Ar', 'Air'),
      rows: [
        [L('Direção', 'Direction'), L('Leste, onde nasce o Sol', 'East, where the Sun rises')],
        [L('Estação e festa', 'Season and festival'), L('Primavera · Alban Eilir (equinócio da primavera)', 'Spring · Alban Eilir (spring equinox)')],
        [L('Hora do dia', 'Time of day'), L('Alvorada', 'Dawn')],
        [L('Dias da semana', 'Days of the week'), L('Quarta (Mercúrio) e quinta (Júpiter)', 'Wednesday (Mercury) and Thursday (Jupiter)')],
        [L('Tarot nórdico', 'Norse tarot'), L('Espadas (Skofnung) · Niflheim', 'Swords (Skofnung) · Niflheim')],
        [L('Tesouro', 'Treasure'), L('A Espada de Nuada', 'The Sword of Nuada')],
        [L('Ogham', 'Ogham'), L('ᚑ Onn, o tojo do equinócio da primavera', 'ᚑ Onn, the gorse of the spring equinox')]
      ],
      quality: L('Inspiração, palavra, estudo e clareza. O sopro do Awen.', 'Inspiration, the spoken word, study and clarity. The breath of Awen.'),
      practice: L('Ao acordar, vire-se para leste e respire fundo três vezes antes de falar.', 'When you wake, face east and take three deep breaths before you speak.')
    },
    {
      key: 'fire', icon: 'altar', color: 'var(--elem-fire)', name: L('Fogo', 'Fire'),
      rows: [
        [L('Direção', 'Direction'), L('Sul, o Sol do meio-dia', 'South, the midday Sun')],
        [L('Estação e festa', 'Season and festival'), L('Verão · Alban Hefin (solstício de verão)', 'Summer · Alban Hefin (summer solstice)')],
        [L('Hora do dia', 'Time of day'), L('Meio-dia', 'Midday')],
        [L('Dias da semana', 'Days of the week'), L('Domingo (Sol) e terça (Marte)', 'Sunday (Sun) and Tuesday (Mars)')],
        [L('Tarot nórdico', 'Norse tarot'), L('Lanças (Gungnir) · Muspelheim', 'Spears (Gungnir) · Muspelheim')],
        [L('Tesouro', 'Treasure'), L('A Lança de Lugh', 'The Spear of Lugh')],
        [L('Ogham', 'Ogham'), L('ᚒ Ur, a urze do solstício de verão', 'ᚒ Ur, the heather of the summer solstice')]
      ],
      quality: L('Vontade, coragem, paixão e transformação.', 'Will, courage, passion and transformation.'),
      practice: L('Acenda uma vela e diga em voz alta uma coisa que quer começar.', 'Light a candle and say out loud one thing you want to begin.')
    },
    {
      key: 'water', icon: 'water', color: 'var(--elem-water)', name: L('Água', 'Water'),
      rows: [
        [L('Direção', 'Direction'), L('Oeste, onde o Sol se põe', 'West, where the Sun sets')],
        [L('Estação e festa', 'Season and festival'), L('Outono · Alban Elfed (equinócio do outono)', 'Autumn · Alban Elfed (autumn equinox)')],
        [L('Hora do dia', 'Time of day'), L('Crepúsculo', 'Dusk')],
        [L('Dias da semana', 'Days of the week'), L('Segunda (Lua) e sexta (Vénus)', 'Monday (Moon) and Friday (Venus)')],
        [L('Tarot nórdico', 'Norse tarot'), L('Hidromel (Odrerir) · Vanaheim', 'Mead (Odrerir) · Vanaheim')],
        [L('Tesouro', 'Treasure'), L('O Caldeirão do Dagda', 'The Cauldron of the Dagda')],
        [L('Ogham', 'Ogham'), L('ᚓ Eadha, o choupo do equinócio do outono', 'ᚓ Eadha, the aspen of the autumn equinox')]
      ],
      quality: L('Emoção, intuição, sonhos e cura.', 'Emotion, intuition, dreams and healing.'),
      practice: L('Ao fim do dia, beba um copo de água devagar e pense no que quer deixar ir.', 'At the end of the day, drink a glass of water slowly and think of what you want to let go.')
    },
    {
      key: 'earth', icon: 'earth', color: 'var(--elem-earth)', name: L('Terra', 'Earth'),
      rows: [
        [L('Direção', 'Direction'), L('Norte, o lugar do Sol escondido', 'North, the place of the hidden Sun')],
        [L('Estação e festa', 'Season and festival'), L('Inverno · Alban Arthan (solstício de inverno)', 'Winter · Alban Arthan (winter solstice)')],
        [L('Hora do dia', 'Time of day'), L('Meia-noite', 'Midnight')],
        [L('Dias da semana', 'Days of the week'), L('Sábado (Saturno)', 'Saturday (Saturn)')],
        [L('Tarot nórdico', 'Norse tarot'), L('Draupnir (Ouro) · Midgard', 'Draupnir (Gold) · Midgard')],
        [L('Tesouro', 'Treasure'), L('A Pedra de Fál', 'The Stone of Fál')],
        [L('Ogham', 'Ogham'), L('ᚐ Ailm, o pinheiro do solstício de inverno', 'ᚐ Ailm, the pine of the winter solstice')]
      ],
      quality: L('Corpo, estabilidade, antepassados e o que se constrói devagar.', 'The body, stability, the ancestors and what is built slowly.'),
      practice: L('Descalce-se uns minutos na terra ou no chão e sinta o peso do corpo.', 'Go barefoot on the earth or the floor for a few minutes and feel the weight of your body.')
    },
    {
      key: 'spirit', icon: 'obod', color: 'var(--text-accent)', name: L('Espírito', 'Spirit'),
      rows: [
        [L('Direção', 'Direction'), L('O centro do círculo, acima e abaixo', 'The centre of the circle, above and below')],
        [L('Estação e festa', 'Season and festival'), L('Todo o ano · Samhain, a porta entre os mundos', 'All year · Samhain, the door between the worlds')],
        [L('Hora do dia', 'Time of day'), L('O instante entre um momento e outro', 'The moment between moments')],
        [L('Tarot nórdico', 'Norse tarot'), L('Os 22 Arcanos Maiores', 'The 22 Major Arcana')],
        [L('Símbolo', 'Symbol'), L('O Awen /|\\, os três raios de luz', 'The Awen /|\\, the three rays of light')],
        [L('Ogham', 'Ogham'), L('ᚔ Ioho, o teixo da eternidade', 'ᚔ Ioho, the yew of eternity')]
      ],
      quality: L('O que liga os quatro: a vida, a inspiração e a presença.', 'What joins the four: life, inspiration and presence.'),
      practice: L('No centro do círculo, entoe o Awen três vezes: «Aaa-uuu-eeen».', 'At the centre of the circle, chant the Awen three times: «Aaa-ooo-enn».')
    }
  ];

  const T_INTRO = L('Os quatro elementos e o Espírito, com as correspondências usadas no resto do site: a Bússola, o elemento de cada dia, os naipes do Tarot nórdico e as vogais Ogham das estações.',
    'The four elements and Spirit, with the correspondences used across the site: the Compass, the element of each day, the suits of the Norse tarot and the Ogham vowels of the seasons.');
  const T_ORIGIN = L('Os antigos celtas não usavam os quatro elementos gregos. O druidismo moderno herdou-os da Golden Dawn (séc. XIX) e da OBOD; os quatro tesouros vêm da lenda irlandesa dos Tuatha Dé Danann, ligados aos elementos só no séc. XX.',
    'The ancient Celts did not use the four Greek elements. Modern druidry inherited them from the Golden Dawn (19th century) and OBOD; the four treasures come from the Irish legend of the Tuatha Dé Danann, linked to the elements only in the 20th century.');
  reg('Elementos', 'Elements');
  reg('Os elementos', 'The elements');
  reg('Na prática', 'In practice');
  reg('Ver na Bússola', 'See on the Compass');
  reg('Acender no Altar', 'Light it on the Altar');
  reg('Ver o naipe no Tarot', 'See the suit in the Tarot');

  const TAG = '<span class="src-tag src-trad" title="Tradição: correspondência simbólica, antiga ou moderna. Não é uma medição."><span aria-hidden="true">✦</span> Tradição</span>';

  function render() {
    const host = document.getElementById('elements-list');
    if (!host || host.childElementCount) return;
    host.innerHTML = ELEMENTS.map(e => `
      <div class="el-card theme-inner border rounded-xl" id="el-${e.key}" role="tabpanel" aria-labelledby="el-tab-${e.key}" style="--el:${e.color}">
        <header class="el-head">
          <span class="el-ic" aria-hidden="true"><svg class="ic ic-lg"><use href="#i-${e.icon}"></use></svg></span>
          <h3 class="font-cinzel text-lg font-bold theme-title">${esc(e.name)}</h3>
        </header>
        <p class="el-quality theme-title">${esc(e.quality)}</p>
        <dl class="el-rows">${e.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v).replace(/^([\u1680-\u169C]) /, '<span class="el-glyph" aria-hidden="true">$1</span> ')}</dd></div>`).join('')}</dl>
        <p class="el-practice"><strong>Na prática</strong> ${esc(e.practice)}</p>
        <div class="el-links">
          ${e.key !== 'spirit' ? `<button type="button" class="btn-link" onclick="switchTab('compass')">Ver na Bússola</button>` : ''}
          ${e.key !== 'spirit' ? `<button type="button" class="btn-link" onclick="switchTab('altar')">Acender no Altar</button>` : ''}
          <button type="button" class="btn-link" onclick="switchTab('tarot')">Ver o naipe no Tarot</button>
        </div>
      </div>`).join('');
    // Um elemento de cada vez (revisão de densidade): filtros por cima
    const tabs = document.createElement('div');
    tabs.className = 'subnav-2 el-tabs';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Elementos');
    tabs.innerHTML = ELEMENTS.map(e => `<button type="button" role="tab" id="el-tab-${e.key}" data-el="${e.key}" aria-controls="el-${e.key}">${esc(e.name)}</button>`).join('');
    host.before(tabs);
    let cur = null;
    try { cur = localStorage.getItem('druid_element_tab'); } catch { /* nada */ }
    const show = key => {
      if (!ELEMENTS.some(e => e.key === key)) key = ELEMENTS[0].key;
      tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.el === key)));
      host.querySelectorAll('.el-card').forEach(c => { c.hidden = c.id !== 'el-' + key; });
      try { localStorage.setItem('druid_element_tab', key); } catch { /* nada */ }
    };
    tabs.addEventListener('click', ev => { const b = ev.target.closest('button[data-el]'); if (b) show(b.dataset.el); });
    show(cur);
    window.showElement = show;
  }
  const intro = document.getElementById('elements-intro');
  if (intro) intro.innerHTML = `${esc(T_INTRO)}`;
  const origin = document.getElementById('elements-origin');
  if (origin) {
    // A nota de origem fica em duas linhas; tocar mostra o resto
    origin.innerHTML = `${TAG} ${esc(T_ORIGIN)}`;
    origin.classList.add('el-origin');
    origin.tabIndex = 0;
    origin.setAttribute('role', 'button');
    origin.setAttribute('aria-expanded', 'false');
    const tog = () => origin.setAttribute('aria-expanded', String(origin.getAttribute('aria-expanded') !== 'true'));
    origin.addEventListener('click', tog);
    origin.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tog(); } });
  }
  render();
  window.DruidElements = ELEMENTS;
})();
