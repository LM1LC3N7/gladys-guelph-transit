// -----------------------------------------------------------------------------
// The operator's real-time client: departures, the shared feed cache, the
// stop table mapping, the refusals.
// -----------------------------------------------------------------------------

import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig } from '../src/config.js';
import {
  clearRealtimeCache,
  DEAD_FEED_SECONDS,
  FEED_GONE_MESSAGE,
  FEED_REFUSED_MESSAGE,
  FUTURE_TOLERANCE_SECONDS,
  getTripUpdates,
  readFeed,
  looksLikeDocument,
  realtimeErrorFor,
  RealtimeApiError,
  redact,
  setPolledStops,
  STALE_FEED_MAX_MS,
  FEED_REBUILD_MS,
  FEED_GATE_MAX_WAIT_MS,
} from '../src/api/realtime.js';
import { fetchBoard } from '../src/api/board.js';
import { clearTransitousCache } from '../src/api/transitous.js';
import { GtfsRealtimeDecodeError } from '../src/api/gtfsRealtime.js';
import { NETWORK } from '../src/network.js';
import { encodeFeed } from './helpers/gtfsRealtimeEncoder.js';
import { clearPauses } from '../src/api/http.js';
import { restoreFetch, stubFetch } from './helpers/stubFetch.js';

const NOW_MS = 1_760_100_000_000;
const NOW = NOW_MS / 1000;
const FEED = new URL(NETWORK.realtime.tripUpdatesUrl).pathname;

// 103 is Gordon at Kortright southbound, served by the 1 (route_id 2991) and the 99
// Mainline (3016); 5833 is Guelph Central Station Platform 1, served by the 12
// (2994). No key: the feeds are open.
const config = normalizeConfig({ stops: '103, 103@99, 5833' });

function feed() {
  return encodeFeed({
    timestamp: NOW,
    entities: [
      {
        tripUpdate: {
          trip: { tripId: 'late', routeId: '2991' },
          stopTimeUpdates: [{ stopId: '103', departure: { time: NOW + 600, delay: 400 } }],
        },
      },
      {
        tripUpdate: {
          trip: { tripId: 'soon', routeId: '3016' },
          stopTimeUpdates: [
            { stopId: '103', arrival: { time: NOW + 125 } },
            { stopId: '99999', arrival: { time: NOW + 300 } },
          ],
        },
      },
      {
        tripUpdate: {
          trip: { tripId: 'nine', routeId: '2994' },
          stopTimeUpdates: [{ stopId: '5833', arrival: { time: NOW + 60 } }],
        },
      },
      {
        tripUpdate: {
          trip: { tripId: 'cancelled', routeId: '2991', scheduleRelationship: 3 },
          stopTimeUpdates: [{ stopId: '103', arrival: { time: NOW + 200 } }],
        },
      },
      {
        tripUpdate: {
          trip: { tripId: 'skips', routeId: '2991' },
          stopTimeUpdates: [
            { stopId: '103', scheduleRelationship: 1, arrival: { time: NOW + 90 } },
          ],
        },
      },
      {
        tripUpdate: {
          trip: { tripId: 'gone', routeId: '2991' },
          stopTimeUpdates: [{ stopId: '103', arrival: { time: NOW - 120 } }],
        },
      },
    ],
  });
}

/** The departures of a board (the timetable does not answer: the feed alone). */
const fetchDepartures = async (...args) => (await fetchBoard(...args)).departures;

/** The requests to the operator (the others ask for the timetable). */
const feedReads = (calls) => calls.filter(({ url }) => url.includes(FEED));

beforeEach(() => {
  clearRealtimeCache();
  clearTransitousCache();
});
afterEach(() => restoreFetch());

