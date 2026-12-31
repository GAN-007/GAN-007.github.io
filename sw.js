const CACHE = 'gan-portfolio-v12';
const CORE = [
  './', './index.html', './cv.html', './services.html', './thank-you.html',
  './privacy.html', './operations-diagnostic.html', './ops-intelligence-demo.html',
  './credit-intelligence-sample.html', './assets/css/styles.css?v=5', './assets/css/styles.css?v=6',
  './assets/js/app.mjs?v=5', './assets/js/repo-cache.mjs?v=5',
  './assets/js/system-one.mjs?v=5', './assets/images/george-nyamema-hero.webp?v=5', './assets/images/george-nyamema-hero-640.webp?v=5',
  './assets/docs/George_Alfred_Nyamema_CV.pdf', './main.png',
  './assets/images/icon-192.png', './assets/images/icon-512.png',
  './site.webmanifest', './flagships/openforge/evaluation/', './flagships/openforge/evaluation/paired.json', './flagships/document-intelligence/evaluation/', './flagships/fintech-risk/evaluation/', './flagships/tokenforge/evaluation/', './flagships/tokenforge/evaluation/tokenforge-reproducibility.zip', './research/', './research/research.css', './research/ai-2026/', './research/ai-2026/cover.png', './research/ai-2026/cover.jpg', './research/evidence-gated-autonomy/', './research/beyond-green-builds/', './research/web-navigation/', './research/trustworthy-business-intelligence/', './research/computing-history/', './research/defensive-ai-cybersecurity/', './research/inventory-finance/', './research/ai-financial-market-analysis/'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('gan-portfolio-') && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.headers.has('range')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Network first for HTML and assets so old service workers cannot pin broken JS.
      const response = await fetch(request);
      if (response.ok) {
        // A cache failure must not hide a valid network response.
        try { await cache.put(request, response.clone()); } catch {}
      }
      return response;
    } catch {
      const cached = await cache.match(request);
      if (cached) return cached;
      // Never substitute the homepage for a lost CV, PDF, module, or another page.
      return new Response('This page or resource is unavailable offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
