// -----------------------------------------------------------------------------
// The stop table (gtfs/) and the script that generates it.
// -----------------------------------------------------------------------------

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import {
  fold,
  normalizeRoute,
  routeLabel,
  searchStops,
  sharedStops,
  stopByCode,
  stopsNear,
} from '../src/api/stops.js';
import {
  buildRoutes,
  buildStops,
  parseCsv,
  routeLabel as gtfsRouteLabel,
  zipEntries,
} from '../scripts/update-stops.mjs';
import { NETWORK, tidyName } from '../src/network.js';

test('a stop code gives its name, its position and its GTFS stop_ids', () => {
  const stop = stopByCode('103');
  assert.equal(stop.name, 'Gordon at Kortright southbound');
  // At Guelph Transit the stop code is the stop_id the feeds use.
  assert.deepEqual(stop.ids, ['103']);
  assert.deepEqual(stop.query, ['103']);
  assert.equal(stop.scheduleOnly, false);
  assert.equal(stopByCode('00000'), null);
});

test('Guelph Transit gives each code to one stop: no shared key in the table', () => {
  // The split of shared codes (scripts/update-stops.mjs, the HSR's) finds
  // nothing to split here: every code is its own stop.
  const table = JSON.parse(readFileSync(new URL('../gtfs/stops.json', import.meta.url), 'utf8'));
  assert.deepEqual(table.shared ?? {}, {});
  assert.ok(table.stops.every(([code, , , , ids]) => !code.includes('-') && ids.includes(code)));
  assert.deepEqual(sharedStops('103'), []);
  assert.deepEqual(
    searchStops('5807')
      .slice(0, 1)
      .map((stop) => stop.code),
    ['5807'],
  );
});

test('route ids become the labels riders use', () => {
  // The shipped table (gtfs/routes.json): the short name without its zeros.
  assert.equal(routeLabel('2991'), '1');
  assert.equal(routeLabel('3016'), '99');
  assert.equal(routeLabel('3019'), 'EdiCol');
  // "50 U" in the GTFS, "50U" on the signs.
  assert.equal(routeLabel('3007'), '50U');
  // The short names map too, as the GTFS writes them.
  assert.equal(routeLabel('50 U'), '50U');
  assert.equal(routeLabel('nope'), null);
  assert.equal(normalizeRoute(' 01 '), '1');
  assert.equal(normalizeRoute('0'), '0');
  assert.equal(normalizeRoute('x ind'), 'X IND');
});

test('a route id of the feed is looked up in the table only', () => {
  assert.equal(routeLabel('constructor'), null);
  assert.equal(routeLabel('toString'), null);
});

test('what a sister network says of its routes', (t) => {
  const own = { routeLabel: NETWORK.routeLabel, keepRouteZeros: NETWORK.keepRouteZeros };
  t.after(() => Object.assign(NETWORK, own));
  // Hamilton, Guelph: the table of the day first, then the one shipped.
  NETWORK.routeLabel = (id) => (id === '5829' ? '10' : null);
  assert.deepEqual(['5829', '1', 'nope'].map(routeLabel), ['10', '1', null]);
  // Rome: "05" and "5" are two lines.
  NETWORK.keepRouteZeros = true;
  assert.equal(normalizeRoute(' 05b '), '05B');
});

test('the stops near a point come closest first, within the radius', () => {
  const near = stopsNear({ lat: 43.522362, lon: -80.213442 }, 150);
  assert.ok(near.length > 1);
  assert.ok(near.every((stop) => stop.distance <= 150));
  assert.deepEqual(
    near.map((stop) => stop.distance),
    [...near.map((stop) => stop.distance)].sort((a, b) => a - b),
  );
  assert.equal(near[0].code, '103');
});

test('the search matches every word of the query, or the code itself', () => {
  assert.deepEqual(
    // The two stops of a crossing, one per direction.
    searchStops('gordon at kortright')
      .slice(0, 2)
      .map((stop) => stop.code)
      .sort(),
    ['103', '5807'],
  );
  assert.equal(searchStops('103')[0].code, '103');
  assert.deepEqual(searchStops('   '), []);
  assert.equal(fold('Côte-des-Neiges'), 'cote des neiges');
});

