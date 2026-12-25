import { loadBoard } from './lib/board.js';
import { getStation, searchStations } from './lib/stations.js';

const TEXT = {
  de: {
    heading: 'Abfahrt', settings: 'Einstellungen', done: 'Fertig', time: 'Zeit', train: 'Zug', dest: 'Ziel', platform: 'Gleis',
    search: 'Bahnhof suchen', recent: 'Zuletzt gewählt', hits: 'Bahnhöfe', none: 'Kein Bahnhof gefunden. Bitte Schreibweise prüfen.',
    classes: 'Züge anzeigen', fern: 'Fernverkehr (ICE, IC, EC)', regio: 'Regionalverkehr (RE, RB)', lang: 'Sprache',
    cancelled: 'Fahrt fällt aus', additional: 'Zusätzlicher Zug', dropped: 'Kein Halt in', stops: 'Halte',
    demo: 'Demodaten: Diese Züge sind erfunden. Live-Daten sind gerade nicht erreichbar.',
    stale: 'Verbindung gestört. Stand:', offline: 'Keine Verbindung zum Server. Neuer Versuch läuft.',
    empty: 'In den nächsten Stunden keine Abfahrten für diese Auswahl.', loading: 'Abfahrten werden geladen …', updated: 'Stand', source: 'Quelle: Deutsche Bahn. Inoffizielle Anzeige, Angaben ohne Gewähr.',
  },
  zh: {
    heading: '出發', settings: '設定', done: '完成', time: '時間', train: '車次', dest: '目的地', platform: '月台',
    search: '搜尋車站', recent: '最近選擇', hits: '車站', none: '找不到車站，請檢查拼字。',
    classes: '顯示列車', fern: '長途列車（ICE、IC、EC）', regio: '區域列車（RE、RB）', lang: '語言',
    cancelled: '列車取消', additional: '加開列車', dropped: '不停靠', stops: '停靠站',
    demo: '示範資料：以下列車皆為虛構，目前無法取得即時資料。',
    stale: '連線異常，資料時間：', offline: '無法連上伺服器，正在重試。',
    empty: '接下來幾小時沒有符合條件的列車。', loading: '正在載入班次…', updated: '更新時間', source: '資料來源：Deutsche Bahn。非官方看板，僅供參考。',
  },
  en: {
    heading: 'Departures', settings: 'Settings', done: 'Done', time: 'Time', train: 'Train', dest: 'Destination', platform: 'Platform',
    search: 'Search for a station', recent: 'Recently chosen', hits: 'Stations', none: 'No station found. Please check the spelling.',
    classes: 'Show trains', fern: 'Long-distance (ICE, IC, EC)', regio: 'Regional (RE, RB)', lang: 'Language',
    cancelled: 'Cancelled', additional: 'Extra train', dropped: 'Does not stop at', stops: 'Stops',
    demo: 'Demo data: these trains are invented. Live data cannot be reached right now.',
    stale: 'Connection problem. Data from', offline: 'Cannot reach the server. Trying again.',
    empty: 'No departures match your selection in the next few hours.', loading: 'Loading departures…', updated: 'Updated', source: 'Source: Deutsche Bahn. Unofficial display, no guarantee of accuracy.',
  },
};
const HTML_LANG = { de: 'de', zh: 'zh-Hant', en: 'en' };
const SUGGESTED = [
  ['8000105', 'Frankfurt (Main) Hbf'], ['8011160', 'Berlin Hauptbahnhof'], ['8000261', 'München Hbf'],
  ['8002549', 'Hamburg Hbf'], ['8000207', 'Köln Hbf'],
].map(([eva, name]) => ({ eva, name }));

const $ = (id) => document.getElementById(id);
const el = (tag, cls, ...content) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.append(...content);
  return node;
};