test('departures are mapped from stop codes, named, sorted and filtered', async () => {
  stubFetch({ [FEED]: feed() });
  const [stop, stopRoute411, other] = config.watched.stops;

  const board = await fetchDepartures(config, stop, { now: NOW_MS, mono: NOW_MS });
  assert.deepEqual(
    board.map((departure) => [departure.tripId, departure.route, departure.minutes]),
    [
      ['soon', '99', 2],
      ['late', '1', 10],
    ],
  );
  assert.equal(board[1].delaySeconds, 400);
  assert.equal(board[0].realtime, true);

  // The route filter keeps the 99 and drops the 1 calling at the same stop.
  const filtered = await fetchDepartures(config, stopRoute411, { now: NOW_MS, mono: NOW_MS });
  assert.deepEqual(
    filtered.map((departure) => departure.tripId),
    ['soon'],
  );

  // The route label is the short name of the route_id, without its zeros.
  const nine = await fetchDepartures(config, other, { now: NOW_MS, mono: NOW_MS });
  assert.deepEqual(
    nine.map((departure) => [departure.route, departure.minutes]),
    [['12', 1]],
  );
});

test('one read of the open feed serves every stop', async () => {
  const calls = stubFetch({ [FEED]: feed() });
  for (const stop of config.watched.stops) {
    await fetchDepartures(config, stop, { now: NOW_MS, mono: NOW_MS });
  }
  await fetchDepartures(config, config.watched.stops[0], {
    now: NOW_MS + 20_000,
    mono: NOW_MS + 20_000,
  });
  assert.equal(feedReads(calls).length, 1);
  assert.equal(feedReads(calls)[0].url, NETWORK.realtime.tripUpdatesUrl);
  assert.match(feedReads(calls)[0].headers['User-Agent'], /^gladys-guelph-transit\//);

  // A new interval reads again; so does a forced fresh read.
  await fetchDepartures(config, config.watched.stops[0], {
    now: NOW_MS + 60_000,
    mono: NOW_MS + 60_000,
  });
  await getTripUpdates(config, { now: NOW_MS + 61_000, mono: NOW_MS + 61_000, fresh: true });
  assert.equal(feedReads(calls).length, 3);
});

test('a stop the configuration does not list (a suggestion) is decoded too', async () => {
  stubFetch({ [FEED]: feed() });
  const typedNothing = normalizeConfig();
  const suggested = { id: '103', routes: [], name: null };
  setPolledStops([suggested]);
  const board = await fetchDepartures(typedNothing, suggested, { now: NOW_MS, mono: NOW_MS });
  assert.equal(board.length, 2);
});

test('a feed served cut short or empty: the last good read stands in a while', async () => {
  const whole = feed();
  let served = whole;
  stubFetch({ [FEED]: () => served });
  const [stop] = config.watched.stops;
  assert.equal((await fetchDepartures(config, stop, { now: NOW_MS, mono: NOW_MS })).length, 2);

  // The portal serves the file cut short, then empty, while rewriting it.
  served = { status: 200, body: whole.subarray(0, 40) };
  assert.equal(
    (await fetchDepartures(config, stop, { now: NOW_MS + 60_000, mono: NOW_MS + 60_000 })).length,
    2,
  );
  served = new Uint8Array(0);
  assert.equal(
    (await fetchDepartures(config, stop, { now: NOW_MS + 120_000, mono: NOW_MS + 120_000 })).length,
    2,
  );

  // Too old to stand in: the failure shows.
  await assert.rejects(
    fetchDepartures(config, stop, {
      now: NOW_MS + STALE_FEED_MAX_MS + 1000,
      mono: NOW_MS + STALE_FEED_MAX_MS + 1000,
    }),
    GtfsRealtimeDecodeError,
  );
  // Without a good read before, it shows at once.
  clearRealtimeCache();
  await assert.rejects(
    fetchDepartures(config, stop, { now: NOW_MS, mono: NOW_MS }),
    GtfsRealtimeDecodeError,
  );
});

test('an open feed refused is not about a key: access restricted, said as such', async () => {
  stubFetch({ [FEED]: { status: 403, body: 'Forbidden: key' } });
  await assert.rejects(
    fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: NOW_MS }),
    (err) => {
      assert.equal(err.status, 403);
      assert.deepEqual(err.userMessage, FEED_REFUSED_MESSAGE);
      assert.doesNotMatch(err.userMessage.en, /key/i);
      assert.doesNotMatch(err.userMessage.fr, /clé/i);
      return true;
    },
  );
  assert.deepEqual(realtimeErrorFor(401, '', 'x').userMessage, FEED_REFUSED_MESSAGE);
  assert.equal(realtimeErrorFor(503, 'Service Unavailable', 'x').userMessage, undefined);
});

