/* Service worker do Caminho Druídico: permite usar a app sem rede.
   - Ficheiros com versão no nome (?v=…, como o js/app.min.js do Pages) e
     fontes: vêm logo da cópia guardada, porque um ficheiro novo tem sempre
     um nome novo. É isto que faz a app abrir de imediato.
   - Restantes ficheiros da app (HTML, ícones, JS soltos): vêm da rede, mas
     se a rede não responder em 3 s usa-se a cópia guardada (a rede continua
     a atualizar a cópia por trás). Uma atualização nunca mistura ficheiros
     novos com antigos: a página guardada aponta para os ficheiros guardados.
   - Fontes e bibliotecas de CDN e gravuras das ervas (img/plantas):
     guardadas na primeira utilização, para a instalação ser leve.
   - Three.js (js/vendor-three.js, só para o campo 3D das constelações): não
     entra na instalação; fica guardado na primeira vez que o campo abre, para
     não ser descarregado a cada atualização por quem nunca o usa.
   - APIs externas (tempo, localização, IA, QR): sempre pela rede.
   Ao mudar a lista PRECACHE ou o código, suba VERSION. */
const VERSION = 'v73';
const CORE = `caminho-core-${VERSION}`;
const RUNTIME = 'caminho-runtime-v1';
const ON_DEMAND = /\/img\/plantas\//;
const IMMUTABLE = /\/fonts\//;
const NET_WAIT = 3000; // ms à espera da rede antes de usar a cópia

const PRECACHE = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './fonts/cinzel-latin-500-normal.woff2',
  './fonts/cinzel-latin-700-normal.woff2',
  './fonts/inter-latin-400-normal.woff2',
  './fonts/inter-latin-500-normal.woff2',
  './fonts/inter-latin-600-normal.woff2',
  './fonts/inter-latin-700-normal.woff2',
  './i18n/en-GB.js',
  './js/00-idioma.js',
  './js/01-lunar-calc.js',
  './js/02-tarot-nordico.js',
  './js/03-nucleo.js',
  './js/04-ajustes-v2.js',
  './js/05-tarot-tiragens.js',
  './js/06-runas-galeria.js',
  './js/07-astronomia-v4.js',
  './js/08-navegacao-v5.js',
  './js/09-elemento-clima-v6.js',
  './js/10-design-v7.js',
  './js/11-expansao-v9.js',
  './js/12-expansao-v10.js',
  './js/13-guia-tiragem.js',
  './js/14-interpretacao-ia.js',
  './js/15-sincronizacao-lunar.js',
  './js/16-ritual-baralhar.js',
  './js/17-hoje-recolhiveis.js',
  './js/18-navegacao.js',
  './js/19-boas-vindas.js',
  './js/20-app-offline.js',
  './js/21-ogham-estudo.js',
  './js/22-meditacoes-guiadas.js',
  './js/23-oraculos.js',
  './js/24-design-global.js',
  './js/25-runas-estudo.js',
  './js/26-ilustracoes-botanicas.js',
  './js/27-renovacao-design.js',
  './js/28-sugestoes-utilizadores.js',
  './js/29-runas-tiragens.js',
  './js/30-acessibilidade.js',
  './js/31-ajustes-fichas.js',
  './js/32-saber-origem.js',
  './js/vendor-qrcode.js',
  './js/33-grove-leituras.js',
  './js/34-antepassados.js',
  './js/35-chakras-som.js',
  './js/36-tarot-avancado.js',
  './js/37-elementos.js',
  './js/38-bosque-dados.js',
  './js/38-bosque-desenho.js',
  './js/38-bosque-som.js',
  './js/38-bosque.js',
  './js/39-estados-vazios.js',
  './js/40-fluxo.js',
  './js/41-triades.js',
  './js/42-tarot-vitral.js',
  './js/43-recolher.js',
  './js/44-ajustes-dados.js',
  './js/45-meditacao.js',
  './js/46-diario-fotos-elementos.js',
  './js/47-campo-3d.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png'
];

// Recursos de terceiros que podem ficar em cache (fontes e bibliotecas fixas)
const CACHEABLE_HOSTS = ['cdnjs.cloudflare.com'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CORE)
      .then(cache => cache.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CORE && k !== RUNTIME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data === 'version') event.ports[0]?.postMessage(VERSION);
});

// Rede primeiro, mas sem ficar preso a uma rede lenta: passados NET_WAIT ms
// usa a cópia guardada (se houver) e a resposta da rede, quando chegar,
// atualiza a cópia para a próxima vez.
async function networkFirst(event, fallback) {
  const { request } = event;
  const cache = await caches.open(CORE);
  const net = fetch(request, { cache: 'no-cache' });
  event.waitUntil(net.then(res => res.ok && cache.put(request, res.clone())).catch(() => {}));
  const cached = () => cache.match(request, { ignoreSearch: true });
  let timer;
  const slow = new Promise(resolve => { timer = setTimeout(resolve, NET_WAIT); })
    .then(cached).then(c => c || net);
  try {
    return await Promise.race([net, slow]);
  } catch {
    return (await cached()) || fallback();
  } finally { clearTimeout(timer); }
}
const offlinePage = async () => (await (await caches.open(CORE)).match('./index.html')) ||
  new Response('<h1>Sem ligação</h1>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const emptyAsset = () => new Response('', { status: 504 });

// Ficheiros que nunca mudam com o mesmo nome: cópia guardada primeiro.
async function cacheFirstCore(request) {
  const cache = await caches.open(CORE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(request, res.clone());
    return res;
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) || emptyAsset();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(RUNTIME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok || res.type === 'opaque') cache.put(request, res.clone());
  return res;
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(networkFirst(event, offlinePage));
  } else if (url.origin === self.location.origin && ON_DEMAND.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
  } else if (url.origin === self.location.origin && (/[?&]v=/.test(url.search) || IMMUTABLE.test(url.pathname))) {
    event.respondWith(cacheFirstCore(request));
  } else if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(event, emptyAsset));
  } else if (CACHEABLE_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheFirst(request));
  }
  // Restantes pedidos (APIs) seguem normalmente pela rede.
});
