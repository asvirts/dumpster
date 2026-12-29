import { placeKey } from './place-key';
import type { Place, ResolvedLocation } from './place-label';
import { STATE_NAMES } from './states';

type ZipRow = [lat: number, lng: number, name: string, state: string];
type PlaceRow = [state: string, name: string, lat: number, lng: number];

const STATE_BY_NAME = new Map(
  Object.entries(STATE_NAMES).map(([abbr, name]) => [name.toLowerCase(), abbr]),
);

const MAX_OPTIONS = 8;

// Loaded on first use, so pages that never search don't pay for them.
async function loadZips(): Promise<Record<string, ZipRow>> {
  return (await import('../data/us-zips.json')).default as unknown as Record<string, ZipRow>;
}

async function loadPlaces(): Promise<Record<string, PlaceRow[]>> {
  return (await import('../data/us-places.json')).default as unknown as Record<string, PlaceRow[]>;
}

/** Splits a trailing state ("Canton, GA", "holland michigan") from the text before it. */
export function splitState(text: string): { rest: string; state: string } | null {
  const words = text.replace(/[.,]/g, ' ').trim().split(/\s+/);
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

  // The last 5-digit number: in an address, the first can be the house number.
  const zip = [...text.matchAll(/(?<!\d)(\d{5})(?:-\d{4})?(?!\d)/g)].at(-1)?.[1];
  if (zip) {
    const row = (await loadZips())[zip];
    if (row) {
      const [lat, lng, name, state] = row;
      return { kind: 'place', place: { name, state, lat, lng, zip } };
    }
  }

  const withoutZip = text.replace(/(?<!\d)\d{5}(?:-\d{4})?(?!\d)/g, ' ').trim();
  if (!withoutZip) return null;

  const places = await loadPlaces();
  const lookup = (name: string): PlaceRow[] => {
    const key = placeKey(name);
    return key && Object.hasOwn(places, key) ? places[key] : [];
  };

  const split = splitState(withoutZip);
  if (split) {
    if (!split.rest) return { kind: 'state', state: split.state };
    // Drop leading words until a town matches, so a street address resolves to its town.
    const words = split.rest.split(/\s+/);
    for (let i = 0; i < words.length; i++) {
      const row = lookup(words.slice(i).join(' ')).find(([state]) => state === split.state);
      if (row) return { kind: 'place', place: toPlace(row) };
    }
  }

  const rows = lookup(withoutZip);
  if (rows.length === 1) return { kind: 'place', place: toPlace(rows[0]) };
  if (rows.length > 1) {
    return { kind: 'ambiguous', options: rows.slice(0, MAX_OPTIONS).map(toPlace) };
  }
  return null;
}

function toPlace([state, name, lat, lng]: PlaceRow): Place {
  return { name, state, lat, lng };
}