test('a withdrawn feed (404, 410, a web page) says so, never an empty board', async () => {
  for (const answer of [
    { status: 404, body: '<html>Not found</html>', headers: { 'Content-Type': 'text/html' } },
    { status: 410, body: '' },
    {
      status: 200,
      body: '<!DOCTYPE html><html><body>Open Data Hub</body></html>',
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    },
  ]) {
    clearRealtimeCache();
    stubFetch({ [FEED]: answer });
    await assert.rejects(
      fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: NOW_MS }),
      (err) => {
        assert.ok(err instanceof RealtimeApiError, String(err));
        assert.deepEqual(err.userMessage, FEED_GONE_MESSAGE);
        return true;
      },
      `HTTP ${answer.status}`,
    );
  }
  // A web page announced as such is not read at all, whatever its body.
  clearRealtimeCache();
  stubFetch({
    [FEED]: { status: 200, body: 'Service unavailable', headers: { 'Content-Type': 'text/html' } },
  });
  await assert.rejects(
    fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: NOW_MS }),
    (err) => err instanceof RealtimeApiError && err.userMessage === FEED_GONE_MESSAGE,
  );
  // A web page or an error document without its Content-Type (or served as
  // octet-stream) is no feed either: the feed gone, not a feed cut short.
  for (const body of [
    '<!DOCTYPE html><html></html>',
    '\n\n  <html><body>Dataset removed</body></html>',
    '<?xml version="1.0"?><Error><Code>NoSuchKey</Code></Error>',
    '<Error><Code>AccessDenied</Code></Error>',
    '{"error":{"code":404,"message":"Item does not exist"}}',
    ' { "status": "error" }',
  ]) {
    for (const headers of [{}, { 'Content-Type': 'application/octet-stream' }]) {
      clearRealtimeCache();
      stubFetch({ [FEED]: { status: 200, body, headers } });
      await assert.rejects(
        fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: NOW_MS }),
        (err) => {
          assert.ok(err instanceof RealtimeApiError, `${body}: ${err}`);
          assert.deepEqual(err.userMessage, FEED_GONE_MESSAGE);
          return true;
        },
      );
    }
  }
  // A real feed is never taken for a document: a header alone, a feed whose
  // header is 60 bytes long ("\n<", the tag then the length), any feed.
  assert.equal(looksLikeDocument(encodeFeed({ timestamp: NOW, entities: [] })), false);
  assert.equal(looksLikeDocument(feed()), false);
  const long = encodeFeed({ timestamp: NOW, version: 'x'.repeat(52), entities: [] });
  assert.deepEqual([...long.subarray(0, 2)], [0x0a, 0x3c]);
  assert.equal(looksLikeDocument(long), false);
  // Other bodies that are not a feed stay decode errors (the last good read
  // may stand in).
  clearRealtimeCache();
  stubFetch({ [FEED]: { status: 200, body: 'Maintenance' } });
  await assert.rejects(
    fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: NOW_MS }),
    GtfsRealtimeDecodeError,
  );
  assert.ok(FEED_GONE_MESSAGE.en.includes(NETWORK.realtime.portal));
  assert.match(FEED_GONE_MESSAGE.fr, /retiré ou déplacé/);
});

