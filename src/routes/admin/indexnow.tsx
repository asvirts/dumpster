import { useState, type FormEvent } from 'react';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { adminSubmitIndexNow, getAdminIndexNow } from '../../server/admin';

export const Route = createFileRoute('/admin/indexnow')({
  loader: async () => getAdminIndexNow(),
  component: AdminIndexNowPage,
});

type SubmissionFeedback = {
  ok: boolean;
  submittedCount: number;
  totalNormalized: number;
  skippedReason: string | null;
  batches: Array<{
    status: number;
    ok: boolean;
    label: string;
    detail: string;
    urlCount: number;
    responseText?: string;
  }>;
};

function AdminIndexNowPage() {
  const { status, sitemapCount, logs } = Route.useLoaderData();
  const router = useRouter();
  const [rawUrls, setRawUrls] = useState('');
  const [submittingMode, setSubmittingMode] = useState<'sitemap' | 'urls' | null>(null);
  const [feedback, setFeedback] = useState<SubmissionFeedback | null>(null);

  async function handleSubmitSitemap() {
    setSubmittingMode('sitemap');
    setFeedback(null);
    try {
      const res = await adminSubmitIndexNow({ data: { mode: 'sitemap' } });
      setFeedback(res);
      await router.invalidate();
    } finally {
      setSubmittingMode(null);
    }
  }

  async function handleSubmitCustomUrls(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rawUrls.trim()) return;
    setSubmittingMode('urls');
    setFeedback(null);
    try {
      const res = await adminSubmitIndexNow({
        data: { mode: 'urls', rawUrls },
      });
      setFeedback(res);
      if (res.ok && res.submittedCount > 0) setRawUrls('');
      await router.invalidate();
    } finally {
      setSubmittingMode(null);
    }
  }

  return (
    <div className="space-y-8">
      {status.isDevMode && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <strong>Local dev mode:</strong> Automatic and manual IndexNow submissions from the Worker
          are skipped in <code>vite dev</code> so local experiments never notify search engines. Use{' '}
          <code>bun run indexnow:submit --dry-run</code> or run in production.
        </div>
      )}

      {!status.configured && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          <strong>INDEXNOW_KEY is not configured.</strong> Set <code>INDEXNOW_KEY</code> in{' '}
          <code>wrangler.jsonc</code> (or Workers variables) and ensure{' '}
          <code>public/&lt;key&gt;.txt</code> is deployed.
        </div>
      )}

      <section>
        <h2 className="text-base font-bold text-ink">IndexNow configuration</h2>
        <p className="mt-1 text-xs text-muted">
          Pings <code>{status.endpoint}</code> (shared automatically with Bing, Yandex, Seznam,
          Naver, and Yep). Operator creates/verifications/updates/deletes and city edits notify
          affected pages automatically in production.
        </p>

        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-4">
            <p className="text-xs text-muted">Key status</p>
            <p className="mt-1">
              <span
                className={[
                  'badge',
                  status.configured ? 'badge-verified' : 'bg-charcoal-100 text-charcoal-600',
                ].join(' ')}
              >
                {status.configured ? 'Configured' : 'Missing'}
              </span>
            </p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-muted">Auto-ping on edits</p>
            <p className="mt-1">
              <span
                className={[
                  'badge',
                  status.autoPingEnabled
                    ? 'badge-verified'
                    : 'bg-amber-100 text-amber-900',
                ].join(' ')}
              >
                {status.autoPingEnabled ? 'Active' : status.isDevMode ? 'Paused (DEV)' : 'Inactive'}
              </span>
            </p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-muted">Canonical host</p>
            <p className="mt-1 font-mono text-sm font-semibold text-ink">{status.host ?? '—'}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-muted">Indexable sitemap URLs</p>
            <p className="mt-1 text-2xl font-bold text-ink">{sitemapCount}</p>
          </div>
        </div>

        {status.keyLocation && (
          <div className="mt-3 rounded-xl border border-border bg-white px-4 py-3 text-xs text-muted">
            <span className="font-semibold text-ink">Key verification file: </span>
            <a
              href={status.keyLocation}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono underline hover:text-brand-700"
            >
              {status.keyLocation}
            </a>
          </div>
        )}
      </section>

      {feedback && (
        <div
          role="status"
          className={[
            'rounded-xl border p-4 text-sm',
            feedback.ok
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-red-300 bg-red-50 text-red-950',
          ].join(' ')}
        >
          <p className="font-semibold">
            {feedback.ok
              ? `Submitted ${feedback.submittedCount} URL${feedback.submittedCount === 1 ? '' : 's'} to IndexNow.`
              : 'IndexNow submission did not complete.'}
          </p>
          {feedback.skippedReason && <p className="mt-1 text-xs">{feedback.skippedReason}</p>}
          {feedback.batches.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs">
              {feedback.batches.map((b, i) => (
                <li key={i} className="font-mono">
                  Batch {i + 1}: HTTP {b.status} — {b.label} ({b.urlCount} URLs)
                  {b.responseText ? ` · ${b.responseText}` : ''}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card space-y-3 p-5">
          <h2 className="text-base font-bold text-ink">Submit full sitemap</h2>
          <p className="text-sm text-muted">
            Push all {sitemapCount} canonical URLs currently in <code>/sitemap.xml</code> to
            IndexNow in a single batch. Best used after initial setup, bulk imports, or major
            content expansions.
          </p>
          <button
            type="button"
            onClick={handleSubmitSitemap}
            disabled={!status.configured || submittingMode !== null}
            className="btn-primary"
          >
            {submittingMode === 'sitemap'
              ? 'Submitting sitemap…'
              : `Submit all ${sitemapCount} sitemap URLs`}
          </button>
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="text-base font-bold text-ink">Submit specific URLs</h2>
          <p className="text-sm text-muted">
            Paste full <code>https://{status.host ?? 'findadumpster.net'}/…</code> URLs or relative
            paths (one per line). Non-indexable paths (<code>/admin</code>, <code>/go</code>,{' '}
            <code>/search</code>, <code>/compare</code>) and cross-host URLs are filtered out
            automatically.
          </p>
          <form onSubmit={handleSubmitCustomUrls} className="space-y-3">
            <textarea
              className="input font-mono text-xs"
              rows={4}
              placeholder={'/guides/dumpster-size-guide\n/dumpster-rental/tx/austin'}
              value={rawUrls}
              onChange={(e) => setRawUrls(e.target.value)}
            />
            <button
              type="submit"
              disabled={!status.configured || !rawUrls.trim() || submittingMode !== null}
              className="btn-secondary"
            >
              {submittingMode === 'urls' ? 'Submitting URLs…' : 'Submit URLs'}
            </button>
          </form>
        </section>
      </div>

      <section>
        <h2 className="text-base font-bold text-ink">Recent IndexNow submissions</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-b border-border bg-surface uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Time (UTC)</th>
                <th className="px-4 py-3">Trigger</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">URLs</th>
                <th className="px-4 py-3">Details / Sample</th>
                <th className="px-4 py-3">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-2.5 font-mono text-muted">{row.createdAt}</td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-ink">{row.trigger}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={[
                        'badge',
                        row.ok ? 'badge-verified' : 'bg-red-100 text-red-900',
                      ].join(' ')}
                    >
                      {row.ok ? 'OK' : 'Failed'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono">
                    {row.submittedCount}/{row.urlCount}
                  </td>
                  <td className="px-4 py-2.5">
                    <p className="text-ink">{row.detail ?? '—'}</p>
                    {row.sampleUrls.length > 0 && (
                      <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
                        {row.sampleUrls.join(', ')}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-muted">{row.actor ?? 'system'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {logs.length === 0 && (
            <p className="p-6 text-center text-sm text-muted">
              No IndexNow submissions logged yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
