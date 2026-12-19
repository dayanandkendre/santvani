const CACHE_VERSION = 6;
const CACHE_NAME = 'santvani-cache-v' + CACHE_VERSION;
const PRECACHE_PAGES = ['/', '/index.html'];
const PUBLIC_ROOT_PAGES = new Set([
  '/about.html', '/abhang-gatha.html', '/bharude-gavlani.html',
  '/contact.html', '/disclaimer.html', '/ganeshpuran-katha-sangrah.html',
  '/granth-sampada.html', '/kabir-doha.html', '/madat.html',
  '/nitya-pathan-stotra.html', '/nivdak-abhang.html', '/photo-gallery.html',
  '/privacy-policy.html', '/san-utsav.html', '/sant-sahitya.html',
  '/sant-subhashite.html', '/santache-prasang.html', '/sarth-haripath.html',
  '/shivpuran-katha-sangrah.html', '/terms.html', '/vangmay-sangrah.html'
]);
const PUBLIC_ROOT_ASSETS = new Set([
  '/abhang.css', '/dashboard.css', '/gallery.css', '/haripath.css',
  '/saint-grid.css', '/saints.css', '/style.css',
  '/affiliate-widget.js', '/affiliate_books_dataset.js', '/dashboard.js',
  '/menu.js', '/script.js', '/theme.js', '/theme.css', '/favicon.ico', '/icon.svg', '/logo-tilak.svg',
  '/apple-touch-icon.png'
]);
const PUBLIC_READING_PATH = /^\/(?:pages\/(?:abhang|artisangrah|bharud|blog|ganeshpuran-katha|granth|liturgy|nitya-pathan-stotra|saints)\/|photo\/)[a-z0-9._/-]+\.html$/;
const PRIVATE_PATH = /\/(?:admin|api|auth|login|logout|private|session)(?:[./]|$)/i;
const CONTENT_TYPES = {
  document: /^text\/html\b/i,
  script: /^(?:text|application)\/(?:x-)?javascript\b/i,
  style: /^text\/css\b/i,
  image: /^image\//i
};

function responseCanBeCached(response, destination) {
  return response.status === 200 && !response.redirected &&
    response.url.startsWith(self.location.origin + '/') &&
    CONTENT_TYPES[destination].test(response.headers.get('content-type') || '') &&
    !/(?:^|,)\s*(?:private|no-store)\b/i.test(response.headers.get('cache-control') || '') &&
    !/(?:^|,)\s*(?:\*|cookie|authorization)\s*(?:,|$)/i.test(response.headers.get('vary') || '');
}

function updateCache(request, response, destination) {
  const copy = responseCanBeCached(response, destination) ? response.clone() : null;
  return caches.open(CACHE_NAME).then((cache) =>
    copy ? cache.put(request, copy) : cache.delete(request)
  );
}

function fetchPublic(request, destination, signal) {
  // Fetch current HTML, CSS and JS even when an older HTTP-cache entry is still fresh.
  const cache = destination === 'image' ? 'no-cache' : 'reload';
  return fetch(request, { cache, credentials: 'omit', signal });
}

async function install() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    // Home-page warming is optional. A temporary outage must not retain the old worker.
    await Promise.allSettled(PRECACHE_PAGES.map(async (path) => {
      const request = new Request(new URL(path, self.location.origin));
      const response = await fetchPublic(request, 'document', controller.signal);
      if (responseCanBeCached(response, 'document')) {
        await updateCache(request, response, 'document');
      }
    }));
  } finally {
    clearTimeout(timeout);
  }
  await self.skipWaiting();
}

self.addEventListener('install', (event) => {
  event.waitUntil(install());
});

async function activate() {
  try {
    const names = await caches.keys();
    await Promise.allSettled(names.filter((name) => {
      const match = /^santvani-cache-v(\d+)$/.exec(name);
      return match && Number(match[1]) < CACHE_VERSION;
    }).map((name) => caches.delete(name)));
  } finally {
    await self.clients.claim();
  }
}

self.addEventListener('activate', (event) => {
  event.waitUntil(activate());
});

function publicDestination(request, url) {
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      url.search || request.cache === 'no-store' || request.headers.has('Authorization') ||
      request.headers.has('Range') || PRIVATE_PATH.test(url.pathname)) {
    return null;
  }

  const path = url.pathname;
  if (request.mode === 'navigate') {
    return PRECACHE_PAGES.includes(path) || PUBLIC_ROOT_PAGES.has(path) ||
      /^\/gallery-[a-z0-9-]+\.html$/.test(path) || PUBLIC_READING_PATH.test(path) ? 'document' : null;
  }

  return Object.hasOwn(CONTENT_TYPES, request.destination) &&
    (PUBLIC_ROOT_ASSETS.has(path) || path.startsWith('/images/') ||
      /^\/pages\/artisangrah\/(?:css|js)\//.test(path)) ? request.destination : null;
}

function preventBrowserReuse(response, destination) {
  if (destination === 'image' || !responseCanBeCached(response, destination)) return response;

  // Cache Storage handles offline copies; don't keep a second fresh HTTP-cache copy.
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store');
  headers.delete('Content-Encoding');
  headers.delete('Content-Length');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function offlineResponse(request, destination) {
  const cached = await caches.match(request, { cacheName: CACHE_NAME }).catch(() => undefined);
  if (cached) return preventBrowserReuse(cached, destination);
  if (destination !== 'document') return Response.error();

  return new Response('इंटरनेट जोडणी उपलब्ध नाही. कृपया पुन्हा प्रयत्न करा.', {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const destination = publicDestination(request, new URL(request.url));
  if (!destination) return;

  const network = fetchPublic(request, destination);
  event.waitUntil(network.then((response) => {
    if (response.status < 500) return updateCache(request, response, destination);
  }).catch(() => {}));
  event.respondWith(network.then(
    (response) => preventBrowserReuse(response, destination),
    () => offlineResponse(request, destination)
  ));
});
