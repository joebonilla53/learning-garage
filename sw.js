// Offline cache so the app opens without internet after the first visit.
// Bump VERSION whenever app files change so tablets pick up the new copy.
const VERSION = 'garage-v28';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon.svg', './css/app.css', './tablet.css', './native-bridge.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './shared/config.js', './shared/cloud.js', './shared/feedback.js', './shared/gate.js', './shared/voice.js', './voice/list.js', './shared/metrics.js', './shared/editions.js', './shared/editions.css', './shared/skills.js',
  './js/cars.js', './js/model.js', './js/trophies.js', './js/audio.js', './js/games.js', './js/jobart.js', './js/jobs.js', './css/jobs.css', './js/fun.js', './js/washart.js', './js/stories.js', './js/report.js', './js/racer.js', './js/race3d.js', './js/cruise.js', './js/cruise3d.js', './js/car3d.js', './vendor/three/three.module.min.js', './vendor/three/GLTFLoader.js', './vendor/three/BufferGeometryUtils.js', './vendor/three/meshopt_decoder.module.js', './vendor/three/RoomEnvironment.js', './css/racer.css', './css/home.css', './js/app.js'];
self.addEventListener('install', e => {
  // Cache what we can; one missing file must not stop the app from installing.
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== 'garage-voice').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first, cache as fallback: online tablets get updates, offline ones still work. Only same-origin GETs.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Voice clips never change under the same name, so a clip heard once plays from the tablet, in a cache that outlives updates.
  if (/\/voice\/[^/]+\.mp3$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(caches.open('garage-voice').then(c => c.match(e.request.url).then(hit => hit || fetch(e.request.url).then(r => { if (r.status === 200) c.put(e.request.url, r.clone()); return r; }))));
    return;
  }
  e.respondWith(
    fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
