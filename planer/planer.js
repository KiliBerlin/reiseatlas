/* Reiseatlas-Planer: Startfenster und Fragebogen, der eine Route vorschlägt.
   Rechnet nur im Browser mit den Daten der Seite (window.RA aus index.html) und den Klimawerten aus zusatz/daten.json. */
(() => {
'use strict';
if (window.__raPlaner) return; window.__raPlaner = true;
const RA = window.RA; if (!RA) return;
const BASIS = new URL('./', document.currentScript.src).href, { PL, PI, C, IMG, PT } = RA;
const LS = 'reiseatlas-planer', esc = t => String(t ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mische = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const und = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1];
const nN = n => n + (n === 1 ? ' Nacht' : ' Nächte');

/* ---------- Antworten ---------- */
const LEER = () => ({ m: null, n: 14, wer: null, p: 2, l: [], d: [], weit: null, st: null, geld: null, tempo: null });
let A = LEER(), schritt = 0, dlg = null, kl = null, vor = [], aktiv = 0, weg = new Set(), dreh = {};
const merk = o => { try { const x = JSON.parse(localStorage.getItem(LS) || '{}'); localStorage.setItem(LS, JSON.stringify({ ...x, ...o })); } catch (e) { /* Speicher gesperrt */ } };

/* ---------- Klima ---------- */
let kLade = null;
const klima = () => kLade || (kLade = fetch(new URL('../zusatz/daten.json', BASIS)).then(r => r.json()).then(Z => {
  kl = {}; for (const c in Z.orte) Z.orte[c].split(' ').forEach(o => { const [id, k] = o.split(':'), L = [].concat(Z.land[c] && Z.land[c].kl || []); if (L.length) kl[id] = L[+k || 0] || L[0]; });
}).catch(() => { kl = {}; }));
/* 0 bis 1: wie angenehm ist der Ort im Monat, je nach Art des Orts */
function wetter(p, m) {
  const k = kl && kl[p.id]; if (!k) return .6;
  const t = k.t[m], r = k.r[m], [a, b] = { B: [25, 30], M: [9, 22], N: [12, 27], O: [13, 26], S: [13, 26] }[art(p)[0]] || [13, 26];
  const d = t < a ? a - t : t > b ? (t - b) * 1.3 : 0;
  return Math.max(0, Math.min(1, 1 - d / 13 - Math.max(0, r - 90) / 330));
}
const art = p => PT[p.id] || 'O';

/* ---------- Bewertung ---------- */
/* Länder, von denen das Auswärtige Amt ganz oder für nicht notwendige Reisen abrät oder zu besonderer Vorsicht rät: nie vorschlagen, auf der Karte bleiben sie wählbar. Bei der wöchentlichen Prüfung mitpflegen. */
const NICHT = new Set(['il', 'jo', 'ae', 'qa', 'pk', 'bd', 'pg']);
/* Einzelne Orte in Gebieten, die man laut Auswärtigem Amt meiden soll (Laos: Bokeo, Grenze zu Kambodscha) */
const NICHT_ORT = new Set(['hxai', 'dd']);
const ZIELE = PL.filter(p => !p.cu && !NICHT_ORT.has(p.id) && !NICHT.has(p.c) && !RA.OFFC.has(p.c) && p.nn > 0 && !(C[p.c].warn && C[p.c].warn[0] === 'voll'));
const ALLE = (L => [new Set(L.map(p => p.c)).size, L.length])(PL.filter(p => !p.cu && !RA.OFFC.has(p.c)));
const LAND = {}; ZIELE.forEach(p => (LAND[p.c] = LAND[p.c] || []).push(p));
const start = () => RA.home() || { n: 'Deutschland', lat: 50.1, lon: 8.6 };
const mitte = {}; for (const c in LAND) { const L = LAND[c]; mitte[c] = { lat: L[0].lat, lon: L[0].lon }; }
const entf = c => Math.min(...LAND[c].map(p => RA.km(start(), p)));
const WEIT = { nah: ['Kurz anreisen', 'Bis etwa 4 Stunden Flug, vieles geht auch mit dem Zug', 0, 2900, 'jtr'], mittel: ['Mittlere Strecke', 'Etwa 4 bis 9 Stunden Flug', 2300, 7200, 'dxb'], fern: ['Hauptsache weit weg', 'Ab etwa 9 Stunden Flug', 6000, 25000, 'zqn'], egal: ['Egal', 'Die Reise zählt, nicht die Strecke', 0, 25000, 'nrt'] };
function maxKm() { return A.n <= 4 ? 1900 : A.n <= 6 ? 3600 : A.n <= 9 ? 7500 : 25000; }
function geschmack(p) {
  const a = art(p); let s = .45;
  if (A.l.length) { const h = A.l.includes(a[0]) ? 1 : 0, n = [...a.slice(1)].filter(x => A.l.includes(x)).length / Math.max(1, a.length - 1); s = Math.max(h, .2 + n * .55); }
  A.d.forEach(([g, v]) => { const x = PI[g], y = PI[v]; if (!x || !y) return; if (art(x)[0] === a[0]) s += .06; if (art(y)[0] === a[0]) s -= .04; if (RA.rgOf(x.c) === RA.rgOf(p.c)) s += .07; if (RA.rgOf(y.c) === RA.rgOf(p.c)) s -= .05; if (x.c === p.c) s += .1; if (x.id === p.id) s += .25; });
  return s;
}
const rang = {}; for (const c in LAND) LAND[c].forEach((p, i) => { rang[p.id] = i / Math.max(6, LAND[c].length); });
const punkte = (p, m) => geschmack(p) * .75 + wetter(p, m) * .75 - (rang[p.id] || 0) * .3 - (weg.has(p.id) ? 9 : 0);
const monate = c => A.m === null || A.m < 0 ? [...Array(12).keys()] : [A.m];
function besterMonat(c) { const L = LAND[c].slice(0, 12); let b = 0, w = -1; monate(c).forEach(m => { const v = L.reduce((s, p) => s + wetter(p, m), 0) / L.length; if (v > w + .001) { w = v; b = m; } }); return [b, w]; }
/* Welche Länder passen noch? Nur nach dem, was schon beantwortet ist */
function imRennen(bis) {
  const w = bis > 5 && A.weit ? WEIT[A.weit] : null;
  return Object.keys(LAND).filter(c => {
    const d = entf(c);
    if (bis > 1) { if (d > maxKm()) return false; if (A.m !== null && A.m >= 0 && kl && LAND[c].length && Math.max(...LAND[c].slice(0, 12).map(p => wetter(p, A.m))) < .5) return false; }
    if (bis > 3 && A.l.length && !A.l.every(x => LAND[c].some(p => art(p)[0] === x || (A.l.length > 1 && art(p).includes(x))))) return false;
    if (w && (d < w[2] || d > w[3])) return false;
    if (bis > 6 && A.st !== null && A.geld) { const tag = C[c].bud[A.st] * (A.p > 1 ? .85 : 1) * A.n + flug(d); if (tag > A.geld * 1.1) return false; }
    return true;
  });
}
const flug = d => d < 500 ? 80 : d < 2900 ? 160 : d < 5000 ? 380 : d < 9500 ? 780 : d < 15000 ? 1000 : 1500;

/* ---------- Route bauen ---------- */
const TEMPO = { ruhig: ['Entspannt', 'Wenige Orte, dafür länger bleiben', 1.55, 3, 'mle'], mittel: ['Ausgewogen', 'Ein guter Mix aus Sehen und Ausruhen', 1.1, 2, 'hoi'], viel: ['Viel sehen', 'Alle paar Tage weiterziehen', .8, 1, 'cuz'] };
const wegC = {};
function wegZu(a, b) { /* günstigste Mischung aus Zeit und Geld */
  const k = a < b ? a + b : b + a; if (k in wegC) return wegC[k]; let r = null; const eu = RA.EUC.has(PI[a].c) && RA.EUC.has(PI[b].c);
  try { const g = RA.legFor(a, b); g.o.forEach((o, i) => { const h = o[1] + (o[0] === 'flug' ? 2.8 : 0), w = h * 9 + (o[2] + o[3]) / 2 * .55 + (o[0] === 'flug' && eu && RA.km(PI[a], PI[b]) < 750 ? 70 : 0); if (isFinite(w) && (!r || w < r.w)) r = { w, h, i, k: g.k, o }; }); } catch (e) { /* keine Verbindung */ }
  return wegC[k] = r;
}
const familie = () => A.wer === 'familie';
function baue(c, m) {
  const N = A.n, [, , f, mind] = TEMPO[A.tempo || 'mittel'], lim = (N <= 4 ? 3 : N <= 7 ? 5 : N <= 14 ? 8.5 : 13) * (familie() ? .75 : 1);
  const nacht = p => Math.max(Math.min(mind, N), Math.round(p.nn * f));
  const wert = p => punkte(p, m), hub = p => p.n === p.f || p.s === p.f || p.q === p.f;
  let P = LAND[c].slice(), W = new Map(P.map(p => [p, wert(p)])); if (!P.length) return null;
  const erst = P.reduce((b, p) => (W.get(p) + (hub(p) ? .3 : 0)) > (W.get(b) + (hub(b) ? .3 : 0)) ? p : b), L = [erst]; let sum = nacht(erst); const max = Math.min(12, Math.ceil(N / 1.5));
  const dazu = () => { let b = null, bw = -1e9;
    P.forEach(p => { if (L.includes(p)) return; let w = null; L.forEach(q => { const x = wegZu(p.id, q.id); if (x && x.h <= lim && (!w || x.w < w.w)) w = x; }); if (!w) return;
      const neu = A.l.some(x => art(p)[0] === x && !L.some(q => art(q)[0] === x)) ? .35 : 0, s = W.get(p) + neu - w.w / 210; if (s > bw) { bw = s; b = p; } });
    return b && bw > -.35 ? b : null; };
  while (sum < N && L.length < max) { const p = dazu(); if (!p) break; if (sum + Math.min(nacht(p), 2) > N && sum >= N - 1) break; L.push(p); sum += nacht(p); }
  /* Land zu klein für die Reisedauer: Nachbarn auf dem Landweg dazunehmen */
  if (sum * 1.5 < N) {
    const nah = Object.keys(LAND).filter(x => x !== c && !rueck.has(x) && RA.km(mitte[x], mitte[c]) < 1500 && imR.has(x)).sort((x, y) => RA.km(mitte[x], mitte[c]) - RA.km(mitte[y], mitte[c])).slice(0, 5);
    nah.forEach(x => LAND[x].slice(0, 10).forEach(p => { P.push(p); W.set(p, wert(p) - .3); }));
    while (sum < N && L.length < max) { const p = dazu(); if (!p) break; L.push(p); sum += nacht(p); }
  }
  if (sum * 2.4 < N && N > 5) return null;
  /* Reihenfolge: kürzester Gesamtweg, Start möglichst an einem Flughafen */
  const zumFl = p => { const a = RA.apPL(p); if (!a || a === p) return 0; const x = wegZu(p.id, a.id); return x ? Math.min(x.w, 160) : 70; }, F = L.map(zumFl), n = L.length, D = L.map(a => L.map(b => a === b ? 0 : (x => x ? x.w + Math.max(0, x.h - lim) * 25 : 900)(wegZu(a.id, b.id)))), V = 1 << n, dp = new Float64Array(V * n).fill(Infinity), vo = new Int8Array(V * n).fill(-1);
  for (let i = 0; i < n; i++) dp[(1 << i) * n + i] = F[i];
  for (let q = 1; q < V; q++) for (let i = 0; i < n; i++) { const w = dp[q * n + i]; if (w === Infinity) continue; for (let k = 0; k < n; k++) { if (q >> k & 1) continue; const z = (q | 1 << k) * n + k, x = w + D[i][k]; if (x < dp[z]) { dp[z] = x; vo[z] = i; } } }
  const best = []; { let q = V - 1, e = 0; for (let i = 1; i < n; i++) if (dp[q * n + i] + F[i] < dp[q * n + e] + F[e]) e = i; while (e >= 0) { best.push(e); const x = vo[q * n + e]; q ^= 1 << e; e = x; } best.reverse(); }
  const st = best.map(i => ({ id: L[i].id, n: nacht(L[i]) }));
  let s = st.reduce((a, x) => a + x.n, 0);
  const nachWert = st.slice().sort((a, b) => W.get(PI[b.id]) - W.get(PI[a.id]));
  for (let i = 0; s > N && i < 400; i++) { const x = nachWert[nachWert.length - 1 - i % st.length]; if (x.n > 1) { x.n--; s--; } else if (i > 200) break; }
  if (s > N) return null;
  for (let i = 0; s < N && i < 400; i++) { const x = nachWert[i % st.length]; if (x.n < Math.max(4, PI[x.id].nn * 2.5) || i > 60) { x.n++; s++; } }
  return fertig(c, m, st);
}
let imR = new Set();
function fertig(c, m, st) {
  const v = { c, m, st }, opt = {}; let h = 0, hMax = 0;
  for (let i = 0; i < st.length - 1; i++) { const w = wegZu(st[i].id, st[i + 1].id); if (!w) return null; opt[w.k] = w.i; h += w.h; hMax = Math.max(hMax, w.h); }
  v.opt = opt; v.h = h; v.hMax = hMax; v.wt = st.reduce((s, x) => s + wetter(PI[x.id], m) * x.n, 0) / A.n;
  const d = RA.km(start(), PI[st[0].id]); v.d = d;
  const K = RA.kosten({ stops: st, opt, pers: A.p, style: A.st === null ? 1 : A.st }); v.eur = Math.round(K / A.p / 10) * 10;
  const g = st.reduce((s, x) => s + geschmack(PI[x.id]) * x.n, 0) / A.n, deckt = A.l.length ? A.l.filter(x => st.some(y => art(PI[y.id])[0] === x)).length / A.l.length : 1;
  v.p = g * .9 + v.wt * 1.05 + deckt * .5 - h / (A.n * 24) * 1.6 - (C[c].warn ? .14 : 0) - (A.n < 10 ? d / 42000 : 0) - (C[c].visa === 'frei' ? 0 : .04) - (rueck.has(c) ? 9 : 0);
  if (A.geld) v.p -= Math.max(0, v.eur / A.geld - .92) * 2.6;
  if (st.length === 1 && A.n > 5) v.p -= .25;
  return v;
}
const rueck = new Set();
const gleichV = (a, b) => a.c === b.c || b.st.filter(s => a.st.some(x => x.id === s.id)).length * 2.5 > Math.min(a.st.length, b.st.length);
function vorschlaege() {
  for (const k in wegC) delete wegC[k];
  let L = imRennen(9); imR = new Set(L); if (L.length < 6) { L = imRennen(5); imR = new Set(L); }
  const R = L.map(c => { const [m, w] = besterMonat(c), P = LAND[c].map(p => punkte(p, m)).sort((a, b) => b - a).slice(0, 5); return [c, m, P.reduce((a, b) => a + b, 0) / P.length + w * .4 + Math.min(.25, LAND[c].length / 60) - (rueck.has(c) ? 9 : 0)]; }).sort((a, b) => b[2] - a[2]).slice(0, 36);
  const V = R.map(([c, m]) => baue(c, m)).filter(Boolean).sort((a, b) => b.p - a.p), o = [];
  V.forEach(v => { if (o.length < 3 && !o.some(x => gleichV(x, v)) && (o.length < 2 || o.some(x => RA.rgOf(x.c) !== RA.rgOf(v.c)) || RA.rgOf(v.c) !== RA.rgOf(o[0].c))) o.push(v); });
  V.forEach(v => { if (o.length < 3 && !o.some(x => gleichV(x, v))) o.push(v); });
  return o;
}

/* ---------- Punktkarte der Welt ---------- */
let kv = null, kAlt = {}, kZeit = 0;
function karte(L, v) {
  const cv = dlg.querySelector('.pl-welt'); if (!cv) return; const b = cv.clientWidth, h = cv.clientHeight, q = Math.min(2, devicePixelRatio || 1); if (!b) return;
  cv.width = b * q; cv.height = h * q; const x = cv.getContext('2d'); x.scale(q, q); const cs = getComputedStyle(cv), an = cs.color, li = cs.borderTopColor, ko = cs.outlineColor;
  const s = Math.min(b / 360, h / 128), ox = (b - 360 * s) / 2, oy = (h - 128 * s) / 2, X = p => ox + (p.lon + 180) * s, Y = p => oy + (74 - p.lat) * s * 1, S = new Set(L), t0 = performance.now(), my = ++kZeit, r = Math.max(1.3, Math.min(2.3, s * .95));
  const zu = ruhig || !dlg.open ? 1 : 0;
  (function mal(t) {
    if (my !== kZeit) return; const f = zu || Math.min(1, (t - t0) / 420); x.clearRect(0, 0, b, h);
    ZIELE.forEach(p => { const n = S.has(p.c) ? 1 : 0, a0 = kAlt[p.c] ?? 1, a = a0 + (n - a0) * f; x.globalAlpha = 1; x.fillStyle = li; x.beginPath(); x.arc(X(p), Y(p), r * .8, 0, 7); x.fill(); if (a > .02) { x.globalAlpha = a; x.fillStyle = an; x.beginPath(); x.arc(X(p), Y(p), r * (.7 + a * .4), 0, 7); x.fill(); } });
    x.globalAlpha = 1; const hm = start(); x.strokeStyle = ko; x.lineWidth = 1.6; x.beginPath(); x.arc(X(hm), Y(hm), 4, 0, 7); x.stroke();
    (v || []).forEach((w, i) => { const z = PI[w.st[0].id]; x.globalAlpha = i === aktiv ? 1 : .35; x.strokeStyle = x.fillStyle = ko; x.lineWidth = i === aktiv ? 2 : 1.2; const mx = (X(hm) + X(z)) / 2, my2 = Math.min(Y(hm), Y(z)) - 14 * s; x.setLineDash([3, 4]); x.beginPath(); x.moveTo(X(hm), Y(hm)); x.quadraticCurveTo(mx, my2, X(z), Y(z)); x.stroke(); x.setLineDash([]); x.beginPath(); x.arc(X(z), Y(z), i === aktiv ? 4.5 : 3.2, 0, 7); x.fill(); });
    x.globalAlpha = 1; if (f < 1) requestAnimationFrame(mal); else { kAlt = {}; for (const c in LAND) kAlt[c] = S.has(c) ? 1 : 0; }
  })(t0);
  kv = [L, v];
}

/* ---------- Fragen ---------- */
const bild = (id, ...ers) => { const i = [id, ...ers].find(x => IMG[x]); return i ? RA.imgSrc(i) : ''; };
const kachel = (k, w, t, s, src, an) => `<button type="button" class="pl-k${src ? ' b' : ''}" data-${k}="${w}" aria-pressed="${!!an}">${src ? `<img src="${src}" alt="" loading="eager" decoding="async">` : ''}<span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></button>`;
const chip = (k, w, t, an) => `<button type="button" class="pl-c" data-${k}="${w}" aria-pressed="${!!an}">${t}</button>`;
const LUST = { B: ['Strand und Meer', 'pp', 'kbv'], M: ['Berge und Wandern', 'zqn', 'ell'], N: ['Natur und Tiere', 'smb', 'nak'], O: ['Städte und Essen', 'tyo', 'lis'], S: ['Kultur und Geschichte', 'rep', 'kyo'] };
const DAUER = [[3, 'Langes Wochenende'], [7, '1 Woche'], [10, '10 Tage'], [14, '2 Wochen'], [21, '3 Wochen'], [30, '1 Monat']];
const WER = { allein: ['Allein', 1, 'sgn'], paar: ['Zu zweit', 2, 'jtr'], familie: ['Mit Kindern', 4, 'cph'], freunde: ['Mit Freunden', 4, 'rio'] };
const STIL = [['Einfach', 'Hostel, Streetfood, Bus', 'pai'], ['Mittelklasse', 'Nettes Hotel, Restaurants, auch mal ein Taxi', 'hoi'], ['Komfort', 'Schönes Hotel, Touren, bequem unterwegs', 'bob']];
const GELD = [[700, 'bis 700 €'], [1500, 'bis 1.500 €'], [3000, 'bis 3.000 €'], [5000, 'bis 5.000 €'], [0, 'Egal']];
let duell = [];
function neueDuelle() {
  const L = imRennen(4), m = A.m !== null && A.m >= 0 ? A.m : null, P = mische(ZIELE.filter(p => IMG[p.id] && L.includes(p.c) && rang[p.id] < .45 && (!A.l.length || [...art(p)].some(x => A.l.includes(x))) && (m === null || wetter(p, m) > .55)));
  duell = []; const u = new Set(), uc = new Set();
  for (const a of P) { if (duell.length === 4) break; if (u.has(a.id) || uc.has(a.c)) continue; const b = P.find(x => !u.has(x.id) && x !== a && !uc.has(x.c) && RA.rgOf(x.c) !== RA.rgOf(a.c) && (art(x)[0] !== art(a)[0] || A.l.length === 1)) || P.find(x => !u.has(x.id) && !uc.has(x.c) && x.c !== a.c); if (!b) continue; [a, b].forEach(x => { u.add(x.id); uc.add(x.c); }); duell.push([a.id, b.id]); }
}
function reaktion() { /* kurzer Satz zur letzten Antwort, aus echten Daten */
  if (schritt === 2 && A.m !== null && A.m >= 0 && kl) { const L = imRennen(2).map(c => [c, besterMonat(c)[1], LAND[c].length]).filter(x => x[2] > 3).sort((a, b) => b[1] - a[1]).slice(0, 14); return `Im ${MON[A.m]} ist das Wetter zum Beispiel in ${und(mische(L).slice(0, 3).map(x => C[x[0]].n))} gut.`; }
  if (schritt === 2) return A.m === -1 ? 'Praktisch: Dann suche ich für jedes Land den besten Monat aus.' : '';
  if (schritt === 3) return { allein: 'Dann achte ich auf Routen, die sich ohne Auto gut verbinden lassen.', paar: 'Schön, zu zweit teilt ihr euch die Zimmer. Das spart.', familie: 'Dann plane ich kürzere Wege und weniger Ortswechsel.', freunde: 'Dann rechne ich mit mehreren Zimmern.' }[A.wer] || '';
  if (schritt === 4) return A.l.length ? `${und(A.l.map(x => TYP[x]))}, notiert. Jetzt noch dein Bauchgefühl.` : 'Alles offen, gut. Dann entscheidet dein Bauchgefühl.';
  if (schritt === 5 && A.d.length) return `Gemerkt: ${und(A.d.slice(-2).map(x => PI[x[0]].s))} ${A.d.length > 1 ? 'gefallen' : 'gefällt'} dir.`;
  if (schritt === 6) return { nah: 'Gute Wahl: weniger Zeit im Flieger, mehr Zeit am Ziel.', mittel: 'Weit genug für etwas ganz anderes, ohne einen ganzen Tag im Flugzeug.', fern: 'Dann geht es richtig weit weg.', egal: 'Dann zählt nur, was dir gefällt.' }[A.weit] || '';
  if (schritt === 7 && A.st !== null) return 'Alles klar. Ich rechne Unterkunft, Essen, Wege vor Ort und Flug zusammen.';
  return '';
}
const FR = [
  null,
  () => { const j = new Date(Date.now() + 14 * 864e5).getMonth(); return ['Wann soll es losgehen, und wie lange?', `<fieldset><legend>Monat</legend><div class="pl-cs m">${[...Array(12).keys()].map(i => (j + i) % 12).map(m => chip('m', m, MON[m], A.m === m)).join('')}${chip('m', -1, 'Weiß ich noch nicht', A.m === -1)}</div></fieldset><fieldset><legend>Dauer</legend><div class="pl-cs">${DAUER.map(([n, t]) => chip('n', n, t, A.n === n)).join('')}</div><div class="pl-st"><button type="button" data-nn="-1" aria-label="Eine Nacht weniger">−</button><output>${nN(A.n)}</output><button type="button" data-nn="1" aria-label="Eine Nacht mehr">+</button></div></fieldset>`, true]; },
  () => ['Wer kommt mit?', `<div class="pl-g g4">${Object.entries(WER).map(([k, [t, , b]]) => kachel('wer', k, t, '', bild(b, 'bkk'), A.wer === k)).join('')}</div>${A.wer === 'familie' || A.wer === 'freunde' ? `<div class="pl-st"><button type="button" data-pp="-1" aria-label="Eine Person weniger">−</button><output>${A.p} Personen</output><button type="button" data-pp="1" aria-label="Eine Person mehr">+</button></div>` : ''}`, A.wer === 'familie' || A.wer === 'freunde'],
  () => ['Worauf hast du Lust?', `<p class="pl-h">Bis zu drei, oder keins, wenn du offen bist.</p><div class="pl-g g5">${Object.entries(LUST).map(([k, [t, ...b]]) => kachel('l', k, t, '', bild(...b), A.l.includes(k))).join('')}</div>`, true],
  () => { const i = A.d.length, d = duell[i]; return ['Wo wärst du jetzt lieber?', d ? `<p class="pl-h">Bild ${i + 1} von ${duell.length}. Einfach aus dem Bauch heraus.</p><div class="pl-g duell">${d.map((id, k) => kachel('d', k, esc(PI[id].n), esc(C[PI[id].c].n), RA.imgSrc(id))).join('')}</div><button type="button" class="pl-t" data-dw>Beides nichts für mich</button>` : '', false]; },
  () => ['Von wo startest du, und wie weit darf es sein?', `<label class="pl-sel">Abflughafen <select data-home>${RA.homeOpt()}</select></label><div class="pl-g g4">${Object.entries(WEIT).map(([k, [t, s, a, , b]]) => kachel('w', k, t, s, bild(b, 'tyo', 'bkk'), A.weit === k).replace('<button', a > maxKm() ? '<button disabled' : '<button')).join('')}</div>${maxKm() < 6000 ? `<p class="pl-h">Bei ${nN(A.n)} lohnen sich ganz weite Flüge kaum, die sind hier ausgeblendet.</p>` : ''}`, false],
  () => ['Wie möchtest du reisen?', `<div class="pl-g g3">${STIL.map(([t, s, b], i) => kachel('s', i, t, s, bild(b, 'hoi'), A.st === i)).join('')}</div><fieldset><legend>Budget pro Person, mit Flug</legend><div class="pl-cs">${GELD.map(([g, t]) => chip('g', g, t, A.geld === g)).join('')}</div></fieldset>`, true],
  () => ['Wie viel Tempo tut dir gut?', `<div class="pl-g g3">${Object.entries(TEMPO).map(([k, [t, s, , , b]]) => kachel('t', k, t, s, bild(b, 'hoi'), A.tempo === k)).join('')}</div>`, false]
];
const LETZTE = FR.length - 1;

/* ---------- Fenster ---------- */
function bau() {
  if (dlg) return; dlg = document.createElement('dialog'); dlg.className = 'rplan'; dlg.setAttribute('aria-labelledby', 'pl-t'); document.body.append(dlg);
  dlg.addEventListener('click', klick); dlg.addEventListener('change', e => { if (e.target.matches('[data-home]')) { RA.setHome(e.target.value); karte(imRennen(5)); } });
  dlg.addEventListener('close', () => { merk({ gesehen: 1 }); document.documentElement.classList.remove('pl-auf'); });
  let rt; addEventListener('resize', () => { if (dlg.open && kv) { clearTimeout(rt); rt = setTimeout(() => karte(...kv), 120); } });
}
const kopf = (mitZahl) => `<div class="pl-kopf"><button type="button" class="pl-i" data-zur aria-label="Zurück">←</button><div class="pl-bar" role="progressbar" aria-label="Fortschritt" aria-valuemin="0" aria-valuemax="${LETZTE}" aria-valuenow="${schritt}"><i style="width:${schritt / LETZTE * 100}%"></i></div><button type="button" class="pl-i" data-zu aria-label="Schließen">×</button></div><div class="pl-mitte"><canvas class="pl-welt" aria-hidden="true"></canvas>${mitZahl ? '<p class="pl-zahl" aria-live="polite"></p>' : ''}</div>`;
function zahl() { const L = imRennen(schritt); karte(L); const z = dlg.querySelector('.pl-zahl'); if (z) z.innerHTML = `<b>${L.length}</b> ${L.length === 1 ? 'Land passt' : 'Länder passen'}${schritt > 1 ? ' noch' : ''}`; }
function zeig(fokus = true) {
  if (schritt === 0) return willkommen(); if (schritt > LETZTE) return ergebnis();
  const [t, h, w] = FR[schritt](), r = reaktion(); dlg.className = 'rplan frage';
  dlg.innerHTML = kopf(true) + `<div class="pl-in">${r ? `<p class="pl-r">${esc(r)}</p>` : ''}<h2 id="pl-t" tabindex="-1">${t}</h2>${h}</div><div class="pl-fuss"><button type="button" class="pl-t" data-egal>Überspringen</button>${w ? `<button type="button" class="pl-b" data-weiter>${schritt === LETZTE ? 'Reise planen' : 'Weiter'}</button>` : ''}</div>`;
  zahl(); if (fokus) { dlg.scrollTop = 0; dlg.querySelector('h2').focus({ preventScroll: true }); }
}
function willkommen() {
  dlg.className = 'rplan start'; const F = ['hal', 'cpt', 'jtr', 'cuz', 'kyo', 'bnf'].filter(x => IMG[x]).slice(0, 4);
  dlg.innerHTML = `<button type="button" class="pl-i zu" data-zu aria-label="Schließen">×</button><div class="pl-foto" aria-hidden="true">${F.map(x => `<img src="${RA.imgSrc(x)}" alt="" decoding="async">`).join('')}</div><div class="pl-in"><h2 id="pl-t" tabindex="-1">Hast du deine Reise schon geplant?</h2><p>${ALLE[0]} Länder und ${RA.fmt(ALLE[1])} Orte warten. Wir finden zusammen heraus, was zu dir passt.</p><div class="pl-w"><button type="button" class="pl-b g" data-los><b>Nein, plan sie mit mir</b><small>7 kurze Fragen, dann bekommst du drei fertige Routen</small></button><button type="button" class="pl-b h" data-ja><b>Ja, ich weiß schon, wohin</b><small>Orte, Flüge und Unterkünfte eintragen</small></button></div><button type="button" class="pl-t" data-zu>Ich schaue mich erst mal um</button></div>`;
}
function schonGeplant() {
  dlg.className = 'rplan start'; dlg.innerHTML = `<button type="button" class="pl-i zu" data-zu aria-label="Schließen">×</button><div class="pl-in"><h2 id="pl-t" tabindex="-1">Schön! Womit fangen wir an?</h2><div class="pl-liste"><button type="button" data-geh="ort"><b>Meine Orte eintragen</b><small>Route, Karte und Kosten entstehen von selbst</small></button><button type="button" data-geh="bk"><b>Flug oder Unterkunft eintragen</b><small>Alles in einem Kalender, mit Checkliste</small></button><button type="button" data-geh="karte"><b>Land auf der Karte wählen</b><small>Einreise, Orte, Wetter und Notfallnummern</small></button><button type="button" data-geh="konto"><b>Ich habe hier schon eine Reise gespeichert</b><small>Anmelden und weitermachen</small></button></div><button type="button" class="pl-t" data-zur>Zurück</button></div>`;
  dlg.querySelector('h2').focus();
}

/* ---------- Ergebnis ---------- */
const TYP = { B: 'Meer', M: 'Berge', N: 'Natur', O: 'Stadt', S: 'Kultur' };
function typName() { const a = A.l[0] || (A.d[0] && art(PI[A.d[0][0]])[0]) || 'O', t = A.tempo || 'mittel'; return { B: { ruhig: 'Strandmensch mit Zeit', mittel: 'Küstenbummler', viel: 'Inselhüpfer' }, M: { ruhig: 'Hüttengenießer', mittel: 'Bergfreund', viel: 'Gipfelsammler' }, N: { ruhig: 'Naturgenießer', mittel: 'Naturentdecker', viel: 'Abenteurer' }, O: { ruhig: 'Flaneur', mittel: 'Stadtentdecker', viel: 'Städtesammler' }, S: { ruhig: 'Genießer mit Geschichtssinn', mittel: 'Kulturentdecker', viel: 'Spurensucher' } }[a][t]; }
function gruende(v) {
  const G = [], k = v.st.map(s => kl[s.id]).filter(Boolean), X = C[v.c];
  if (k.length) { const t = k.map(x => x.t[v.m]), a = Math.round(Math.min(...t)), b = Math.round(Math.max(...t)), r = k.reduce((s, x) => s + x.r[v.m], 0) / k.length; G.push(`${MON[v.m]}: im Mittel ${a === b ? a : a + ' bis ' + b} °C, ${r < 45 ? 'wenig Regen' : r < 110 ? 'ab und zu Regen' : 'öfter Regen'}`); }
  const T = [...new Set(v.st.map(s => art(PI[s.id])[0]))]; G.push('Mix aus ' + und(T.map(x => TYP[x])));
  if (v.st.length > 1) G.push(`${v.st.length} Orte, längste Etappe ${RA.dur(v.hMax)}`);
  const cs = [...new Set(v.st.map(s => PI[s.id].c))], vi = cs.filter(c => C[c].visa !== 'frei'); G.push(!vi.length ? cs.length === 1 && cs[0] === 'de' ? 'Kein Reisepass nötig' : 'Kein Visum nötig' : cs.length === 1 ? `Einreise: ${X.dtxt || X.vs}` : `Visum oder Anmeldung nötig für ${und(vi.map(c => C[c].n))}`);
  return G;
}
function routenkarte(v) {
  const Q = v.st.map(s => RA.P(PI[s.id].lat, PI[s.id].lon)), xs = Q.map(q => q[0]), ys = Q.map(q => q[1]); let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), g = Math.max(x1 - x0, (y1 - y0) * 1.5, 9) * .28; x0 -= g; x1 += g; y0 -= g; y1 += g;
  let w = x1 - x0, h = y1 - y0; if (w / h < 1.6) { const n = h * 1.6; x0 -= (n - w) / 2; w = n; } else { const n = w / 1.6; y0 -= (n - h) / 2; h = n; } const u = w / 320, cs = new Set(v.st.map(s => PI[s.id].c));
  const land = RA.lands().filter(l => { if (cs.has(l.dataset.c)) return true; try { const b = l.getBBox(); return b.x < x0 + w && b.x + b.width > x0 && b.y < y0 + h && b.y + b.height > y0; } catch (e) { return false; } }).map(l => `<path class="${cs.has(l.dataset.c) ? 'an' : ''}" d="${l.getAttribute('d')}"/>`).join('');
  return `<svg class="pl-rk" viewBox="${x0} ${y0} ${w} ${h}" role="img" aria-label="Karte der Route: ${esc(v.st.map(s => PI[s.id].n).join(', '))}"><g class="l" stroke-width="${u}">${land}</g><polyline points="${Q.map(q => q.join()).join(' ')}" fill="none" stroke="var(--coral)" stroke-width="${2.6 * u}" stroke-dasharray="${.1 * u} ${5.5 * u}" stroke-linecap="round"/>${Q.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="${9 * u}" fill="var(--blue)" stroke="var(--bg)" stroke-width="${2 * u}"/><text x="${q[0]}" y="${q[1] + 3.8 * u}" font-size="${11 * u}" text-anchor="middle" fill="var(--bg)" font-weight="800">${i + 1}</text>`).join('')}</svg>`;
}
const titel = v => { const L = [...new Set(v.st.map(s => PI[s.id].c))].map(c => C[c].n); return L.length > 3 ? `${L[0]}, ${L[1]} und ${L.length - 2} weitere` : und(L); };
function ergebnis(neu = true) {
  if (neu) { dlg.className = 'rplan laden'; dlg.innerHTML = kopf(false) + '<div class="pl-in"><h2 id="pl-t" tabindex="-1">Ich stelle deine Routen zusammen …</h2></div>'; karte(imRennen(9)); klima().then(() => setTimeout(() => { if (!dlg.open || schritt <= LETZTE) return; vor = vorschlaege(); aktiv = 0; ergebnis(false); }, ruhig ? 30 : 650)); return; }
  dlg.className = 'rplan erg'; if (!vor.length) { dlg.innerHTML = kopf(false) + `<div class="pl-in"><h2 id="pl-t" tabindex="-1">Dazu passt gerade kein Ziel</h2><p>Mit etwas mehr Zeit, einem anderen Monat oder mehr Budget klappt es. Ändere einfach eine Antwort.</p><div class="pl-w"><button type="button" class="pl-b" data-neu>Noch einmal von vorn</button></div></div>`; karte([]); return; }
  const v = vor[aktiv], knapp = A.geld && v.eur > A.geld, W = [...new Set(v.st.map(s => PI[s.id].c))].filter(c => C[c].warn), sty = A.st === null ? 1 : A.st;
  dlg.innerHTML = kopf(false) + `<div class="pl-in"><p class="pl-r">Du bist: ${esc(typName())}</p><h2 id="pl-t" tabindex="-1">Diese Reisen passen zu dir</h2>
