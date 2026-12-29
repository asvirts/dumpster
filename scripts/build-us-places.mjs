/**
 * Build src/data/us-zips.json and src/data/us-places.json from GeoNames US postal codes.
 *
 *   curl -fsSL -o /tmp/US.zip https://download.geonames.org/export/zip/US.zip
 *   unzip -o /tmp/US.zip -d /tmp/us-zips
 *   node scripts/build-us-places.mjs /tmp/us-zips/US.txt
 *
 * Source: https://download.geonames.org/export/zip/ (CC BY 4.0)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { placeKey } from '../src/lib/place-key.ts';

const input = process.argv[2] ?? '/tmp/us-zips/US.txt';
const round = (n) => Math.round(n * 100) / 100;

const zips = {};
const places = new Map();

for (const line of readFileSync(input, 'utf8').split(/\r?\n/)) {
  const parts = line.split('\t');
  if (parts.length < 11) continue;
  const [, zip, name, , state] = parts;
  const lat = Number(parts[9]);
  const lng = Number(parts[10]);
  if (!/^\d{5}$/.test(zip) || !/^[A-Z]{2}$/.test(state) || zip in zips) continue;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
  zips[zip] = [round(lat), round(lng), name, state];

  const key = placeKey(name);
  const byState = places.get(key) ?? new Map();
  const place = byState.get(state) ?? { name, lat: 0, lng: 0, n: 0 };
  place.lat += lat;
  place.lng += lng;
  place.n += 1;
  byState.set(state, place);
  places.set(key, byState);
}

const placesOut = {};
for (const [key, byState] of [...places].sort(([a], [b]) => (a < b ? -1 : 1))) {
  placesOut[key] = [...byState]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([state, p]) => [state, p.name, round(p.lat / p.n), round(p.lng / p.n)]);
}

writeFileSync('src/data/us-zips.json', `${JSON.stringify(zips)}\n`);
writeFileSync('src/data/us-places.json', `${JSON.stringify(placesOut)}\n`);
console.log(`${Object.keys(zips).length} ZIP codes, ${Object.keys(placesOut).length} place names`);
