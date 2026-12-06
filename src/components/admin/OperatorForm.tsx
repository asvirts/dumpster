import { useState, type FormEvent } from 'react';
import {
  DUMPSTER_SIZES,
  MATERIALS,
  VERIFICATION_STATUSES,
  type VerificationStatus,
} from '../../lib/constants';
import type { City, Operator } from '../../lib/schema';

export interface OperatorFormValues {
  name: string;
  slug?: string;
  phone?: string;
  email?: string;
  website?: string;
  description?: string;
  hqCity?: string;
  hqState?: string;
  hqLat?: number | null;
  hqLng?: number | null;
  pricingMin?: number | null;
  pricingMax?: number | null;
  pricingNotes?: string;
  includedTonnage?: number | null;
  overageRate?: number | null;
  drivewaySuitable?: boolean;
  drivewayNotes?: string;
  sameDayCapable?: boolean;
  isBroker?: boolean;
  verificationStatus?: VerificationStatus;
  verificationNotes?: string;
  insuranceVerified?: boolean;
  licenseNotes?: string;
  qualityScore?: number | null;
  isPublished?: boolean;
  sizes: number[];
  materials: string[];
  cityIds: string[];
}

interface OperatorFormProps {
  operator?: Operator | null;
  sizes?: number[];
  materials?: string[];
  cityIds?: string[];
  cities: City[];
  onSubmit: (values: OperatorFormValues) => Promise<void>;
  error?: string | null;
}

