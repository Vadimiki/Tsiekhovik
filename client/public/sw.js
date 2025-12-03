const CACHE_NAME = 'cehovik-v5-2024-12-03';
const STATIC_CACHE = 'cehovik-static-v5-2024-12-03';
const DATA_CACHE = 'cehovik-data-v5-2024-12-03';
const IMAGE_CACHE = 'cehovik-images-v5-2024-12-03';
const OFFLINE_PAGE = '/offline.html';

const STATIC_ASSETS = [
  '/',
  '/logo.png',
  '/icon-192x192.png',
  '/icon-512x512.png',
  '/manifest.json',
  '/offline.html'
];

const CACHEABLE_API_ROUTES = [
  '/api/machinery',
  '/api/categories',
  '/api/news'
];

const ONLINE_ONLY_API_ROUTES = [
  '/api/chat',
  '/api/auth',
  '/api/cart',
  '/api/inquiries',
  '/api/reviews'
];

self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing v4 with offline catalog support...');
  event.waitUntil(
    Promise.all([
      caches.open(STATIC_CACHE).then(cache => {
        console.log('[Service Worker] Caching static assets');
        return Promise.all(
          STATIC_ASSETS.map(url => 
            fetch(url, { cache: 'reload' })
              .then(response => {
                if (response.ok) {
                  return cache.put(url, response);
                }
                console.warn('[Service Worker] Failed to cache:', url, response.status);
              })
              .catch(err => {
                console.warn('[Service Worker] Failed to fetch:', url, err.message);
              })
          )
        );
      }),
      caches.open(DATA_CACHE).then(cache => {
        console.log('[Service Worker] Pre-caching catalog data...');
        return Promise.all(
          CACHEABLE_API_ROUTES.map(url =>
            fetch(url)
              .then(response => {
                if (response.ok) {
                  console.log('[Service Worker] Cached:', url);
                  return cache.put(url, response);
                }
              })
              .catch(err => {
                console.warn('[Service Worker] Could not pre-cache:', url);
              })
          )
        );
      })
    ])
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating v5 with full offline machinery details...');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(name => 
            !name.includes('v5-2024-12-03')
          )
          .map(name => {
            console.log('[Service Worker] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    })
  );
  event.waitUntil(clients.claim());
  event.waitUntil(precacheAllMachineryDetails());
});

