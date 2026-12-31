# TODO

## Decisions

- **Version 0.1.0** set by hand in package.json, the lock, the manifest and
  `docker_image` (first release; the Release workflow takes over after). The
  User-Agent reads package.json; no test writes a version.
- **Base**: gladys-hamilton-transit (lot 30, reviewed APPROVED), copied whole:
  it already reads the route table of the day at run time, which Guelph
  Transit needs (same Trapeze renumbering). The neighbour named by the lot,
  gladys-mississauga-transit, gave its review r1 corrections, ported here:
  monotonic age of the shared readings (`src/devices/readings.js`,
  `describeStop`), line message bounded to 500 characters (`boundMessage`),
  headsign cut to 200 before the regexes, the `tidyHeadsign` hook. `.github/`
  is the template's, unchanged (Dependabot of the template).
- **Access re-checked 2026-12-10**: the three GTFS-Realtime feeds of
  `glphprdtmgtfs.glphtrpcloud.com/tmgtfsrealtimewebservice/` (tripupdate,
  alert, vehicle) answer 200 without key, account or form; the City's
  "Transit GTFS Data" page (explore.guelph.ca/pages/transit-gtfs-data, read
  through its ArcGIS Hub item) lists them with the static GTFS and asks to
  read the Terms of Use first.
