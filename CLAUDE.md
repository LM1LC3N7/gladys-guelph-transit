# CLAUDE.md

Guidance for Claude Code (and any other contributor) working in this repository.

## What this project is

An **external Gladys Assistant integration** for Guelph Transit (the bus
service of the City of Guelph, Ontario). It runs as a Docker container next
to a Gladys instance, talks to Gladys through the official SDK
(`@gladysassistant/integration-sdk`, v0.16), and publishes **read-only**
devices: one per watched stop, one for the 99 Mainline.

Unofficial: not affiliated with nor approved or endorsed by the City of
Guelph. Data: the Guelph Transit static GTFS (shipped as a stop table in
`gtfs/`, and read at run time for the route table of the day), the Guelph
Transit GTFS-Realtime TripUpdates and service alerts (keyless,
`glphprdtmgtfs.glphtrpcloud.com`), under the Open Government Licence – City
of Guelph v2.0 (applied to the transit feeds by the Terms of Use of the open
data site), and Transitous (directions, stop descriptions). **No key
anywhere. No Guelph Transit or City logo** (the licence excludes names,
crests, logos, official symbols and trademarks; see TODO.md "Decisions").
**The attribution statement** ("Contains information licensed under the Open
Government Licence – City of Guelph", `NETWORK.attribution`) is required: it
must stay in the docs, the README, the notices, the manifest setup text and
at the end of the "connected" status line.

**Inactive shared code.** No bike share is read (`NETWORK.bike` is null):
`src/api/bikes.js` and `src/devices/bikeStation.js` stay, unused, to keep the
code identical to the sister repositories, and so do the `stopFeed` and
`lineAlerts` paths of the TTC, the `tidyAlerts` hook of Calgary, the
`scheduleOnly` timetable path and the split of shared stop codes of the HSR
(`sharedStops`, `SHARED_STOP_MESSAGE`: Guelph Transit gives each code to one
stop). `NETWORK.realtime.keyless` hides every key setting, button and
message.

**What differs from the sisters (Guelph Transit quirks):**

- the stop code of the sign is the stop_id (622 stops, 3 or 4 digits, no
  station rows);
- the route_ids and trip_ids change at every service change (a Trapeze
  export): `src/api/routeTable.js` reads `routes.txt` and `trips.txt` of the
  archive at run time (daily, `/data/route-table.json`), as the HSR one; the
  archive is a Google Drive file the City rewrites in place (the
  gismaps.guelph.ca copy stopped at the winter 2026 service): Drive answers
  200 to a conditional request, so an unknown route_id that the archive read
  after it does not list either (charters, route 3031 on 2026-12-10) is
  "settled" in memory and asks no more early reads until a new version (the
  export has no `feed_info.txt`: the archive's Last-Modified is its version);
- route short names with a space ("50 U") are read without it ("50U", as
  signed): `NETWORK.gtfs.routeLabel`, used for Transitous's short names too,
  and `tidyHeadsign` cuts "58 U " before "Edinburgh" for the route "58U";
- the alerts name every detour and stop closure by route AND stop, never by
  the route alone: `NETWORK.realtime.stopAlertsCountForLines` makes them
  count for the line (a notice for a detour); a stop alone never does;
- one feed request at a time, body included (`readFeed` in
  `src/api/realtime.js`): the Terms of Use of the City's open data ask for
  no concurrency (and 5 requests per second at most);
- the TripUpdates are rebuilt every 5 to 10 s: default and minimum interval
  30 s, feed never read again under 27 s (`FEED_REBUILD_MS`);
- a TripUpdates feed older than 10 minutes, or without a header timestamp,
  fails the read (`FrozenFeedError`), as the HSR one.

**Design goal: usable by somebody who is not technical.** Nothing to type to
start: the house location (`location: true`) gives the suggested stops, there
is no key, and the connection status line (`src/status.js`) says what to do
next. Keep it that way: every new setting needs a default that works, and
every failure a message that says what to do.

**Sister integrations.** `gladys-hamilton-transit` (the base of this one,
with the route table of the day), `gladys-mississauga-transit` (its review
corrections ported here: monotonic age of the shared readings, line message
bounded to 500 characters, headsign cut to 200), `gladys-york-region-transit`,
`gladys-translink`, `gladys-octranspo`, `gladys-rtc-quebec`, `gladys-ttc`,
`gladys-calgary-transit`, `gladys-edmonton-transit` share this code base,
derived from `gladys-stm` (Montréal). Everything that names the network lives
in `src/network.js`, its data in `gtfs/`, its texts in the manifest and the
docs.

## Commands

```bash
npm ci
npm test               # node --test --test-timeout=60000, no network access
npm run lint           # eslint
npm run format         # prettier --write .
npm run format:check   # what CI checks
npm run update-stops   # regenerate gtfs/ from the Guelph Transit static GTFS (network)
node scripts/mutants.mjs   # mutants of scripts/mutants.json: each must fail the suite
npx github:GladysAssistant/integration-store .   # store admission checks
```

Run `npm test`, `npm run lint` and `npm run format:check` before every commit:
CI (`.github/workflows/ci.yml`) runs the three. The CI minutes are counted:
batch the pushes (one push a day at most, unless asked otherwise).

## Layout

```
index.js                      builds the SDK object, starts src/app.js
src/app.js                    SDK wiring: handlers, lifecycle, status (tested on a fake Gladys)
src/network.js                the network: operator, feeds, key, lines, attribution
src/config.js                 defaults, type coercion, watch-list mini-syntax, request estimate
src/configLoader.js           getConfig() on `connected`, tried again until it answers
src/api/http.js               fetch with timeout, User-Agent, pause per source (/data), bounded bodies
src/api/gtfsZip.js            ZIP (bounded) and CSV readers of a static GTFS, no dependency
src/api/routeTable.js         route_id → label and trip_id → route_id of the day (archive, /data)
src/api/stops.js              the stop table (gtfs/): code → stop_ids, search, nearby, route labels
src/api/gtfsRealtime.js       minimal GTFS-Realtime decoder (watched stops only; alerts)
src/api/realtime.js           operator feeds (key or open): departures, feed caches, errors
src/api/lines.js              line status from the service alerts (GTFS-RT or translated JSON)
src/api/bikes.js              bike share GBFS client, per-cycle cache, station search
src/api/transitous.js         Transitous: departures of a stop code, descriptions
src/status.js                 the connection status line: what the user must do next
src/devices/index.js          device registry (typed + suggested + created) + manifest actions
src/devices/suggestions.js    the stops and bike stations closest to the house
src/devices/stop.js           one device per watched stop
src/devices/lineStatus.js     the line status device
src/devices/bikeStation.js    one device per watched bike station
src/devices/pollSchedule.js   drops the poll ticks inside the configured interval
src/devices/stateCache.js     drops the states that did not move since the last read
src/devices/publish.js        publishes only to the features the created device has
src/devices/readings.js       last reading per device, shared with the widgets
src/devices/refreshLoop.js    the container's own ticker over the created devices
src/devices/outage.js         reads failing in a row: unknown states once, status line
src/scenes/triggers.js        scene events, computed between two polls of a device
src/scenes/actions.js         scene actions: a fresh read handed to the scene
src/widgets/index.js          dashboard widgets
scripts/update-stops.mjs      generates gtfs/ from the static GTFS (ZIP + CSV, no dependency)
gtfs/                         the stop table, shipped with the image
test/                         node:test suites; helpers: fake SDK, fetch stub, GTFS-RT encoder, fixtures
docs/en.md, docs/fr.md        user documentation (re-hosted by Gladys)
gladys-assistant-integration.json   the store manifest
```

Keep the separation: `index.js` holds no transit logic, `src/api/` only reads
the sources, `src/devices/` only turns a reading into features, `src/scenes/`
and `src/widgets/` only turn a blueprint's `read` into events, outputs and
cards.

## Data sources: what is known and how

- **Static GTFS**: linked from `explore.guelph.ca/pages/transit-gtfs-data`
  as a Google Drive file (`drive.usercontent.google.com/download?id=…`,
  0.8 MB, `Last-Modified` set, no `ETag`, conditional requests answered 200),
  checked 2026-12-10: exported 2026-11-24, service 2026-09-06 to 2027-01-02.
  622 stops, `stop_code` = `stop_id`, no `location_type`, no parent; names in
  mixed case ("Gordon at Kortright southbound", "Guelph Central Station
  Platform 9"). The older `gismaps.guelph.ca/Pages/GTFS/google_transit.zip`
  is the winter 2026 export (route_ids 2841-2884): none of its route_ids nor
  trip_ids match the live feeds.
- **Route ids**: 2991-3039 in the fall 2026 GTFS (34 routes); short names
  "1"…"20", "98", "99" (Mainline), "50 U"…"58 U" (university routes),
  "99Lite", "EdiCol", "Sun LN", charters ("BREW", "ZehCha").
- **Real time**: `…/tmgtfsrealtimewebservice/tripupdate/tripupdates.pb`,
  keyless, `application/protocol-buffer`, about 0.2 MB, `Last-Modified`
  every 5 to 10 s (read 9 s apart, 2026-12-10). 2026-12-10: 3,960 stop time
  updates, 3,755 matching a trip of the GTFS, 3,019 a route; some without a
  route_id (the trip gives it), some of route 3031 (not in the GTFS).
  `vehicle/vehiclepositions.pb` exists, unused.
- **Line status**: `…/alert/alerts.pb`, standard GTFS-RT, 21 alerts on
  2026-12-10, all effect 4 (DETOUR), severity 3, each entity a route AND a
  stop ("Stop closure on 99 Mainline Northbound"), end time far in the future
  (year 3000): a notice on the line while active.
- **The decoder** (`src/api/gtfsRealtime.js`) is the sisters' one,
  cross-checked against `gtfs-realtime-bindings` 2.2.0. Re-run such a check
  if you touch the wire-format code.
- **Transitous**: ids are `ca-on-Guelph-Transit_<stop_id>`; its headsigns
  repeat the route ("99 Mainline Southbound"), cut by `tidyHeadsign`.
  Usage policy: open-source non-commercial, User-Agent with a contact, stay
  light — keep the caches.
- **Politeness** (`src/api/http.js`): every request names the integration;
  a 429, a 5xx or no answer pauses that source (origin + path) for 1 minute
  doubling to 6 hours, never shorter than `Retry-After` (capped at 6 h);
  pauses run on the monotonic clock and are saved in `/data/pauses.json`
  dated on the wall clock; bodies are read up to 8 MB (errors 64 KB, the
  archive 24 MB in 2 minutes).
- **Availability**: the outage path (`src/devices/outage.js`) shows a feed
  down; nothing stale is published.

## Conventions

- ES modules, Node >= 22, no runtime dependency besides the SDK. Do not add
  one without a strong reason (the 256 MB sandbox is why the GTFS-RT decoder is
  hand-written).
- Prettier decides formatting; ESLint decides the rest.
- Comments explain **why**, in full sentences, in English.
- Every user-visible string in the manifest, actions and widgets is bilingual
  (`{ en, fr }`); text features follow the `language` setting.
- **External ids, feature keys, manifest keys are forever**: Gladys keys the
  devices, their history, the scenes and the dashboards on them. The line ids
  of `src/network.js` (`mainline`) are feature keys.
- **Features follow the core model.** Every feature has a numeric `min` and
  `max` (0/0 for text, `src/devices/featureRange.js`), `read_only` and
  `has_feedback`: Gladys answers HTTP 422 otherwise
  (`test/helpers/coreFeature.js` checks every device kind). Every device
  carries `poll_frequency` and `should_poll: true`: Gladys 5.3 polls them,
  and `src/devices/refreshLoop.js` covers the devices created before.
- **Created devices** are rebuilt from their params (`stop_code`, `routes`,
  `station_id`): never rename those params.
- **Versions belong to the Release workflow**: never edit `version` in
  `package.json` / the manifest, nor the `docker_image` tag, by hand.
- **Changelog**: every user-visible change adds a line under
  `## [Unreleased]` in `CHANGELOG.md`.
- **Never commit a personal stop**: use network landmarks in examples and
  tests (Gordon at Kortright southbound 103, routes 99, 1 and 7; Gordon at
  Stone southbound 1606; Gordon at Oak southbound 6085; Guelph Central
  Station Platform 1 5833, route 12; Gordon at Kortright southbound as the
  house).
- Tests never touch the network: `test/helpers/stubFetch.js` routes `fetch`.
  They do read the real `gtfs/` table: a regeneration that drops a landmark
  shows there.

## Roadmap ideas

- More lines in the "lines" device (98 Speedvale, the university routes),
  if users ask; their ids are feature keys, forever.
- Vehicle positions (`vehicle/vehiclepositions.pb`), if a "where is my bus"
  feature is wanted.
- The stop table read at run time from the same archive as the route table,
  so a new stop needs no new version.
- Ask the Transitous team for an explicit OK before the integration gets many
  users (their policy asks to be contacted for heavy use).
- Screenshots in the user documentation.
