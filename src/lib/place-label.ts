import { stateName } from './states';

export type Place = {
  name: string;
  state: string;
  lat: number;
  lng: number;
  zip?: string;
};

export type ResolvedLocation =
  | { kind: 'place'; place: Place }
  | { kind: 'state'; state: string }
  /** The same town name exists in several states and the visitor gave none. */
  | { kind: 'ambiguous'; options: Place[] };

export function placeLabel(place: Place): string {
  return `${place.name}, ${place.state}${place.zip ? ` ${place.zip}` : ''}`;
}

export function locationLabel(location: ResolvedLocation | null): string | null {
  if (location?.kind === 'place') return placeLabel(location.place);
  if (location?.kind === 'state') return stateName(location.state);
  return null;
}