- **Licence of the data** (read 2026-12-10): the Terms of Use of the City's
  open data site (explore.guelph.ca/pages/terms-of-use) put the data under
  the licence of each dataset, "except where otherwise noted … the Open
  Government Licence"; the transit page names no other. Open Government
  Licence – City of Guelph v2.0 (explore.guelph.ca/pages/open-data-license):
  worldwide, royalty-free, perpetual, non-exclusive, commercial use allowed;
  **attribution required**: "Contains information licensed under the Open
  Government Licence – City of Guelph" and, where possible, a link to the
  licence; names, crests, logos, official symbols and trademarks excluded;
  no endorsement; "as is". The statement (`NETWORK.attribution`) is in the
  README, docs/en.md, docs/fr.md, THIRD_PARTY_NOTICES.md, the manifest setup
  text (with a link to the licence) and closes the "connected" status line
  (quoted in English in both languages: it is the licence's wording). Not on
  the widgets (81 characters, over the 80 a widget text keeps).
- **Traffic limit of the Terms of Use**: "a request is not sent until a
  response is received for the previous one (no concurrency), up to a
  maximum of 5 requests per second". Applied to the feed host: `readFeed`
  (src/api/realtime.js) sends one feed request at a time, body included; a
  request that never settles holds the next one 15 s at most. The archive
  (Google Drive) and Transitous are other hosts, not gated.
- **No logo, cover without logo**: the licence excludes the City's logos and
  trademarks (Guelph Transit's included): per Louis's rule of 2026-12-05 the
  logo is used unless the terms forbid it — they do. Generated cover (evening,
  generic bus, departures board), colours of its own, not the Guelph Transit
  livery. Trademark notice ("the names and logos of Guelph Transit and of the City are
  reserved by the City, the licence does not grant them; unofficial, not
  affiliated nor approved or endorsed")
  in README, docs/en.md, docs/fr.md and THIRD_PARTY_NOTICES.md.
- **Name** "Guelph Bus Departures" in the store (21 characters): decided in
  review r1 (the licence excludes the City's names, so "Guelph Transit" is no
  displayed name). Devices "Guelph – …", widgets, triggers, messages and docs
  titles say "Guelph"; "Guelph Transit" stays only in the trademark notice and
  to say where the data comes from (nominative), and in the repository name.
  A manifest test forbids it in every displayed text.
- **Attribution in the widgets and the scene actions** (r1): a card holds two
  texts at most, so the short form "Data: City of Guelph (OGL)" (80 characters
  at most) ends the last text (caption, or the body of the line card); the
  scene actions return it in an `attribution` output.
- **Closed stop = notice** (r1): an alert whose entities all carry a stop (a
  route AND a stop) is capped at `notice`, whatever its effect or severity; one
  route-only entity among them keeps the full status.
- **Route table after a service change** (r1 m2, kept): the 24 h wait stays
  documented below; an expiry of the settled ids after ~6 h would cost up to
  4 reads of 0.8 MB a day for a case seen once, and the shipped table is
  right again at the next daily check.
- **Static GTFS from Google Drive**: the transit page links the "GTFS
  Scheduled Data Feed" to a Google Drive file (id `1SsCgQ0a…`), rewritten in
  place (export of 2026-11-24, service 2026-09-06 to 2027-01-02, 0.8 MB);
  read through `drive.usercontent.google.com/download?id=…&export=download`
  (200, `application/octet-stream`, no form, no interstitial for this size).
  The `gismaps.guelph.ca/Pages/GTFS/google_transit.zip` copy (listed by the
  Mobility Database) is the winter 2026 export: route_ids 2841-2884, 0 of
  3,960 live stop time updates matched; never read. Risk: Drive may change
  its download URL or serve an HTML page; an archive that is not a ZIP is
  refused (the shipped table stands in, tried again an hour later).
- **Route table of the day** (as the HSR): route_ids and trip_ids renumbered
  at every service change (winter 2026: 2841-2884, fall 2026: 2991-3039).
  Drive answers 200 to `If-Modified-Since`: 0.8 MB a day. **Settled unknown
  routes** (new here): a route_id named by a feed that the archive read
  after it does not list either (route 3031 on 2026-12-10, a trip outside
  the GTFS) asks no more early reads until a new version comes (memory only,
  1,000 ids at most): without it, the archive would be read every hour for
  good. Trade-off: when the feeds switch to a new service before the Drive
  file is rewritten, the new route_ids settle on the old file and wait for
  the next daily check (24 h at most) instead of an hour.
- **Stop codes = stop_ids** (622 stops, no station rows, no shared code):
  the HSR split of shared codes stays in the code, inactive; its two mutants
  dropped (cannot be killed on this table).
- **Route labels** (`NETWORK.gtfs.routeLabel`): the short name without its
  spaces nor leading zeros: "50 U" → "50U" (as signed), "99", "EdiCol".
  Applied to Transitous's short names too; `tidyHeadsign` cuts "58 U " for
  the route "58U".
- **Lines device** "Guelph Transit – Mainline": the 99 Mainline only, id
  `mainline` (forever), named by route label. It is the frequent
  north-south route; the other routes are read on the stops. Guelph Transit
  names each detour and stop closure by route AND stop (20 of 21 alerts on
  2026-12-10, none by route alone): `stopAlertsCountForLines` makes such an
  alert count for the line (a detour is a notice); a stop alone never does.
- **Interval**: the TripUpdates are rebuilt every 5 to 10 s (Last-Modified
  read 9 s apart): default and minimum 30 s (as MiWay), `FEED_REBUILD_MS`
  27 s (the tenth of tolerance of the poll schedule). Lines: 120 s default.
- **No `keywords`** in the manifest; category `transport`; `countries`
  `["CA"]` with `gladys_version` `>=5.3.0`.
- **Tests**: real feeds read from the VM on 2026-12-10 for the checks above
  (decoded with the module's decoder, nothing captured kept); the suite uses
  synthetic feeds and archives only. Landmarks: Gordon at Kortright
  southbound 103 (the house), Gordon at Stone southbound 1606, Gordon at Oak
  southbound 6085, Guelph Central Station Platform 1 5833.
- **Version of an undated archive**: the Guelph Transit export has no
  `feed_info.txt`: a table's version is its feed version, else the
  Last-Modified of the archive (Drive dates the file). The same file read
  again keeps the previous table and the settled route_ids; a new date is a
  new version.
- **Mutants**: 75 in `scripts/mutants.json` (the HSR ones still applicable,
  plus 15 for the changes above and 7 for review r1), all killed on 2026-12-10. With those of the
  pilot, 354 on 2026-12-31: those of the changed files (316) run and killed. Then 368: the
  40 of the decoder and of `scripts/update-stops.mjs` run and killed the same day.

- **The timetable completes the feed** (2026-12-31, ported from gladys-mississauga-transit):
  `src/api/board.js`. What the feed does not say: the planned time comes from the timetable, by trip_id
  (`delay` is never set); the last stop a trip lists is its terminus only when the
  timetable has no departure of that trip there; a renamed trip is paired by the time
  it starts, so its scene starts once.
- **Two triggers for one event**, not a new field on the first one: Gladys only
  compares the fields a scene holds, so a scene made before `tracking` would have
  matched both kinds of event, run twice per bus, and for scheduled ones
  (CLAUDE.md, "The scenes").
- **"Read the next departures" may now give a scheduled departure**, in the scenes made
  before too: it is the next bus. Those that want a tracked one test the output
  "Tracked live (yes/no)". The same for scenes on the minutes of a stop device.
- **Age of the feed at night**: not measured yet. If Guelph Transit freezes its feed when few buses run,
  raise `NETWORK.realtime.deadFeedSeconds` (10 minutes by default).
- **`start_date`** of the trips of after midnight: the day of service (2026-12-30: "24:27"
  dated the 30th). The calendar day is handled too.
- **The stop Transitous refused the least goes first at the end of a pause**
  (`letsOthersGo`, src/api/transitous.js): after a failure of Transitous of 20 minutes or
  more, a stop refused for good, first in the list, took the end of every pause and left
  the others without a timetable. Simulated over 36 hours with 10 stops (2026-12-31), minutes
  without a timetable for the others: 1 to 7 with 1 to 3 such stops and a failure of up to
  40 minutes; after 240 minutes, 1 with one such stop, 181 with two, 901 with three; after
  600 minutes, 542 to 901 (605 with none: the pause itself).
- **A trip sent in two updates, minutes apart**, keeps its planned time and direction on
  both (`pairCalls`, src/api/board.js), and is remembered until the later one has gone by.
- **A stop listed twice in a row in one update** (arrival, then departure, of a stop where
  the bus waits: 266 in 12 reads) is one passage,
  at the time the bus leaves (`readTripUpdate`, src/api/gtfsRealtime.js).
- **Direction not compared** when pairing: five of the seven networks read on
  2026-12-30 number it their own way in the feed.

- **A trip on a detour** comes as itself, and without a trip_id behind a `modified_trip`
  selector, or DUPLICATED. The next trip of the bus comes behind the same selector: the
  trip_id is read in `trip_properties` first (`decodeTripUpdates`). Before, on 30 reads of
  2026-12-30, 905 departures of 58,699 were a bus listed a second time, and 385 events of
  the scenes a second one; since, 0 and 0, no other departure changed. At the stops of the
  detour, which the timetable does not have, it is a tracked bus.
- **The stop table of 2026-12-31**: 2 stops added, 1 renamed, no key changed
  (`npm run update-stops` keeps the keys, `buildStops`).
- **`UNKNOWN_ROUTES_MESSAGE` gone**: `ROUTES_MISSING` (src/api/board.js) says the same,
  and also when some departures only have no known route: "(incomplete list)".
- **What differs from the pilot outside `src/network.js`**: the gate of `readFeed` (one
  request at a time, the City's terms) and the message of a cut body
  (`src/api/realtime.js`), the mention of the licence that ends the last text of a card
  (`src/widgets/index.js`; "Incomplete list…" is cut before it, never the mention).

## Known limits

- A restart loses what the scenes were sent and which bus has gone by: a mark may fire
  again, and a bus gone early may come back as "~" until its scheduled time.
- A day without any service at all would read "unknown", not "no
  departure": it cannot be told from a timetable not renewed.
- A bus over 30 minutes late when the integration starts has no planned time (the first
  read of the timetable starts 30 minutes back).
- A loop of less than 20 minutes back at its first stop: its arrival is taken for its
  departure when the feed does not list the first one any more.
- A route filter at a stop with more than 400 departures in the next 999 minutes: a
  first departure after them reads "no departure".
- A loop when the timetable does not answer: the scene starts for the first passage only
  (nothing tells the second one from a late first one).
- After a long failure of Transitous (10 hours), its pause may last up to 6 hours more
  (after a restart during a failure of an hour, up to an hour and a quarter more):
  the stops show the tracked buses only, "(incomplete list)".
- A feed that dates the trips of after midnight by the calendar, without a start time: a
  cancellation of the night after, sent a day ahead, would hide the bus of tonight.
- A trip neither named, nor dated by its start, nor by a delay is paired with the
  nearest scheduled one of its route within 10 minutes. Not seen here.
- The timetable has seconds (76 % of the times), Transitous gives whole minutes: a "~"
  may go off the list up to a minute early.
- A detour leaves some stops unserved: the timetable still has the trip there, and it is
  hidden only when the feed marks the stop SKIPPED or has the bus past it.
- The GTFS ends on 2027-01-02, and on 2026-12-31 Transitous has nothing after it (stops
  6068 and 174): until it has the next one, the stops show the tracked buses, "(incomplete
  list)", and those without one say "departures unknown".
- 13 stops of the feed are not in the GTFS (2026-12-31), so not in the table: 10 only
  listed SKIPPED by cancelled trips of routes 3022 and 3031, and 5915, 6195 and 6240.

## Open questions for Louis

None (the name question was settled by review r1: no brand in displayed names).

## Next

- Not verified: a full day of polling against the live feeds; the next
  service change (2027-01-02 expected): check that the route table is read
  again and the route labels come back.
- Transitous serves Guelph Transit (`ca-on-Guelph-Transit_<stop_id>`, real
  time included); its own static GTFS version was not checked.
- More lines in the lines device (98 Speedvale, university routes) if asked.

## Next patch

Next patch (review r2 minors): troubleshooting tables say line numbers can take up to 24 h when the City's archive is late; test that the attribution stays on a normal line and on a notice without message.

Next patch: at the same trip, stop and stop_sequence, the update that carries a vehicle must win over its copy without one (src/api/board.js, see gladys-halifax-transit 9b13890 and portage-horaire.md 2 bis)

Next patch: say in the docs (EN, FR) that after an outage a threshold may start late, and advise {{minutes}} in the message; port test/realclock.test.js of gladys-hamilton-transit

## Outage after 3 minutes (2026-12-31)

- A failure of about 5 minutes can last 7 for the integration: after an error of the server the
  pauses of `src/api/http.js` are 1, 2, then 4 minutes. The thresholds crossed meanwhile are then
  lost, as before.
