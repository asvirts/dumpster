import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { DUMPSTER_SIZES, MATERIALS } from '../lib/constants';

interface FilterBarProps {
  q?: string;
  size?: string;
  material?: string;
  driveway?: string;
  sameDay?: string;
  verified?: string;
  brokers?: string;
  sort?: string;
}

export function FilterBar({
  q = '',
  size = '',
  material = '',
  driveway = '',
  sameDay = '',
  verified = '1',
  brokers = '0',
  sort = 'quality',
}: FilterBarProps) {
  const navigate = useNavigate();
  // Phones only: closed at first, so the results aren't pushed below a full screen of filters.
  const [open, setOpen] = useState(false);
  const activeCount = [size, material, driveway === '1', sameDay === '1'].filter(Boolean).length;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const nextSearch: Record<string, string | undefined> = {
      q: fd.get('q')?.toString().trim() || undefined,
      size: fd.get('size')?.toString() || undefined,
      material: fd.get('material')?.toString() || undefined,
      sort: (fd.get('sort')?.toString() as 'quality' | 'price' | 'distance') || undefined,
      driveway: fd.get('driveway') === '1' ? '1' : undefined,
      sameDay: fd.get('sameDay') === '1' ? '1' : undefined,
      verified: fd.get('verified') === '1' ? '1' : '0',
      brokers: fd.get('brokers') === '1' ? '1' : undefined,
    };
    setOpen(false);
    navigate({ to: '/search', search: nextSearch });
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="search-filters"
        onClick={() => setOpen(!open)}
        className="btn-secondary w-full lg:hidden"
      >
        {open ? 'Hide filters' : `Filters${activeCount ? ` (${activeCount})` : ''}`}
      </button>
      <form
        id="search-filters"
        key={`${q}-${size}-${material}-${driveway}-${sameDay}-${verified}-${brokers}-${sort}`}
        method="get"
        action="/search"
        onSubmit={handleSubmit}
        className={`card mt-4 space-y-5 p-5 lg:mt-0 lg:block ${open ? '' : 'hidden'}`}
      >
        <input type="hidden" name="q" value={q} />
        <p className="eyebrow border-b-2 border-charcoal-900 pb-3 text-ink">Filters</p>
        <div>
          <label className="label" htmlFor="filter-size">
            Dumpster size
          </label>
          <select id="filter-size" name="size" className="input" defaultValue={size}>
            <option value="">Any size</option>
            {DUMPSTER_SIZES.map((s) => (
              <option key={s} value={String(s)}>
                {s} yard
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="filter-material">
            Material
          </label>
          <select id="filter-material" name="material" className="input" defaultValue={material}>
            <option value="">Any material</option>
            {MATERIALS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="filter-sort">
            Sort by
          </label>
          <select id="filter-sort" name="sort" className="input" defaultValue={sort}>
            <option value="quality">Quality score</option>
            <option value="price">Price (low to high)</option>
            <option value="distance">Distance</option>
          </select>
        </div>
        <fieldset className="space-y-2.5 border-t-2 border-charcoal-100 pt-4">
          <legend className="label sr-only">Options</legend>
          <label className="flex items-center gap-2 text-sm font-medium text-charcoal-700">
            <input
              type="checkbox"
              name="driveway"
              value="1"
              defaultChecked={driveway === '1'}
              className="h-4 w-4"
            />
            Residential driveway-safe
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-charcoal-700">
            <input
              type="checkbox"
              name="sameDay"
              value="1"
              defaultChecked={sameDay === '1'}
              className="h-4 w-4"
            />
            Same-day capable
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-charcoal-700">
            <input
              type="checkbox"
              name="verified"
              value="1"
              defaultChecked={verified !== '0'}
              className="h-4 w-4"
            />
            Verified only
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-charcoal-700">
            <input
              type="checkbox"
              name="brokers"
              value="1"
              defaultChecked={brokers === '1'}
              className="h-4 w-4"
            />
            Include brokers
          </label>
        </fieldset>
        <button type="submit" className="btn-primary w-full">
          Apply filters
        </button>
      </form>
    </>
  );
}
