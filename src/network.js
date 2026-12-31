// -----------------------------------------------------------------------------
// The transit network this integration serves: Guelph Transit, the bus service
// of the City of Guelph (Ontario), with its 99 Mainline.
//
// Everything that names the operator, its feeds or its lines lives here, so
// the rest of the code reads "the network", "the bike share", "the lines" —
// and the sister integrations (Hamilton Street Railway, York Region Transit,
// MiWay, TransLink, OC Transpo, RTC Québec, TTC, Calgary Transit, ETS
// Edmonton) differ from this one by this file, their gtfs/ folder and their
// texts, not by their logic.
// -----------------------------------------------------------------------------

import { noteRouteId, routeOfTrip, runtimeRouteLabel } from './api/routeTable.js';

/** The Guelph Transit real-time server (Trapeze): open GTFS-Realtime feeds, no key. */
const FEEDS = 'https://glphprdtmgtfs.glphtrpcloud.com/tmgtfsrealtimewebservice';

/**
 * The static GTFS, as linked from the City's "Transit GTFS Data" page
 * (explore.guelph.ca/pages/transit-gtfs-data): a file kept up to date in
 * place on Google Drive (same file id, rewritten at each service change:
 * 2026-11-24 on 2026-12-10), served without a form. The older archive on
 * gismaps.guelph.ca stopped at the winter 2026 service (route_ids of
 * January 2026): never read.
 */
const GTFS_FILE_ID = '1SsCgQ0agO_EONavJoOuBPMlbcu2VcUs4';

/** Words of the stop names that stay in capitals once tidied. */
const ACRONYMS = new Set(['GO', 'UC', 'GCS', 'II', 'III', 'IV']);

/** Names whose capitals are not the first letter only (none known yet). */
const NAMES = new Map();

/**
 * A name of the feed as riders read it. Guelph Transit already writes its
 * stop names in mixed case ("Gordon at Kortright southbound", "Guelph Central
 * Station Platform 9"): they are kept as written. A word in capitals only
 * (none in the GTFS of 2026-11, a safety net) is written in mixed case.
 * @param {string} text
 */