test('a feed that has stopped, or is not dated, fails with a message, never a stale board', async () => {
  const [stop] = config.watched.stops;
  const at = (timestamp) =>
    encodeFeed({
      timestamp,
      entities: [
        {
          tripUpdate: {
            trip: { tripId: 'late', routeId: '2991' },
            stopTimeUpdates: [{ stopId: '103', departure: { time: NOW + 300 } }],
          },
        },
      ],
    });
  const read = (timestamp) => {
    clearRealtimeCache();
    stubFetch({ [FEED]: at(timestamp) });
    return fetchDepartures(config, stop, { now: NOW_MS, mono: 0 });
  };
  assert.equal(DEAD_FEED_SECONDS, 10 * 60);
  await assert.rejects(read(NOW - 11 * 60), (err) => {
    assert.ok(err instanceof RealtimeApiError);
    assert.match(err.userMessage.en, /not been updated for 11 min/);
    assert.match(err.userMessage.fr, /depuis 11 min/);
    return true;
  });
  assert.equal((await read(NOW - DEAD_FEED_SECONDS)).length, 1);
  await assert.rejects(read(NOW - DEAD_FEED_SECONDS - 1), RealtimeApiError);
  // Undated, or dated in the future: not believed either.
  for (const timestamp of [undefined, 0, NOW + FUTURE_TOLERANCE_SECONDS + 1, NOW * 1000]) {
    await assert.rejects(
      read(timestamp),
      (err) => err instanceof RealtimeApiError && /is not dated/.test(err.userMessage.en),
      String(timestamp),
    );
  }
  // A clock a little off is not a feed from the future.
  assert.equal((await read(NOW + FUTURE_TOLERANCE_SECONDS)).length, 1);
});

test('a network error is reported, and a key would be redacted', async () => {
  globalThis.fetch = async (url, options) => {
    throw new Error(`connect ECONNREFUSED ${url} ${JSON.stringify(options.headers)}`);
  };
  await assert.rejects(
    fetchDepartures(config, config.watched.stops[0], { now: NOW_MS, mono: NOW_MS }),
    (err) => err instanceof RealtimeApiError && /unreachable/.test(err.message),
  );
  assert.equal(redact('a k3y b k3y', 'k3y'), 'a *** b ***');
  assert.equal(redact('text', ''), 'text');
});

test('a trip on a detour, listed twice, is one departure with its route', async () => {
  stubFetch({
    [FEED]: encodeFeed({
      timestamp: NOW,
      entities: [
        {
          // The detour first: named by the trip it modifies, without a route.
          tripUpdate: {
            trip: { affectedTripId: 'T9' },
            stopTimeUpdates: [{ stopId: '103', arrival: { time: NOW + 300 } }],
          },
        },
        {
          tripUpdate: {
            trip: { tripId: 'T9', routeId: '2991' },
            stopTimeUpdates: [{ stopId: '103', arrival: { time: NOW + 300 } }],
          },
        },
      ],
    }),
  });
  const board = await fetchDepartures(config, config.watched.stops[0], {
    now: NOW_MS,
    mono: NOW_MS,
  });
  assert.deepEqual(
    board.map((departure) => [departure.tripId, departure.route]),
    [['T9', '1']],
  );
});

test('a wall clock set back 4 min neither keeps the feed fresh nor reads it early', async () => {
  const calls = stubFetch({ [FEED]: feed() });
  const stop = config.watched.stops[0];
  await fetchDepartures(config, stop, { now: NOW_MS, mono: 1_000 });
  // 4 min back on the wall clock (more would date the feed in the future), a
  // minute later on the monotonic one: read.
  await fetchDepartures(config, stop, { now: NOW_MS - 240_000, mono: 61_000 });
  assert.equal(feedReads(calls).length, 2);
  // 9 min forward (an hour would make the feed look dead), 10 s later: not read
  // again.
  await fetchDepartures(config, stop, { now: NOW_MS + 540_000, mono: 71_000 });
  assert.equal(feedReads(calls).length, 2);
});

