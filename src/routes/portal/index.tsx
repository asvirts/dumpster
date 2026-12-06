import { createFileRoute, Link } from '@tanstack/react-router';
import { getPortalOverview } from '../../server/portal';

export const Route = createFileRoute('/portal/')({
  loader: async () => getPortalOverview(),
  component: PortalOverviewPage,
});

function PortalOverviewPage() {
  const { operator, pendingName, offered, unlocked } = Route.useLoaderData();

  if (!operator && pendingName) {
    return (
      <div className="card border-amber-500 bg-amber-50 p-6">
        <h2 className="font-bold text-ink">Claim pending</h2>
        <p className="mt-2 text-sm text-charcoal-700">
          Your claim for <strong>{pendingName}</strong> is awaiting admin approval. You’ll get
          portal access once it’s approved.
        </p>
      </div>
    );
  }

  if (!operator) {
    return (
      <div className="card p-6">
        <h2 className="font-bold text-ink">No listing linked</h2>
        <p className="mt-2 text-sm text-muted">
          Find your company on the public directory and click <strong>Claim this listing</strong>.
          After we approve, leads and listing edits show up here.
        </p>
        <Link to="/search" className="btn-primary mt-4 inline-flex">
          Browse directory
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted">
        Managing <strong>{operator.name}</strong>
        {operator.isPublished ? ' · published' : ' · not published yet'} · complimentary leads left:{' '}
        {operator.complimentaryLeadsRemaining}
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-sm text-muted">Offered leads</p>
          <p className="mt-1 text-3xl font-bold text-sky-700">{offered}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-muted">Unlocked leads</p>
          <p className="mt-1 text-3xl font-bold text-brand-700">{unlocked}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-muted">Free teaser left</p>
          <p className="mt-1 text-3xl font-bold text-ink">{operator.complimentaryLeadsRemaining}</p>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/portal/leads" className="btn-primary">
          View leads
        </Link>
        <Link to="/portal/listing" className="btn-secondary">
          Edit listing
        </Link>
        <Link to="/operator/$slug" params={{ slug: operator.slug }} className="btn-ghost">
          Public profile
        </Link>
      </div>
    </>
  );
}
