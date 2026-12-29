// Keeps the app's own files so that it opens without a network. tool/web.sh fills in the lines below.
const VERSION = "44687483d98a84e2";
const FIRST = ["./", "favicon.png", "flutter_bootstrap.js", "main.dart.js", "manifest.json", "stats.html", "assets/AssetManifest.bin", "assets/AssetManifest.bin.json", "assets/FontManifest.json", "assets/fonts/MaterialIcons-Regular.otf", "assets/fonts/Roboto-Bold.ttf", "assets/fonts/Roboto-Light.ttf", "assets/fonts/Roboto-Medium.ttf", "assets/fonts/Roboto-Regular.ttf", "icons/Icon-192.png"]; // what the first screen needs
const REST = ["assets/packages/pdfrx/assets/pdfium.wasm", "assets/packages/pdfrx/assets/pdfium_client.js", "assets/packages/pdfrx/assets/pdfium_worker.js", "worker.js", "assets/assets/DejaVuSans-Bold.ttf", "assets/assets/DejaVuSans-LICENSE.txt", "assets/assets/DejaVuSans.ttf", "assets/assets/PTMono-OFL.txt", "assets/assets/PTMono.ttf", "assets/assets/PTSerif-Bold.ttf", "assets/assets/PTSerif-OFL.txt", "assets/assets/PTSerif.ttf", "assets/assets/MarckScript-OFL.txt", "assets/assets/MarckScript.ttf", "assets/assets/NotoSans.ttf", "assets/NOTICES", "assets/assets/NotoSans-OFL.txt", "assets/assets/NotoSansCJK-OFL.txt", "assets/fonts/fallback/Roboto-Regular.ttf", "assets/packages/cupertino_icons/assets/CupertinoIcons.ttf", "assets/packages/material_ui/shaders/ink_sparkle.frag", "assets/shaders/ink_sparkle.frag", "assets/shaders/stretch_effect.frag", "icons/Icon-512.png", "icons/Icon-maskable-192.png", "icons/Icon-maskable-512.png", "icons/apple-touch-icon.png", "assets/assets/word/Liberation-LICENSE.txt", "assets/assets/word/LiberationMono-Bold.ttf", "assets/assets/word/LiberationMono-BoldItalic.ttf", "assets/assets/word/LiberationMono-Italic.ttf", "assets/assets/word/LiberationMono-Regular.ttf", "assets/assets/word/LiberationSans-Bold.ttf", "assets/assets/word/LiberationSans-BoldItalic.ttf", "assets/assets/word/LiberationSans-Italic.ttf", "assets/assets/word/LiberationSans-Regular.ttf", "assets/assets/word/LiberationSerif-Bold.ttf", "assets/assets/word/LiberationSerif-BoldItalic.ttf", "assets/assets/word/LiberationSerif-Italic.ttf", "assets/assets/word/LiberationSerif-Regular.ttf"]; // what documents need, in the order of need: fetched quietly once the first screen is there

// The host may keep other sites at the same address (github.io): their caches are not ours to clear.
const CACHE = 'inkly-' + VERSION;
const chromium = /Chrome\//.test(navigator.userAgent);

self.addEventListener('install', (e) => {
  if (VERSION === 'dev') return self.skipWaiting();
  const engine = 'canvaskit/' + (chromium ? 'chromium/' : '');
  const files = [...FIRST, engine + 'canvaskit.js', engine + 'canvaskit.wasm'];
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(files.map((f) => new Request(f, {cache: 'no-cache'})))));
});

// A new version takes over once the old one's pages are closed: never half of each.
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('inkly-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
));

// The page says when it is drawn (index.html). One file after another: what the user does goes first.
let fetching;
self.addEventListener('message', (e) => {
  if (e.data !== 'rest' || VERSION === 'dev') return;
  e.waitUntil(fetching ??= (async () => {
    try {
      const c = await caches.open(CACHE);
      for (const f of REST) if (!await c.match(f)) await c.add(new Request(f, {cache: 'no-cache'}));
    } catch (_) {} // the network went: the next start goes on from here
    fetching = null;
  })());
});

self.addEventListener('fetch', (e) => {
  const {request} = e;
  if (VERSION === 'dev' || request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const kept = await c.match(request.mode === 'navigate' ? './' : request, {ignoreSearch: true});
    if (kept) return kept;
    const got = await fetch(request);
    if (got.status === 200) c.put(request, got.clone()); // the rare scripts' fonts, once they were needed
    return got;
  }));
});
