import { parseXml, child, children } from './xml.js';
import { parseTime, hourSlice } from './time.js';
import { MESSAGES, REVOKES } from './messages.js';
import { linkedStations, pickVia, normalize } from './stations.js';

const HOUR = 3600_000;
// Public timetable feed behind the station displays; it allows requests from any web page.
const BASE = 'https://iris.noncd.db.de/iris-tts/timetable';

const cache = new Map();

/** Fetch with caching; simultaneous requests for one URL share a single call. */
function load(path, ttl) {
  const now = Date.now();
  const hit = cache.get(path);
  if (hit && hit.until > now) return hit.promise;
  for (const [key, entry] of cache) if (entry.until <= now) cache.delete(key);
  const promise = (async () => {
    const res = await fetch(BASE + path, { signal: AbortSignal.timeout(10_000) });
    if (res.status === 404) return parseXml(''); // no trains in this hour
    if (!res.ok) throw new Error(`Timetable service answered ${res.status}`);
    return parseXml(await res.text());
  })();
  cache.set(path, { promise, until: now + ttl });
  promise.catch(() => { if (cache.get(path)?.promise === promise) cache.delete(path); });
  return promise;
}

const path = (s) => (s ? s.split('|').filter(Boolean) : []);

function trainClass(tl) {
  if (tl.c === 'S') return 'sbahn';
  if (tl.f === 'F' || /^(ICE|IC|EC|ECE|RJX?|TGV|NJ|EN|FLX|THA|EST|ES)$/.test(tl.c)) return 'fern';
  return 'regio';
}

function lineName(tl, line) {
  if (trainClass(tl) === 'fern') return `${tl.c} ${tl.n}`;
  if (!line) return `${tl.c} ${tl.n}`;
  return /^\p{L}/u.test(line) ? line.replace(/^(\p{L}+)\s*(\d)/u, '$1 $2') : `${tl.c} ${line}`;
}

function readMessages(nodes) {
  const active = new Map();
  let reason = null;
  const sorted = nodes.map((n) => n.attrs).filter((m) => m.del !== '1' && +m.c > 0)
    .sort((a, b) => (a.ts ?? '').localeCompare(b.ts ?? ''));
  for (const { t, c } of sorted) {
    if (t === 'd') reason = +c;
    if (t !== 'q') continue;
    for (const code of REVOKES[c] ?? []) active.delete(code);
    if (MESSAGES.has(+c)) active.set(+c, MESSAGES.get(+c));
  }
  return { reason: MESSAGES.get(reason), quality: [...active.values()] };
}

/** Merge planned stops with the latest changes into departures. */
export function buildDepartures(planRoots, changeRoots) {
  const stops = new Map();
  for (const root of planRoots) {
    for (const s of children(child(root, 'timetable'), 's')) stops.set(s.attrs.id, { plan: s });
  }
  for (const root of changeRoots) {
    for (const s of children(child(root, 'timetable'), 's')) {
      stops.set(s.attrs.id, { ...stops.get(s.attrs.id), change: s });
    }
  }

  const departures = [];
  for (const [id, { plan, change }] of stops) {
    const tl = (child(change, 'tl') ?? child(plan, 'tl'))?.attrs;
    const changed = child(change, 'dp');
    const dp = { ...child(plan, 'dp')?.attrs, ...changed?.attrs };
    const planned = parseTime(dp.pt);
    if (!tl || !planned || dp.hi === '1') continue;

    const cancelled = dp.cs === 'c';
    const plannedStops = path(dp.ppth);
    const currentStops = !cancelled && dp.cpth ? path(dp.cpth) : plannedStops;
    if (!currentStops.length) continue;
    const expected = cancelled ? planned : parseTime(dp.ct) ?? planned;
    const { reason, quality } = readMessages([...children(change, 'm'), ...children(changed, 'm')]);

    const now = new Set(currentStops.map(normalize));
    const dropped = plannedStops.filter((s) => !now.has(normalize(s)));
    const notices = [];
    if (reason && (cancelled || expected > planned || dropped.length)) notices.push({ type: 'reason', text: reason });
    if (dropped.length) notices.push({ type: 'dropped', stops: dropped });
    if (!cancelled) notices.push(...quality.map((text) => ({ type: 'info', text })));

    departures.push({
      id, line: lineName(tl, dp.l), number: tl.n, class: trainClass(tl),
      planned, expected, realtime: Boolean(dp.ct), cancelled,
      additional: dp.ps === 'a' || dp.cs === 'a',
      platform: dp.cp || dp.pp || '', plannedPlatform: dp.pp || dp.cp || '',
      destination: currentStops.at(-1), via: pickVia(currentStops.slice(0, -1)), stops: currentStops,
      notices,
    });
  }
  return departures;
}

async function loadStation(eva, now) {
  // The previous hour is included so that delayed trains stay on the board.
  const slices = [-1, 0, 1, 2].map((h) => hourSlice(now + h * HOUR));
  const [changes, ...plans] = await Promise.all([
    load(`/fchg/${eva}`, 30_000),
    ...slices.map((s) => load(`/plan/${eva}/${s}`, 3 * HOUR)),
  ]);
  return buildDepartures(plans, [changes]);
}

export async function liveBoard(eva, now = Date.now()) {
  // Underground and S-Bahn levels have numbers of their own; the board still works if one of them fails.
  const [main, ...linked] = await Promise.allSettled([eva, ...linkedStations(eva)].map((id) => loadStation(id, now)));
  if (main.status === 'rejected') throw main.reason;
  const all = [main, ...linked].flatMap((r) => r.value ?? []);
  // Coupled trains with the same line and destination are one departure for passengers.
  const seen = new Set();
  return upcoming(all.filter((d) => {
    const key = [d.planned, d.expected, d.line, d.destination, d.platform, d.cancelled].join('|');
    return !seen.has(key) && seen.add(key);
  }), now);
}

export function upcoming(departures, now) {
  return departures.filter((d) => d.expected >= now - 45_000 && d.planned < now + 3 * HOUR)
    .sort((a, b) => a.planned - b.planned || a.line.localeCompare(b.line))
    .slice(0, 120);
}