test('the feed is never read again under 27 s, the minimum interval included', async () => {
  const fast = normalizeConfig({ stops: '103', departures_poll_frequency: 10 });
  // 10 s is below the floor: the interval is 30 s.
  assert.equal(fast.departures_poll_frequency, 30);
  const calls = stubFetch({ [FEED]: feed() });
  await getTripUpdates(fast, { now: NOW_MS, mono: 0 });
  // 26 s later: not read again.
  await getTripUpdates(fast, { now: NOW_MS + 26_000, mono: 26_000 });
  assert.equal(calls.length, 1);
  assert.equal(FEED_REBUILD_MS, 27_000);
  // A tick of the 30 s schedule a little early still reads: never a cycle late.
  await getTripUpdates(fast, { now: NOW_MS + 27_000, mono: 27_000 });
  assert.equal(calls.length, 2);
});

test('one feed request at a time: the alerts wait for the TripUpdates, body included', async (t) => {
  // The City of Guelph open data terms: no concurrency.
  const realFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });
  let active = 0;
  let most = 0;
  const order = [];
  globalThis.fetch = async (url) => {
    active += 1;
    most = Math.max(most, active);
    order.push(new URL(String(url)).pathname);
    await new Promise((resolve) => setTimeout(resolve, 20));
    if (String(url).includes('down')) {
      active -= 1;
      throw new TypeError('fetch failed');
    }
    let sent = false;
    const body = new ReadableStream({
      async pull(controller) {
        if (sent) {
          active -= 1;
          controller.close();
          return;
        }
        sent = true;
        await new Promise((resolve) => setTimeout(resolve, 20));
        controller.enqueue(new Uint8Array([1, 2, 3]));
      },
    });
    return new Response(body, { status: 200 });
  };
  const config = normalizeConfig();
  const results = await Promise.allSettled([
    readFeed(config, 'https://feeds.test/down.pb', 'Down'),
    readFeed(config, NETWORK.realtime.tripUpdatesUrl, 'TripUpdates'),
    readFeed(config, NETWORK.realtime.alertsUrl, 'Alerts'),
  ]);
  assert.equal(most, 1);
  // A failed request does not hold the next ones.
  assert.equal(order.length, 3);
  assert.equal(results[0].status, 'rejected');
  assert.ok(results.slice(1).every((result) => result.value?.length === 3));
});

test('a feed request that never settles holds the next one 15 s at most', async (t) => {
  const realFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
    clearRealtimeCache();
  });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const asked = [];
  globalThis.fetch = (url) => {
    asked.push(String(url));
    // The first one hangs (a fetch deaf to its abort signal).
    if (asked.length === 1) return new Promise(() => {});
    return Promise.resolve(new Response(new Uint8Array([7]), { status: 200 }));
  };
  const config = normalizeConfig();
  readFeed(config, NETWORK.realtime.tripUpdatesUrl, 'TripUpdates').catch(() => {});
  const second = readFeed(config, NETWORK.realtime.alertsUrl, 'Alerts');
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(asked.length, 1);
  t.mock.timers.tick(FEED_GATE_MAX_WAIT_MS - 1);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(asked.length, 1);
  t.mock.timers.tick(1);
  assert.deepEqual([...(await second)], [7]);
  assert.equal(asked.length, 2);
});

test('a feed body cut after its headers is said as unreachable, not as a raw timeout', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array([1, 2]));
          controller.error(
            new DOMException('The operation was aborted due to timeout', 'TimeoutError'),
          );
        },
      }),
      { status: 200 },
    );
  try {
    await assert.rejects(readFeed(config, NETWORK.realtime.alertsUrl, 'alerts'), (err) => {
      assert.ok(err instanceof RealtimeApiError, String(err));
      assert.match(err.message, /^Guelph alerts feed unreachable/);
      return true;
    });
  } finally {
    globalThis.fetch = realFetch;
    clearPauses();
  }
});

test('the feed is never read sooner than the network rebuilds it', () => {
  assert.equal(FEED_REBUILD_MS, NETWORK.realtime.rebuildMs);
});
