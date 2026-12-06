import { useState, type FormEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';

interface SearchFormProps {
  initialQ?: string;
  compact?: boolean;
}

export function SearchForm({ initialQ = '', compact = false }: SearchFormProps) {
  const [q, setQ] = useState(initialQ);
  const navigate = useNavigate();

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = q.trim();
    navigate({
      to: '/search',
      search: trimmed ? { q: trimmed } : {},
    });
  }

  return (
    <form action="/search" method="get" onSubmit={handleSubmit} className="w-full">
      <div className={['flex flex-col gap-2 sm:flex-row', compact ? 'sm:max-w-xl' : ''].join(' ')}>
        <label className="sr-only" htmlFor="search-q">
          City, state, or ZIP
        </label>
        <input
          id="search-q"
          name="q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="City, state, or ZIP (e.g. Houston, TX)"
          className="input flex-1"
          autoComplete="address-level2"
        />
        <button type="submit" className="btn-primary shrink-0 px-6">
          Find dumpsters
        </button>
      </div>
    </form>
  );
}
