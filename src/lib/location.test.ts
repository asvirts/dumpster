import { describe, expect, test } from 'bun:test';
import { resolveLocation } from './location';
import { locationLabel } from './place-label';

const label = async (q: string) => locationLabel(await resolveLocation(q));

describe('resolveLocation', () => {
  test('matches ZIP codes, with or without a town, state or +4', async () => {
    expect(await label('40220')).toBe('Louisville, KY 40220');
    expect(await label('40220-1234')).toBe('Louisville, KY 40220');
    expect(await label('Louisville KY 40220')).toBe('Louisville, KY 40220');
  });

  test('matches a town with its state as a code or a full name', async () => {
    expect(await label('Canton, GA')).toBe('Canton, GA');
    expect(await label('tarentum pa')).toBe('Tarentum, PA');
    expect(await label('holland michigan')).toBe('Holland, MI');
    expect(await label('Lake Ozark , MO.')).toBe('Lake Ozark, MO');
    expect(await label('st.louis mo.')).toBe('Saint Louis, MO');
    expect(await label('Washington, D.C.')).toBe('Washington, DC');
    expect(await label('Trumansburg, New York')).toBe('Trumansburg, NY');
  });

  test('matches a full street address, not its house number', async () => {
    expect(await label('12345 Example St, Blue Springs, Missouri 64014')).toBe(
      'Blue Springs, MO 64014',
    );
    expect(await label('100 Example Ave Walpole MA')).toBe('Walpole, MA');
    expect(await label('40220 Example Ave Walpole MA')).toBe('Walpole, MA');
    expect(await label('40220 Louisville KY')).toBe('Louisville, KY 40220');
    expect(await label('40220 dumpster')).toBe('Louisville, KY 40220');
  });

  test('matches a state on its own', async () => {
    expect(await label('nj')).toBe('New Jersey');
    expect(await label('Texas')).toBe('Texas');
  });

  test('offers a choice when a town name exists in several states', async () => {
    const result = await resolveLocation('Wynnewood');
    expect(result?.kind).toBe('ambiguous');
    expect(result?.kind === 'ambiguous' && result.options.map((o) => o.state)).toEqual([
      'OK',
      'PA',
    ]);
  });

  test('reads a period without a space as a word break', async () => {
    expect(await resolveLocation('St.Louis')).toEqual(await resolveLocation('St. Louis'));
  });

  test('stays fast on very long text', async () => {
    await resolveLocation('Canton, GA');
    const start = performance.now();
    expect(await resolveLocation(`${'x '.repeat(20000)}TX`)).toBeNull();
    expect(performance.now() - start).toBeLessThan(500);
  });

  test('returns null for text that is not a place', async () => {
    for (const q of ['', '{search_term_string}', '00000', '1026891730', 'constructor']) {
      expect(await resolveLocation(q)).toBeNull();
    }
  });
});
