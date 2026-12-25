import rows from '../data/stations.js';
import linked from '../data/linked.js';

// rows: [name, EVA number, importance], most important first


const ALIASES = {
  法蘭克福: 'frankfurt', 法兰克福: 'frankfurt', 柏林: 'berlin', 慕尼黑: 'munchen', munich: 'munchen',
  漢堡: 'hamburg', 汉堡: 'hamburg', 科隆: 'koln', cologne: 'koln', 杜塞道夫: 'dusseldorf', 杜塞尔多夫: 'dusseldorf',
  斯圖加特: 'stuttgart', 斯图加特: 'stuttgart', 紐倫堡: 'nurnberg', 纽伦堡: 'nurnberg', nuremberg: 'nurnberg',
  漢諾威: 'hannover', 汉诺威: 'hannover', hanover: 'hannover', 萊比錫: 'leipzig', 莱比锡: 'leipzig',
  德勒斯登: 'dresden', 德累斯顿: 'dresden', 不來梅: 'bremen', 不来梅: 'bremen', 海德堡: 'heidelberg',
  弗萊堡: 'freiburg', 弗赖堡: 'freiburg', 曼海姆: 'mannheim', 波昂: 'bonn', 波恩: 'bonn', 亞琛: 'aachen', 亚琛: 'aachen',
  多特蒙德: 'dortmund', 埃森: 'essen', 奧格斯堡: 'augsburg', 奥格斯堡: 'augsburg', 福森: 'fussen', 富森: 'fussen',
  羅騰堡: 'rothenburg', 罗滕堡: 'rothenburg', 波茨坦: 'potsdam', 美因茲: 'mainz', 美因茨: 'mainz',
};

/** Same key for "Köln", "Koeln" and "koln"; ignores spaces and punctuation. */
export function normalize(s) {
  return s.toLowerCase().replaceAll('ß', 'ss').normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/([aou])e/g, '$1').replace(/hauptbahnhof/g, 'hbf').replace(/[^\p{L}\p{N}]/gu, '');
}

const stations = rows.map(([name, eva, weight]) => ({
  name, eva, weight, key: normalize(name), words: name.split(/[\s()/.,-]+/).filter(Boolean).map(normalize),
}));
const byEva = new Map(stations.map((s) => [s.eva, s]));
const byKey = new Map(stations.toReversed().map((s) => [s.key, s]));

export const getStation = (eva) => byEva.get(eva);
export const linkedStations = (eva) => linked[eva] ?? [];

export function searchStations(query, limit = 12) {
  let q = query.trim();
  for (const [from, to] of Object.entries(ALIASES)) q = q.toLowerCase().replace(from, `${to} `);
  q = normalize(q.replace(/中央車站|中央车站|總站|总站|火車站|火车站|車站|车站/g, ''));
  if (!q) return [];
  const rank = (s) => s.key === q ? 0 : s.key.startsWith(q) ? 1 : s.words.some((w) => w.startsWith(q)) ? 2 : s.key.includes(q) ? 3 : 9;
  const main = (s) => Number(s.key.endsWith('hbf'));
  return stations.map((s) => [rank(s), s]).filter(([r]) => r < 9)
    .sort((a, b) => a[0] - b[0] || main(b[1]) - main(a[1]) || b[1].weight - a[1].weight)
    .slice(0, limit).map(([, { name, eva }]) => ({ name, eva }));
}

/** The few most important stops, in travel order, for the "via" line. */
export function pickVia(stops, max = 4) {
  if (stops.length <= max) return stops;
  const score = (name, i) => (byKey.get(normalize(name))?.weight ?? 0) + (/Hbf/.test(name) ? 1000 : 0) - i / 100;
  return stops.map((name, i) => ({ name, i, score: score(name, i) }))
    .sort((a, b) => b.score - a.score).slice(0, max).sort((a, b) => a.i - b.i).map((s) => s.name);
}
