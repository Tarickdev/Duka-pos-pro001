const CACHE_NAME = 'duka-pos-shell-v2'
const APP_SHELL = ['/', '/manifest.webmanifest', '/icon.svg', '/asset-manifest.json']

async function cacheAppShell() {
  const cache = await caches.open(CACHE_NAME)
  await cache.addAll(APP_SHELL)
  const response = await fetch('/asset-manifest.json', { cache: 'no-cache' })
  if (!response.ok) throw new Error('Unable to read the production asset manifest for offline caching.')
  const manifest = await response.json()
  const assets = Object.values(manifest).flatMap((entry) => [entry.file, ...(entry.css ?? []), ...(entry.assets ?? [])])
    .filter((file) => typeof file === 'string' && file.length > 0)
    .map((file) => file.startsWith('/') ? file : `/${file}`)
  await cache.addAll([...new Set(assets)])
  await self.skipWaiting()
}

self.addEventListener('install', (event) => {
  event.waitUntil(cacheAppShell())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(async (response) => {
      if (response.ok) await (await caches.open(CACHE_NAME)).put('/', response.clone())
      return response
    }).catch(async () => (await caches.match(request)) || (await caches.match('/'))))
    return
  }
  event.respondWith(caches.match(request).then(async (cached) => {
    if (cached) return cached
    const response = await fetch(request)
    if (response.ok && response.type === 'basic') await (await caches.open(CACHE_NAME)).put(request, response.clone())
    return response
  }))
})
