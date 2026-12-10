// -----------------------------------------------------------------------------
// The line status, from Guelph Transit GTFS-Realtime service alerts.
// -----------------------------------------------------------------------------

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  boundMessage,
  classifyAlert,
  fetchLineStatus,
  isActive,
  LINE_STATUS,
  MAX_MESSAGE,
  parseAlerts,
  pickText,
} from '../src/api/lines.js';
import { clearRealtimeCache } from '../src/api/realtime.js';
import { decodeAlerts } from '../src/api/gtfsRealtime.js';
import { normalizeConfig } from '../src/config.js';
import { NETWORK } from '../src/network.js';
import { alertsFeed, lineAlert, routeOf } from './helpers/fixtures.js';
import { restoreFetch, stubFetch } from './helpers/stubFetch.js';

const NOW_MS = 1_760_100_000_000;
const NOW = NOW_MS / 1000;
const ALERTS = new URL(NETWORK.realtime.alertsUrl).pathname;

const statuses = (status) => Object.fromEntries(status.lines.map((line) => [line.id, line.status]));
const read = (alerts, language = 'en') =>
  parseAlerts(decodeAlerts(alertsFeed(alerts)), { language, now: NOW_MS });

beforeEach(() => clearRealtimeCache());
afterEach(() => restoreFetch());

test('no alert: every line runs normally', () => {
  const status = read([]);
  assert.ok(status.lines.every((line) => line.status === LINE_STATUS.NORMAL && !line.message));
  assert.deepEqual(
    status.lines.map((line) => line.id),
    ['mainline'],
  );
});

test('a line alert disrupts its line only, with its message', () => {
  const status = read([lineAlert('mainline')], 'fr');
  assert.equal(statuses(status).mainline, LINE_STATUS.DISRUPTED);
  // No French text: the English one rather than nothing.
  assert.equal(status.lines[0].message, '99 Mainline: no service between two stops.');
  // An alert of another route leaves the Mainline running.
  const other = read([lineAlert('other', 'No service on the 1')]);
  assert.equal(statuses(other).mainline, LINE_STATUS.NORMAL);
});

test('accessibility, no-effect and future alerts leave the line running', () => {
  const status = read([
    // An elevator: an accessibility issue.
    lineAlert('mainline', 'Elevator out of service at the terminal', { effect: 11 }),
    // Next weekend's closure, announced today.
    lineAlert('mainline', 'Weekend closure', {
      activePeriods: [{ start: NOW + 86_400 * 5, end: NOW + 86_400 * 6 }],
    }),
  ]);
  assert.ok(status.lines.every((line) => line.status === LINE_STATUS.NORMAL));
});

test('Guelph Transit names its stop closures by route and stops: a notice on the line', () => {
  // The way the live feed writes them (2026-12-10): effect 4 (DETOUR), each
  // entity a route AND a stop, never the route alone.
  const status = read([
    lineAlert('mainline', 'Stop closure on 99 Mainline Northbound', {
      effect: 4,
      informedEntities: [
        { routeId: routeOf('mainline'), stopId: '1606' },
        { routeId: routeOf('mainline'), stopId: '6085' },
      ],
    }),
  ]);
  assert.equal(statuses(status).mainline, LINE_STATUS.NOTICE);
  assert.equal(status.lines[0].message, 'Stop closure on 99 Mainline Northbound');
  // A stop alone (no route) is never a line alert.
  const stopOnly = read([
    lineAlert('mainline', 'Shelter repair', { effect: 4, informedEntities: [{ stopId: '1606' }] }),
  ]);
  assert.equal(statuses(stopOnly).mainline, LINE_STATUS.NORMAL);
});

test('a closed stop is a notice for the line, never a disruption of all of it', () => {
  const entities = [{ routeId: routeOf('mainline'), stopId: '1606' }];
  for (const severity of [{ effect: 1 }, { effect: 2 }, { effect: 4, severity: 4 }]) {
    const status = read([
      lineAlert('mainline', 'Stop 1606 closed', { ...severity, informedEntities: entities }),
    ]);
    assert.equal(statuses(status).mainline, LINE_STATUS.NOTICE, JSON.stringify(severity));
  }
  // The same alert on the route alone disrupts the line; one route entity
  // among the stop ones is enough.
  assert.equal(
    statuses(read([lineAlert('mainline', 'No service')])).mainline,
    LINE_STATUS.DISRUPTED,
  );
  const both = read([
    lineAlert('mainline', 'No service', {
      informedEntities: [{ routeId: routeOf('mainline') }, ...entities],
    }),
  ]);
  assert.equal(statuses(both).mainline, LINE_STATUS.DISRUPTED);
});

