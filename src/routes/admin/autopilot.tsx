import { useState } from 'react';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import type { AutopilotRunStats } from '../../lib/autopilot';
import {
  adminRunAutopilot,
  adminSendDigest,
  getAdminAutopilot,
} from '../../server/admin';

export const Route = createFileRoute('/admin/autopilot')({
  loader: async () => getAdminAutopilot(),
  component: AdminAutopilotPage,
});

function AdminAutopilotPage() {
  const {
    exclusivePrice,
    sharedPrice,
    reminderAfterHours,
    expandAfterHours,
    expireAfterDays,
    digest,
  } = Route.useLoaderData();
  const router = useRouter();
  const [runStats, setRunStats] = useState<AutopilotRunStats | null>(null);
  const [digestSent, setDigestSent] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<'run' | 'digest' | null>(null);

  async function handleRun() {
    setBusy('run');
    setDigestSent(null);
    try {
      const res = await adminRunAutopilot();
      setRunStats(res.runStats);
      await router.invalidate();
    } finally {
      setBusy(null);
    }
  }

  async function handleDigest() {
    setBusy('digest');
    setRunStats(null);
    try {
      const res = await adminSendDigest();
      setDigestSent(res.sent);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <p className="mb-6 text-sm text-muted">
        Leads are routed, sold and followed up automatically. A cron runs every 15 minutes and the
        summary below is emailed daily at 14:00 UTC. Nothing here needs action — use these buttons
        only to run a cycle early.
      </p>

      <section className="card mb-6 p-5">
        <h2 className="font-bold text-ink">What runs on its own</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li>
            New quotes go straight to matching operators (direct quote → requested operator at{' '}
            {exclusivePrice} exclusive; match request → up to 3 operators at {sharedPrice} shared).
          </li>
          <li>Operators on auto-buy are charged and receive contact details instantly.</li>
          <li>Likely-junk quotes (bad phone, disposable email, link spam) are held, never sold.</li>
          <li>
            One reminder after {reminderAfterHours}h; after {expandAfterHours}h unbought leads go to
            more operators.
          </li>
          <li>Leads unsold after {expireAfterDays} days close automatically.</li>
          <li>
            Listing claims approve instantly when the claimant&apos;s verified email matches the
            listing.
          </li>
        </ul>
      </section>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy !== null}
          onClick={handleRun}
          className="btn-primary text-xs"
        >
          {busy === 'run' ? 'Running…' : 'Run autopilot now'}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={handleDigest}
          className="btn-secondary text-xs"
        >
          {busy === 'digest' ? 'Sending…' : 'Email me the digest now'}
        </button>
      </div>

      {runStats && (
        <p className="mb-6 border-2 border-brand-600 bg-brand-50 px-3 py-2 text-sm text-brand-800">
          Ran: {runStats.routed} routed · {runStats.expanded} widened · {runStats.reminded}{' '}
          reminders · {runStats.expired} expired · {runStats.held} held · {runStats.unmatched}{' '}
          unmatched · {runStats.errors} errors
        </p>
      )}
      {digestSent !== null && (
        <p className="mb-6 border-2 border-brand-600 bg-brand-50 px-3 py-2 text-sm text-brand-800">
          {digestSent
            ? 'Digest emailed.'
            : 'Digest not sent — check ADMIN_NOTIFY_EMAIL and RESEND_API_KEY.'}
        </p>
      )}

      <section className="card p-5">
        <h2 className="font-bold text-ink">Daily digest preview</h2>
        <p className="mt-1 font-mono text-xs text-muted">{digest.subject}</p>
        <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-lg bg-slate-900 p-4 font-mono text-xs text-slate-100">
          {digest.text}
        </pre>
      </section>
    </>
  );
}
