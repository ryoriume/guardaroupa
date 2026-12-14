// Guarda-roupa: deixa o app abrir rápido e funcionar sem internet.
// Ao publicar uma versão nova, aumente o número abaixo.
const CACHE = "guarda-roupa-v4";
const SHELL = ["./", "./index.html", "./recorte.js", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png",
  "./ort/ort.wasm.min.js", "./ort/ort-wasm-simd-threaded.mjs"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
});

// O botão "Atualizar" do app pede para a versão nova assumir na hora.
self.addEventListener("message", (e) => { if (e.data === "skip") self.skipWaiting(); });

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // O modelo do recorte é grande e fica guardado à parte pelo próprio app.
  if (url.pathname.includes("/modelo/")) return;

  if (url.origin === self.location.origin) {
    // Motor do recorte (não muda entre versões): cache primeiro.
    if (url.pathname.includes("/ort/")) {
      e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res;
      })));
      return;
    }
    // Resto do app: internet primeiro (pega versões novas), cache quando offline.
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res;
      }).catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  if (/fonts\.(googleapis|gstatic)\.com/.test(url.hostname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res;
    })));
  }
});
