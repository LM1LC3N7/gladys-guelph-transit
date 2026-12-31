# Guelph Bus Departures for Gladys

External integration for [Gladys Assistant](https://gladysassistant.com) that
brings the buses of Guelph Transit (the bus service of the City of Guelph, Ontario) into
your smart home:

- **next Guelph bus departures in real time** for every stop, completed with the
  timetable for the buses Guelph Transit does not announce yet;
- **status of the 99 Mainline**, from the Guelph Transit service alerts
  (detours and stop closures).

**Nothing to configure, no key, no account:** the integration reads the
location of the house from Gladys and offers the closest stops in the
Discover tab, named the way people know them ("Guelph – Gordon at
Kortright southbound (99 → Woodlawn Smart Centre)").

**Unofficial**: not affiliated with, nor approved or endorsed by, the City of
Guelph. The names and logos of Guelph Transit and the City of Guelph are reserved by
the City, and the licence does not grant them: no such logo is used (the City
of Guelph Open Government Licence excludes its names, crests, logos, official
symbols and trademarks).

Contains information licensed under the Open Government Licence – City of
Guelph ([licence](https://explore.guelph.ca/pages/open-data-license)).

User documentation: [français](docs/fr.md) · [English](docs/en.md).

## What you get in Gladys

| Kind                  | Content                                                                                              |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| Devices               | one per stop (minutes to wait, route, summary), one for the Mainline (status + message)              |
| Dashboard widgets     | departures board, Mainline status                                                                    |
| Scene triggers        | departure approaching (1–15 min), tracked live or also scheduled, line disrupted / restored / notice |
| Scene actions         | read the next departures of a stop, read the status of the line                                      |
| Configuration buttons | find a stop by name or number                                                                        |

Requires Gladys **5.3.0** or later.

## How it works

- **The stop table** (`gtfs/stops.json`, `gtfs/routes.json`) is generated
  from the Guelph Transit static GTFS (the file linked from
  `explore.guelph.ca/pages/transit-gtfs-data`, kept on Google Drive by the
  City) by `npm run update-stops` and ships with the image. It answers the
  stop search and the "near my home" suggestions without any request. At
  Guelph Transit the stop code of the sign is the GTFS stop_id (624 stops,
  GTFS of 2026-12-29).
- **The route table of the day**: Guelph Transit renumbers its route_ids and
  trip_ids at every service change, so the integration reads `routes.txt`
  and `trips.txt` out of the same archive (0.8 MB) at run time, at most once
  a day, an hour after a failure or after a feed named an unknown route (once
  per unknown route: a route the archive does not list either does not ask
  again before the next daily check), and keeps it in
  `/data/route-table.json`. The shipped `gtfs/routes.json` stands in until
  then.
- **Departures**: the Guelph Transit GTFS-Realtime TripUpdates
  (`glphprdtmgtfs.glphtrpcloud.com/tmgtfsrealtimewebservice/tripupdate/tripupdates.pb`,
  open, no key, rebuilt every 5 to 10 s), read every 30 s by default for
  every watched stop at once, never under 27 s. It only holds the trips under way or about to start
  (about 15 to 30 minutes before).
- **The timetable** completes them (`src/api/board.js`), marked "~": one bus is one
  departure, paired by trip_id. It comes from
  [Transitous](https://transitous.org/sources/), one request per watched stop every
  half hour (48 a day; up to four times that for a rare route filtered at a busy
  terminal). Not answering, or not covering today: the list is said incomplete, and
  an empty one unknown, never "no departure". 999 means no departure, neither
  tracked nor scheduled, in the next 999 minutes.
- **Line status**: the Guelph Transit GTFS-Realtime service alerts
  (`alert/alerts.pb`), every 2 minutes. Guelph Transit names each detour and
  stop closure by its route and the stops it closes: such an alert is a
  notice on the line. An alert naming a route no table knows makes the line
  `unknown`, not `normal`.
- **Directions and stop descriptions**: the same timetable, kept for a day.
- **Politeness**: a User-Agent naming the integration, one request at a time
  per feed and one read of each feed per interval whatever the number of
  stops (the City's terms ask for no concurrency and 5 requests per second at
  most), bodies bounded (8 MB, 24 MB for the archive, whose files are
  inflated as a stream: 8 MB and 100,000 rows each), and a pause per source
  after a 429, a 5xx or no answer (1 minute doubling up to 6 hours,
  `Retry-After` kept), saved in `/data/pauses.json`.

## Development

```bash
npm install
npm test               # node --test, no network access
npm run lint           # ESLint
npm run format:check   # Prettier, as the CI runs it
npm run update-stops   # regenerate gtfs/ from the Guelph Transit static GTFS
node scripts/mutants.mjs   # the mutants of scripts/mutants.json, each must fail a test
npx github:GladysAssistant/integration-store .   # store admission checks
```

The project follows the official
[integration template](https://github.com/GladysAssistant/integration-template-js):
Node 22+, ES modules, the Gladys SDK as the only runtime dependency, a Docker
image published to GHCR by the Release workflow. It shares its code with
[gladys-stm](https://github.com/LM1LC3N7/gladys-stm),
[gladys-hamilton-transit](https://github.com/LM1LC3N7/gladys-hamilton-transit),
[gladys-mississauga-transit](https://github.com/LM1LC3N7/gladys-mississauga-transit),
[gladys-york-region-transit](https://github.com/LM1LC3N7/gladys-york-region-transit),
[gladys-ttc](https://github.com/LM1LC3N7/gladys-ttc) and their sisters: the
network lives in `src/network.js`. See [CLAUDE.md](CLAUDE.md) for the
architecture and the conventions.

### Publishing a version

1. In GitHub: **Actions → Release → Run workflow**. It bumps the version
   everywhere, rolls the changelog, tags, builds the multi-arch image
   (`linux/amd64`, `linux/arm64`) and creates the GitHub Release.
2. The first time only: make the GHCR package **public**
   (`github.com/LM1LC3N7/gladys-guelph-transit/pkgs/container/gladys-guelph-transit`
   → Package settings → Change visibility). The store refuses an image it
   cannot pull.
3. Add the topic `gladys-assistant-integration` to the repository: the store
   indexer picks the integration up within the hour.

## Data and licences

- Stop list, route table, real time and alerts: City of Guelph information,
  under the [Open Government Licence – City of Guelph, version 2.0](https://explore.guelph.ca/pages/open-data-license)
  (copy, adapt and distribute for any lawful purpose, commercial use
  included; the attribution statement above is required; no endorsement
  implied; names, crests, logos, official symbols and trademarks excluded;
  provided "as is"), which the
  [Terms of Use](https://explore.guelph.ca/pages/terms-of-use) of the City's
  open data site apply to the transit feeds. The statement also closes the
  status line of the integration.
- Timetable, directions and stop descriptions:
  [Transitous](https://transitous.org/sources/) (free community service; the
  integration sends a User-Agent naming it, keeps a timetable half an hour and a
  description a day).
- Code: Apache License 2.0. Parts of `src/devices/` are adapted from
  [prohand/gladys-transport-commun-lyonnais](https://github.com/prohand/gladys-transport-commun-lyonnais)
  (Apache-2.0), see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
