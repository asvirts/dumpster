import { placeKey, splitPeriods } from './place-key';
import type { Place, ResolvedLocation } from './place-label';
import { STATE_NAMES } from './states';

const STATE_BY_NAME = new Map(
  Object.entries(STATE_NAMES).map(([abbr, name]) => [name.toLowerCase(), abbr]),
);

const MAX_OPTIONS = 8;
/** The longest place names in the data have five words. */
const MAX_PLACE_WORDS = 5;

// Tab-separated text built by scripts/build-us-places.mjs. Loaded on first use, so pages that
// never search don't pay for it.
const loadZips = async () => (await import('../data/us-zips.json')).default as string;
const loadPlaces = async () => (await import('../data/us-places.json')).default as string;

/** The columns after `key` on its line. */
function findLine(table: string, key: string): string[] | null {
  const start = table.indexOf(`\n${key}\t`);
  if (start < 0) return null;
  const from = start + key.length + 2;
  return table.slice(from, table.indexOf('\n', from)).split('\t');
}

function findZip(table: string, zip: string): Place | null {
  const row = findLine(table, zip);
  return row && { name: row[2], state: row[3], lat: Number(row[0]), lng: Number(row[1]), zip };
}

function findPlaces(table: string, name: string): Place[] {
  const key = placeKey(name);
  return ((key && findLine(table, key)) || []).map((entry) => {
    const [state, placeName, lat, lng] = entry.split('|');
    return { name: placeName, state, lat: Number(lat), lng: Number(lng) };
  });
}

/** Coordinates of the ZIPs we know, skipping the rest. */
export async function zipCoords(zips: string[]): Promise<Place[]> {
  if (zips.length === 0) return [];
  const table = await loadZips();
  return zips.flatMap((zip) => findZip(table, zip) ?? []);
}

/** Splits a trailing state ("Canton, GA", "holland michigan") from the text before it. */
export function splitState(text: string): { rest: string; state: string } | null {
  const words = splitPeriods(text).replace(/,/g, ' ').trim().split(/\s+/);
  // Longest first: "District of Columbia", "New York", then one-word names and codes.
  for (const n of [3, 2, 1]) {
    if (words.length < n) continue;
    const tail = words.slice(-n).join(' ');
    const state =
      STATE_BY_NAME.get(tail.toLowerCase()) ??
      (n === 1 && tail.toUpperCase() in STATE_NAMES ? tail.toUpperCase() : undefined);
    if (state) return { rest: words.slice(0, -n).join(' '), state };
  }
  return null;
}

/**
 * Turns what a visitor typed into a place. Accepts a ZIP, "City, ST", "City State",
 * a town name, a state, or a full street address containing any of those.
 */
export async function resolveLocation(query: string): Promise<ResolvedLocation | null> {
  const text = query.trim();
  if (!text) return null;

  const zipMatch = [...text.matchAll(/(?<!\d)(\d{5})(?:-\d{4})?(?!\d)/g)].at(-1);
  const place = zipMatch && findZip(await loadZips(), zipMatch[1]);
  if (place) {
    const after = text.slice(zipMatch.index + zipMatch[0].length).trim();
    // A number that starts the text can be a house number: trust the town after it instead,
    // unless both are in the same state.
    if (zipMatch.index === 0 && after) {
      const named = await resolveName(after);
      if (named?.kind === 'place' && named.place.state !== place.state) return named;
    }
    return { kind: 'place', place };
  }

  const withoutZip = text.replace(/(?<!\d)\d{5}(?:-\d{4})?(?!\d)/g, ' ').trim();
  return withoutZip ? resolveName(withoutZip) : null;
}

/** Resolves text that has no ZIP in it. */
async function resolveName(text: string): Promise<ResolvedLocation | null> {
  const places = await loadPlaces();
  const split = splitState(text);
  if (split) {
    if (!split.rest) return { kind: 'state', state: split.state };
    // Drop leading words until a town matches, so a street address resolves to its town.
    const words = split.rest.split(/\s+/).slice(-MAX_PLACE_WORDS);
    for (let i = 0; i < words.length; i++) {
      const place = findPlaces(places, words.slice(i).join(' ')).find(
        (option) => option.state === split.state,
      );
      if (place) return { kind: 'place', place };
    }
  }

  const options = findPlaces(places, text);
  if (options.length === 1) return { kind: 'place', place: options[0] };
  if (options.length > 1) {
    return { kind: 'ambiguous', options: options.slice(0, MAX_OPTIONS) };
  }
  return null;
}
