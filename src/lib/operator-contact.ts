import { formatCurrency, formatPhone } from './geo';
import { sanitizeHttpUrl } from './urls';

export type OperatorPhoneInfo = {
  href: string;
  display: string;
};

export type OperatorWebsiteInfo = {
  href: string;
  label: string;
};

export type OperatorContactInfo = {
  phone: OperatorPhoneInfo | null;
  website: OperatorWebsiteInfo | null;
};

/**
 * Normalize an operator's published phone number into a clickable `tel:` href
 * and readable US display format. Returns null when empty or malformed.
 */
export function formatOperatorPhone(raw: string | null | undefined): OperatorPhoneInfo | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;

  const href =
    digits.length === 10
      ? `tel:+1${digits}`
      : digits.length === 11 && digits.startsWith('1')
        ? `tel:+${digits}`
        : digits.length === 7
          ? `tel:${digits}`
          : `tel:+${digits}`;

  const display = formatPhone(digits.length === 10 || (digits.length === 11 && digits.startsWith('1')) ? digits : trimmed);
  return { href, display };
}

/**
 * Normalize an operator's published website URL into a safe absolute http(s) href
 * and clean display hostname (stripping leading `www.`). Returns null when invalid.
 */
export function formatOperatorWebsite(raw: string | null | undefined): OperatorWebsiteInfo | null {
  const safe = sanitizeHttpUrl(raw);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const label = parsed.hostname.replace(/^www\./i, '');
    return { href: safe, label: label || safe };
  } catch {
    return null;
  }
}

export function getOperatorContact(op: {
  phone?: string | null;
  website?: string | null;
}): OperatorContactInfo {
  return {
    phone: formatOperatorPhone(op.phone),
    website: formatOperatorWebsite(op.website),
  };
}

export type OperatorSpecRow = {
  key: string;
  label: string;
  value: string;
  detail?: string;
  mono?: boolean;
};

/**
 * Build visible spec rows for an operator profile, omitting empty/null optional fields
 * (`pricingNotes`, `includedTonnage`, `overageRate`, `drivewayNotes`, `licenseNotes`)
 * instead of rendering placeholder `—` rows.
 */
export function getVisibleOperatorSpecRows(op: {
  pricingNotes?: string | null;
  includedTonnage?: number | null;
  overageRate?: number | null;
  drivewaySuitable?: boolean | null;
  drivewayNotes?: string | null;
  sameDayCapable?: boolean | null;
}): OperatorSpecRow[] {
  const rows: OperatorSpecRow[] = [];

  const pricingNotes = op.pricingNotes?.trim();
  if (pricingNotes) {
    rows.push({
      key: 'pricingNotes',
      label: 'Pricing notes',
      value: pricingNotes,
    });
  }

  if (op.includedTonnage != null && Number.isFinite(op.includedTonnage) && op.includedTonnage > 0) {
    rows.push({
      key: 'includedTonnage',
      label: 'Included tonnage',
      value: `~${op.includedTonnage} tons`,
      mono: true,
    });
  }

  if (op.overageRate != null && Number.isFinite(op.overageRate) && op.overageRate > 0) {
    rows.push({
      key: 'overageRate',
      label: 'Overage rate',
      value: `~${formatCurrency(op.overageRate)}/ton`,
      mono: true,
    });
  }

  const drivewayNotes = op.drivewayNotes?.trim();
  if (op.drivewaySuitable != null || drivewayNotes) {
    rows.push({
      key: 'drivewaySuitable',
      label: 'Driveway suitable',
      value: op.drivewaySuitable ? 'Yes' : 'Confirm clearance with hauler',
      detail: drivewayNotes || undefined,
    });
  }

  rows.push({
    key: 'sameDayCapable',
    label: 'Same-day delivery',
    value: op.sameDayCapable ? 'Yes (when available)' : 'Standard scheduling — call to confirm',
    mono: Boolean(op.sameDayCapable),
  });

  return rows;
}
