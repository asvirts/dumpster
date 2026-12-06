import { useState, type FormEvent } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { claimListing } from '../server/public';
import {
  SafeClerkShow,
  SafeOrganizationSwitcher,
  SafeSignInButton,
  SafeSignUpButton,
  useClerkEnabled,
} from './ClerkWidgets';

interface ClaimListingProps {
  operatorId: string;
  operatorName: string;
  claimStatus: string;
}

export function ClaimListing({ operatorId, operatorName, claimStatus }: ClaimListingProps) {
  const clerkEnabled = useClerkEnabled();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const canClaim = claimStatus === 'unclaimed' || claimStatus === 'rejected';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await claimListing({
        data: { operatorId, message: message.trim() || undefined },
      });
      if (res.ok) {
        setSubmitted(true);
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
    <div className="card p-5">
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
            Claim {operatorName} with your company account to unlock leads and update your profile
            after we approve.
          </p>
          {!clerkEnabled ? (
            <p className="mt-3 text-xs text-muted">
              Sign in via the operator portal once Clerk authentication is configured.
            </p>
          ) : (
            <>
              <SafeClerkShow when="signed-out">
                <div className="mt-4 flex flex-wrap gap-2">
                  <SafeSignInButton />
                  <SafeSignUpButton />
                </div>
              </SafeClerkShow>
              <SafeClerkShow when="signed-in">
                <div className="mt-4 space-y-3">
                  <p className="text-xs text-muted">
                    Select or create your company organization, then submit.
                  </p>
                  <SafeOrganizationSwitcher afterUrl={pathname} />
                  {error && (
                    <p className="border-2 border-red-600 bg-red-50 px-3 py-2 text-sm text-red-800">
                      {error}
                    </p>
                  )}
                  {submitted ? (
                    <p className="border-2 border-brand-600 bg-brand-50 px-3 py-2 text-sm text-brand-800">
                      Claim submitted — we’ll email you when it’s reviewed.
                    </p>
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
              </SafeClerkShow>
            </>
          )}
        </>
      )}
    </div>
  );
}
