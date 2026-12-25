import { liveBoard, upcoming } from './iris.js';
import { demoBoard } from './demo.js';

const STALE_LIMIT = 15 * 60_000;
const lastGood = new Map();

/** Live departures; after a failure the last good ones, and only then invented ones (marked as "demo"). */
export async function loadBoard(station) {
  const now = Date.now();
  const reply = (source, updated, departures) => ({ station: { eva: station.eva, name: station.name }, source, updated, departures });
  try {
    const departures = await liveBoard(station.eva, now);
    lastGood.set(station.eva, { departures, updated: now });
    return reply('live', now, departures);
  } catch (error) {
    console.warn(`${station.name}: ${error.message}`);
    const old = lastGood.get(station.eva);
    if (old && now - old.updated < STALE_LIMIT) return reply('stale', old.updated, upcoming(old.departures, now));
    return reply('demo', now, upcoming(demoBoard(station.eva, station.name, now), now));
  }
}
