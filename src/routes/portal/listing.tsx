import { useState, type FormEvent } from 'react';
import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { DUMPSTER_SIZES, MATERIALS } from '../../lib/constants';
import { getPortalListing, savePortalListing } from '../../server/portal';

export const Route = createFileRoute('/portal/listing')({
  loader: async () => getPortalListing(),
  component: PortalListingPage,
});

function PortalListingPage() {
  const { operator, allCities, sizes, materials, cityIds } = Route.useLoaderData();
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!operator) {
    return (
      <p className="card p-6 text-sm text-muted">
        Claim and get approval for a listing before editing.{' '}
        <Link to="/portal">Back to overview</Link>
      </p>
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);

    const form = new FormData(e.currentTarget);
    const num = (key: string) => {
      const v = form.get(key)?.toString().trim();
      if (!v) return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };
    const bool = (key: string) => form.get(key) === 'on' || form.get(key) === '1';

    try {
      const res = await savePortalListing({
        data: {
          name: String(form.get('name') ?? operator!.name),
          phone: form.get('phone')?.toString() || undefined,
          email: form.get('email')?.toString() || undefined,
          website: form.get('website')?.toString() || undefined,
          description: form.get('description')?.toString() || undefined,
          hqCity: form.get('hqCity')?.toString() || undefined,
          hqState: form.get('hqState')?.toString() || undefined,
          pricingMin: num('pricingMin'),
          pricingMax: num('pricingMax'),
          pricingNotes: form.get('pricingNotes')?.toString() || undefined,
          includedTonnage: num('includedTonnage'),
          overageRate: num('overageRate'),
          drivewaySuitable: bool('drivewaySuitable'),
          drivewayNotes: form.get('drivewayNotes')?.toString() || undefined,
          sameDayCapable: bool('sameDayCapable'),
          sizes: form
            .getAll('sizes')
            .map((s) => Number(s))
            .filter((n) => Number.isFinite(n)),
          materials: form.getAll('materials').map(String),
          cityIds: form.getAll('cityIds').map(String),
        },
      });
      if (res.ok) {
        setSaved(true);
        await router.invalidate();
      } else {
        setError(res.error);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <p className="mb-4 text-sm text-muted">
        Update public profile details. Publishing and verification stay under admin control
        {operator.isPublished ? ' (currently published)' : ' (not published yet)'}.
      </p>
      {saved && (
        <p className="mb-4 border-2 border-brand-600 bg-brand-50 px-3 py-2 text-sm text-brand-800">
          Listing saved.
        </p>
      )}
      {error && (
        <p className="mb-4 border-2 border-red-600 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card grid gap-4 p-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="name">
              Company name *
            </label>
            <input className="input" id="name" name="name" required defaultValue={operator.name} />
          </div>
          <div>
            <label className="label" htmlFor="phone">
              Phone
            </label>
            <input className="input" id="phone" name="phone" defaultValue={operator.phone ?? ''} />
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
              defaultValue={operator.email ?? ''}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="website">
              Website
            </label>
            <input
              className="input"
              id="website"
              name="website"
              defaultValue={operator.website ?? ''}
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
              defaultValue={operator.description ?? ''}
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
              defaultValue={operator.hqCity ?? ''}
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
              defaultValue={operator.hqState ?? ''}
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
              defaultValue={operator.pricingMin ?? ''}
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
              defaultValue={operator.pricingMax ?? ''}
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
              defaultValue={operator.pricingNotes ?? ''}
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
              defaultValue={operator.includedTonnage ?? ''}
            />
          </div>
          <div>
            <label className="label" htmlFor="overageRate">
              Overage rate
            </label>
            <input
              className="input"
              id="overageRate"
              name="overageRate"
              type="number"
              step="1"
              defaultValue={operator.overageRate ?? ''}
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
              defaultValue={operator.drivewayNotes ?? ''}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="drivewaySuitable"
              defaultChecked={Boolean(operator.drivewaySuitable)}
            />
            Driveway suitable
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="sameDayCapable"
              defaultChecked={Boolean(operator.sameDayCapable)}
            />
            Same-day capable
          </label>
        </div>

        <div className="card p-6">
          <p className="label mb-2">Sizes</p>
          <div className="flex flex-wrap gap-3">
            {DUMPSTER_SIZES.map((s) => (
              <label key={s} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="sizes" value={s} defaultChecked={sizes.includes(s)} />
                {s} yd
              </label>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <p className="label mb-2">Materials</p>
          <div className="flex flex-wrap gap-3">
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
          <p className="label mb-2">Service cities</p>
          <div className="max-h-64 space-y-1 overflow-y-auto text-sm">
            {allCities.map((c) => (
              <label key={c.id} className="flex items-center gap-2">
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

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save listing'}
        </button>
      </form>
    </>
  );
}
