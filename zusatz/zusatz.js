/* Reiseatlas-Zusatz: Klima, Vor Ort, Notfall, Fristen, Packliste, Offline.
   Eigenständig: liest die Route aus dem Browserspeicher und hängt sich an die fertige Seite.
   Eingebunden mit einer Zeile vor </body>. Zeile weg = alles wieder wie vorher. */
(() => {
'use strict';
if (window.__raZusatz) return; window.__raZusatz = true;
const SKRIPT = document.currentScript, BASIS = new URL('./', SKRIPT.src).href, WURZEL = new URL('../', BASIS).href;
/* In der iOS-App liegen die Länderseiten nicht bei, dort führen Links zur Website. Offline ist die App ohnehin. */
const APP = !/^https?:$/.test(location.protocol), WEB = APP ? 'https://kiliberlin.github.io/reiseatlas/' : WURZEL;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = t => String(t ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const liste = x => x == null ? [] : [].concat(x);
const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MONL = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const FESTJAHR = 2027, RAMADAN = [['2027-02-08', '2027-03-09'], ['2028-01-28', '2028-02-26']];

/* ---------- Daten ---------- */
let Z = null, lade = null;
const daten = () => lade || (lade = fetch(BASIS + 'daten.json').then(r => { if (!r.ok) throw new Error('daten.json ' + r.status); return r.json(); })
  .then(j => { Z = j; return j; }).catch(e => { lade = null; throw e; }));
const FEHLER = '<div class="z-in"><p>Diese Angaben konnten nicht geladen werden. Prüf deine Verbindung und öffne den Reiter noch einmal.</p></div>';
const codeVon = (feld, wert) => Object.keys(Z.land).find(c => Z.land[c][feld] === wert);

/* ---------- Texte ---------- */
const BETRUG = {
  taschen: ['Taschendiebe', 'In Bus und Bahn, auf Märkten und im Gedränge Handy und Geldbörse nicht in Gesäß- oder Außentaschen tragen, den Rucksack nach vorne nehmen.'],
  hand: ['Handtaschenraub', 'Tasche auf der Seite tragen, die von der Straße abgewandt ist, und das Handy nicht am Straßenrand in der Hand halten. Im Ernstfall loslassen.'],
  ko: ['K.-o.-Mittel im Getränk', 'Getränke nie unbeaufsichtigt lassen und nichts Offenes von Fremden annehmen.'],
  karte: ['Kartenbetrug', 'Geld am besten an Automaten in Banken abheben, PIN verdecken, die Karte beim Bezahlen im Blick behalten und Abbuchungen prüfen.'],
  taxi: ['Unseriöse Taxis', 'Offizielle Taxis oder eine Fahrdienst-App nutzen. Ohne App den Preis vorher klären oder auf dem Taxameter bestehen.'],
  raub: ['Überfälle', 'Nachts nicht zu Fuß durch leere Straßen oder an leere Strände gehen, keinen Schmuck zeigen. Bei einem Überfall keinen Widerstand leisten.'],
  ent: ['Entführungen', 'Das Auswärtige Amt nennt Entführungsfälle. Lies vor der Reise, welche Gegenden betroffen sind.'],
  polizei: ['Falsche Polizisten', 'Ausweis zeigen lassen, Geldbörse und Pass nicht auf der Straße aus der Hand geben und anbieten, zur nächsten Wache mitzugehen.'],
  auto: ['Autoaufbrüche', 'Nichts sichtbar im Auto lassen, auch nicht kurz, und möglichst bewacht parken.'],
  liebe: ['Betrug über Internetbekanntschaften', 'Kein Geld an Menschen schicken, die du nur online kennst.'],
  roller: ['Ärger mit Mietrollern und Jetskis', 'Vor der Fahrt Fotos und ein Video vom Zustand machen und nie den Pass als Pfand abgeben.']
};
const REGELN = { drohne: 'Drohnen', med: 'Medikamente', foto: 'Fotografieren', alk: 'Alkohol', sat: 'Satellitentelefone', kleid: 'Kleidung', antik: 'Antiquitäten und Kulturgüter', plast: 'Plastiktüten' };
const LGBT = {
  t: 'Homosexuelle Handlungen sind strafbar, in bestimmten Fällen droht sogar die Todesstrafe.',
  s: 'Homosexuelle Handlungen sind strafbar oder verboten. Wie streng das verfolgt wird, ist je nach Land sehr verschieden.',
  u: 'Die Rechtslage ist im Umbruch: Gerichte haben Verbote gekippt, oder es ist unklar, ob sie noch gelten. Zurückhaltung ist ratsam.',
  m: 'Nicht grundsätzlich strafbar. Es gibt aber Gesetze, Razzien oder Verbote von Veranstaltungen, die auch Reisende treffen können.',
  z: 'Nicht strafbar. Wie offen die Gesellschaft ist, hängt stark vom Ort ab, auf dem Land ist oft Zurückhaltung sinnvoll.',
  o: 'Rechtlich anerkannt und vor allem in Städten gut akzeptiert.'
};
const LGBT_LAND = { il: 'In den Palästinensischen Gebieten sind homosexuelle Handlungen zwischen Männern strafbar. Für Israel selbst liegt uns keine eigene Angabe vor.' };
const FUEHRERSCHEIN = {
  de: 'Dein deutscher Führerschein reicht für den Urlaub.',
  empf: 'Der deutsche Führerschein wird meist anerkannt, der internationale wird zusätzlich empfohlen.',
  int: 'Internationaler Führerschein nötig. Er gilt nur zusammen mit dem deutschen.',
  lokal: 'Du brauchst eine örtliche Fahrerlaubnis für Urlauber. Es gibt sie vor Ort gegen Vorlage des deutschen Führerscheins, oft direkt beim Autovermieter.',
  gebiet: 'Vor der Buchung beim Vermieter nachfragen und den internationalen Führerschein mitnehmen.'
};
const TRINKGELD = {
  kein: 'Nicht üblich. In manchen Restaurants steht schon ein Servicezuschlag auf der Rechnung.',
  nord: 'Service ist im Preis enthalten. Aufrunden ist nett, aber nicht nötig.',
  ozean: 'Wird nicht erwartet.',
  usa: 'Fest eingeplant: im Restaurant etwa 15 bis 22 Prozent, wenn kein Servicezuschlag auf der Rechnung steht.',
  zehn: 'Im Restaurant sind etwa 5 bis 10 Prozent üblich, wenn kein Service berechnet wurde.',
  arab: 'Kleine Beträge für Fahrer, Helfer und Hotelpersonal sind üblich, im Restaurant etwa 10 Prozent.',
  latein: 'Im Restaurant sind etwa 10 Prozent üblich. Oft stehen sie schon als Servicezuschlag auf der Rechnung.',
  karibik: 'Etwa 10 bis 15 Prozent, oft schon als Servicezuschlag auf der Rechnung.',
  afrika: 'Im Restaurant etwa 10 Prozent. Bei geführten Touren rechnen Guides und Fahrer mit Trinkgeld.',
  asien: 'Kein Muss, aber kleine Beträge freuen Fahrer, Guides und Hotelpersonal. In touristischen Restaurants sind bis zu 10 Prozent üblich.'
};
const ETIKETTE = {
  buddh: ['In Tempeln Schultern und Knie bedecken und die Schuhe ausziehen.', 'Niemandem an den Kopf fassen und die Fußsohlen nicht auf Menschen oder Buddha-Figuren richten.', 'Mönche nicht berühren, vor allem nicht als Frau.'],
  islam: ['Außerhalb der Badeorte Schultern und Knie eher bedecken. In Moscheen ist das Pflicht, Frauen brauchen dort oft ein Kopftuch.', 'Mit der rechten Hand essen, geben und grüßen.', 'Zuneigung in der Öffentlichkeit vermeiden und Menschen nur mit Erlaubnis fotografieren.'],
  hindu: ['Vor Tempeln die Schuhe ausziehen, Schultern und Knie bedecken. Manche Tempel lassen nur Hindus ein.', 'Mit der rechten Hand essen und geben.', 'Vor dem Fotografieren fragen, besonders bei Zeremonien.'],
  ostasien: ['In Bus und Bahn leise sein und möglichst nicht telefonieren.', 'Essstäbchen nicht senkrecht in den Reis stecken, das erinnert an Totenrituale.', 'Schuhe ausziehen, wo Hausschuhe bereitstehen.'],
  latein: ['Erst grüßen, dann fragen. Das gilt als höflich.', 'In Kirchen die Schultern bedecken und bei Messen nicht fotografieren.', 'Menschen, vor allem in Dörfern, nur mit Erlaubnis fotografieren.'],
  afrika: ['Erst grüßen und nach dem Befinden fragen, dann zur Sache kommen.', 'Menschen, Polizei und Regierungsgebäude nicht ungefragt fotografieren.', 'Abstand zu Wildtieren halten und sie nie füttern.'],
  pazifik: ['In Dörfern Schultern und Knie bedecken, Badekleidung nur am Strand tragen.', 'Fragen, bevor du ein Dorf, einen Strand in Privatbesitz oder einen heiligen Ort betrittst.', 'Der Sonntag ist vielerorts Ruhetag.'],
  karibik: ['Badekleidung nur am Strand tragen, in Orten und Läden etwas überziehen.', 'Erst grüßen, dann fragen. Das gilt als höflich.', 'Tarnkleidung ist in mehreren Karibikstaaten verboten, auch für Kinder. Lass sie zu Hause.'],
  kirche: ['In Kirchen und Klöstern Schultern und Knie bedecken.', 'Während Gottesdiensten nicht herumlaufen oder fotografieren.', 'Badekleidung gehört an den Strand, manche Altstädte verlangen sonst Bußgeld.'],
  europa: ['In Kirchen leise sein und bei Gottesdiensten nicht fotografieren.', 'An Sonn- und Feiertagen haben je nach Land viele Läden zu.', 'Wildes Campen ist vielerorts verboten, vorher informieren.'],
  weit: ['Abstand zu Wildtieren halten und sie nie füttern.', 'Heilige Orte und Schutzgebiete der indigenen Bevölkerung respektieren.', 'Lebensmittel, Pflanzen und Holz bei der Einreise lieber einmal zu viel angeben.'],
  natur: ['Abstand zu Wildtieren halten und sie nie füttern.', 'Auf markierten Wegen bleiben und den Müll wieder mitnehmen.', 'Erst grüßen, dann fragen. Das gilt als höflich.']
};
const ETIKETTE_LAND = {
  il: ['An heiligen Stätten Schultern und Knie bedecken, Männer an der Klagemauer auch den Kopf.', 'Am Schabbat (Freitagabend bis Samstagabend) fahren kaum Busse und Bahnen, viele Läden sind zu.', 'Soldaten und Kontrollstellen nicht fotografieren.'],
  bm: ETIKETTE.natur, re: ETIKETTE.natur, pm: ETIKETTE.natur, fk: ETIKETTE.natur
};
const SAETZE = ['Hallo', 'Danke', 'Bitte', 'Ja', 'Nein', 'Hilfe!', 'Ich brauche einen Arzt', 'Ich bin allergisch gegen …', 'Was kostet das?', 'Wo ist die Toilette?'];

/* ---------- Kleine Helfer ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const tagAus = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
const plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const kurz = d => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const link = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
const glatt = s => String(s).replace(/\(0\)/g, '').replace(/\(\s*(\+?\d[\d\s-]*)\)/g, '$1').replace(/(^|[^\d\s]\s*)00\s?(?=[1-9]\d)/g, '$1+').replace(/\s+/g, ' ').trim();
function nummer(s) {
  const t = glatt(s);
  const m = /\+\s?\d[\d\s.–-]{5,}\d/.exec(t); if (!m) return null;
  const z = m[0].replace(/[^\d+]/g, ''); return z.length > 17 ? null : [z, m[0].replace(/\s+/g, ' ').trim()];
}
function telefon(s, vor) {
  const n = nummer(s); if (!n) return `<span class="z-z">${vor}: ${esc(s)}</span>`;
  const [vorn, ...h] = glatt(s).split(n[1]), rest = h.join(n[1]).trim().replace(/^[,;:.\s]+/, '').replace(/^\(([^()]*)\)$/, '$1');
  const hinweis = !/[a-zäöü]{3}/i.test(vorn + rest) && !/\d{4}/.test(rest.replace(/[\s\/.–-]/g, '')) ? '' : vorn.trim() || /[()]/.test(rest) || /\d{5}/.test(rest.replace(/[\s\/.–-]/g, '')) ? String(s) : rest;
  return `<span class="z-z">${vor}: <a class="z-tel" href="tel:${n[0]}">${esc(n[1])}</a>${hinweis ? `<small class="z-z">${esc(hinweis)}</small>` : ''}</span>`;
}
function versatz(tz, d) {
  const t = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(d).forEach(p => t[p.type] = +p.value);
  return Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute) / 36e5 - Math.floor(d / 6e4) / 60;
}
function zeit(x) {
  try {
    const dif = d => Math.round((versatz(x.z, d) - versatz('Europe/Berlin', d)) * 4) / 4, j = FESTJAHR;
    const w = dif(new Date(Date.UTC(j, 0, 15, 12))), s = dif(new Date(Date.UTC(j, 6, 15, 12)));
    const f = v => v === 0 ? 'gleiche Zeit' : `${String(Math.abs(v)).replace('.25', ' ¼').replace('.5', ' ½').replace('.75', ' ¾')} Std. ${v > 0 ? 'später' : 'früher'}`;
    const jetzt = new Date().toLocaleTimeString('de-DE', { timeZone: x.z, hour: '2-digit', minute: '2-digit' });
    return `${w === s ? (w === 0 ? 'Gleiche Zeit wie in Deutschland' : `${f(w)} als in Deutschland`) : `Im Winter ${f(w)}, im Sommer ${f(s)} als in Deutschland`.replace(/gleiche Zeit als in Deutschland/, 'gleiche Zeit wie in Deutschland')}. Dort ist es jetzt ${jetzt} Uhr.${x.zm ? ` Das Land hat mehrere Zeitzonen, die Angabe gilt für ${esc(x.z.split('/').pop().replace(/_/g, ' ').replace('New York', 'New York und die Ostküste').replace('Mexico City', 'Mexiko-Stadt').replace('Moscow', 'Moskau'))}.` : ''}`;
  } catch (e) { return ''; }
}
function fest(s) {
  const m = /^(\d\d)\.(\d\d)(?:-(\d\d)\.(\d\d))? (.+)$/.exec(s); if (!m) return null;
  const a = new Date(FESTJAHR, m[2] - 1, +m[1]), b = m[3] ? new Date(FESTJAHR, m[4] - 1, +m[3]) : a;
  const t = m[3] ? (m[2] === m[4] ? `${+m[1]}. bis ${+m[3]}. ${MONL[m[4] - 1]}` : `${+m[1]}. ${MONL[m[2] - 1]} bis ${+m[3]}. ${MONL[m[4] - 1]}`) : `${+m[1]}. ${MONL[m[2] - 1]}`;
  return { a, b, t, n: m[5] };
}
const quelle = (x, zusatz = '') => `<p class="z-k">${zusatz}${x.aa ? `Grundlage: ${link(x.aa, 'Reisehinweise des Auswärtigen Amts')}, ` : ''}Stand ${esc(Z.stand)}. Ohne Gewähr, vor der Reise noch einmal prüfen.</p>`;

/* ---------- Inhalte je Land ---------- */
function klima(c) {
  const x = Z.land[c], be = x.be || '', kl = liste(x.kl); let h = '<div class="z-in">';
  if (kl.length) {
    const max = Math.max(60, ...kl.flatMap(k => k.r));
    h += '<h3>Klima im Jahr</h3>' + kl.map(k => `<div class="z-klima"><h4>${esc(k.o)}${k.h >= 800 ? `, ${k.h.toLocaleString('de-DE')} m hoch` : ''}</h4><table class="z-kt"><caption class="z-sr">Durchschnittstemperatur und Regen in ${esc(k.o)}</caption>
<thead><tr>${MON.map((m, i) => `<th scope="col"${be[i] === '1' ? ' class="z-gut"' : ''}>${m}${be[i] === '1' ? '<span class="z-sr">, gute Reisezeit</span>' : ''}</th>`).join('')}</tr></thead>
<tbody><tr>${k.t.map(t => `<td>${t}°</td>`).join('')}</tr><tr class="z-r" aria-hidden="true">${k.r.map(r => `<td><i style="height:${Math.round(r / max * 44)}px"></i></td>`).join('')}</tr><tr class="z-mm">${k.r.map(r => `<td>${r}</td>`).join('')}</tr></tbody></table></div>`).join('')
      + `<p class="z-k">Oben die Durchschnittstemperatur über Tag und Nacht, mittags ist es meist deutlich wärmer. Unten der Regen in Millimetern pro Monat.${be.includes('1') ? ' Grün sind die Monate, die der Reiseatlas empfiehlt.' : ''} Quelle: NASA POWER, Mittel 2001 bis 2025, für die Höhenlage angepasst.</p>`;
  }
  const fe = liste(x.fe).map(fest).filter(Boolean);
  if (fe.length || x.ra) {
    const li = f => `<li><b>${f.t}</b>: ${esc(f.n)}</li>`;
    h += `<h3>Feiertage ${FESTJAHR}</h3>`;
    if (x.ra) h += `<p class="z-karte"><b>Ramadan: etwa 8. Februar bis 9. März ${FESTJAHR}</b>Tagsüber sind viele Restaurants zu. Iss, trink und rauch dann nicht in der Öffentlichkeit. Der Beginn kann um einen Tag abweichen.</p>`;
    if (fe.length) h += `<ul class="z-l">${fe.slice(0, 6).map(li).join('')}</ul>${fe.length > 6 ? `<details><summary>${fe.length - 6} weitere Feiertage</summary><ul class="z-l">${fe.slice(6).map(li).join('')}</ul></details>` : ''}<p class="z-k">Rund um Feiertage sind Züge, Fähren und Hotels oft früh ausgebucht. Regionale Feiertage fehlen. Quelle: Nager.Date und eigene Angaben.</p>`;
  }
  return h + '</div>';
}
function sprache(x) {
  return liste(x.sp).filter(s => s !== 'de' && Z.satz[s]).map(s => {
    const [name, ...saetze] = Z.satz[s];
    return `<details><summary>Wichtige Sätze auf ${esc(name)}</summary><table class="z-satz"><tbody>${saetze.map((p, i) => { const q = liste(p); return `<tr><th scope="row">${SAETZE[i]}</th><td><span lang="${s}" dir="auto">${esc(q[0])}</span>${q[1] ? `<small>${esc(q[1])}</small>` : ''}</td></tr>`; }).join('')}</tbody></table></details>`;
  }).join('');
}
function vorOrt(c) {
  const x = Z.land[c], v = x.vo || {}, dl = [];
  const z = (k, t) => { if (t) dl.push(`<dt>${k}</dt><dd>${t}</dd>`); };
  z('Internet', esc(v.net)); z('Steckdose', esc(v.plug)); z('Geld', esc(v.money)); z('Trinkgeld', TRINKGELD[x.tr]);
  z('Unterwegs', esc(v.ride)); z('Essen bestellen', esc(v.food));
  z('Trinkwasser', x.wa ? 'Leitungswasser ist in der Regel trinkbar. Ausnahmen sind vor Ort ausgeschildert.' : 'Sicherheitshalber kein Leitungswasser trinken, auch nicht als Eiswürfel. Nimm abgefülltes oder abgekochtes Wasser.');
  z('Zeit', x.z && c !== 'de' ? zeit(x) : '');
  if (c !== 'de' && c !== 'va') z('Autofahren', `${x.li ? '<b>Linksverkehr.</b> ' : 'Rechtsverkehr. '}${esc(FUEHRERSCHEIN[x.fs] || x.fs)}${['asien', 'arab', 'zehn', 'latein'].includes(x.tr) && !x.eu ? ' Für die meisten Mietroller brauchst du einen Motorradführerschein, sonst zahlt die Versicherung oft nicht.' : ''}`);
  let h = `<div class="z-in"><h3>Praktisch vor Ort</h3><dl class="dl">${dl.join('')}</dl>`;
  const et = ETIKETTE_LAND[c] || ETIKETTE[x.et]; if (et && c !== 'de') h += `<h3>So benimmst du dich richtig</h3><ul class="z-l">${et.map(t => `<li>${t}</li>`).join('')}</ul>`;
  const ver = [];
  if (x.td) ver.push('<b>Drogen:</b> Auf Drogendelikte oder andere schwere Straftaten kann die Todesstrafe stehen, auch für Reisende. Schon kleine Mengen bringen lange Haft.');
  if (x.ez === 1) ver.push('<b>E-Zigaretten und Vapes sind verboten</b> oder dürfen nicht eingeführt werden. Lass sie zu Hause.'); else if (x.ez) ver.push(`<b>E-Zigaretten:</b> ${esc(x.ez)}`);
  const vb = liste(x.vb).map(k => REGELN[k]).filter(Boolean); if (vb.length) ver.push(`<b>Eigene Regeln gibt es zu:</b> ${vb.join(', ')}.${x.aa ? ' ' + link(x.aa, 'Genaues beim Auswärtigen Amt') + '.' : ''}`);
  if (c !== 'de') ver.push(`<b>Medikamente:</b> In der Originalpackung mitnehmen, dazu das Rezept. Für starke Schmerz-, Schlaf- oder ADHS-Mittel brauchst du eine ärztliche Bescheinigung${x.eu ? '' : ', manche Länder verlangen zusätzlich eine Genehmigung'}.`);
  if (ver.length) h += `<h3>Regeln und Verbote</h3><ul class="z-l">${ver.map(t => `<li>${t}</li>`).join('')}</ul>`;
  const kr = liste(x.kr).filter(k => BETRUG[k]);
  if (c !== 'de') h += `<h3>Worauf du achten solltest</h3><ul class="z-l">${kr.map(k => `<li><b>${BETRUG[k][0]}:</b> ${BETRUG[k][1]}</li>`).join('')}<li><b>Nachgemachte Internetseiten:</b> ${x.eu ? 'Fähren, Unterkünfte und Tickets nur über bekannte Anbieter buchen.' : 'Visum und Einreisekarte nur über die offiziellen Links in der Rubrik zur Einreise beantragen. Fälschungen kosten oft viel Geld.'}</li></ul>`;
  if (c !== 'de') h += `<h3>LGBTIQ</h3><p style="font-size:15px;margin:0">${LGBT_LAND[c] || LGBT[x.lg] || 'Dazu liegt uns keine eigene Angabe vor.'}</p>`;
  const sp = sprache(x); if (sp) h += `<h3>Sprache</h3>${sp}<p class="z-k">Die Sätze sind nicht von Muttersprachlern geprüft. Bei einer Allergie zeigst du am besten zusätzlich eine übersetzte Allergiekarte.</p>`;
  return h + quelle(x) + '</div>';
}
function notruf(s) { return esc(s).replace(/(^|[^\d.])(\+?\d[\d ]{1,14}\d|\d{2,3})(?![\d.])/g, (m, v, n) => `${v}<a class="z-tel" href="tel:${n.replace(/ /g, '')}">${n}</a>`); }
function notfall(c) {
  const x = Z.land[c]; let h = '<div class="z-in">';
  if (x.so) h += `<h3>Notruf</h3><p class="z-karte z-rot">${notruf(x.so)}</p>`;
  if (c !== 'de') {
    h += '<h3>Deutsche Vertretung</h3>';
    const bo = liste(x.bo);
    if (x.bz) h += '<p class="z-karte z-rot">Die deutsche Botschaft ist geschlossen. Hilfe vor Ort ist nur sehr eingeschränkt möglich.</p>';
    h += bo.map(b => `<div class="z-karte"><b>${esc(b.d)} ${esc(b.o || '')}${b.l ? ` (${esc(b.l)})` : ''}</b>${b.a ? `<span style="display:block">${esc(b.a)}</span>` : ''}${b.t ? telefon(b.t, 'Telefon') : ''}${b.n ? telefon(b.n, 'Bereitschaft') : ''}${!b.t && !b.n ? '<span style="display:block">Im Verzeichnis des Auswärtigen Amts steht gerade keine Telefonnummer.</span>' : ''}${b.w ? `<span style="display:block">${link(b.w, 'Zur Website')}</span>` : ''}</div>`).join('');
    if (!bo.length && !x.bz) h += '<p class="z-karte">Für dieses Land steht gerade keine Vertretung im Verzeichnis des Auswärtigen Amts, das wir nutzen. Such die Adresse vor der Reise heraus.</p>';
    if (liste(x.ks).length) h += `<p class="z-k" style="margin-top:4px">Weitere Vertretungen, meist Honorarkonsulate: ${liste(x.ks).map(esc).join(', ')}.</p>`;
    h += `<p class="z-k" style="margin-top:4px">${link('https://www.auswaertiges-amt.de/de/ReiseUndSicherheit/deutsche-auslandsvertretungen', 'Alle Auslandsvertretungen beim Auswärtigen Amt')}</p>`;
  }
  h += `<h3>Was tun, wenn …</h3><ul class="z-l">
<li><b>Karte oder Handy weg:</b> sofort sperren lassen, rund um die Uhr: <a class="z-tel" href="tel:+49116116">+49 116 116</a> oder <a class="z-tel" href="tel:+493040504050">+49 30 4050 4050</a>. Aus dem Ausland können Gebühren anfallen.</li>
${c === 'de' ? '' : `<li><b>Pass weg:</b> bei der Polizei anzeigen und das Protokoll mitnehmen. Dann bei der deutschen Vertretung Ersatzpapiere beantragen. Kopie vom Pass und Passfotos beschleunigen das.</li>
<li><b>Krank oder verletzt:</b> Notruf wählen und die Nummer deiner Auslandskrankenversicherung anrufen, am besten bevor du behandelt wirst. Alle Rechnungen aufheben.</li>
<li><b>Festgenommen:</b> verlang, dass die deutsche Vertretung informiert wird. Unterschreib nichts, was du nicht verstehst.</li>
<li><b>Krise oder Naturkatastrophe:</b> den Behörden vor Ort folgen und dich in die ${link('https://krisenvorsorgeliste.diplo.de', 'Krisenvorsorgeliste Elefand')} eintragen.</li>`}
</ul>`;
  return h + (c === 'de' ? '' : quelle(x, 'Adressen und Nummern aus dem offenen Verzeichnis des Auswärtigen Amts. ')) + '</div>';
}

/* ---------- Karte: Reiter im Länderfenster ---------- */
const REITER = { klima: ['Klima', klima], vorort: ['Vor Ort', vorOrt], notfall: ['Notfall', notfall] };
let reiter = null, reiterLand = '';
function panelZusatz(panel) {
  const tabs = $('.tabs', panel), feld = $('[role=tabpanel]', panel), h2 = $('.phd h2', panel); if (!tabs || !feld || !h2) return;
  const name = h2.textContent.trim(); if (name !== reiterLand) { reiterLand = name; reiter = null; }
  const zeig = () => {
    $$('[role=tab]', tabs).forEach(b => b.setAttribute('aria-selected', String(b.dataset.zt === reiter)));
    if (!Z) feld.innerHTML = '<p class="small">Wird geladen …</p>';
    const war = reiter;
    daten().then(() => { if (reiter !== war || !feld.isConnected) return; const c = codeVon('n', name); feld.innerHTML = c ? REITER[reiter][1](c) : '<div class="z-in"><p>Für dieses Land gibt es hier noch keine Angaben.</p></div>'; })
      .catch(() => { if (reiter === war && feld.isConnected) feld.innerHTML = FEHLER; });
  };
  if (!$('[data-zt]', tabs)) {
    const bauen = () => { if (!tabs.isConnected || $('[data-zt]', tabs)) return;
      const c = Z && codeVon('n', name), nur = c && Z.land[c].off ? ['notfall'] : Object.keys(REITER);
      tabs.insertAdjacentHTML('beforeend', nur.map(k => `<button role="tab" type="button" data-zt="${k}" aria-selected="false">${REITER[k][0]}</button>`).join(''));
      tabs.addEventListener('click', e => { const b = e.target.closest('[data-zt]'); if (b) { reiter = b.dataset.zt; zeig(); } else if (e.target.closest('[data-act]')) reiter = null; }, true);
      if (reiter) zeig(); };
    daten().then(bauen, bauen);
  }
}

/* ---------- Karte: Fristen und Packliste ---------- */
const LS = 'reiseatlas-zusatz';
const merk = () => { try { const m = JSON.parse(localStorage.getItem(LS)); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } };
const setzen = (k, v) => { const m = merk(); if (v) m[k] = 1; else delete m[k]; try { localStorage.setItem(LS, JSON.stringify(m)); } catch (e) { /* Speicher gesperrt */ } };
let ORTE = null;
function reise() {
  let s; try { s = JSON.parse(localStorage.getItem('reiseatlas-v2')); } catch (e) { return null; }
  if (!s || !Array.isArray(s.stops) || !s.stops.length || !Z) return null;
  if (!ORTE) { ORTE = {}; for (const c in Z.orte) Z.orte[c].split(' ').forEach(o => { const [id, k] = o.split(':'); ORTE[id] = [c, +k || 0]; }); }
  const eigen = {}; liste(s.cp).forEach(p => { if (p && p.id) eigen[p.id] = [p.c, 0]; });
  let plan = null; try { plan = typeof window.schedule === 'function' ? window.schedule() : null; } catch (e) { plan = null; }
  let tag = tagAus(s.start) || plus(new Date(), 42); const stops = [];
  s.stops.forEach((x, i) => { const o = ORTE[x.id] || eigen[x.id], n = +x.n || 1, p = plan && plan.length === s.stops.length && plan[i];
    const von = p && p.ci instanceof Date ? p.ci : tag, bis = p && p.co instanceof Date ? p.co : plus(tag, n); tag = bis;
    if (o && Z.land[o[0]] && !Z.land[o[0]].off) stops.push({ id: x.id, c: o[0], k: o[1], von, bis, n }); });
  if (!stops.length) return null;
  const laender = [...new Set(stops.map(x => x.c))].filter(c => c !== 'de');
  return { stops, laender, von: stops[0].von, bis: stops[stops.length - 1].bis, naechte: stops.reduce((a, b) => a + b.n, 0), chk: s.chk && typeof s.chk === 'object' ? s.chk : {} };
}
/* Punkte, die es auch in der Checkliste der Seite gibt: dort gesetzte Haken gelten hier mit */
const CHECK = { pass: 'g:pass', ausweis: 'g:pass', impf: 'g:vac', vers: 'g:ins', kopien: 'g:docs', elef: 'g:elef' };
const inCheckliste = (r, k) => !!(r.chk && r.chk[CHECK[k.slice(2)] || (/^f:(visum|eta)-/.test(k) ? k.split('-')[1] + ':entry' : '-')]);
const erledigt = (r, m, k) => !!m[k] || inCheckliste(r, k);
const EHIC = 'de at be bg hr cy cz dk ee fi fr gr hu ie it lv lt lu mt nl pl pt ro sk si es se is li no ch gb me mk rs gp mq gf re yt'.split(' '); /* Europäische Gesundheitskarte gilt */
const NURPASS = ['gb', 'je', 'gg', 'im']; /* gehören hier zu Europa, verlangen aber einen Reisepass */
const gross = t => /^[a-zäöü]{2}/.test(t) ? t.charAt(0).toUpperCase() + t.slice(1) : t;
function fristen(r) {
  const f = [], fern = r.laender.some(c => !Z.land[c].eu), nurPass = r.laender.filter(c => NURPASS.includes(c)), ein = (k, d, t, s, u) => f.push({ k: 'f:' + k, d, t, s, u });
  if (!r.laender.length) return f;
  if (fern) ein('pass', plus(r.von, -84), 'Reisepass prüfen und wenn nötig neu beantragen', 'Viele Länder verlangen, dass er bei der Einreise noch 6 Monate gültig ist. Ein neuer Pass dauert oft mehrere Wochen.');
  else if (nurPass.length) ein('pass', plus(r.von, -84), 'Reisepass prüfen und wenn nötig neu beantragen', `Für ${nurPass.map(c => Z.land[c].n).join(', ')} reicht der Personalausweis nicht. Der Pass muss für die ganze Reise gültig sein.`);
  else ein('ausweis', plus(r.von, -42), 'Personalausweis oder Reisepass prüfen', 'Er muss für die ganze Reise gültig sein. Kinder brauchen ein eigenes Dokument.');
  if (fern) ein('impf', plus(r.von, -56), 'Reisemedizinische Beratung und Impfungen', 'Am besten 6 bis 8 Wochen vorher, manche Impfungen brauchen mehrere Termine.');
  for (const c of r.laender) {
    const x = Z.land[c], an = r.stops.find(s => s.c === c).von, pr = x.pr && x.pr !== '–' ? x.pr : '', url = `${WEB}laender/${x.s}.html`, kl = x.vs ? `${x.vs}.` : '';
    const extra = /versicherung|Gelbfieber|Unterkunft|abgabe|^Reisepass$/i.test(pr), genehm = /ESTA|\bETA|eTA/.test(pr);
    if (x.vi !== 'frei') {
      if (/bei Ankunft/.test(x.vs) || ['kh', 'la', 'id'].includes(c)) ein('visum-' + c, plus(an, -21), `${x.n}: Visum klären`, `${gross(kl)} Das Visum gibt es bei der Ankunft, oft auch vorher online. Prüf, ob du Bargeld oder Passbilder brauchst.`, url);
      else ein('visum-' + c, new Date(Math.min(plus(an, -42), plus(r.von, -21))), `${x.n}: Visum oder Genehmigung vorab beantragen`, `${gross(kl)}${/\+|über/.test(pr) ? ` Nötig: ${pr}.` : ''}`, url);
    } else if (genehm) ein('eta-' + c, new Date(Math.min(plus(an, -28), plus(r.von, -14))), `${x.n}: Einreisegenehmigung beantragen`, `${pr}. Ohne sie lässt dich die Airline meist nicht mitfliegen.`, url);
    if (/Gelbfieber/.test(pr)) ein('gelb-' + c, new Date(Math.min(plus(an, -42), plus(r.von, -28))), `${x.n}: Gelbfieberimpfung`, 'Sie muss spätestens 10 Tage vor der Einreise erfolgt sein. Es gibt sie nur bei zugelassenen Impfstellen. Den gelben Impfpass mitnehmen.', url);
    if (/^Registrierung/.test(pr)) ein('reg-' + c, an, `${x.n}: Registrierung nach der Ankunft`, `${pr}. Details stehen unter Einreise.`, url);
    else if (x.vi === 'frei' && extra && !/Gelbfieber|formular/i.test(pr)) { if (pr !== 'Reisepass') ein('nach-' + c, plus(an, -14), `${x.n}: Nachweise für die Einreise vorbereiten`, `${pr}. Details stehen unter Einreise.`, url); }
    else if (pr && !genehm && !/Gelbfieber/.test(pr) && (x.vi === 'frei' ? !/E-Visum|eVis/.test(pr) : /Arrival|Ankunftskarte|All Indonesia|IMUGA|Declaration/.test(pr))) ein('karte-' + c, plus(an, -7), `${x.n}: Online-Anmeldung vor der Einreise`, `${pr}. Manche Formulare öffnen erst wenige Tage vorher, das genaue Zeitfenster steht unter Einreise.`, url);
  }  const fs = r.laender.filter(c => Z.land[c].fs !== 'de'); if (fs.length) ein('fs', plus(r.von, -28), 'Falls du fahren willst: internationalen Führerschein besorgen', `Es gibt ihn bei deiner Führerscheinstelle. Die Regeln stehen unter „Vor Ort“ bei: ${fs.map(c => Z.land[c].n).join(', ')}.`);
  ein('vers', plus(r.von, -28), 'Auslandskrankenversicherung mit Rücktransport abschließen', 'Prüf, ob sie für die ganze Reisedauer gilt.');
  if (fern) ein('elef', plus(r.von, -7), 'In die Krisenvorsorgeliste Elefand eintragen', 'So erreicht dich das Auswärtige Amt im Notfall.', 'https://krisenvorsorgeliste.diplo.de');
  ein('kopien', plus(r.von, -3), 'Pass, Buchungen und Versicherung als Kopie sichern', 'Einmal auf dem Handy und einmal bei jemandem zu Hause.');
  if (!APP) ein('offline', plus(r.von, -2), 'Reise offline speichern', 'Den Knopf dafür findest du ganz unten.');
  return f.sort((a, b) => a.d - b.d);
}
function packliste(r) {
  const T = [], R = []; let hoch = 0;
  r.stops.forEach(s => { const k = liste(Z.land[s.c].kl)[s.k] || liste(Z.land[s.c].kl)[0]; if (!k) return; hoch = Math.max(hoch, k.h);
    for (let d = new Date(s.von); d <= s.bis; d = plus(d, 7)) { T.push(k.t[d.getMonth()]); R.push(k.r[d.getMonth()]); } T.push(k.t[s.bis.getMonth()]); });
  const min = Math.min(...T), max = Math.max(...T), regen = Math.max(0, ...R), L = r.laender.map(c => Z.land[c]), fern = L.some(x => !x.eu), n = Math.min(r.naechte + 1, 7);
  const g = [], ein = (t, l) => g.push([t, l.filter(Boolean)]);
  ein('Dokumente und Geld', [fern || r.laender.some(c => NURPASS.includes(c)) ? 'Reisepass' : 'Personalausweis oder Reisepass', fern && 'Impfpass', r.stops.some(s => EHIC.includes(s.c)) && 'Gesundheitskarte (europäische Karte auf der Rückseite)', L.some(x => x.vi !== 'frei') && 'Visum oder Bestätigung, dazu 2 Passbilder', 'Versicherungsnummer und Notfallnummern', 'Zwei Karten, getrennt aufbewahrt', 'Etwas Bargeld', L.some(x => x.fs !== 'de') && 'Führerschein und internationaler Führerschein, falls du fährst']);
  ein('Kleidung', [`Unterwäsche, Socken und Oberteile für ${n} Tage${r.naechte > 7 ? ', dann waschen' : ''}`, 'Bequeme, eingelaufene Schuhe', max >= 20 && 'Leichte, luftige Kleidung', max >= 20 && 'Sonnenhut und Sonnenbrille', max >= 22 && 'Badesachen', min < 18 && 'Pullover oder Fleecejacke', min < 10 && 'Warme Jacke', min < 3 && 'Mütze, Handschuhe und warme Unterwäsche', regen >= 60 && (regen >= 150 ? 'Regenjacke und wasserdichte Hülle für den Rucksack' : 'Regenjacke oder kleiner Schirm'), min >= 18 && 'Dünner Pullover für klimatisierte Busse und Züge', L.some(x => ['buddh', 'islam', 'hindu', 'kirche', 'pazifik'].includes(x.et)) && 'Lange, leichte Hose und ein Tuch für Tempel, Moscheen oder Kirchen']);
  const ad = L.filter(x => x.vo && /Adapter/.test(x.vo.plug || '')).map(x => x.n);
  ein('Technik', ['Handy und Ladegerät', 'Powerbank (nur ins Handgepäck)', ad.length ? `Reiseadapter für: ${ad.join(', ')}` : '', 'Kopfhörer']);
  ein('Gesundheit', ['Eigene Medikamente in der Originalpackung, mit Rezept', 'Pflaster, Schmerzmittel, Mittel gegen Durchfall', max >= 18 && 'Sonnencreme', fern && max >= 20 && 'Mückenschutz', L.some(x => !x.wa) && 'Trinkflasche mit Filter oder Tabletten zur Wasseraufbereitung', hoch >= 2500 && 'Mit dem Arzt über Höhenkrankheit sprechen, deine Route geht über 2.500 m', 'Desinfektionsmittel für die Hände']);
  if (L.some(x => x.ez === 1)) ein('Nicht einpacken', [`E-Zigaretten und Vapes, verboten in: ${L.filter(x => x.ez === 1).map(x => x.n).join(', ')}`]);
  return { g, min, max, regen };
}
function reiseFeste(r) {
  const o = []; for (const c of r.laender) { const x = Z.land[c], st = r.stops.filter(s => s.c === c);
    liste(x.fe).map(fest).filter(Boolean).forEach(f => { if (st.some(s => f.a <= s.bis && f.b >= s.von)) o.push([f.a, `<b>${f.t}</b>, ${esc(x.n)}: ${esc(f.n)}`]); });
    if (x.ra) RAMADAN.forEach(([a, b]) => { if (st.some(s => tagAus(a) <= s.bis && tagAus(b) >= s.von)) o.push([tagAus(a), `<b>Ramadan</b>, ${esc(x.n)}: etwa ${kurz(tagAus(a))} bis ${kurz(tagAus(b))}`]); }); }
  return o.sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
const heute = () => tagAus(iso(new Date()));
const haken = (k, t, s, m, fix) => `<li><label><input type="checkbox" data-zk="${esc(k)}"${m[k] || fix ? ' checked' : ''}${fix ? ' disabled' : ''}><span>${t}${s ? `<small>${s}</small>` : ''}</span></label></li>`;
let dlg = null;
function planKarte() {
  const mini = $('#tripmini'); if (!mini) return;
  let k = $('#zplan'); if (!k) { k = document.createElement('div'); k.id = 'zplan'; k.className = 'box'; mini.after(k); k.addEventListener('click', e => { if (e.target.closest('[data-zauf]')) planAuf(); }); }
  const r = reise();
  if (!r) { k.innerHTML = '<h3>Fristen und Packliste</h3><p class="small">Sobald deine Route Stopps hat, siehst du hier, was du bis wann erledigen solltest, und bekommst eine passende Packliste.</p>'; return; }
  const m = merk(), offen = fristen(r).filter(f => !erledigt(r, m, f.k)), n = offen[0];
  k.innerHTML = `<h3>Fristen und Packliste</h3><p class="small">${n ? `${offen.length === 1 ? 'Noch 1 Punkt' : `Noch ${offen.length} Punkte`} offen. Als Nächstes${n.d < heute() ? ', am besten sofort' : ` bis ${kurz(n.d)}`}: <b>${esc(n.t)}</b>` : 'Alle Fristen erledigt.'}</p><button type="button" class="z-knopf" data-zauf>Öffnen</button>`;
}
function planAuf() {
  const r = reise(); if (!r) return;
  if (!dlg) { dlg = document.createElement('dialog'); dlg.className = 'z-dlg'; dlg.setAttribute('aria-labelledby', 'zdt'); document.body.append(dlg);
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-zzu]')) dlg.close(); else if (e.target.closest('[data-zics]')) kalender(); else if (e.target.closest('[data-zoff]')) offline(e.target.closest('[data-zoff]')); else if (e.target.closest('[data-zleer]')) { try { localStorage.removeItem(LS); } catch (x) { /* Speicher gesperrt */ } planAuf(); planKarte(); } });
    dlg.addEventListener('change', e => { const k = e.target.dataset.zk; if (k) { setzen(k, e.target.checked); planKarte(); } }); }
  const m = merk(), f = fristen(r), p = packliste(r), fe = reiseFeste(r), h = heute();
  const anders = r.von.getFullYear() !== FESTJAHR || r.bis.getFullYear() !== FESTJAHR;
  dlg.innerHTML = `<div class="z-dkopf"><h2 id="zdt">Fristen und Packliste</h2><button type="button" data-zzu aria-label="Schließen">×</button></div><div class="z-dinh z-in">
<h3>Bis wann erledigen</h3>${f.length ? `<ul class="z-haken">${f.map(x => haken(x.k, esc(x.t), `${inCheckliste(r, x.k) ? 'In der Checkliste abgehakt' : x.d < h && !m[x.k] ? '<span class="z-eilig">Jetzt erledigen</span>' : `Bis ${kurz(x.d)}`}. ${esc(x.s)}${x.u ? ' ' + link(x.u, 'Mehr dazu') : ''}`, m, inCheckliste(r, x.k))).join('')}</ul>${APP ? '' : '<div class="z-reihe"><button type="button" class="z-knopf z-hell" data-zics>In den Kalender übernehmen</button></div>'}` : '<p>Für Reisen in Deutschland gibt es keine Fristen.</p>'}
${fe.length || anders ? `<h3>Feiertage während deiner Reise</h3>${fe.length ? `<ul class="z-l">${fe.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}${anders ? `<p class="z-k">Feiertage kennen wir bisher nur für ${FESTJAHR}.</p>` : ''}` : ''}
<h3>Packliste</h3><p class="small">${isFinite(p.min) ? `Auf deiner Route sind es im Schnitt ${p.min === p.max ? `${p.min} °C` : `${p.min} bis ${p.max} °C`}${p.regen >= 60 ? ', es kann öfter regnen' : ', es bleibt eher trocken'}. ` : ''}Die Liste richtet sich nach Ländern, Monat und Reisedauer.</p>
${p.g.map(([t, l]) => `<h4 style="margin:16px 0 2px">${t}</h4><ul class="z-haken">${l.map(x => haken('p:' + x.replace(/ für: .*| für \d.*|, verboten in.*/, ''), esc(x), '', m)).join('')}</ul>`).join('')}
${r.laender.length ? `<h3>Notfallkarten</h3>${r.laender.map(c => `<details><summary>${esc(Z.land[c].n)}</summary>${notfall(c)}</details>`).join('')}` : ''}
${APP ? '' : '<h3>Offline dabeihaben</h3><p class="small">Speichert deine Reise, die Länderseiten und die Notfallkarten auf diesem Gerät. So kannst du sie auch ohne Internet öffnen.</p>'}
<div class="z-reihe">${APP ? '' : '<button type="button" class="z-knopf" data-zoff>Für unterwegs speichern</button>'}<button type="button" class="z-knopf z-hell" data-zleer>Alle Haken entfernen</button></div><p class="small" data-zmeld role="status"></p></div>`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0;
}
function kalender() {
  const r = reise(); if (!r) return; const m = merk(), t = s => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n'), h = heute();
  const falz = z => { const o = []; let a = '', n = 0; for (const ch of z) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { o.push(a); a = ' '; n = 1; } a += ch; n += b; } o.push(a); return o.join('\r\n'); };
  const stempel = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), Z8 = d => iso(d).replace(/-/g, '');
  const v = fristen(r).filter(f => !erledigt(r, m, f.k)).flatMap(f => { const d = f.d < h ? h : f.d; return ['BEGIN:VEVENT', `UID:${f.k.replace(/\W/g, '-')}-${Z8(r.von)}@reiseatlas`, `DTSTAMP:${stempel}`, `DTSTART;VALUE=DATE:${Z8(d)}`, `DTEND;VALUE=DATE:${Z8(plus(d, 1))}`, `SUMMARY:${t('Reise: ' + f.t)}`, `DESCRIPTION:${t(f.s)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT']; });
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Reiseatlas//Fristen//DE', 'CALSCALE:GREGORIAN', ...v, 'END:VCALENDAR'].map(falz).join('\r\n') + '\r\n';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' })); a.download = 'reiseatlas-fristen.ics'; dlg.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- Offline (startet erst, wenn jemand auf den Knopf tippt) ---------- */
const kannOffline = () => 'serviceWorker' in navigator && 'caches' in window && window.isSecureContext && /^https?:$/.test(location.protocol);
async function offline(knopf) {
  const meld = $('[data-zmeld]', dlg), r = reise(); if (!r) return;
  if (!kannOffline()) { meld.textContent = 'Dein Browser unterstützt das hier leider nicht.'; return; }
  knopf.disabled = true; meld.textContent = 'Wird gespeichert …';
  try {
    await navigator.serviceWorker.register(WURZEL + 'sw.js', { scope: WURZEL }); await navigator.serviceWorker.ready;
    const C = await caches.open('ra-reise-1'), u = p => new URL(p, WURZEL).href, muss = [u('./'), u('zusatz/zusatz.js'), u('zusatz/zusatz.css'), u('zusatz/daten.json')], kann = new Set(['globus.html', 'favicon.svg', 'fonts/fonts.css', 'planer/planer.js', 'planer/planer.css'].map(u));
    const hol = async a => { const x = await fetch(a, { cache: 'no-cache' }); if (!x.ok) throw new Error(a); await C.put(a, x.clone()); return x; };
    for (const a of muss) await hol(a);
    const ids = new Set(r.stops.map(s => s.id));
    try { const css = await (await fetch(u('fonts/fonts.css'))).text(); [...css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].forEach(m => kann.add(new URL(m[1], u('fonts/')).href)); } catch (e) { /* ohne Schriften */ }
    let fehlt = 0; for (const c of r.laender) { const a = u(`laender/${Z.land[c].s}.html`); try { const t = await (await hol(a)).text();
      [...t.matchAll(/<img[^>]+src="([^"]+)"/g)].forEach((m, i) => { const b = new URL(m[1], a).href, id = /\/([a-z0-9]+)-[^/]*$/i.exec(b); if (i === 0 || (id && ids.has(id[1]))) kann.add(b); }); } catch (e) { fehlt++; } }
    const l = [...kann]; let i = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (i < l.length) { try { await hol(l[i++]); } catch (e) { fehlt++; } } }));
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { /* egal */ }
    setzen('f:offline', true); planKarte(); const h = $('[data-zk="f:offline"]', dlg); if (h) h.checked = true;
    meld.textContent = `Gespeichert${fehlt ? `, ${fehlt} Dateien fehlen (meist Fotos)` : ''}. Teste es am besten einmal im Flugmodus. Links zu anderen Websites brauchen weiter Internet.`;
  } catch (e) { meld.textContent = 'Das hat nicht geklappt. Prüf deine Verbindung und versuch es noch einmal.'; }
  knopf.disabled = false;
}

/* ---------- Länderseiten ---------- */
function landSeite(slug) {
  daten().then(() => {
    const c = codeVon('s', slug); if (!c) return; const x = Z.land[c];
    const ziel = $$('main > section').find(s => /Länder in der Nähe/.test(($('h2', s) || {}).textContent || '')) || $('main > .cta'); if (!ziel) return;
    const teil = (t, h, sand) => { const s = document.createElement('section'); s.className = 'z-seite' + (sand ? ' sand' : ''); s.innerHTML = `<div class="w"><h2>${t}</h2>${h}</div>`; ziel.before(s); };
    if (!x.off) { teil('Klima und Feiertage', klima(c), true); teil(`Vor Ort`, vorOrt(c)); }
    teil('Im Notfall', notfall(c), !x.off);
  }).catch(() => { /* Seite bleibt, wie sie war */ });
}

/* ---------- Globus: Wohin im …? ---------- */
function globus() {
  let G; try { G = D; } catch (e) { return; } /* D ist die Datenkonstante aus globus.html */
  if (!G || !G.I || document.documentElement.classList.contains('ein')) return;
  document.body.insertAdjacentHTML('beforeend', `<label class="z-monat pill">Wohin im <select aria-label="Reisemonat wählen"><option value="">Monat</option>${MONL.map((m, i) => `<option value="${i}">${m}</option>`).join('')}</select></label><details class="z-erg" hidden><summary aria-live="polite"></summary><div></div></details>`);
  const w = $('.z-monat select'), e = $('.z-erg');
  w.addEventListener('change', () => daten().then(() => {
    const m = w.value === '' ? -1 : +w.value, gut = [];
    for (const c in G.I) { const x = Z.land[c]; if (m < 0 || !x || !x.be) delete G.I[c].zz; else { G.I[c].zz = x.be[m] === '1' ? 1 : 0; if (G.I[c].zz && !G.I[c].off) gut.push(x); } }
    e.hidden = m < 0;
    if (m >= 0) { $('summary', e).innerHTML = `<i></i>${gut.length} Länder passen im ${MONL[m]}`; $('div', e).innerHTML = gut.sort((a, b) => a.n.localeCompare(b.n, 'de')).map(x => `<a href="#${esc(x.s)}">${esc(x.n)}</a>`).join(''); }
    dispatchEvent(new Event('resize')); /* Globus neu zeichnen */
  }).catch(() => { w.value = ''; }));
  e.addEventListener('click', x => { if (x.target.closest('a') && innerWidth <= 720) e.open = false; });
}

/* ---------- Start ---------- */
const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BASIS + 'zusatz.css'; document.head.append(css);
const seite = /\/laender\/([a-z0-9-]+)\.html$/.exec(location.pathname), panel = $('#panel');
if (seite && seite[1] !== 'index') landSeite(seite[1]);
else if (panel) {
  new MutationObserver(() => panelZusatz(panel)).observe(panel, { childList: true }); panelZusatz(panel);
  const mini = $('#tripmini'); if (mini) {
    let w = 0; const neu = () => { clearTimeout(w); w = setTimeout(() => daten().then(planKarte, () => {}), 250); };
    new MutationObserver(neu).observe(mini, { childList: true }); addEventListener('storage', neu); neu();
  }
} else if ($('canvas#g')) globus();
})();
