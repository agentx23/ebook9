// Service Worker for eBOOK PWA

const CACHE_NAME = 'ebook-cache-v3';
const urlsToCache = [
    '/science-ebook/',
    '/science-ebook/index.html',
    '/science-ebook/style.css',
    '/science-ebook/app.js',
    '/science-ebook/manifest.json',
    '/science-ebook/icons/icon-192.png',
    '/science-ebook/icons/icon-512.png',
    '/science-ebook/chapters/chapter1.html',
    '/science-ebook/chapters/chapter2.html',
    '/science-ebook/chapters/chapter3.html'
];

// Install event
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
        .then(cache => {
            console.log('Opened cache');
            return cache.addAll(urlsToCache);
        })
        .then(() => self.skipWaiting())
    );
});

// Activate event
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// Fetch event
self.addEventListener('fetch', event => {
    // Skip cross-origin requests
    if (!event.request.url.startsWith(self.location.origin)) {
        return;
    }

    // Skip non-GET requests
    if (event.request.method !== 'GET') {
        return;
    }

    event.respondWith(
        caches.match(event.request)
        .then(response => {
            // Return cached response if found
            if (response) {
                return response;
            }

            // Otherwise fetch from network
            return fetch(event.request)
                .then(response => {
                    // Don't cache if not a valid response
                    if (!response || response.status !== 200 || response.type !== 'basic') {
                        return response;
                    }

                    // Clone the response
                    const responseToCache = response.clone();

                    // Cache the fetched response
                    caches.open(CACHE_NAME)
                        .then(cache => {
                            cache.put(event.request, responseToCache);
                        });

                    return response;
                })
                .catch(() => {
                    // If network fails and no cache, return offline page
                    if (event.request.headers.get('accept').includes('text/html')) {
                        return caches.match('/science-ebook/');
                    }

                    // For other file types, return appropriate fallback
                    if (event.request.url.includes('.css')) {
                        return new Response('body { color: #333; }', {
                            headers: { 'Content-Type': 'text/css' }
                        });
                    }

                    if (event.request.url.includes('.js')) {
                        return new Response('console.log("Offline");', {
                            headers: { 'Content-Type': 'application/javascript' }
                        });
                    }

                    return new Response('Offline', {
                        headers: { 'Content-Type': 'text/plain' }
                    });
                });
        })
    );
});

// Background sync for reading progress
self.addEventListener('sync', event => {
    if (event.tag === 'sync-reading-progress') {
        event.waitUntil(
            syncReadingProgress()
        );
    }
});

async function syncReadingProgress() {
    // This would sync reading progress with a server when online
    console.log('Syncing reading progress...');

    // Get all clients
    const clients = await self.clients.matchAll();

    // Send message to all clients
    clients.forEach(client => {
        client.postMessage({
            type: 'SYNC_COMPLETE',
            message: 'Reading progress synced'
        });
    });
}

// Listen for messages from the client
self.addEventListener('message', event => {
    if (event.data.type === 'CACHE_NEW_CONTENT') {
        caches.open(CACHE_NAME)
            .then(cache => {
                return cache.add(event.data.url);
            });
    }
});