test('the feed names, in capitals, read in mixed case; acronyms stay', () => {
  assert.equal(tidyName('ABERDEEN at CHEDOKE'), 'Aberdeen at Chedoke');
  assert.equal(tidyName('EASTGATE TERMINAL PLATFORM 2'), 'Eastgate Terminal Platform 2');
  assert.equal(tidyName('RYMAL at WEST 5TH'), 'Rymal at West 5th');
  assert.equal(tidyName('GUELPH CENTRAL STATION PLATFORM 9'), 'Guelph Central Station Platform 9');
  assert.equal(tidyName('MACDONELL at WILSON'), 'Macdonell at Wilson');
  assert.equal(tidyName('UC NORTH LOOP'), 'UC North Loop');
  assert.equal(tidyName('MCMASTER UNIVERSITY'), 'McMaster University');
  assert.equal(tidyName("KING at O'NEIL"), "King at O'Neil");
  // A name already in mixed case is the operator's choice.
  assert.equal(tidyName('MacNab Transit Terminal'), 'MacNab Transit Terminal');
  // Guelph Transit writes its names in mixed case: kept.
  assert.equal(stopByCode('5889').name, 'Guelph Central Station Platform 9');
  assert.equal(tidyName('Gordon at Kortright southbound'), 'Gordon at Kortright southbound');
  assert.equal(gtfsRouteLabel({ route_id: '3016', route_short_name: '99' }), '99');
  assert.equal(gtfsRouteLabel({ route_id: '2991', route_short_name: '01' }), '1');
  assert.equal(gtfsRouteLabel({ route_id: '3007', route_short_name: '50 U' }), '50U');
  assert.equal(
    gtfsRouteLabel({ route_id: '9', route_short_name: '', route_long_name: 'Shuttle' }),
    'Shuttle',
  );
});

test('the CSV parser handles quotes, commas in fields and a byte order mark', () => {
  const rows = parseCsv('﻿stop_id,stop_name\r\n1,"Main St, ""North"""\n2,Plain\n');
  assert.deepEqual(
    rows.map((row) => ({ ...row })),
    [
      { stop_id: '1', stop_name: 'Main St, "North"' },
      { stop_id: '2', stop_name: 'Plain' },
    ],
  );
  // A column named __proto__ stays data: no prototype is touched.
  const [row] = parseCsv('__proto__,x\n{},1\n');
  assert.equal(row['__proto__'], '{}');
  assert.equal({}.x, undefined);
});

test('the stop table groups the platforms of a station under its code, splits a shared code', () => {
  const rows = parseCsv(
    [
      'stop_id,stop_code,stop_name,stop_lat,stop_lon,location_type,parent_station',
      'S,3009,RIDEAU,45.4262,-75.6917,1,',
      'A,3009,RIDEAU A,45.4261,-75.6916,0,S',
      'B,3009,RIDEAU B,45.4263,-75.6918,0,S',
      'E,,RIDEAU ENTRANCE,45.4263,-75.6918,2,S',
      'P,4000,PLATFORM 1,45.1,-75.1,0,T',
      'Q,4000,PLATFORM 2,45.1,-75.1,0,T',
      'X,0513,WOODROFFE / STRANDHERD,45.27,-75.75,0,',
      'Y,0513,STRANDHERD / WOODROFFE,45.28,-75.75,0,',
      'Z,,NO CODE,45,-75,0,',
    ].join('\n'),
  );
  const { stops, shared } = buildStops(rows, (row) => row.stop_name);
  assert.deepEqual(stops, [
    ['0513-X', 'WOODROFFE / STRANDHERD', 45.27, -75.75, ['X'], ['X']],
    ['0513-Y', 'STRANDHERD / WOODROFFE', 45.28, -75.75, ['Y'], ['Y']],
    ['3009', 'RIDEAU', 45.4262, -75.6917, ['S', 'A', 'B'], ['S']],
    // The platforms of one parent keep their shared code.
    ['4000', 'PLATFORM 1', 45.1, -75.1, ['P', 'Q'], ['T']],
  ]);
  assert.deepEqual(shared, { '0513': ['0513-X', '0513-Y'] });
  assert.equal(gtfsRouteLabel({ route_id: '1', route_short_name: '099' }), '99');
  // A network renumbering its route_ids: the short name maps too.
  assert.deepEqual(
    buildRoutes([
      { route_id: '2991', route_short_name: '01' },
      { route_id: '5219', route_short_name: '01' },
      { route_id: '7', route_short_name: '7' },
    ]),
    { 7: '7', '01': '1', 5219: '1', 2991: '1' },
  );
  assert.equal(
    gtfsRouteLabel({ route_id: '2', route_short_name: '', route_long_name: 'Expo Line' }),
    'Expo Line',
  );
});

