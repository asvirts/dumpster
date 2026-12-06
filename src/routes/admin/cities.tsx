import { useState, type FormEvent } from 'react';
import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { adminUpdateCity, getAdminAllCities } from '../../server/admin';

export const Route = createFileRoute('/admin/cities')({
  loader: async () => getAdminAllCities(),
  component: AdminCitiesPage,
});

function AdminCitiesPage() {
  const { cities } = Route.useLoaderData();
  const router = useRouter();
  const [savedId, setSavedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  async function handleSave(e: FormEvent<HTMLFormElement>, cityId: string) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setSavingId(cityId);
    setSavedId(null);
    try {
      await adminUpdateCity({
        data: {
          id: cityId,
          localPermitSummary: form.get('localPermitSummary')?.toString() || undefined,
          typicalPricingNotes: form.get('typicalPricingNotes')?.toString() || undefined,
          specialRules: form.get('specialRules')?.toString() || undefined,
          isPriority: form.get('isPriority') === 'on',
        },
      });
      setSavedId(cityId);
      await router.invalidate();
    } finally {
      setSavingId(null);
    }
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted">
        Edit local intelligence blocks shown on city landing pages. Unique content beats thin
        templates.
      </p>
      {savedId && (
        <p className="mb-4 text-sm text-brand-700" role="status">
          Saved city content.
        </p>
      )}
      <div className="space-y-6">
        {cities.map((c) => (
          <form key={c.id} onSubmit={(e) => handleSave(e, c.id)} className="card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-ink">
                {c.name}, {c.state}
              </h2>
              <Link
                to="/dumpster-rental/$state/$city"
                params={{ state: c.stateSlug, city: c.slug }}
                className="text-xs font-medium"
                target="_blank"
              >
                View page →
              </Link>
            </div>
            <div>
              <label className="label">Permit summary</label>
              <textarea
                className="input"
                name="localPermitSummary"
                rows={3}
                defaultValue={c.localPermitSummary ?? ''}
              />
            </div>
            <div>
              <label className="label">Pricing notes</label>
              <textarea
                className="input"
                name="typicalPricingNotes"
                rows={3}
                defaultValue={c.typicalPricingNotes ?? ''}
              />
            </div>
            <div>
              <label className="label">Special rules / tips</label>
              <textarea
                className="input"
                name="specialRules"
                rows={2}
                defaultValue={c.specialRules ?? ''}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="isPriority" defaultChecked={c.isPriority} />
              Priority city (shown on homepage)
            </label>
            <button type="submit" disabled={savingId === c.id} className="btn-primary">
              {savingId === c.id ? 'Saving…' : `Save ${c.name}`}
            </button>
          </form>
        ))}
      </div>
    </>
  );
}