export function tidyName(text) {
  return String(text ?? '')
    .trim()
    .replace(/\p{L}[\p{L}\p{N}'’]*|\p{N}+\p{L}+/gu, (word) => {
      if (/\p{Ll}/u.test(word)) return word;
      if (ACRONYMS.has(word)) return word;
      if (NAMES.has(word)) return NAMES.get(word);
      // A number with a suffix: "5TH" → "5th".
      if (/^\p{N}/u.test(word)) return word.toLowerCase();
      const lower = word.toLowerCase();
      // "MCMASTER" → "McMaster".
      if (/^mc\p{L}{2,}/u.test(lower)) return `Mc${lower.charAt(2).toUpperCase()}${lower.slice(3)}`;
      // "O'NEIL" → "O'Neil".
      return (lower.charAt(0).toUpperCase() + lower.slice(1)).replace(
        /^([OD]['’])(\p{Ll})/u,
        (_, head, letter) => head + letter.toUpperCase(),
      );
    });
}

export const NETWORK = {
  /** The operator, as riders call it. */
  operator: 'Guelph',
  /** The device names start with it: "Guelph – Gordon at Kortright southbound". */
  stopPrefix: 'Guelph – ',
  /** The language of the texts when the user did not choose one. */
  defaultLanguage: 'en',

  /**
   * The data licence: its attribution statement is required wherever the data
   * is shown (City of Guelph Open Government Licence, version 2.0, which the
   * Terms of Use of the open data site apply to the GTFS and GTFS-Realtime
   * feeds). Quoted as written.
   */
  attribution: 'Contains information licensed under the Open Government Licence – City of Guelph',
  /** The same, short enough for a widget caption and a scene output (80 characters). */
  attributionShort: { en: 'Data: City of Guelph (OGL)', fr: 'Données : Ville de Guelph (OGL)' },
  /** The licence, linked wherever possible (the licence asks for it). */
  licenceUrl: 'https://explore.guelph.ca/pages/open-data-license',

  /**
   * The static GTFS the stop table (gtfs/stops.json, gtfs/routes.json) is
   * generated from, by `npm run update-stops`, and the route table is read
   * from at run time (src/api/routeTable.js): Guelph Transit (Trapeze)
   * numbers its route_ids and trip_ids anew at every service change (the
   * winter 2026 GTFS: 2841-2884, the fall 2026 one: 2991-3039), its stop_ids
   * are stable and equal to the stop codes.
   */
  gtfs: {
    url: `https://drive.usercontent.google.com/download?id=${GTFS_FILE_ID}&export=download`,
    // The names are already in mixed case.
    stopName: (row) => tidyName(row.stop_name),
    // Every stop of the feed is a Guelph Transit stop.
    keepStop: () => true,
    // Every route is in the TripUpdates.
    scheduleOnlyRoutes: [],
    // The short name riders read, without its inner space nor leading zeros:
    // the GTFS writes "50 U", the timetables and the bus signs "50U". Others
    // as written ("99", "EdiCol"); empty falls back to the default rule.
    routeLabel: (route) =>
      String(route.route_short_name ?? '')
        .replace(/\s+/g, '')
        .replace(/^0+(?=.)/, '') || null,
  },

  /** Transitous ids are the GTFS ids behind this prefix: `ca-on-Guelph-Transit_5889`. */
  transitousPrefix: 'ca-on-Guelph-Transit_',

  /**
   * A stop served every day, all day long: when it has no departure either, the
   * timetable does not cover today (src/api/transitous.js `timetableCovers`).
   * Macdonell at Wilson westbound: 39 departures at least a day in the GTFS of
   * September 2026 to January 2027, never 15 hours without one.
   */
  timetableLandmark: '6068',

  /**
   * Guelph Transit renumbers its route_ids at every service change: the route
   * table of the day (src/api/routeTable.js) comes before the one shipped in gtfs/.
   * @param {string} routeId
   */
  routeLabel: (routeId) => runtimeRouteLabel(routeId),

  /**
   * The Guelph Transit real time, open: no key, no account. The GTFS-Realtime
   * TripUpdates cover every route with the stop_ids, trip_ids and route_ids
   * of the static GTFS (some trips without their route_id: the route table
   * gives it); the service alerts come from `alerts.pb`.
   */
  realtime: {
    keyless: true,
    keyLabel: null,
    portal: 'https://explore.guelph.ca/pages/transit-gtfs-data',
    tripUpdatesUrl: `${FEEDS}/tripupdate/tripupdates.pb`,
    alertsUrl: `${FEEDS}/alert/alerts.pb`,
    /**
     * The TripUpdates are never read again sooner. Guelph Transit rebuilds them every
     * 5 to 10 s (Last-Modified read 9 s apart, 2026-12-10): the floor is the 30 s
     * minimum interval less the tenth of tolerance of the poll schedule, one read
     * per tick, never a tick late.
     */
    rebuildMs: 27_000,
    /**
     * The route_id of a departure. Some trips come without theirs: the route table
     * of the day knows the route of every trip_id. A route_id no table knows makes
     * it look for a new service.
     * @param {{ routeId?: string, tripId?: string }} stopTime
     */
    routeId: ({ routeId, tripId }) => {
      const id = routeId ?? routeOfTrip(tripId) ?? undefined;
      noteRouteId(id);
      return id;
    },
    /**
     * The request of one feed: nothing to add.
     * @param {string} url
     */
    authorize: (url) => ({ url, headers: {} }),
    /**
     * Guelph Transit names every detour and stop closure by its route AND the
     * stops it closes (2026-12-10: 20 of 21 alerts, none by route alone).
     * Such an alert counts for its route's line too (src/api/lines.js), its
     * effect deciding the status as for any other alert.
     */
    stopAlertsCountForLines: true,
  },

  /**
   * The lines whose alerts make the "lines" device: the 99 Mainline, the
   * frequent north-south route through Guelph Central Station. Guelph Transit
   * changes its route_ids at every service change: a line is named by the
   * route short name riders read ("99"), which the route table turns into
   * the route_ids of the day. The `id` keys are forever: Gladys keys the
   * features, the history and the scenes on them.
   */
  lines: [{ id: 'mainline', routes: ['99'], name: { en: '99 Mainline', fr: '99 Mainline' } }],
  /** "Mainline" in the device and widget names. */
  linesName: { en: 'Mainline', fr: 'Mainline' },

  /** No docked bike share in this integration. */
  bike: null,

  /** The search example of the "Find a stop" answers: a network landmark. */
  examples: { search: 'Guelph Central Station' },
};
