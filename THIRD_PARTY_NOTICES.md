# Third-party notices

Guelph Bus Departures for Gladys (gladys-guelph-transit)
Copyright 2026 the gladys-guelph-transit contributors, Apache License 2.0
(see LICENSE).

## Code

This product includes software adapted from:

- gladys-transport-commun-lyonnais
  (https://github.com/prohand/gladys-transport-commun-lyonnais), licensed
  under the Apache License 2.0: src/devices/pollSchedule.js, stateCache.js,
  readings.js, featureRange.js, publish.js, refreshLoop.js, and the
  structure of index.js, src/devices/index.js, src/scenes/ and src/widgets/.
- integration-template-js
  (https://github.com/GladysAssistant/integration-template-js), licensed
  under the Apache License 2.0: the GitHub workflows, the release script, the
  Dockerfile and the lint configuration.
- gladys-stm (https://github.com/LM1LC3N7/gladys-stm) and its sister
  integrations (gladys-hamilton-transit, gladys-mississauga-transit,
  gladys-york-region-transit, gladys-ttc…), licensed under the Apache License
  2.0: the rest of the code.

The only runtime dependency, @gladysassistant/integration-sdk, is licensed
under the Apache License 2.0.

## Data

This product includes data derived from the Guelph Transit static GTFS
published by the City of Guelph (https://explore.guelph.ca/pages/transit-gtfs-data):
gtfs/stops.json, gtfs/routes.json.

Contains information licensed under the Open Government Licence – City of
Guelph (https://explore.guelph.ca/pages/open-data-license, version 2.0; the
Terms of Use of the City's open data site, https://explore.guelph.ca/pages/terms-of-use,
apply it to the transit feeds). The Information is provided "as is", without
warranty of any kind. Its use here does not suggest any official status, nor
any endorsement by the City of Guelph. The licence does not cover the names,
crests, logos or other official symbols of the City of Guelph, nor its
trademarks: none of its logos is used.

Data sources read at run time (not distributed with this software), under the
same licence:

- the Guelph Transit static GTFS above (route and trip tables of the day);
- the Guelph Transit GTFS-Realtime trip updates and service alerts
  (https://glphprdtmgtfs.glphtrpcloud.com/tmgtfsrealtimewebservice/).

Transitous (https://transitous.org/sources/), community routing service built
on the Guelph Transit timetables and OpenStreetMap (© OpenStreetMap
contributors, ODbL), gives the directions and the stop descriptions.

## Trademarks

The names and logos of Guelph Transit and of the City are reserved by the
City of Guelph, and the licence does not grant them; this
integration is unofficial, not affiliated with nor approved or endorsed by
the City of Guelph.
