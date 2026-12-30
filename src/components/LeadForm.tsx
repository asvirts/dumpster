import { useEffect, useRef, useState, type FormEvent } from 'react';
import { trackEvent } from '../lib/analytics';
import { DUMPSTER_SIZES, MATERIALS } from '../lib/constants';
import { LEAD_CONSENT_TEXT, TIMELINES } from '../lib/leads/config';

function track(name: string, params: Record<string, unknown>) {
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtag === 'function') gtag('event', name, params);
  trackEvent(name, { ...params, source_path: window.location.pathname });
}

export interface LeadFormProps {
  city: { id: string; name: string; state: string };
  /** Set on an operator's page: that operator is offered the request first. */
  operator?: { slug: string; name: string };
  defaultZip?: string;
  defaultSize?: string;
  defaultMaterial?: string;
}

export function LeadForm({ city, operator, defaultZip, defaultSize, defaultMaterial }: LeadFormProps) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);
  const source = operator ? 'operator' : 'city';

  // The form needs JavaScript; keep the button off until it can work.
  useEffect(() => setReady(true), []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === 'sending') return;
    const form = new FormData(event.currentTarget);
    setError(null);
    setState('sending');
    track('lead_form_submit', { source });
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...Object.fromEntries(form),
          consent: form.get('consent') === 'on',
          cityId: city.id,
          operatorSlug: operator?.slug,
          sourcePath: window.location.pathname,
        }),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !body?.ok) {
        setError(body?.error ?? 'Something went wrong. Please try again.');
        track('lead_form_error', { source, status: res.status });
        setState('idle');
        return;
      }
      setState('sent');
      track('lead_form_success', { source });
    } catch {
      track('lead_form_error', { source, status: 'network' });
      setError('We couldn’t reach the server. Check your connection and try again.');
      setState('idle');
    }
  }

  return (
    <section
      id="get-quote"
      aria-labelledby="get-quote-heading"
      className="scroll-mt-24 border-2 border-charcoal-900 bg-white shadow-[4px_4px_0_0_#121417]"
    >
      <div className="hazard-bar" aria-hidden="true" />
      <div className="p-6">
        <h2
          id="get-quote-heading"
          className="font-display text-xl uppercase tracking-tight text-ink sm:text-2xl"
        >
          {operator ? `Ask ${operator.name} for a quote` : `Get a dumpster quote in ${city.name}`}
        </h2>
        {state === 'sent' ? (
          <p role="status" className="mt-3 text-charcoal-700">
            <strong>We got your request.</strong> We’ll email you a confirmation, then again when a
            local company takes it. In a hurry? Call any hauler listed on this page.
          </p>
        ) : (
          <>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              {operator
                ? `We’ll ask ${operator.name} first, along with other haulers near ${city.name}. The first to take it contacts you.`
                : 'Tell us about the job once. The first local hauler to take it contacts you, and nobody else gets your details.'}
            </p>
            <form
              onSubmit={onSubmit}
              onInput={() => {
                if (started.current) return;
                started.current = true;
                track('lead_form_start', { source });
              }}
              className="mt-5 grid gap-4 sm:grid-cols-2"
            >
              <label className="block">
                <span className="label">Name</span>
                <input className="input" name="name" required maxLength={80} autoComplete="name" />
              </label>
              <label className="block">
                <span className="label">Phone</span>
                <input className="input" name="phone" type="tel" required maxLength={40} autoComplete="tel" />
              </label>
              <label className="block">
                <span className="label">Email</span>
                <input className="input" name="email" type="email" required maxLength={254} autoComplete="email" />
              </label>
              <label className="block">
                <span className="label">ZIP code for delivery</span>
                <input
                  className="input"
                  name="zip"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{5}"
                  title="5-digit ZIP code"
                  autoComplete="postal-code"
                  defaultValue={defaultZip}
                />
              </label>
              <label className="block">
                <span className="label">Dumpster size</span>
                <select className="input" name="size" defaultValue={defaultSize ?? ''}>
                  <option value="">Not sure</option>
                  {DUMPSTER_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s} yard
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label">What’s going in it</span>
                <select className="input" name="material" defaultValue={defaultMaterial ?? ''}>
                  <option value="">Not sure</option>
                  {MATERIALS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="label">When you need it</span>
                <select className="input" name="timeline" defaultValue="asap">
                  {TIMELINES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="label">Notes (optional)</span>
                <textarea className="input" name="notes" rows={3} maxLength={1000} />
              </label>
              <div className="absolute -left-[9999px]" aria-hidden="true">
                <label>
                  Website
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <label className="flex items-start gap-2 text-xs leading-relaxed text-charcoal-700 sm:col-span-2">
                <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{LEAD_CONSENT_TEXT}</span>
              </label>
              {error && (
                <p
                  role="alert"
                  className="border-2 border-red-600 bg-red-50 px-3 py-2 text-sm text-red-800 sm:col-span-2"
                >
                  {error}
                </p>
              )}
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={!ready || state === 'sending'}
                  className="btn-primary w-full justify-center sm:w-auto"
                >
                  {state === 'sending' ? 'Sending…' : 'Send my request'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