// Settings live in the browser; ?station=8000261 in the address wins, so a board can be bookmarked.
const browserLang = navigator.language.slice(0, 2);
const settings = { station: SUGGESTED[0], recent: SUGGESTED, classes: ['fern', 'regio', 'sbahn'], lang: browserLang in TEXT ? browserLang : 'en' };
try { Object.assign(settings, JSON.parse(localStorage.getItem('settings'))); } catch { /* storage blocked or damaged: use defaults */ }
const fromUrl = new URLSearchParams(location.search).get('station');
if (/^\d+$/.test(fromUrl ?? '') && fromUrl !== settings.station.eva) settings.station = { eva: fromUrl, name: '' };

function save() {
  try { localStorage.setItem('settings', JSON.stringify(settings)); } catch { /* still works for this visit */ }
}

const t = () => TEXT[settings.lang];
const clockFormat = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const hhmm = (ms) => clockFormat.format(ms).slice(0, 5);

let data = null;
let offline = false;
const open = new Set();

/* ---------- Board ---------- */

function notesFor(d) {
  const parts = [];
  if (d.cancelled) parts.push(t().cancelled);
  if (d.additional) parts.push(t().additional);
  for (const n of d.notices) {
    if (n.type === 'dropped') parts.push(`${t().dropped}: ${n.stops.slice(0, 4).join(', ')}${n.stops.length > 4 ? ' …' : ''}`);
    else parts.push(n.text[settings.lang]);
  }
  return parts.join(' · ');
}

function renderRow(d) {
  const button = el('button', `row${d.cancelled ? ' cancelled' : ''}`);
  button.type = 'button';
  button.dataset.id = d.id;
  button.setAttribute('aria-expanded', open.has(d.id));

  const time = el('span', 'time', el(d.cancelled ? 's' : 'span', '', hhmm(d.planned)));
  if (!d.cancelled && d.expected - d.planned >= 60_000) time.append(el('span', 'new', hhmm(d.expected)));

  const train = el('span', 'train', el('span', d.class === 'sbahn' ? 'pill' : '', d.line));
  const dest = el('span', 'dest');
  if (d.via.length) dest.append(el('span', 'via', d.via.join(' – ')));
  dest.append(el('span', 'to', d.destination));

  const moved = !d.cancelled && d.platform !== d.plannedPlatform;
  // "13A-C" is platform 13, sections A to C
  const [, track, sections] = d.platform.match(/^(\d+)\s*([A-Z].*)$/) ?? [null, d.platform, ''];
  const platform = el('span', 'platform', el(d.cancelled ? 's' : 'span', moved ? 'new' : '', track));
  if (sections) platform.append(el('small', '', sections.replace(/\s*-\s*/, '–')));
  if (moved) platform.append(el('small', '', el('s', '', d.plannedPlatform)));

  button.append(time, train, dest, platform);
  const notes = notesFor(d);
  if (notes) button.append(el('span', 'notes', notes));
  if (open.has(d.id)) button.append(el('span', 'stops', `${t().stops}: ${d.stops.join(' – ')}`));
  button.addEventListener('click', () => {
    if (!open.delete(d.id)) open.add(d.id);
    renderBoard();
  });
  return el('li', '', button);
}

function renderBoard() {
  const focused = document.activeElement?.dataset?.id;
  const now = Date.now();
  const rows = (data?.departures ?? []).filter((d) => settings.classes.includes(d.class) && d.expected >= now - 45_000);
  $('board').replaceChildren(...rows.map(renderRow));
  if (focused) [...$('board').querySelectorAll('button')].find((b) => b.dataset.id === focused)?.focus();

  $('empty').hidden = rows.length > 0;
  $('empty').textContent = data ? t().empty : offline ? '' : t().loading;

  const status = offline ? t().offline : data?.source === 'demo' ? t().demo : data?.source === 'stale' ? `${t().stale} ${hhmm(data.updated)}` : '';
  $('status').hidden = !status;
  if ($('status').textContent !== status) $('status').textContent = status;
  $('foot').textContent = data && data.source !== 'demo' ? `${t().updated} ${hhmm(data.updated)}. ${t().source}` : '';
}

