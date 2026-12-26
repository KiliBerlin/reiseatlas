/* Reiseatlas: Offline-Modus.
   Seiten, Skripte und Daten kommen immer zuerst aus dem Netz, damit Updates sofort ankommen.
   Nur ohne Verbindung (oder nach 5 Sekunden ohne Antwort) wird die gespeicherte Fassung gezeigt.
   Schriften und Fotos kommen zuerst aus dem Speicher.
   Abschalten: Inhalt dieser Datei durch die Zeilen aus ANLEITUNG-FUER-CLAUDE.md ersetzen. */
const SEITEN = 'ra-seiten-1', BILDER = 'ra-bilder-1', REISE = 'ra-reise-1', MAX_BILDER = 150;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ra-') && ![SEITEN, BILDER, REISE].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

const ausSpeicher = async req => {
  const o = { ignoreSearch: true }, adressen = [req.url];
  if (/\/index\.html([?#]|$)/.test(req.url)) adressen.push(req.url.replace(/index\.html.*$/, ''));
  else if (/\/([?#]|$)/.test(req.url)) adressen.push(req.url.replace(/[?#].*$/, '') + 'index.html');
  for (const a of adressen) for (const n of [SEITEN, REISE, BILDER]) {
    const r = await (await caches.open(n)).match(a, o); if (r) return r;
  }
};

async function netzZuerst(req, warte) {
  const laden = fetch(req).then(async r => {
    if (r.ok && r.status === 200) {
      const kopie = r.clone();
      warte((async () => { const u = new URL(req.url); u.search = ''; u.hash = ''; await (await caches.open(SEITEN)).put(u.href, kopie); })().catch(() => {}));
    }
    return r;
  });
  laden.catch(() => {});
  try {
    return await Promise.race([laden, new Promise((_, nein) => setTimeout(() => nein(new Error('langsam')), 5000))]);
  } catch (f) {
    const alt = await ausSpeicher(req);
    if (alt) return alt;
    return laden;
  }
}

async function speicherZuerst(req, warte) {
  const alt = await ausSpeicher(req);
  if (alt) return alt;
  const r = await fetch(req);
  if (r.ok && r.status === 200) {
    const kopie = r.clone();
    warte((async () => {
      const c = await caches.open(BILDER); await c.put(req, kopie);
      const k = await c.keys(); for (let i = 0; i < k.length - MAX_BILDER; i++) await c.delete(k[i]);
    })().catch(() => {}));
  }
  return r;
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || e.request.headers.has('range')) return;
  const warte = p => e.waitUntil(p);
  e.respondWith(/\.(jpe?g|png|webp|avif|woff2?|svg)$/i.test(u.pathname) ? speicherZuerst(e.request, warte) : netzZuerst(e.request, warte));
});