<div class="pl-tabs" role="tablist">${vor.map((x, i) => `<button type="button" role="tab" aria-selected="${i === aktiv}" data-v="${i}">${IMG[x.st[0].id] ? `<img src="${RA.imgSrc((x.st.find(s => A.l.includes(art(PI[s.id])[0]) && IMG[s.id]) || x.st.find(s => IMG[s.id])).id)}" alt="">` : ''}<span><b>${esc(titel(x))}</b><small>ca. ${RA.eur(x.eur)} p. P.</small></span></button>`).join('')}</div>
<div class="pl-reise"><div>${routenkarte(v)}<ul class="pl-g2">${gruende(v).map(g => `<li>${esc(g)}</li>`).join('')}</ul>${W.map(c => `<p class="pl-warn">${W.length > 1 ? `<b>${esc(C[c].n)}:</b> ` : ''}${esc(C[c].warn[1])}</p>`).join('')}${knapp ? `<p class="pl-warn">Das liegt etwas über deinem Budget von ${RA.eur(A.geld)}. Tippe auf „Günstiger“.</p>` : ''}</div>
<ol class="pl-stopps">${v.st.map((s, i) => { const p = PI[s.id], w = v.st[i + 1] && wegZu(s.id, v.st[i + 1].id); return `<li><span class="f">${IMG[s.id] ? `<img src="${RA.imgSrc(s.id)}" alt="" title="${esc(RA.credit(s.id).replace(/&amp;/g, '&'))}">` : ''}<i>${i + 1}</i></span><div><b>${esc(p.n)}</b><small>${nN(s.n)} · ${esc(p.d)}</small></div><button type="button" class="pl-i" data-tausch="${i}" aria-label="${esc(p.n)} gegen einen anderen Ort tauschen" title="Anderer Ort">⇄</button>${w ? `<p>${RA.modus(w.o[0])}, ${RA.dur(w.o[1])}, ca. ${RA.eur((w.o[2] + w.o[3]) / 2)}</p>` : ''}</li>`; }).join('')}</ol></div>
<div class="pl-dreh" aria-label="Vorschlag anpassen">${sty > 0 ? '<button type="button" class="pl-c" data-x="billig">Günstiger</button>' : ''}${A.tempo !== 'ruhig' ? '<button type="button" class="pl-c" data-x="ruhig">Entspannter</button>' : ''}${A.tempo !== 'viel' ? '<button type="button" class="pl-c" data-x="viel">Mehr sehen</button>' : ''}${Object.keys(LUST).filter(k => A.l[0] !== k).slice(0, 3).map(k => `<button type="button" class="pl-c" data-x="${k}">Mehr ${TYP[k]}</button>`).join('')}<button type="button" class="pl-c" data-x="andere">Andere Länder</button></div></div>
<div class="pl-fuss"><p><b>ca. ${RA.eur(v.eur)}</b> pro Person<small>${nN(A.n)}, ${STIL[sty][0]}, ${v.st.every(s => PI[s.id].c === 'de') ? 'ohne Anreise' : 'mit Flug'}, geschätzt</small></p><button type="button" class="pl-b" data-nimm><span class="lang">Diese </span>Reise übernehmen</button></div>`;
  karte([...imR], vor);
}
function tausche(i) {
  const v = vor[aktiv], alt = v.st[i]; dreh[alt.id] = 1; const drin = new Set(v.st.map(s => s.id)), nb = [v.st[i - 1], v.st[i + 1]].filter(Boolean); let b = null, bw = -1e9;
  (LAND[PI[alt.id].c] || []).forEach(p => { if (drin.has(p.id) || dreh[p.id]) return; let w = 0; for (const s of nb) { const x = wegZu(p.id, s.id); if (!x) return; w += x.w; } const s = punkte(p, v.m) - w / 260; if (s > bw) { bw = s; b = p; } });
  if (!b) { for (const k in dreh) delete dreh[k]; window.toast && toast('Hier gibt es keinen weiteren passenden Ort'); return; }
  const n = fertig(v.c, v.m, v.st.map((s, k) => k === i ? { id: b.id, n: s.n } : s)); if (n) { vor[aktiv] = n; bleib(() => ergebnis(false)); }
}
const bleib = f => { const y = dlg.scrollTop; f(); dlg.scrollTop = y; };
function nimm() {
  const v = vor[aktiv], jetzt = new Date(); let d = new Date(jetzt.getFullYear(), v.m, 10); if (d - jetzt < 14 * 864e5) { const s = new Date(+jetzt + 21 * 864e5); d = s.getMonth() === v.m ? s : new Date(jetzt.getFullYear() + 1, v.m, 10); }
  RA.uebernehmen({ name: titel(v).slice(0, 40), stops: v.st.map(s => ({ ...s })), opt: v.opt, pers: A.p, style: A.st === null ? 1 : A.st, start: d, flug: v.d > 12500 ? 1500 : 0 });
  merk({ gesehen: 1, a: A }); dlg.close();
}
const los = () => { schritt = 1; klima().then(() => { if (dlg.open && schritt === 1) zahl(); }); zeig(); };
const vorwaerts = () => { schritt++; if (schritt === 4) { A.d = []; neueDuelle(); if (!duell.length) schritt++; } zeig(); };
let autoT;
const gleich = () => { bleib(() => zeig(false)); clearTimeout(autoT); const s = schritt; autoT = setTimeout(() => { if (dlg.open && schritt === s) vorwaerts(); }, ruhig ? 60 : 380); };
function klick(e) {
  if (e.target === dlg) return; const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, noch = () => bleib(() => zeig(false)), hat = k => k in d;
  if (hat('zu')) return dlg.close(); if (hat('los')) return los(); if (hat('ja')) return schonGeplant();
  if (hat('zur')) { clearTimeout(autoT); if (dlg.classList.contains('start')) { schritt = 0; return willkommen(); } if (schritt === 4 && A.d.length) { A.d.pop(); return zeig(); } schritt = Math.max(0, Math.min(schritt, LETZTE + 1) - 1); return zeig(); }
  if (hat('neu')) { A = LEER(); rueck.clear(); weg.clear(); return los(); }
  if (hat('weiter')) { if (schritt === 1 && A.m === null) A.m = -1; return vorwaerts(); }
  if (hat('egal')) { ({ 1: () => { A.m = -1; }, 2: () => { A.wer = null; A.p = 2; }, 3: () => { A.l = []; }, 4: () => { }, 5: () => { A.weit = 'egal'; }, 6: () => { A.st = 1; A.geld = 0; }, 7: () => { A.tempo = 'mittel'; } })[schritt](); return vorwaerts(); }
  if (hat('m')) { A.m = +d.m; return noch(); } if (hat('n')) { A.n = +d.n; return noch(); } if (hat('nn')) { A.n = Math.max(2, Math.min(60, A.n + +d.nn)); return noch(); }
  if (hat('wer')) { A.wer = d.wer; A.p = WER[d.wer][1]; return d.wer === 'allein' || d.wer === 'paar' ? gleich() : noch(); } if (hat('pp')) { A.p = Math.max(2, Math.min(12, A.p + +d.pp)); return noch(); }
  if (hat('l')) { A.l = A.l.includes(d.l) ? A.l.filter(x => x !== d.l) : [...A.l, d.l].slice(-3); return noch(); }
  if (hat('d')) { const p = duell[A.d.length]; if (!p || b.classList.contains('an')) return; b.classList.add('an'); const x = [p[+d.d], p[1 - d.d]]; clearTimeout(autoT); autoT = setTimeout(() => { A.d.push(x); if (A.d.length >= duell.length) vorwaerts(); else zeig(); }, ruhig ? 30 : 260); return; }
  if (hat('dw')) { duell.splice(A.d.length, 1); if (A.d.length >= duell.length) return vorwaerts(); return zeig(); }
  if (hat('w')) { A.weit = d.w; return gleich(); } if (hat('s')) { A.st = +d.s; return noch(); } if (hat('g')) { A.geld = +d.g; return noch(); } if (hat('t')) { A.tempo = d.t; return gleich(); }
  if (hat('v')) { aktiv = +d.v; for (const k in dreh) delete dreh[k]; return bleib(() => ergebnis(false)); }
  if (hat('tausch')) return tausche(+d.tausch); if (hat('nimm')) return nimm();
  if (hat('x')) { const x = d.x; if (x === 'andere') vor.forEach(v => v.st.forEach(s => rueck.add(PI[s.id].c))); else if (x === 'billig') { if (A.st) A.st--; else if (A.st === null) A.st = 0; } else if (x === 'ruhig' || x === 'viel') A.tempo = A.tempo === (x === 'ruhig' ? 'viel' : 'ruhig') ? 'mittel' : x; else A.l = [x, ...A.l.filter(y => y !== x)].slice(0, 3); return zeig(); }
  if (hat('geh')) { dlg.close(); ({ ort: RA.ort, bk: () => RA.reise('bk'), konto: RA.konto, karte: () => scrollTo({ top: 0, behavior: ruhig ? 'auto' : 'smooth' }) })[d.geh](); }
}
window.raPlaner = direkt => { bau(); if (dlg.open) return; try { const x = JSON.parse(localStorage.getItem(LS) || '{}'); if (x.a && Array.isArray(x.a.l)) A = { ...LEER(), ...x.a, d: [] }; } catch (e) { /* egal */ } if (direkt) rueck.clear(); schritt = direkt ? 1 : 0; vor = []; document.documentElement.classList.add('pl-auf'); klima(); if (direkt) { dlg.innerHTML = ''; dlg.showModal(); los(); } else { willkommen(); dlg.showModal(); dlg.querySelector('h2').focus(); } };
})();