async function precacheAllMachineryDetails() {
  console.log('[Service Worker] Pre-caching all machinery details for offline...');
  try {
    const response = await fetch('/api/machinery');
    if (!response.ok) return;
    
    const machinery = await response.json();
    const cache = await caches.open(DATA_CACHE);
    
    await cache.put('/api/machinery', new Response(JSON.stringify(machinery), {
      headers: { 'Content-Type': 'application/json' }
    }));
    
    const detailPromises = machinery.map(async (machine) => {
      try {
        const detailUrl = `/api/machinery/${machine.id}`;
        const detailResponse = await fetch(detailUrl);
        if (detailResponse.ok) {
          await cache.put(detailUrl, detailResponse.clone());
          
          if (machine.images && machine.images.length > 0) {
            const imageCache = await caches.open(IMAGE_CACHE);
            for (const imageUrl of machine.images.slice(0, 3)) {
              try {
                const imgResponse = await fetch(imageUrl);
                if (imgResponse.ok) {
                  await imageCache.put(imageUrl, imgResponse.clone());
                }
              } catch (e) {}
            }
          }
        }
      } catch (e) {
        console.warn('[Service Worker] Failed to cache machinery:', machine.id);
      }
    });
    
    await Promise.all(detailPromises);
    console.log('[Service Worker] Cached', machinery.length, 'machinery details for offline');
  } catch (err) {
    console.warn('[Service Worker] Failed to pre-cache machinery details:', err);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== 'GET') {
    return;
  }

  if (url.origin !== location.origin) {
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    const isCacheable = CACHEABLE_API_ROUTES.some(route => 
      url.pathname === route || url.pathname.startsWith(route + '/')
    );
    
    const isOnlineOnly = ONLINE_ONLY_API_ROUTES.some(route => 
      url.pathname.startsWith(route)
    );

    if (isOnlineOnly) {
      event.respondWith(
        fetch(request)
          .catch(() => {
            return new Response(
              JSON.stringify({ 
                error: 'Эта функция требует подключения к интернету', 
                offline: true,
                requiresOnline: true 
              }),
              { 
                status: 503, 
                headers: { 'Content-Type': 'application/json' }
              }
            );
          })
      );
      return;
    }

    if (isCacheable) {
      event.respondWith(
        fetch(request)
          .then(response => {
            if (response.ok) {
              const clonedResponse = response.clone();
              caches.open(DATA_CACHE).then(cache => {
                cache.put(request, clonedResponse);
              });
            }
            return response;
          })
          .catch(() => {
            console.log('[Service Worker] Serving cached:', url.pathname);
            return caches.match(request)
              .then(cachedResponse => {
                if (cachedResponse) {
                  const headers = new Headers(cachedResponse.headers);
                  headers.set('X-Served-From', 'cache');
                  headers.set('X-Offline-Mode', 'true');
                  return new Response(cachedResponse.body, {
                    status: cachedResponse.status,
                    statusText: cachedResponse.statusText,
                    headers: headers
                  });
                }
                return new Response(
                  JSON.stringify({ error: 'Данные недоступны офлайн', offline: true }),
                  { 
                    status: 503, 
                    headers: { 'Content-Type': 'application/json' }
                  }
                );
              });
          })
      );
      return;
    }

    event.respondWith(
      fetch(request)
        .then(response => {
          const clonedResponse = response.clone();
          caches.open(DATA_CACHE).then(cache => {
            cache.put(request, clonedResponse);
          });
          return response;
        })
        .catch(() => {
          return caches.match(request)
            .then(cachedResponse => {
              if (cachedResponse) {
                return cachedResponse;
              }
              return new Response(
                JSON.stringify({ error: 'Нет подключения к интернету', offline: true }),
                { 
                  status: 503, 
                  headers: { 'Content-Type': 'application/json' }
                }
              );
            });
        })
    );
    return;
  }

  if (url.pathname.startsWith('/uploads/') || 
      url.pathname.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)) {
    event.respondWith(
      caches.match(request)
        .then(cachedResponse => {
          if (cachedResponse) {
            fetch(request)
              .then(response => {
                if (response.ok) {
                  caches.open(IMAGE_CACHE).then(cache => {
                    cache.put(request, response);
                  });
                }
              })
              .catch(() => {});
            return cachedResponse;
          }
          
          return fetch(request)
            .then(response => {
              if (response.ok) {
                const clonedResponse = response.clone();
                caches.open(IMAGE_CACHE).then(cache => {
                  cache.put(request, clonedResponse);
                });
              }
              return response;
            })
            .catch(() => {
              return new Response('', { status: 404 });
            });
        })
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then(response => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }

        const responseToCache = response.clone();
        caches.open(STATIC_CACHE).then(cache => {
          cache.put(request, responseToCache);
        });

        return response;
      })
      .catch(() => {
        return caches.match(request)
          .then(cachedResponse => {
            if (cachedResponse) {
              return cachedResponse;
            }
            if (request.destination === 'document') {
              return caches.match('/');
            }
          });
      })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'CACHE_URLS') {
    const urls = event.data.urls || [];
    event.waitUntil(
      caches.open(DATA_CACHE).then(cache => {
        return Promise.all(
          urls.map(url => 
            fetch(url)
              .then(response => {
                if (response.ok) {
                  return cache.put(url, response);
                }
              })
              .catch(() => {})
          )
        );
      })
    );
  }

  if (event.data && event.data.type === 'GET_CACHE_STATUS') {
    Promise.all([
      caches.open(DATA_CACHE).then(cache => cache.keys()),
      caches.open(IMAGE_CACHE).then(cache => cache.keys())
    ]).then(([dataKeys, imageKeys]) => {
      const machineryDetailsCached = dataKeys.filter(k => 
        k.url.includes('/api/machinery/') && !k.url.endsWith('/api/machinery')
      ).length;
      
      event.ports[0].postMessage({
        dataCount: dataKeys.length,
        imageCount: imageKeys.length,
        machineryDetailsCached: machineryDetailsCached,
        cached: {
          machinery: dataKeys.some(k => k.url.includes('/api/machinery')),
          categories: dataKeys.some(k => k.url.includes('/api/categories')),
          news: dataKeys.some(k => k.url.includes('/api/news'))
        }
      });
    });
  }
  
  if (event.data && event.data.type === 'PRECACHE_MACHINERY_DETAILS') {
    event.waitUntil(
      precacheAllMachineryDetails().then(() => {
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({ success: true });
        }
      })
    );
  }
});

self.addEventListener('push', (event) => {
  console.log('[Service Worker] Push received');
  
  let data = {};
  try {
    data = event.data.json();
  } catch (e) {
    console.error('[Service Worker] Failed to parse push data:', e);
    data = {
      title: 'ЦЕХОВИК',
      body: event.data ? event.data.text() : 'У вас новое уведомление'
    };
  }
  
  const options = {
    body: data.body,
    icon: data.icon || '/icon-192x192.png',
    badge: data.badge || '/logo.png',
    data: {
      url: data.url || '/'
    },
    tag: 'cehovik-notification-' + Date.now(),
    requireInteraction: false,
    vibrate: [200, 100, 200],
    actions: data.actions || []
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'ЦЕХОВИК', options)
  );
});

self.addEventListener('notificationclick', (event) => {
  console.log('[Service Worker] Notification clicked');
  event.notification.close();
  
  const urlToOpen = event.notification.data?.url || '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (let client of windowClients) {
          if (client.url === urlToOpen && 'focus' in client) {
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

self.addEventListener('sync', (event) => {
  console.log('[Service Worker] Background sync:', event.tag);
  if (event.tag === 'sync-catalog') {
    event.waitUntil(syncCatalog());
  }
});

async function syncCatalog() {
  console.log('[Service Worker] Syncing catalog data...');
  const cache = await caches.open(DATA_CACHE);
  
  for (const route of CACHEABLE_API_ROUTES) {
    try {
      const response = await fetch(route);
      if (response.ok) {
        await cache.put(route, response);
        console.log('[Service Worker] Synced:', route);
      }
    } catch (err) {
      console.warn('[Service Worker] Sync failed for:', route);
    }
  }
}
