/* ============================================================
   Estados vazios orientados (pedido do RG, 2026-11-28)
   Quando o GPS, o tempo ou a bússola não estão ativos, em vez de
   traços («—») que parecem dados em falta, mostra-se uma explicação
   curta e uma ação direta:
   - emptyActions(['gps', 'manual', 'retry', 'compass'])  → botões;
   - showEmptyNote(el, texto, ações)                      → texto + botões;
   - openLocationPicker()  → escolher o lugar à mão: procurar uma
     cidade (OpenStreetMap) ou escrever as coordenadas (funciona sem rede).
   Usado por js/03 (bússola), js/09 (tempo) e js/19 (boas-vindas).
   ============================================================ */
(() => {
const $ = id => document.getElementById(id);
const reg = (pt, en) => { if (window.I18N_EN && pt && en) window.I18N_EN[String(pt).replace(/\s+/g, ' ').trim()] = en; return pt; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = m => { try { typeof showToast === 'function' && showToast(m); } catch { /* nada */ } };
const ls = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } },
  del: k => { try { localStorage.removeItem(k); } catch { /* nada */ } }
};

/* ——— Ações ——— */
const ACTIONS = {
  gps: [reg('Ativar GPS', 'Turn on GPS'), 'refreshWeatherAndElement(true)', true],
  gpsAgain: [reg('Tentar o GPS de novo', 'Try GPS again'), 'refreshWeatherAndElement(true)', false],
  manual: [reg('Escolher cidade ou coordenadas', 'Choose a city or coordinates'), 'openLocationPicker()', false],
  manualMain: [reg('Escolher cidade ou coordenadas', 'Choose a city or coordinates'), 'openLocationPicker()', true],
  retry: [reg('Tentar de novo', 'Try again'), 'refreshWeatherAndElement(false)', true],
  compass: [reg('Tentar de novo', 'Try again'), 'initGeoAndCompass()', false],
  compassGps: [reg('Tentar o GPS de novo', 'Try GPS again'), 'initGeoAndCompass()', false]
};
window.emptyActions = function (keys) {
  const btns = (keys || []).filter(k => ACTIONS[k]).map(k => {
    const [label, call, main] = ACTIONS[k];
    return `<button type="button" class="${main ? 'es-btn es-main' : 'es-btn'}" onclick="${call}">${esc(label)}</button>`;
  });
  return btns.length ? `<div class="es-actions">${btns.join('')}</div>` : '';
};
window.showEmptyNote = function (el, text, keys) {
  if (!el) return;
  el.innerHTML = `<span class="es-text">${esc(text)}</span>${emptyActions(keys)}`;
};