function renderText() {
  const s = t();
  document.documentElement.lang = HTML_LANG[settings.lang];
  const labels = {
    heading: s.heading, openLabel: s.settings, cTime: s.time, cTrain: s.train, cDest: s.dest, cPlatform: s.platform,
    sTitle: s.settings, close: s.done, qLabel: s.search, classLabel: s.classes, fern: s.fern, regio: s.regio, langLabel: s.lang,
    station: settings.station.name,
  };
  for (const [id, text] of Object.entries(labels)) $(id).textContent = text;
  $('open').setAttribute('aria-label', s.settings);
  document.title = `${settings.station.name || s.heading} – ${s.heading}`;
  renderBoard();
}

/* ---------- Loading ---------- */

let request;
async function refresh() {
  const own = request = {}; // a newer request makes this one obsolete
  try {
    const station = getStation(settings.station.eva);
    if (!station) return choose(SUGGESTED[0]); // unknown number in the address
    const next = await loadBoard(station);
    if (own !== request) return;
    data = next;
    offline = false;
    if (settings.station.name !== data.station.name) { settings.station = data.station; renderText(); }
  } catch {
    if (own !== request) return;
    offline = true;
  }
  renderBoard();
}

function choose(station) {
  settings.station = station;
  settings.recent = [station, ...settings.recent.filter((s) => s.eva !== station.eva)].slice(0, 8);
  save();
  history.replaceState(null, '', `?station=${station.eva}`);
  data = null;
  open.clear();
  renderText();
  scrollTo(0, 0);
  refresh();
}

/* ---------- Settings ---------- */

function showStations(list, label) {
  $('listLabel').textContent = list.length ? label : t().none;
  $('results').replaceChildren(...list.map((s) => {
    const b = el('button', '', s.name);
    b.type = 'button';
    if (s.eva === settings.station.eva) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', () => { choose(s); $('settings').close(); });
    return el('li', '', b);
  }));
}

function search() {
  const q = $('q').value.trim();
  if (q) showStations(searchStations(q), t().hits);
  else showStations(settings.recent, t().recent);
}

function openSettings() {
  $('q').value = '';
  search();
  $('settings').showModal();
}

$('open').addEventListener('click', openSettings);
$('close').addEventListener('click', () => $('settings').close());
$('settings').addEventListener('click', (e) => { if (e.target === $('settings')) $('settings').close(); });
$('q').addEventListener('input', search);
$('q').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && $('q').value.trim()) $('results').querySelector('button')?.click();
});
for (const box of $('classes').querySelectorAll('input')) {
  box.checked = settings.classes.includes(box.value);
  box.addEventListener('change', () => {
    settings.classes = [...$('classes').querySelectorAll('input:checked')].map((b) => b.value);
    save();
    renderBoard();
  });
}
for (const radio of $('langs').querySelectorAll('input')) {
  radio.checked = settings.lang === radio.value;
  radio.addEventListener('change', () => { settings.lang = radio.value; save(); renderText(); search(); });
}

/* ---------- Clock ---------- */

for (let i = 0; i < 60; i++) {
  const big = i % 5 === 0;
  const tick = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  const [w, h] = big ? [3.6, 11] : [1.4, 4];
  for (const [k, v] of Object.entries({ x: -w / 2, y: -47, width: w, height: h, fill: '#111', transform: `rotate(${i * 6})` })) tick.setAttribute(k, v);
  $('ticks').append(tick);
}
function tick() {
  const [h, m, s] = clockFormat.format(Date.now()).split(':').map(Number);
  $('digital').textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  $('h').setAttribute('transform', `rotate(${h * 30 + m / 2})`);
  $('m').setAttribute('transform', `rotate(${m * 6})`);
  $('s').setAttribute('transform', `rotate(${s * 6})`);
}

renderText();
tick();
setInterval(tick, 1000);
refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 30_000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
