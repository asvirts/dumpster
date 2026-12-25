import { describe, expect, test } from 'bun:test';
import {
  formatOperatorPhone,
  formatOperatorWebsite,
  getOperatorContact,
  getVisibleOperatorSpecRows,
} from './operator-contact';

describe('operator-contact helpers', () => {
  test('normalizes valid US phone numbers into clickable tel: hrefs and formatted display text', () => {
    expect(formatOperatorPhone('(312) 555-0199')).toEqual({
      href: 'tel:+13125550199',
      display: '(312) 555-0199',
    });
    expect(formatOperatorPhone('1-800-555-0142')).toEqual({
      href: 'tel:+18005550142',
      display: '(800) 555-0142',
    });
    expect(formatOperatorPhone('5125550100')).toEqual({
      href: 'tel:+15125550100',
      display: '(512) 555-0100',
    });
    expect(formatOperatorPhone('')).toBeNull();
    expect(formatOperatorPhone('123')).toBeNull();
    expect(formatOperatorPhone(null)).toBeNull();
  });

  test('normalizes safe http(s) websites, strips www. for display, and rejects unsafe schemes', () => {
    expect(formatOperatorWebsite('https://www.acmerolloff.com/pricing')).toEqual({
      href: 'https://www.acmerolloff.com/pricing',
      label: 'acmerolloff.com',
    });
    expect(formatOperatorWebsite('localhauler.net')).toEqual({
      href: 'https://localhauler.net/',
      label: 'localhauler.net',
    });
    expect(formatOperatorWebsite('javascript:alert(1)')).toBeNull();
    expect(formatOperatorWebsite('data:text/html,hi')).toBeNull();
    expect(formatOperatorWebsite('   ')).toBeNull();
  });

  test('getOperatorContact bundles normalized phone and website', () => {
    const contact = getOperatorContact({
      phone: '713-555-0188',
      website: 'https://www.houstondumpsters.example/roll-off',
    });
    expect(contact.phone?.href).toBe('tel:+17135550188');
    expect(contact.website?.href).toBe('https://www.houstondumpsters.example/roll-off');
    expect(contact.website?.label).toBe('houstondumpsters.example');
  });

  test('getVisibleOperatorSpecRows hides null/empty optional spec fields instead of emitting dash placeholders', () => {
    const sparse = getVisibleOperatorSpecRows({
      pricingNotes: '   ',
      includedTonnage: null,
      overageRate: null,
      drivewaySuitable: true,
      drivewayNotes: '',
      sameDayCapable: false,
    });
    const keys = sparse.map((r) => r.key);
    expect(keys).not.toContain('pricingNotes');
    expect(keys).not.toContain('includedTonnage');
    expect(keys).not.toContain('overageRate');
    for (const row of sparse) {
      expect(row.value).not.toBe('—');
      expect(row.detail).toBeUndefined();
    }

    const rich = getVisibleOperatorSpecRows({
      pricingNotes: '7-day flat rate includes delivery and pickup.',
      includedTonnage: 2.5,
      overageRate: 75,
      drivewaySuitable: true,
      drivewayNotes: 'Boards placed under steel rails upon request.',
      sameDayCapable: true,
    });
    expect(rich.map((r) => r.key)).toEqual([
      'pricingNotes',
      'includedTonnage',
      'overageRate',
      'drivewaySuitable',
      'sameDayCapable',
    ]);
    expect(rich.find((r) => r.key === 'includedTonnage')?.value).toBe('~2.5 tons');
    expect(rich.find((r) => r.key === 'overageRate')?.value).toBe('~$75/ton');
    expect(rich.find((r) => r.key === 'drivewaySuitable')?.detail).toContain('Boards placed');
  });
});
