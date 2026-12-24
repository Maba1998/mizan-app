/* ميزان — عامل الخدمة: يحفظ هيكل التطبيق للعمل دون اتصال.
   التنقّل وملفات الهيكل غير المبصومة (الثيمات، المانيفست) تُقرأ من الشبكة أولاً
   مع تجاوز ذاكرة المتصفح، حتى تصل التحديثات إلى النسخ المثبّتة من أول فتح.
   والأصول المبنيّة (بأسماء تحمل بصمة) تُقرأ من الذاكرة أولاً. */
const CACHE = 'mizan-shell-v4';
const SHELL = [
    './',
    './index.html',
    './manifest.webmanifest',
    './themes.css',
    './theme.js',
    './icon-192.png',
    './icon-512.png',
    './apple-touch-icon-180.png',
];
const NETWORK_FIRST = ['/', './index.html', './manifest.webmanifest', './themes.css', './theme.js', './sw.js'];

function isNetworkFirst(request) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/mizan-app/, '') || '/';
    return NETWORK_FIRST.some((entry) => entry === path || entry === '.' + path);
}

function fetchFresh(request) {
    /* cache: 'reload' يتجاوز ذاكرة المتصفح وطلب الشبكة الحقيقي، وإلا بقي HTML قديم */
    return fetch(request, { cache: 'reload' });
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(CACHE)
            .then((cache) =>
                Promise.all(
                    SHELL.map((url) =>
                        fetchFresh(url)
                            .then((response) => (response.ok ? cache.put(url, response) : null))
                            .catch(() => null),
                    ),
                ),
            )
            .then(() => self.skipWaiting())
            .catch(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    if (request.mode === 'navigate' || isNetworkFirst(request)) {
        event.respondWith(
            fetchFresh(request)
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
                    return response;
                })
                .catch(() => caches.match(request).then((hit) => hit || caches.match('./index.html'))),
        );
        return;
    }

    event.respondWith(
        caches.match(request).then(
            (hit) =>
                hit ||
                fetch(request).then((response) => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
                    }
                    return response;
                }),
        ),
    );
});

