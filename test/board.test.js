import test from 'node:test';
import assert from 'node:assert/strict';
import { parseXml } from '../lib/xml.js';
import { parseTime, hourSlice } from '../lib/time.js';
import { buildDepartures, upcoming } from '../lib/iris.js';
import { demoBoard } from '../lib/demo.js';
import { searchStations } from '../lib/stations.js';

const plan = parseXml(`<?xml version='1.0'?><timetable station='X'>
<s id="a"><tl f="F" t="p" o="80" c="ICE" n="624"/><ar pt="2612241700" pp="5" ppth="K&#246;ln Hbf"/><dp pt="2612241702" pp="5" ppth="Essen Hbf|Bochum Hbf|Dortmund Hbf"/></s>
<s id="b"><tl f="S" t="p" o="03" c="S" n="30199"/><dp pt="2612241704" pp="8" l="1" ppth="Dortmund Hbf"/></s>
<s id="c"><tl f="N" t="p" o="03" c="RE" n="101"/><dp pt="2612241705" pp="3" l="RE30" ppth="A|B|C"/></s>
<s id="d"><tl f="N" t="p" o="03" c="RB" n="7"/><ar pt="2612241706" pp="3" ppth="A"/></s></timetable>`);
const change = parseXml(`<timetable><s id="a" eva="1"><dp ct="2612241712" cp="6"><m t="d" c="43" ts="2612241600"/><m t="d" c="34" ts="2612241630"/>
<m t="q" c="80" ts="2612241600"/><m t="q" c="84" ts="2612241610"/><m t="q" c="90" ts="2612241610"/></dp></s>
<s id="b"><dp cs="c" cpth="" clt="2612241600"><m t="d" c="36" ts="2612241600"/></dp></s>
<s id="c"><dp cpth="A|B"/></s></timetable>`);
const [ice, s1, re, ...rest] = buildDepartures([plan], [change]);

test('German local time, winter and summer', () => {
  assert.equal(parseTime('2612241700'), Date.UTC(2026, 11, 24, 16));
  assert.equal(parseTime('2607011700'), Date.UTC(2026, 6, 1, 15));
  assert.equal(parseTime('2603290330'), Date.UTC(2026, 2, 29, 1, 30));
  assert.equal(hourSlice(Date.UTC(2026, 11, 31, 23, 5)), '270101/00');
});
test('delay, platform change, newest reason, withdrawn message', () => {
  assert.equal(ice.line, 'ICE 624');
  assert.equal(ice.expected - ice.planned, 10 * 60_000);
  assert.deepEqual([ice.plannedPlatform, ice.platform, ice.destination], ['5', '6', 'Dortmund Hbf']);
  assert.deepEqual(ice.notices.map((n) => n.text.de), ['Defekt an einem Signal', 'Kein gastronomisches Angebot']);
});
test('cancelled train keeps its planned route', () => {
  assert.deepEqual([s1.line, s1.cancelled, s1.destination], ['S 1', true, 'Dortmund Hbf']);
});
test('shortened route shows new destination and dropped stops', () => {
  assert.deepEqual([re.line, re.destination], ['RE 30', 'B']);
  assert.deepEqual(re.notices, [{ type: 'dropped', stops: ['C'] }]);
});
test('arrival-only trains are left out', () => assert.equal(rest.length, 0));
test('station search: umlauts, spelling variants, Chinese names', () => {
  for (const q of ['München Hbf', 'muenchen hbf', 'munchen hbf', '慕尼黑']) assert.equal(searchStations(q)[0].eva, '8000261', q);
  assert.equal(searchStations('法蘭克福中央車站')[0].eva, '8000105');
  assert.equal(searchStations('koeln')[0].eva, '8000207');
  assert.equal(searchStations('柏林')[0].eva, '8011160');
  assert.deepEqual(searchStations('  '), []);
});
test('demo board is stable between refreshes', () => {
  const t = Date.UTC(2026, 11, 24, 16);
  const one = upcoming(demoBoard('8000105', 'Frankfurt (Main) Hbf', t), t);
  assert.ok(one.length > 20);
  assert.deepEqual(upcoming(demoBoard('8000105', 'Frankfurt (Main) Hbf', t + 1000), t), one);
});
