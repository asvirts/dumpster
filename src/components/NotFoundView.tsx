import { Link } from '@tanstack/react-router';

export function NotFoundView() {
  return (
    <div className="container-page py-24 text-center">
      <p className="font-display text-7xl text-brand-500 sm:text-8xl">404</p>
      <div className="hazard-bar mx-auto mt-6 max-w-xs" aria-hidden="true" />
      <h1 className="mt-6 font-display text-2xl uppercase tracking-tight text-ink sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-3 text-muted">
        That page doesn&apos;t exist or the operator isn&apos;t published.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">
          Go home
        </Link>
        <Link to="/search" rel="nofollow" className="btn-secondary">
          Search operators
        </Link>
      </div>
    </div>
  );
}
