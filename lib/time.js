// Railway timestamps are "YYMMDDHHmm" in German local time.
const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin', hourCycle: 'h23',
  year: '2-digit', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});

function berlinParts(ms) {
  return Object.fromEntries(fmt.formatToParts(ms).map((p) => [p.type, p.value]));
}

function offset(ms) {
  const p = berlinParts(ms);
  return Date.UTC(2000 + +p.year, p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(ms / 60000) * 60000;
}

export function parseTime(s) {
  if (!/^\d{10}$/.test(s ?? '')) return null;
  const n = (i) => +s.slice(i, i + 2);
  const wall = Date.UTC(2000 + n(0), n(2) - 1, n(4), n(6), n(8));
  // Second pass settles the hours next to a daylight saving change.
  return wall - offset(wall - offset(wall));
}

/** Path segment of an hourly timetable slice, e.g. "261224/16". */
export function hourSlice(ms) {
  const p = berlinParts(ms);
  return `${p.year}${p.month}${p.day}/${p.hour}`;
}
