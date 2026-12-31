export const BRAND = {
  name: 'Find A Dumpster',
  tagline: 'Dumpster rental directory, local pricing bands, and quote comparison',
  description:
    'Compare local dumpster rental sizes, typical pricing ranges, permit notes, and verified operator specs, then request free quotes.',
} as const;

export const DUMPSTER_SIZES = [10, 15, 20, 30, 40] as const;

export const MATERIALS = [
  { id: 'construction', label: 'Construction / Demo' },
  { id: 'yard', label: 'Yard / Green Waste' },
  { id: 'concrete', label: 'Concrete / Dirt' },
  { id: 'mixed', label: 'Mixed Debris' },
  { id: 'roofing', label: 'Roofing' },
  { id: 'household', label: 'Household Cleanout' },
] as const;

export type MaterialId = (typeof MATERIALS)[number]['id'];

export const VERIFICATION_STATUSES = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

/**
 * Google AdSense publisher (matches public/ads.txt). Loads on guide pages only:
 * directory/city/operator/search pages focus conversions on partner quote CTAs and pay-per-call.
 */
export const ADSENSE_CLIENT = 'ca-pub-3116077540216024';
export const ADSENSE_DISPLAY_SLOT = '5818980452';

export const SIZE_GUIDE: Record<number, string> = {
  10: 'Small cleanouts, garage junk, bathroom remodel',
  15: 'Kitchen remodel, flooring, moderate cleanouts',
  20: 'Roof tear-off, whole-home cleanout, small addition',
  30: 'Major renovations, multi-room projects',
  40: 'New construction, large commercial jobs',
};