export function OperatorForm({
  operator,
  sizes = [],
  materials = [],
  cityIds = [],
  cities,
  onSubmit,
  error,
}: OperatorFormProps) {
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const num = (key: string) => {
      const v = form.get(key)?.toString().trim();
      if (!v) return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };
    const bool = (key: string) => form.get(key) === 'on' || form.get(key) === '1';

    const values: OperatorFormValues = {
      name: String(form.get('name') ?? ''),
      slug: form.get('slug')?.toString() || undefined,
      phone: form.get('phone')?.toString() || undefined,
      email: form.get('email')?.toString() || undefined,
      website: form.get('website')?.toString() || undefined,
      description: form.get('description')?.toString() || undefined,
      hqCity: form.get('hqCity')?.toString() || undefined,
      hqState: form.get('hqState')?.toString() || undefined,
      hqLat: num('hqLat'),
      hqLng: num('hqLng'),
      pricingMin: num('pricingMin'),
      pricingMax: num('pricingMax'),
      pricingNotes: form.get('pricingNotes')?.toString() || undefined,
      includedTonnage: num('includedTonnage'),
      overageRate: num('overageRate'),
      drivewaySuitable: bool('drivewaySuitable'),
      drivewayNotes: form.get('drivewayNotes')?.toString() || undefined,
      sameDayCapable: bool('sameDayCapable'),
      isBroker: bool('isBroker'),
      verificationStatus: (form.get('verificationStatus')?.toString() ||
        'pending') as VerificationStatus,
      verificationNotes: form.get('verificationNotes')?.toString() || undefined,
      insuranceVerified: bool('insuranceVerified'),
      licenseNotes: form.get('licenseNotes')?.toString() || undefined,
      qualityScore: num('qualityScore'),
      isPublished: bool('isPublished'),
      sizes: form
        .getAll('sizes')
        .map((s) => Number(s))
        .filter((n) => Number.isFinite(n)),
      materials: form.getAll('materials').map(String),
      cityIds: form.getAll('cityIds').map(String),
    };

    setSubmitting(true);
    try {
      await onSubmit(values);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <p
          className="border-2 border-red-600 bg-red-50 px-4 py-2 text-sm text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}
      <div className="card grid gap-4 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="name">
            Name *
          </label>
          <input
            className="input"
            id="name"
            name="name"
            required
            defaultValue={operator?.name ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="slug">
            Slug
          </label>
          <input
            className="input"
            id="slug"
            name="slug"
            defaultValue={operator?.slug ?? ''}
            placeholder="auto from name"
          />
        </div>
        <div>
          <label className="label" htmlFor="phone">
            Phone
          </label>
          <input className="input" id="phone" name="phone" defaultValue={operator?.phone ?? ''} />
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            className="input"
            id="email"
            name="email"
            type="email"
            defaultValue={operator?.email ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="website">
            Website
          </label>
          <input
            className="input"
            id="website"
            name="website"
            defaultValue={operator?.website ?? ''}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="description">
            Description
          </label>
          <textarea
            className="input min-h-[100px]"
            id="description"
            name="description"
            defaultValue={operator?.description ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="hqCity">
            HQ city
          </label>
          <input
            className="input"
            id="hqCity"
            name="hqCity"
            defaultValue={operator?.hqCity ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="hqState">
            HQ state
          </label>
          <input
            className="input"
            id="hqState"
            name="hqState"
            maxLength={2}
            defaultValue={operator?.hqState ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="hqLat">
            HQ lat
          </label>
          <input
            className="input"
            id="hqLat"
            name="hqLat"
            type="number"
            step="any"
            defaultValue={operator?.hqLat ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="hqLng">
            HQ lng
          </label>
          <input
            className="input"
            id="hqLng"
            name="hqLng"
            type="number"
            step="any"
            defaultValue={operator?.hqLng ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="pricingMin">
            Pricing min
          </label>
          <input
            className="input"
            id="pricingMin"
            name="pricingMin"
            type="number"
            step="1"
            defaultValue={operator?.pricingMin ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="pricingMax">
            Pricing max
          </label>
          <input
            className="input"
            id="pricingMax"
            name="pricingMax"
            type="number"
            step="1"
            defaultValue={operator?.pricingMax ?? ''}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="pricingNotes">
            Pricing notes
          </label>
          <textarea
            className="input"
            id="pricingNotes"
            name="pricingNotes"
            rows={2}
            defaultValue={operator?.pricingNotes ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="includedTonnage">
            Included tonnage
          </label>
          <input
            className="input"
            id="includedTonnage"
            name="includedTonnage"
            type="number"
            step="0.1"
            defaultValue={operator?.includedTonnage ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="overageRate">
            Overage $/ton
          </label>
          <input
            className="input"
            id="overageRate"
            name="overageRate"
            type="number"
            step="1"
            defaultValue={operator?.overageRate ?? ''}
          />
        </div>
        <div>
          <label className="label" htmlFor="qualityScore">
            Quality score (0–100)
          </label>
          <input
            className="input"
            id="qualityScore"
            name="qualityScore"
            type="number"
            min={0}
            max={100}
            defaultValue={operator?.qualityScore ?? 50}
          />
        </div>
        <div>
          <label className="label" htmlFor="verificationStatus">
            Verification status
          </label>
          <select
            className="input"
            id="verificationStatus"
            name="verificationStatus"
            defaultValue={operator?.verificationStatus ?? 'pending'}
          >
            {VERIFICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="verificationNotes">
            Verification notes
          </label>
          <textarea
            className="input"
            id="verificationNotes"
            name="verificationNotes"
            rows={2}
            defaultValue={operator?.verificationNotes ?? ''}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="drivewayNotes">
            Driveway notes
          </label>
          <input
            className="input"
            id="drivewayNotes"
            name="drivewayNotes"
            defaultValue={operator?.drivewayNotes ?? ''}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="licenseNotes">
            License notes
          </label>
          <input
            className="input"
            id="licenseNotes"
            name="licenseNotes"
            defaultValue={operator?.licenseNotes ?? ''}
          />
        </div>
        <div className="flex flex-wrap gap-4 text-sm sm:col-span-2">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="drivewaySuitable"
              defaultChecked={operator?.drivewaySuitable ?? false}
            />
            Driveway suitable
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="sameDayCapable"
              defaultChecked={operator?.sameDayCapable ?? false}
            />
            Same-day capable
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="isBroker" defaultChecked={operator?.isBroker ?? false} />
            Is broker
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="insuranceVerified"
              defaultChecked={operator?.insuranceVerified ?? false}
            />
            Insurance verified
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="isPublished"
              defaultChecked={operator?.isPublished ?? false}
            />
            Published
          </label>
        </div>
      </div>

      <div className="card p-6">
        <p className="label">Sizes offered</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {DUMPSTER_SIZES.map((s) => (
            <label key={s} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="sizes"
                value={s}
                defaultChecked={sizes.includes(s)}
              />
              {s} yd
            </label>
          ))}
        </div>
      </div>

      <div className="card p-6">
        <p className="label">Materials</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {MATERIALS.map((m) => (
            <label key={m.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="materials"
                value={m.id}
                defaultChecked={materials.includes(m.id)}
              />
              {m.label}
            </label>
          ))}
        </div>
      </div>

      <div className="card p-6">
        <p className="label">Service cities</p>
        <div className="mt-2 grid max-h-48 gap-2 overflow-y-auto sm:grid-cols-2">
          {cities.map((c) => (
            <label key={c.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="cityIds"
                value={c.id}
                defaultChecked={cityIds.includes(c.id)}
              />
              {c.name}, {c.state}
            </label>
          ))}
        </div>
      </div>

      <button type="submit" disabled={submitting} className="btn-primary">
        {submitting ? 'Saving…' : 'Save operator'}
      </button>
    </form>
  );
}
