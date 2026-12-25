// Invented departures, used only when no live data can be reached.
import { MESSAGES } from './messages.js';
import { normalize, pickVia } from './stations.js';

const MIN = 60_000;
const msg = (code) => ({ type: code < 70 ? 'reason' : 'info', text: MESSAGES.get(code) });

// line, class, first departure minute, interval, platform, stops
const ROUTES = [
  ['ICE 5', 'fern', 2, 60, '7', 'Fulda|Kassel-Wilhelmshöhe|Göttingen|Hannover Hbf|Hamburg Hbf|Hamburg-Altona'],
  ['ICE 9', 'fern', 13, 60, '9', 'Erfurt Hbf|Halle (Saale) Hbf|Berlin Südkreuz|Berlin Hbf|Berlin Gesundbrunnen'],
  ['ICE 6', 'fern', 26, 60, '6', 'Mannheim Hbf|Karlsruhe Hbf|Freiburg (Breisgau) Hbf|Basel Bad Bf|Basel SBB|Zürich HB'],
  ['ICE 7', 'fern', 41, 60, '18', 'Siegburg/Bonn|Köln Hbf|Düsseldorf Hbf|Duisburg Hbf|Essen Hbf|Dortmund Hbf'],
  ['IC 23', 'fern', 34, 120, '12', 'Würzburg Hbf|Nürnberg Hbf|Regensburg Hbf|Passau Hbf|Linz Hbf|Wien Hbf'],
  ['EC 1', 'fern', 52, 120, '8', 'Stuttgart Hbf|Ulm Hbf|Augsburg Hbf|München Hbf|Salzburg Hbf'],
  ['RE 5', 'regio', 8, 60, '3', 'Hanau Hbf|Gelnhausen|Schlüchtern|Fulda|Bebra'],
  ['RE 70', 'regio', 20, 60, '14', 'Groß Gerau-Dornberg|Riedstadt-Goddelau|Gernsheim|Biblis|Mannheim Hbf'],
  ['RB 34', 'regio', 29, 30, '20', 'Bad Vilbel|Niederdorfelden|Nidderau|Altenstadt|Glauburg-Stockheim'],
  ['RB 12', 'regio', 47, 60, '22', 'Höchst|Liederbach|Kelkheim|Königstein (Taunus)'],
  ['S 1', 'sbahn', 4, 15, '101', 'Griesheim|Höchst|Hattersheim|Hochheim|Wiesbaden Hbf'],
  ['S 8', 'sbahn', 9, 15, '102', 'Niederrad|Stadion|Flughafen Regionalbahnhof|Rüsselsheim|Mainz Hbf|Wiesbaden Hbf'],
  ['S 5', 'sbahn', 12, 30, '104', 'Galluswarte|West|Rödelheim|Oberursel|Bad Homburg|Friedrichsdorf'],
];

const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

export function demoBoard(eva, stationName, now = Date.now()) {
  const own = normalize(stationName);
  const list = [];
  for (const [line, cls, first, every, platform, stopList] of ROUTES) {
    const stops = stopList.split('|').filter((s) => normalize(s) !== own);
    const step = every * MIN;
    const start = Math.floor((now - 60 * MIN) / step) * step + first * MIN;
    for (let planned = start; planned < now + 150 * MIN; planned += step) {
      const id = `demo-${eva}-${line}-${planned}`;
      const h = hash(id);
      const roll = h % 100;
      const cancelled = roll < 5;
      const delay = roll >= 65 ? 3 + ((h >>> 8) % (cls === 'fern' ? 35 : 9)) : 0;
      const moved = roll >= 40 && roll < 47 && cls !== 'sbahn';
      const notices = [];
      if (cancelled) notices.push(msg([36, 4, 40][h % 3]));
      else if (delay > 5) notices.push(msg([48, 34, 43, 21, 31][(h >>> 4) % 5]));
      if (!cancelled && cls === 'fern' && (h >>> 12) % 5 === 0) notices.push(msg([80, 90, 85][(h >>> 16) % 3]));
      list.push({
        id, line, number: String(100 + (h % 900)), class: cls, planned, expected: planned + (cancelled ? 0 : delay * MIN),
        realtime: true, cancelled, additional: false, plannedPlatform: platform,
        platform: moved ? String(+platform + 1) : platform,
        destination: stops.at(-1), via: pickVia(stops.slice(0, -1)), stops, notices,
      });
    }
  }
  return list;
}