test('a detour is a notice, the worst status wins, messages of that status only', () => {
  const status = read([
    lineAlert('mainline', 'Detour on 99 Mainline Southbound', {
      effect: 4,
      informedEntities: [{ routeId: routeOf('mainline'), stopId: '1606' }],
    }),
    lineAlert('mainline', 'No service between Guelph Central Station and Stone Road Mall.'),
  ]);
  const line = status.lines.find((entry) => entry.id === 'mainline');
  assert.equal(line.status, LINE_STATUS.DISRUPTED);
  assert.equal(line.message, 'No service between Guelph Central Station and Stone Road Mall.');
});

test('a long message is cut at a word, within the bound', () => {
  const words = Array.from({ length: 200 }, (_, index) => `word${index}`).join(' ');
  const [line] = read([lineAlert('mainline', words)]).lines;
  assert.ok(line.message.length <= MAX_MESSAGE, `length ${line.message.length}`);
  assert.ok(line.message.length > MAX_MESSAGE - 20);
  assert.ok(line.message.endsWith('…'));
  assert.equal(boundMessage('short'), 'short');
  assert.equal(boundMessage('x'.repeat(MAX_MESSAGE)), 'x'.repeat(MAX_MESSAGE));
  assert.equal(boundMessage('x'.repeat(MAX_MESSAGE + 1)).length, MAX_MESSAGE);
});

test('an alert naming a route_id no table knows: the lines it does not mark are unknown', () => {
  const unknownRoute = {
    effect: 4,
    informedEntities: [{ routeId: '999999' }],
    headerText: [{ text: 'Detour on a route of the next service change', language: 'en' }],
  };
  // The Mainline may be the unknown route: never "normal".
  assert.equal(statuses(read([unknownRoute])).mainline, LINE_STATUS.UNKNOWN);
  // With its own notice, the notice stands.
  const status = read([lineAlert('mainline', 'Detour on 99', { effect: 4 }), unknownRoute]);
  assert.equal(statuses(status).mainline, LINE_STATUS.NOTICE);
  // Named with a stop, as Guelph Transit writes them: unknown too.
  const withStop = read([{ effect: 4, informedEntities: [{ routeId: '999999', stopId: '1606' }] }]);
  assert.equal(statuses(withStop).mainline, LINE_STATUS.UNKNOWN);
});

test('helpers: texts, periods, effects', () => {
  const texts = [
    { text: 'Hello', language: 'en-CA' },
    { text: 'Bonjour', language: 'fr' },
  ];
  assert.equal(pickText(texts, 'fr'), 'Bonjour');
  assert.equal(pickText(texts, 'en'), 'Hello');
  assert.equal(pickText([{ text: 'Only' }], 'fr'), 'Only');
  assert.equal(pickText(undefined, 'fr'), '');
  assert.equal(isActive({ activePeriods: [] }, NOW), true);
  assert.equal(isActive({ activePeriods: [{ start: NOW - 10 }] }, NOW), true);
  assert.equal(isActive({ activePeriods: [{ end: NOW - 10 }] }, NOW), false);
  assert.equal(classifyAlert({ effect: 3 }), LINE_STATUS.DISRUPTED);
  assert.equal(classifyAlert({ effect: 7, severity: 4 }), LINE_STATUS.DISRUPTED);
  assert.equal(classifyAlert({ effect: 7 }), LINE_STATUS.NOTICE);
});

test('the status is read from the open alerts feed, without a key', async () => {
  const calls = stubFetch({ [ALERTS]: alertsFeed([lineAlert('mainline')]) });
  const status = await fetchLineStatus(normalizeConfig(), { now: NOW_MS });
  assert.equal(statuses(status).mainline, LINE_STATUS.DISRUPTED);
  assert.equal(calls[0].url, NETWORK.realtime.alertsUrl);
  // An open data server may refuse a strict protobuf Accept header (HTTP 406).
  assert.match(calls[0].headers.Accept, /\*\/\*/);
});
