/* SIGES – guarda a tela do app no celular para abrir sem internet.
   Os dados (lançamentos guardados sem internet) ficam no próprio app, não aqui. */
const VERSAO = 'siges-v2';
const BASICOS = ['./', 'index.html', 'manifest.webmanifest', 'icone-192.png', 'icone-512.png',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => Promise.all(BASICOS.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;                       /* chamadas ao servidor (POST) passam direto */
  const url = new URL(req.url);
  if (/script\.google|googleusercontent|maps\.google|googleapis\.com\/maps/.test(url.host + url.pathname)) return;
  /* A tela do app: tenta a versão mais nova; sem internet, usa a guardada */
  if (req.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname))) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(VERSAO).then(c => c.put('index.html', cp)); return r; })
      .catch(() => caches.match('index.html').then(r => r || caches.match('./'))));
    return;
  }
  /* Ícones, bibliotecas e fontes: usa a cópia guardada e atualiza por trás */
  e.respondWith(caches.match(req).then(guardada => {
    const rede = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSAO).then(c => c.put(req, cp)); } return r; })
      .catch(() => guardada);
    return guardada || rede;
  }));
});