/* ——— Lugar escolhido à mão ——— */
function parseCoord(v) {
  const n = parseFloat(String(v || '').trim().replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
}
function coordLabel(lat, lon) {
  return `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'O'}`;
}
window.saveManualLocation = function (lat, lon, label) {
  ls.set('druid_lat', (+lat).toFixed(4));
  ls.set('druid_lon', (+lon).toFixed(4));
  ls.set('druid_loc_label', label || coordLabel(lat, lon));
  ls.set('druid_loc_src', 'manual');
  ls.del('druid_weather_cache');
  ['updateAstronomy', 'updateAstronomyCharts'].forEach(f => { try { typeof window[f] === 'function' && window[f](); } catch { /* nada */ } });
  try { typeof refreshWeatherAndElement === 'function' && refreshWeatherAndElement(false); } catch { /* nada */ }
  const now = $('grove-place-now');
  if (now) now.textContent = ls.get('druid_loc_label');
  const gl = $('gps-line');
  if (gl) showEmptyNote(gl, `${reg('Lugar escolhido à mão', 'Place chosen by hand')}: ${ls.get('druid_loc_label')}.`, []);
  const ob = $('ob-loc-status');
  if (ob && $('onboard')?.open) ob.textContent = `${reg('Lugar escolhido', 'Place chosen')}: ${ls.get('druid_loc_label')}.`;
  toast(reg('Lugar guardado. A Lua, o Sol e o tempo passam a usar este lugar.', 'Place saved. The Moon, the Sun and the weather now use this place.'));
};

function dialog() {
  let d = $('loc-dialog');
  if (d) return d;
  d = document.createElement('dialog');
  d.id = 'loc-dialog';
  d.className = 'modal loc-dialog';
  d.setAttribute('aria-labelledby', 'loc-title');
  d.innerHTML = `
    <div class="flex items-start justify-between gap-3">
      <h2 id="loc-title" class="font-cinzel text-lg font-bold theme-title">${reg('Escolher o seu lugar', 'Choose your place')}</h2>
      <button type="button" class="icon-btn" onclick="this.closest('dialog').close()" aria-label="Fechar"><svg class="ic" aria-hidden="true"><use href="#i-close"></use></svg></button>
    </div>
    <p class="text-sm theme-muted">${reg('O lugar serve para o nascer e o pôr do Sol, a Lua e o tempo. Fica guardado só neste dispositivo.', 'Your place is used for sunrise and sunset, the Moon and the weather. It is kept only on this device.')}</p>
    <p class="text-xs theme-muted">${reg('Agora', 'Now')}: <b id="loc-now"></b></p>

    <button type="button" class="es-btn es-main w-full" onclick="document.getElementById('loc-dialog').close();refreshWeatherAndElement(true)">${reg('Usar o GPS deste aparelho', 'Use this device’s GPS')}</button>

    <form class="loc-sec" onsubmit="event.preventDefault();searchLocationPlace()">
      <label for="loc-q" class="text-sm font-semibold theme-title">${reg('Procurar uma cidade', 'Search for a city')}</label>
      <div class="flex gap-2"><input id="loc-q" type="search" autocomplete="off" placeholder="${reg('Ex.: Sintra, Portugal', 'E.g. Sintra, Portugal')}" class="flex-1 min-w-0 theme-inner border rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="es-btn">${reg('Procurar', 'Search')}</button></div>
      <div id="loc-results" class="loc-results" role="list"></div>
    </form>

    <form class="loc-sec" onsubmit="event.preventDefault();useTypedCoords()">
      <span class="text-sm font-semibold theme-title">${reg('Ou escrever as coordenadas', 'Or type the coordinates')}</span>
      <div class="grid grid-cols-2 gap-2">
        <label class="text-xs theme-muted">${reg('Latitude (−90 a 90)', 'Latitude (−90 to 90)')}<input id="loc-lat" inputmode="decimal" placeholder="39.05" class="mt-1 w-full theme-inner border rounded-lg px-3 py-2 text-sm"></label>
        <label class="text-xs theme-muted">${reg('Longitude (−180 a 180)', 'Longitude (−180 to 180)')}<input id="loc-lon" inputmode="decimal" placeholder="-9.01" class="mt-1 w-full theme-inner border rounded-lg px-3 py-2 text-sm"></label>
      </div>
      <p class="text-xs theme-muted">${reg('Oeste e Sul com sinal menos. Funciona sem rede.', 'West and South with a minus sign. Works offline.')}</p>
      <button type="submit" class="es-btn w-full">${reg('Usar estas coordenadas', 'Use these coordinates')}</button>
    </form>
    <p id="loc-status" class="text-xs theme-muted" role="status" aria-live="polite"></p>`;
  document.body.appendChild(d);
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
  return d;
}

window.openLocationPicker = function () {
  const d = dialog();
  $('loc-now').textContent = ls.get('druid_loc_label') || reg('Alenquer, PT (por omissão)', 'Alenquer, PT (default)');
  $('loc-status').textContent = '';
  $('loc-results').innerHTML = '';
  const lat = ls.get('druid_lat'), lon = ls.get('druid_lon');
  $('loc-lat').value = lat || ''; $('loc-lon').value = lon || '';
  if (!d.open) { try { d.showModal(); } catch { d.setAttribute('open', ''); } }
  setTimeout(() => { try { $('loc-q').focus(); } catch { /* nada */ } }, 50);
};

let hits = [];
window.searchLocationPlace = async function () {
  const q = $('loc-q').value.trim(), st = $('loc-status'), box = $('loc-results');
  box.innerHTML = '';
  if (!q) { st.textContent = reg('Escreva o nome de uma localidade.', 'Type the name of a town or city.'); return; }
  if (navigator.onLine === false) { st.textContent = reg('Sem rede não é possível procurar. Escreva as coordenadas, abaixo.', 'Without a connection searching is not possible. Type the coordinates below.'); return; }
  st.textContent = reg('A procurar…', 'Searching…');
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`, { headers: { 'Accept-Language': window.APP_LANG === 'en-GB' ? 'en' : 'pt' } });
    hits = r.ok ? await r.json() : [];
    if (!hits.length) { st.textContent = reg('Não encontrei esse lugar. Experimente «Sintra, Portugal».', 'I could not find that place. Try «Sintra, Portugal».'); return; }
    st.textContent = reg('Escolha o lugar certo:', 'Choose the right place:');
    box.innerHTML = hits.map((h, i) => `<button type="button" role="listitem" class="loc-hit" onclick="pickLocationHit(${i})">${esc(h.display_name)}</button>`).join('');
  } catch {
    st.textContent = reg('O serviço de procura não respondeu. Tente de novo ou escreva as coordenadas.', 'The search service did not answer. Try again or type the coordinates.');
  }
};
window.pickLocationHit = function (i) {
  const h = hits[i];
  if (!h) return;
  const label = String(h.display_name || '').split(',').slice(0, 2).join(',').trim();
  saveManualLocation(+h.lat, +h.lon, label);
  $('loc-dialog').close();
};
window.useTypedCoords = function () {
  const lat = parseCoord($('loc-lat').value), lon = parseCoord($('loc-lon').value), st = $('loc-status');
  if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) {
    st.textContent = reg('Coordenadas inválidas: a latitude vai de −90 a 90 e a longitude de −180 a 180.', 'Invalid coordinates: latitude goes from −90 to 90 and longitude from −180 to 180.');
    return;
  }
  saveManualLocation(lat, lon, coordLabel(lat, lon));
  $('loc-dialog').close();
};

/* ——— Boas-vindas: alternativa ao GPS ——— */
document.addEventListener('DOMContentLoaded', () => {
  const ob = $('ob-loc');
  if (ob && !$('ob-loc-manual')) {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'ob-loc-manual'; b.className = 'es-btn w-full';
    b.textContent = ACTIONS.manual[0];
    b.onclick = () => openLocationPicker();
    ob.after(b);
  }
});

/* Textos usados noutros ficheiros (js/03, js/09) */
[
  ['Para ver o tempo onde está, ative o GPS ou escolha a cidade à mão. O elemento do dia não precisa de localização.', 'To see the weather where you are, turn on GPS or choose your city by hand. The element of the day does not need a location.'],
  ['A localização foi recusada. Pode escolher a cidade à mão ou permitir a localização nas definições do browser.', 'Location was refused. You can choose your city by hand or allow location in your browser settings.'],
  ['Este browser não dá a localização. Escolha a cidade ou as coordenadas à mão.', 'This browser does not give a location. Choose the city or the coordinates by hand.'],
  ['Sem GPS', 'No GPS'],
  ['Este dispositivo não permite obter a localização. Escolha a cidade à mão, abaixo.', 'This device cannot get a location. Choose your city by hand, below.'],
  ['Sem permissão. Pode escolher a cidade à mão, abaixo, ou ativar o GPS mais tarde em Ciclos.', 'No permission. You can choose your city by hand, below, or turn on GPS later in Cycles.'],
  ['Mudar o lugar', 'Change place'],
  ['Tempo indisponível', 'Weather unavailable'],
  ['Escolher lugar', 'Choose place'],
  ['Bússola desligada', 'Compass off'],
  ['Bússola ativa', 'Compass on'],
  ['Bússola ativa. Segure o aparelho na horizontal, longe de metais.', 'Compass on. Hold the device flat, away from metal.'],
  ['À espera do sensor…', 'Waiting for the sensor…'],
  ['Sem bússola', 'No compass'],
  ['Sensores recusados', 'Sensors refused'],
  ['A obter sinal GPS…', 'Getting a GPS signal…'],
  ['Este aparelho não tem bússola (é normal num computador). Use os quatro quadrantes abaixo: o Norte é a Terra, o Este o Ar, o Sul o Fogo e o Oeste a Água.', 'This device has no compass (normal on a computer). Use the four quarters below: North is Earth, East is Air, South is Fire and West is Water.'],
  ['Recusou o acesso ao movimento. Para usar a bússola, feche o separador, volte a abrir o site e toque em «Permitir».', 'You refused access to motion. To use the compass, close the tab, open the site again and tap «Allow».'],
  ['O GPS foi recusado. A bússola funciona na mesma; para o Sol e a Lua certos, escolha a cidade à mão.', 'GPS was refused. The compass still works; for the right Sun and Moon, choose your city by hand.'],
  ['Sem sinal de GPS. Tente de novo perto de uma janela ou escolha a cidade à mão.', 'No GPS signal. Try again near a window or choose your city by hand.'],
  ['Este browser não dá a localização. Para o Sol e a Lua certos, escolha a cidade à mão.', 'This browser does not give a location. For the right Sun and Moon, choose your city by hand.'],
  ['Toque em «Ativar GPS & Giroscópio» para orientar o mostrador. Precisa de um telemóvel ou tablet com bússola; no computador, use os quatro quadrantes abaixo como guia.', 'Tap «Turn on GPS & Gyroscope» to orient the dial. It needs a phone or tablet with a compass; on a computer, use the four quarters below as a guide.']
].forEach(([pt, en]) => reg(pt, en));
})();
