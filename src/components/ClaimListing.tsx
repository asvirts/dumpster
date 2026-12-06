import { useEffect, useState, type FormEvent } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { loginPath } from '../lib/auth-paths';
import { claimListing } from '../server/public';

interface SessionState {
  loaded: boolean;
  signedIn: boolean;
  hasOrg: boolean;
  orgName: string | null;
}

interface ClaimListingProps {
  operatorId: string;
  operatorName: string;
  claimStatus: string;
}

export function ClaimListing({ operatorId, operatorName, claimStatus }: ClaimListingProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const returnTo = `${pathname}#claim`;
  const [session, setSession] = useState<SessionState>({
    loaded: false,
    signedIn: false,
    hasOrg: false,
    orgName: null,
  });
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ autoApproved: boolean } | null>(null);

  const canClaim = claimStatus === 'unclaimed' || claimStatus === 'rejected';

  useEffect(() => {
    if (!canClaim) return;
    let cancelled = false;
    fetch('/api/session', { credentials: 'same-origin' })
      .then((r) => (r.ok ? (r.json() as Promise<{ signedIn?: boolean; hasOrg?: boolean; orgName?: string | null }>) : null))
      .then((data) => {
        if (cancelled || !data) return;
        setSession({
          loaded: true,
          signedIn: Boolean(data.signedIn),
          hasOrg: Boolean(data.hasOrg),
          orgName: data.orgName ?? null,
        });
      })
      .catch(() => {
        if (!cancelled) setSession((s) => ({ ...s, loaded: true }));
      });
    return () => {
      cancelled = true;
    };
  }, [canClaim]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await claimListing({
        data: { operatorId, message: message.trim() || undefined },
      });
      if (res.ok) {
        setResult({ autoApproved: res.autoApproved });
      } else {
        setError(res.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit claim.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div id="claim" className="card p-5">
      <p className="font-mono text-xs font-bold uppercase tracking-widest text-ink">
        Own this listing?
      </p>
      {claimStatus === 'approved' && (
        <p className="mt-2 text-sm text-muted">
          This listing is claimed. <Link to="/portal">Open operator portal</Link>
        </p>
      )}
      {claimStatus === 'pending' && (
        <p className="mt-2 text-sm text-amber-800">
          A claim for {operatorName} is pending admin review.
        </p>
      )}
      {canClaim && (
        <>
          <p className="mt-2 text-sm text-charcoal-700">
            Claim {operatorName} with your company account to unlock leads and update your profile.
          </p>

          {!session.signedIn ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={loginPath(returnTo)} className="btn-secondary text-xs">
                Sign in
              </a>
              <a href={loginPath(returnTo, { signUp: true })} className="btn-ghost text-xs">
                Create account
              </a>
            </div>
          ) : !session.hasOrg ? (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-muted">
                Create or select your company before claiming this listing.
              </p>
              <Link
                to="/portal/select-org"
                search={{ returnTo }}
                className="btn-secondary inline-flex text-xs"
              >
                Select or create company
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <p className="text-xs text-muted">
                Claiming as <strong>{session.orgName ?? 'your company'}</strong> ·{' '}
                <Link to="/portal/select-org" search={{ returnTo }}>
                  Switch
                </Link>
              </p>
              {error && (
                <p className="border-2 border-red-600 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {error}
                </p>
              )}
              {result ? (
                result.autoApproved ? (
                  <p className="border-2 border-green-600 bg-green-50 px-3 py-2 text-sm text-green-800">
                    Claim approved! Your verified email matched this listing.{' '}
                    <Link to="/portal">Open operator portal →</Link>
                  </p>
                ) : (
                  <p className="border-2 border-brand-600 bg-brand-50 px-3 py-2 text-sm text-brand-800">
                    Claim submitted — we’ll email you when it’s reviewed. Tip: claims approve
                    instantly when you sign in with the listing’s email or an email on its website
                    domain.
                  </p>
                )
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <label className="label" htmlFor="claim-message">
                      Message (optional)
                    </label>
                    <textarea
                      className="input"
                      id="claim-message"
                      name="message"
                      rows={2}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-secondary text-xs"
                  >
                    {submitting ? 'Submitting…' : 'Submit claim'}
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
