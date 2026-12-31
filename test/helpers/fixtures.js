// -----------------------------------------------------------------------------
// Payloads shared by the suites. The Transitous ones follow
// api.transitous.org (trimmed to the fields the integration reads); the
// alerts are GTFS-Realtime, encoded by the test encoder.
//
// Stops are network landmarks of the stop table (gtfs/stops.json, Guelph
// Transit GTFS of 2026-11), where the key is the stop code of the sign (equal
// to the stop_id at Guelph Transit):
//   103    Gordon at Kortright southbound     (routes 99 Mainline, 1, 7…)
//   1606   Gordon at Stone southbound         (routes 99, 1, 6, 7)
//   6085   Gordon at Oak southbound           (routes 99, 1, 7)
//   5833   Guelph Central Station Platform 1  (route 12)
// Route ids are renumbered at every service change: 2991 is the 1
// (Edinburgh College), 3016 the 99 (Mainline), 2994 the 12 (Delhi), in the
// table shipped in gtfs/routes.json.
// -----------------------------------------------------------------------------

import assert from 'node:assert/strict';
import { NETWORK } from '../../src/network.js';
import { encodeFeed } from './gtfsRealtimeEncoder.js';

// --- Service alerts ------------------------------------------------------------

/**
 * The route_id of a line of NETWORK.lines, in the shipped route table;
 * `other`: the 1, a route that is not a watched line.
 */
export const routeOf = (lineId) =>
  ({ mainline: '3016', other: '2991' })[lineId] ??
  assert.fail(`no route_id for the line ${lineId}`);

/** An alert about a whole line, the way Guelph Transit writes them. */
export function lineAlert(lineId, text = '99 Mainline: no service between two stops.', extra = {}) {
  return {
    effect: 1, // NO_SERVICE
    severity: 3,
    informedEntities: [{ routeId: routeOf(lineId) }],
    headerText: [{ text, language: 'en' }],
    ...extra,
  };
}

/**
 * An alerts feed, encoded. Dated now by default: a feed older than 10 minutes
 * makes every line unknown (src/api/lines.js).
 */
export function alertsFeed(alerts = [], timestamp = Math.floor(Date.now() / 1000)) {
  return encodeFeed({
    timestamp,
    entities: alerts.map((alert, index) => ({ id: `alert-${index}`, alert })),
  });
}

// --- Transitous ---------------------------------------------------------------

/**
 * /v5/stoptimes for one stop: departures `minutes` from `now` (ms). The
 * default route is the 1, leaving from Gordon at Kortright southbound.
 */
export function stopTimesPayload(now, entries) {
  const iso = (ms) => new Date(ms).toISOString();
  const prefix = NETWORK.transitousPrefix;
  return {
    stopTimes: entries.map(
      (
        {
          minutes,
          routeId = '2991',
          shortName = '01',
          headsign = 'Downtown',
          stopId = '103',
          delayMinutes = 0,
          cancelled = false,
          realTime = false,
          pickupType = 'NORMAL',
          tripId,
          date = '20261011',
          startTime = '04:31',
        },
        index,
      ) => ({
        place: {
          name: 'Gordon at Kortright southbound',
          stopId: `${prefix}${stopId}`,
          departure: iso(now + (minutes + delayMinutes) * 60_000),
          scheduledDeparture: iso(now + minutes * 60_000),
          pickupType,
        },
        realTime,
        headsign,
        tripId: `${date}_${startTime}_${prefix}${tripId ?? `T${index}`}`,
        routeId: `${prefix}${routeId}`,
        routeShortName: shortName,
        cancelled,
        tripCancelled: false,
      }),
    ),
  };
}