test('a new GTFS changes no key of the table and drops no stop', () => {
  const header = 'stop_id,stop_code,stop_name,stop_lat,stop_lon,parent_station';
  const first = buildStops(
    parseCsv(
      [
        header,
        '7,100,Alone,45.1,-75.1,',
        '8,200,East,45.2,-75.2,',
        '9,200,West,45.3,-75.3,',
        '10,300,Closed,45.4,-75.4,',
      ].join('\n'),
    ),
    (row) => row.stop_name,
  );
  const rows = parseCsv(
    [
      header,
      // A new code; a new name.
      '7,71000,Alone renamed,45.1,-75.1,',
      // Two descriptions of one stop, the new one first.
      '8_merged_22,72000,East new,45.2,-75.2,',
      '8_merged_11,200,East,45.2,-75.2,',
      // New stops: two with a code of the table, one with its own.
      '11,100,Other,45.5,-75.5,',
      '12,200,Third,45.6,-75.6,',
      '13,73000,New,45.7,-75.7,',
    ].join('\n'),
  );
  const second = buildStops(rows, (row) => row.stop_name, new Set(), first);
  assert.deepEqual(second.stops, [
    ['100', 'Alone renamed', 45.1, -75.1, ['7'], ['7']],
    ['100-11', 'Other', 45.5, -75.5, ['11'], ['11']],
    ['200-8', 'East', 45.2, -75.2, ['8', '8_merged_22', '8_merged_11'], ['8_merged_11']],
    // Not in the GTFS any more: as they were.
    ['200-9', 'West', 45.3, -75.3, ['9'], ['9']],
    ['200-12', 'Third', 45.6, -75.6, ['12'], ['12']],
    ['300', 'Closed', 45.4, -75.4, ['10'], ['10']],
    ['73000', 'New', 45.7, -75.7, ['13'], ['13']],
  ]);
  assert.deepEqual(second.shared, { 100: ['100-11'], 200: ['200-8', '200-9', '200-12'] });
  // The table it starts from is left alone.
  assert.deepEqual(first.shared, { 200: ['200-8', '200-9'] });
  // Run again, nothing moves; with other merged ids, the former ones go.
  const again = (next) => buildStops(next, (row) => row.stop_name, new Set(), second).stops;
  assert.deepEqual(again(rows), second.stops);
  const later = again(parseCsv(`${header}\n8_merged_33,72000,East,45.2,-75.2,`));
  assert.deepEqual(later[2], ['200-8', 'East', 45.2, -75.2, ['8', '8_merged_33'], ['8_merged_33']]);
});

test('the ZIP reader finds a deflated file in an archive', () => {
  const name = Buffer.from('stops.txt');
  const content = Buffer.from('stop_id\n1\n');
  const data = deflateRawSync(content);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt32LE(content.length, 22);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt32LE(content.length, 24);
  central.writeUInt16LE(name.length, 28);
  central.writeUInt32LE(0, 42);
  const centralOffset = local.length + name.length + data.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(central.length + name.length, 12);
  end.writeUInt32LE(centralOffset, 16);
  const zip = Buffer.concat([local, name, data, central, name, end]);
  const entries = zipEntries(zip);
  assert.equal(entries.get('stops.txt')().toString(), 'stop_id\n1\n');
  assert.throws(() => zipEntries(Buffer.alloc(40)), /Not a ZIP/);
});
