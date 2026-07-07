// Service Worker — ຮອງຮັບການຕິດຕັ້ງ PWA ແລະ ເກັບ cache app shell
const CACHE_NAME = 'ie-system-v1';

// ໄຟລ໌ພື້ນຖານທີ່ຕ້ອງ cache (app shell)
const APP_SHELL = [
  '/',
  '/index.html',
  '/css/style.css',
  '/js/config.js',
  '/js/api.js',
  '/js/ui.js',
  '/js/app.js',
  '/js/pages/dashboard.js',
  '/js/pages/transactions.js',
  '/js/pages/categories.js',
  '/js/pages/reports.js',
  '/js/pages/users.js',
  '/js/pages/budget.js',
  '/js/pages/permissions.js',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
];

// ຕິດຕັ້ງ: cache app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

// ເປີດໃຊ້: ລຶບ cache ເກົ່າ
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// ດຶງຂໍ້ມູນ:
//  - ຄຳขอ API (/api) → network only (ບໍ່ cache ຂໍ້ມູນສົດ)
//  - ໄຟລ໌ອື່ນ → cache first, ຖ້າບໍ່ມີໃຫ້ດຶງຈາກ network
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // ຂ້າມ request ທີ່ບໍ່ແມ່ນ GET ແລະ API
  if (request.method !== 'GET' || url.pathname.startsWith('/api')) {
    return; // ໃຫ້ browser ຈັດການເອງ (network)
  }

  // ໂດເມນພາຍນອກ (CDN: fonts, font awesome, chart.js) → ໃຊ້ network ປົກກະຕິ
  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((res) => {
          // cache ໄຟລ໌ static ໃໝ່ໄວ້ນຳ
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return res;
        })
        .catch(() => {
          // ຖ້າ offline ແລະ ເປັນການນຳທາງໜ້າ → ສົ່ງ index.html
          if (request.mode === 'navigate') return caches.match('/index.html');
        });
    })
  );
});
