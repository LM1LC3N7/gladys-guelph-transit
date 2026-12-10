# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [0.1.2] - 2026-12-10

### Fixed

- Line status widget: the title showed "[object Object]".

## [0.1.1] - 2026-12-10

### Added

- First version, derived from gladys-hamilton-transit (the code base shared
  with gladys-stm and the other Canadian networks), with the review
  corrections of gladys-mississauga-transit.
- Next departures of every Guelph Transit stop, in real time, without any
  key or account (Guelph Transit GTFS-Realtime TripUpdates, City of Guelph
  open data), every 30 s by default.
- Status of the 99 Mainline, from the Guelph Transit service alerts: the
  detours and stop closures Guelph Transit posts by route and stop are a
  notice on the line; an alert naming an unknown route makes it `unknown`,
  never `normal`.
- The route table of the day read from the Guelph Transit static GTFS (route
  and trip ids renumbered at every service change): once a day at most, kept
  in `/data`; a route the archive does not list either (a charter) asks no
  more early reads.
- One request at a time to the Guelph Transit feeds (the City's terms ask for
  no concurrency).
- Route names as signed ("50U" for the GTFS "50 U").
- The closest stops suggested from the house location; stop search by name
  or number, in the stop list shipped with the image.
- Dashboard widgets, scene triggers and scene actions, with the short mention
  of the data source ("Data: City of Guelph (OGL)").
- Named "Guelph Bus Departures": the licence excludes the City's names, so no
  displayed name carries "Guelph Transit" (devices start with "Guelph –").
- The attribution statement of the Open Government Licence – City of Guelph
  in the docs, the manifest and at the end of the status line.

[Unreleased]: https://github.com/LM1LC3N7/gladys-guelph-transit/compare/v0.1.2...HEAD
[0.1.2]: https://github.com/LM1LC3N7/gladys-guelph-transit/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/LM1LC3N7/gladys-guelph-transit/releases/tag/v0.1.1
