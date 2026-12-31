# Guelph Bus Departures

The **next Guelph bus departures** in real time and the **status of
the 99 Mainline** near your home, in Gladys.

Unofficial integration: it is not affiliated with, nor approved or endorsed
by, the City of Guelph. The names and logos of Guelph Transit and of the City
are reserved by the City of Guelph, and the licence does not grant them. The
integration carries no Guelph Transit or City logo: the Open
Government Licence – City of Guelph does not cover its names, crests, logos,
official symbols or trademarks.

Contains information licensed under the Open Government Licence – City of
Guelph ([licence](https://explore.guelph.ca/pages/open-data-license)).

It was read against the live Guelph Transit feeds, but never tested in a real
home with Gladys yet: tell us on the Gladys forum how it behaves for you.

## Get started in 3 steps

No technical knowledge is needed, and no account: there is **nothing to
create, no key**.

1. **Check the address of your house in Gladys**: _Settings → Houses_. The
   house must have a position on the map. The integration uses it to find the
   stops near you. The position stays in your Gladys.
2. **Install the integration** from the integration catalog, and accept the
   access to the house location. Open its configuration page and press
   **Save**, without filling anything in.
3. Open the **Discover** tab of the integration. The 3 stops closest to your
   home are offered there, with their name and the direction of their routes,
   e.g. "Guelph – Gordon at Kortright southbound (99 → Mainline
   Southbound)", as well as the **Guelph – Mainline** device. Press
   **Add** on each one you want.

That's it. You now get the **next departures** at each stop and the status of
the 99 Mainline.

The message at the top of the configuration page tells you what to do next.
For example: "Ready: 3 stops and the lines to add. Open the Discover tab…".

Device names start with **Guelph –**, so they are easy to find in the
device list of Gladys. You can rename them freely in Gladys.

### Showing the departures on the dashboard

1. Open the dashboard, then press **Edit**.
2. Add a widget and choose **Guelph bus departures**.
3. Choose the stop, then save.

The **Guelph Mainline** widget is added the same way.

Departures tracked in real time are green. Scheduled times carry a **~** and
are grey: "~12 min" means "scheduled in 12 minutes". When something is missing
from the list, the card says it under the departures.

## Where the departures come from

- **Buses**: the Guelph Transit real-time predictions (GTFS-Realtime, open,
  no key, published by the City of Guelph), read every 30 seconds by default
  for all your stops at once, never more often than every 27 seconds.
  Guelph Transit rebuilds them every 5 to 10 seconds.
- **Route numbers**: Guelph Transit gives its routes new internal numbers at
  every service change (a few times a year). The integration reads the
  Guelph Transit timetable file (0.8 MB, kept by the City on Google Drive) to
  know them: at most once a day. A feed naming an unknown route makes it
  check again, an hour after the last try at most; a route the file does not
  list either (a charter, a special trip) does not ask again before the next
  daily check. The table is kept in the integration's storage, so a restart
  does not download it again while that storage can be read and written
  (otherwise, not before 10 minutes of running). Across a service change,
  the previous table is kept too: the old numbers still read until the next
  version.
- **Buses not announced yet**: Guelph Transit only announces a bus 15 to 30 minutes
  before it leaves its first stop. The others come from the **timetable** of
  the stop (grey, with a **~**). A bus shows once: as soon as it is tracked, its
  prediction replaces the scheduled time. A bus late to leave its first stop goes
  off the list 30 seconds after its scheduled time, and comes back once Guelph Transit
  tracks it. A cancelled trip, a bus gone by early and a bus ending its trip at
  your stop are not shown.
- **The timetable, the directions and the stop descriptions** come from
  Transitous, a free community service. Each of your stops asks it once every
  half hour (48 requests a day); a stop with a route filter at a busy terminal
  asks up to three times more, to find a rare route. The suggested stops and
  those you search are asked about once a day. A restart of the integration asks
  again.
- **If the timetable does not answer**, or does not cover today, the tracked
  buses still show, with "(incomplete list)" in the summary. If no tracked bus is
  coming either, the stop says that the departures are unknown, never a wrong "no
  departure". The timetable is asked again a few minutes later, then ever less often while
  the failure lasts (6 hours apart at most). A stop refused while the others are
  answered is asked again after 5 minutes, then 10, 20 and 30.
- **Mainline status**: the Guelph Transit service alerts, read every 2
  minutes.

The integration sends one request at a time to the Guelph Transit server (the
City's terms ask for it). When a server answers with an error, is overloaded
(HTTP 429, 5xx) or does not answer, the integration leaves it alone for a
minute, then 2, 4… up to 6 hours, or longer if the server asks for it
(`Retry-After`, capped at 6 hours). This pause survives a restart of the
integration. One failed read changes nothing on the devices; after about 3
minutes (3 failed reads in a row at least), they show 999 and an empty route
(stops), `Unknown` (Mainline) and “No data right now” in the summary, and the
status line of the integration says when the next try is, until the next good
read. A line that went down or came back meanwhile starts its scenes at that
read. After more than 5 minutes, “Departure approaching” does not announce late
the thresholds crossed meanwhile. The widgets and the scene actions say it too.
A real-time feed that stops moving (older than 10 minutes, or not dated) counts
as a failed read: its predictions are never shown. The same for a stop with a
route filter whose buses all name routes the integration does not know yet
(right after a service change): unknown, not "no departure".

## Watching other stops (work, school…)

For a stop far from home:

1. At the bottom of the configuration page, press **Find a stop**. Type a
   street, a station or the stop number, e.g. "Gordon at Kortright" or
   "Guelph Central Station".
2. The answer lists the stops with their number and the direction of their
   routes, e.g. `103 — Gordon at Kortright southbound (99 → Mainline
Southbound)`.
3. Copy the number (`103`) in **Stops**, save, then add the stop in the
   **Discover** tab.

The number is the one written on the Guelph Transit stop sign (3 or 4
digits). Each platform of Guelph Central Station and of the University
Centre has its own number.

### Going further

The **Stops** field accepts several numbers separated by commas, a route
filter after `@` and a name after `:`.

| Entry               | Meaning                             |
| ------------------- | ----------------------------------- |
| `103`               | every route calling at stop 103     |
| `103@99`            | route 99 (Mainline) only            |
| `103@99\|7`         | routes 99 and 7                     |
| `103@1:Bus to work` | route 1, displayed as "Bus to work" |
| `103@58U`           | route 58 U (written without space)  |

Routes are named the way they are signed: `1`, `99`, `50U`, `EdiCol`.

## What each device holds

**Stop:**

- **Next departure**, **Departure 2**…: the minutes to wait, for a tracked bus or
  else a scheduled one. 999 means no departure in the next 16 hours, neither
  tracked nor in the timetable, or no data right now (the summary tells which).
- **Next departure route**…: the route ("1", "99").
- **Next departures**: a summary, e.g. `99 3 min · 7 ~25 min` ("~": scheduled,
  not tracked).

**Mainline:** for the 99 Mainline, a **status** (`Normal`, `Disrupted`,
`Notice` or `Unknown`) and the **message** of the Guelph alert. No
service, reduced service or major delays are a disruption; a detour or any
other announcement is a notice. Guelph Transit posts its detours and stop
closures by route and stop ("Stop closure on 99 Mainline Northbound"): they
show as a notice on the line. `Unknown`: the alerts feed is more than 10
minutes old, has not been read for a while, or names a route the integration
does not know yet (right after a service change): it is never shown `Normal`
then.

## Scenes

**Triggers:**

- **Departure approaching**: a bus **tracked live** gets under 1, 2, 3, 5, 10 or
  15 minutes. Example: "when the 99 is 5 minutes away, turn the hall light on".
  The scenes you already have keep working, without any change.
- **Departure approaching (choice)**: the same, with one more choice, **Departures
  that count**. "Tracked live only", the initial setting, is the trigger above.
  "Also scheduled, not tracked" counts the times marked **~** too: the scene may
  then start for a bus that comes much later, or that has gone by early.
- For both:
  - A bus starts the scene once per passage for a given number of minutes, even
    when its time swings, or when it is first scheduled, then tracked (restarting the
    integration forgets it). If Gladys refuses the event, it is sent once more, at
    the next read, if it still holds.
  - A bus already under that number of minutes when it comes on the list does not
    start the scene, nor does a bus that has already left.
  - When Guelph Transit stops tracking a bus on its approach, its scheduled time counts
    again for "Also scheduled, not tracked", if the bus was within 2 minutes of it.
  - **Route**: write it exactly as the board shows it, capitals included (`99`,
    `50U`). "50u" never starts the scene.
  - The scene gets the stop, the route, the minutes, **Tracked live** (yes/no) and
    **Tracked or scheduled** (in words).
- **Line status changed**: the line is disrupted, gets back to normal, or
  receives a notice. Example: "if the Mainline is disrupted, send me a
  message".

**Actions:**

- **Read the next departures**: e.g. a message every morning "Your 99 comes in
  {{minutes}} minutes ({{timing}})". It gives the first departure even when it is
  only scheduled: **Tracked live** and **Tracked or scheduled** say so, **Following
  one tracked live** says it for the one after. The action fails, rather than answer
  "0 departure", when the list may miss the route asked for.
- **Read a line status**: returns the status, the Guelph Transit message and
  `normal` (true or false).

## Troubleshooting

| Message or symptom                                                         | What to do                                                                                                                                                                               |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "set the address of your house"                                            | _Settings → Houses_: place the house on the map, then save the configuration of the integration again.                                                                                   |
| "Gladys did not share the location of your house"                          | Reinstall the integration and accept the location access, or type stop numbers.                                                                                                          |
| Nothing in the Discover tab                                                | Read the message of the configuration page: it says what is missing.                                                                                                                     |
| "Stop … is not in the Guelph stop list"                                    | Check the number on the sign. A brand new stop comes with the next version of the integration.                                                                                           |
| "Guelph did not answer well lately: next try in …"                         | Nothing to do: the integration tries again by itself at that time; the devices show 999 / `Unknown`.                                                                                     |
| A stop stays at 999                                                        | No departure in the next 16 hours, or a route filter matching no route.                                                                                                                  |
| A departure without its route number                                       | Right after a Guelph Transit service change: the route numbers come back within the hour.                                                                                                |
| "(incomplete list)", "The timetable service (Transitous) is not answering" | Nothing to do: the tracked buses still show. The timetable is asked again, ever less often while the failure lasts (6 hours apart at most).                                              |
| "…has not been updated for … min"                                          | The Guelph Transit feed has stopped: nothing to do, the devices come back with it.                                                                                                       |
| "The Guelph open data feed is gone", "…refuses the feed"                   | The City moved, withdrew or restricted its feed: watch the updates of this integration.                                                                                                  |
| "…departures of the chosen routes unknown"                                 | Right after a service change, on a stop with a route filter: the route numbers come back within the hour.                                                                                |
| The "Departure approaching" scene does not start                           | The bus was not tracked live (**~**): use "Departure approaching (choice)" and choose "Also scheduled, not tracked". Or the **Route** is not written as on the board (`50U`, not `50u`). |

## Privacy, data and licences

- The house location is only used to look the nearby stops up, in the stop
  list shipped with the integration: it is sent nowhere.
- **Contains information licensed under the Open Government Licence – City
  of Guelph** ([licence, version 2.0](https://explore.guelph.ca/pages/open-data-license);
  the [Terms of Use](https://explore.guelph.ca/pages/terms-of-use) of the
  City's open data site apply it to the transit data): the stop list (from
  the Guelph Transit static GTFS, updated with every version), the route
  table of the day, the real time and the alerts. The information comes "as
  is", without any warranty from the City of Guelph. The statement is also
  shown at the end of the status line of the integration.
- The names and logos of Guelph Transit and of the City are reserved by the
  City of Guelph, which the licence does not grant; this
  integration is unofficial, not affiliated with nor approved or endorsed by
  it, and carries none of its logos.
- Timetable, directions and stop descriptions: [Transitous](https://transitous.org/sources/),
  a free community service, from the Guelph Transit data.
- Integration code: Apache 2.0 licence.
