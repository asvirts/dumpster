import { createFileRoute } from '@tanstack/react-router';
import { getAdminMonetization } from '../../server/admin';

export const Route = createFileRoute('/admin/monetization')({
  loader: async () => getAdminMonetization(),
  component: AdminMonetizationPage,
});

function AdminMonetizationPage() {
  const { envStatus, summary, byPartner, byPlacement, topCities, recent } = Route.useLoaderData();

  return (
    <div className="space-y-8">
      {envStatus.usingFallbackDefaults && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          <strong>Fallback mode active:</strong> None of the <code>AFFILIATE_*_URL</code> or{' '}
          <code>PAY_PER_CALL_PHONE</code> environment variables are configured yet, so public quote
          boxes show non-commissioned fallback links (Thumbtack, Angi, LoadUp) so buttons still
          work. As soon as any single partner env var is configured, unconfigured partners are
          automatically hidden to prevent unmonetized click leakage.
        </div>
      )}

      <section>
        <h2 className="text-base font-bold text-ink">Outbound partner clicks &amp; call taps</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="card p-4">
            <p className="text-xs text-muted">Clicks (24h)</p>
            <p className="mt-1 text-2xl font-bold text-sky-700">{summary.clicks24h}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-muted">Clicks (7d)</p>
            <p className="mt-1 text-2xl font-bold text-sky-700">{summary.clicks7d}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-muted">Clicks (30d)</p>
            <p className="mt-1 text-2xl font-bold text-sky-700">{summary.clicks30d}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-muted">Call taps (24h)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{summary.calls24h}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-muted">Call taps (7d)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{summary.calls7d}</p>
          </div>
          <div className="card p-4">
            <p className="text-xs text-muted">Call taps (30d)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{summary.calls30d}</p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-base font-bold text-ink">Partner env configuration</h2>
        <p className="mt-1 text-xs text-muted">
          Set these in Cloudflare Workers settings or <code>.dev.vars</code>. See{' '}
          <code>docs/monetization.md</code> for template placeholders (<code>{'{city}'}</code>,{' '}
          <code>{'{state}'}</code>, <code>{'{size}'}</code>, <code>{'{subid}'}</code>).
        </p>
        <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-border bg-surface text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">Channel / Category</th>
                <th className="px-4 py-3">Network</th>
                <th className="px-4 py-3">Env var</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <td className="px-4 py-3 font-semibold text-ink">
                  Pay-Per-Call {envStatus.callDisplayPhone ? `(${envStatus.callDisplayPhone})` : ''}
                </td>
                <td className="px-4 py-3">Phone quote line</td>
                <td className="px-4 py-3">{envStatus.callPartner ?? 'Service Direct / eLocal / Angi'}</td>
                <td className="px-4 py-3 font-mono text-xs">PAY_PER_CALL_PHONE</td>
                <td className="px-4 py-3">
                  <span
                    className={[
                      'badge',
                      envStatus.callConfigured
                        ? 'badge-verified'
                        : 'bg-charcoal-100 text-charcoal-600',
                    ].join(' ')}
                  >
                    {envStatus.callConfigured ? 'Configured' : 'Inactive'}
                  </span>
                </td>
              </tr>
              {envStatus.partners.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-ink">{p.name}</td>
                  <td className="px-4 py-3 capitalize">{p.category}</td>
                  <td className="px-4 py-3">{p.network}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.envKey}</td>
                  <td className="px-4 py-3">
                    <span
                      className={[
                        'badge',
                        p.configured
                          ? 'badge-verified'
                          : envStatus.usingFallbackDefaults &&
                              (p.id === 'thumbtack' || p.id === 'angi' || p.id === 'loadup')
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-charcoal-100 text-charcoal-600',
                      ].join(' ')}
                    >
                      {p.configured
                        ? 'Configured'
                        : envStatus.usingFallbackDefaults &&
                            (p.id === 'thumbtack' || p.id === 'angi' || p.id === 'loadup')
                          ? 'Fallback'
                          : 'Hidden'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-border bg-white p-4">
          <h3 className="text-sm font-bold text-ink">By partner (recent 500)</h3>
          {byPartner.length === 0 ? (
            <p className="mt-3 text-xs text-muted">No partner events yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {byPartner.map((row) => (
                <li key={row.partner} className="flex items-center justify-between py-2">
                  <span className="font-medium text-ink">{row.partner}</span>
                  <span className="font-mono text-xs text-muted">
                    {row.clicks} clicks · {row.calls} calls
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-white p-4">
          <h3 className="text-sm font-bold text-ink">By placement (recent 500)</h3>
          {byPlacement.length === 0 ? (
            <p className="mt-3 text-xs text-muted">No placement events yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {byPlacement.map((row) => (
                <li key={row.src} className="flex items-center justify-between py-2">
                  <span className="font-mono text-xs text-ink">{row.src}</span>
                  <span className="font-mono text-xs text-muted">
                    {row.clicks} clicks · {row.calls} calls
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-white p-4">
          <h3 className="text-sm font-bold text-ink">Top cities (recent 500)</h3>
          {topCities.length === 0 ? (
            <p className="mt-3 text-xs text-muted">No city-tagged events yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-border text-sm">
              {topCities.map((row) => (
                <li key={row.label} className="flex items-center justify-between py-2">
                  <span className="font-medium text-ink">{row.label}</span>
                  <span className="font-mono text-xs text-muted">
                    {row.clicks} clicks · {row.calls} calls
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section>
        <h2 className="text-base font-bold text-ink">Recent outbound events</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-border bg-surface uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Time (UTC)</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">Placement</th>
                <th className="px-4 py-3">Location / Size</th>
                <th className="px-4 py-3">Source page</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recent.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-mono text-muted">{r.createdAt}</td>
                  <td className="px-4 py-2.5 font-mono">{r.type}</td>
                  <td className="px-4 py-2.5 font-semibold text-ink">{r.partner}</td>
                  <td className="px-4 py-2.5 font-mono">{r.src}</td>
                  <td className="px-4 py-2.5">
                    {[r.city, r.state].filter(Boolean).join(', ') || r.slug || '—'}
                    {r.size ? ` · ${r.size} yd` : ''}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-muted">{r.path ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {recent.length === 0 && (
            <p className="p-6 text-center text-sm text-muted">
              No outbound affiliate clicks or call taps logged yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
