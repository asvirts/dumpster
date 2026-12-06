import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  BUDGET_RANGES,
  DUMPSTER_SIZES,
  HOW_FOUND_OPTIONS,
  MATERIALS,
  MAX_MATCH_OFFERS,
  PREFERRED_CONTACTS,
} from '../lib/constants';
import { submitQuote } from '../server/public';

type GtagFn = (...args: unknown[]) => void;

function track(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: GtagFn }).gtag;
  if (typeof gtag === 'function') gtag('event', name, params);
}

interface QuoteFormProps {
  mode?: 'direct' | 'match';
  operatorId?: string;
  operatorName?: string;
  sourceCityId?: string;
  defaultSize?: string;
  defaultMaterial?: string;
  defaultZip?: string;
  turnstileSiteKey?: string;
}

export function QuoteForm({
  mode = 'direct',
  operatorId = '',
  operatorName = '',
  sourceCityId = '',
  defaultSize = '',
  defaultMaterial = '',
  defaultZip = '',
  turnstileSiteKey = '',
}: QuoteFormProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const startedRef = useRef(false);
  const zipRef = useRef<HTMLInputElement | null>(null);

  const isMatch = mode === 'match';
  const heading = isMatch ? 'Get free quotes' : 'Request a quote';
  const sub = isMatch
    ? `Tell us about the job. We’ll review it and connect you with up to ${MAX_MATCH_OFFERS} local operators.`
    : `Tell us about your project. We’ll route your request to ${operatorName || 'a local operator'}.`;
  const submitLabel = isMatch ? 'Get free quotes' : 'Get a free quote';
  const formId = isMatch ? 'match-quote-form' : 'direct-quote-form';

  useEffect(() => {
    track('lead_form_view', { lead_mode: mode });
  }, [mode]);

  useEffect(() => {
    if (!turnstileSiteKey || success) return;
    if (document.querySelector('script[data-cf-turnstile]')) return;
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.async = true;
    script.defer = true;
    script.dataset.cfTurnstile = '1';
    document.head.appendChild(script);
  }, [turnstileSiteKey, success]);

  function handleFirstInput() {
    if (startedRef.current) return;
    startedRef.current = true;
    track('lead_form_start', { lead_mode: mode });
  }

  function handleNext() {
    if (zipRef.current && !zipRef.current.checkValidity()) {
      zipRef.current.reportValidity();
      return;
    }
    setStep(2);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    track('lead_form_submit', { lead_mode: mode });

    const fd = new FormData(e.currentTarget);
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const sourcePath =
      typeof window !== 'undefined' ? window.location.pathname + window.location.search : '';
    const referrer = typeof document !== 'undefined' ? document.referrer : '';

    const str = (key: string) => {
      const v = fd.get(key)?.toString();
      return v && v.trim() !== '' ? v : undefined;
    };

    try {
      const res = await submitQuote({
        data: {
          mode,
          operatorId: operatorId || undefined,
          sourceCityId: sourceCityId || undefined,
          seekerName: fd.get('seekerName')?.toString() ?? '',
          seekerEmail: fd.get('seekerEmail')?.toString() ?? '',
          seekerPhone: fd.get('seekerPhone')?.toString() ?? '',
          projectSize: str('projectSize'),
          material: str('material'),
          addressOrZip: fd.get('addressOrZip')?.toString() ?? '',
          timeline: str('timeline'),
          notes: str('notes'),
          preferredContact: (str('preferredContact') as 'phone' | 'email' | 'either') ?? 'phone',
          budgetRange: str('budgetRange'),
          howFound: str('howFound'),
          sourcePath: sourcePath || undefined,
          utmSource: params?.get('utm_source') || undefined,
          utmMedium: params?.get('utm_medium') || undefined,
          utmCampaign: params?.get('utm_campaign') || undefined,
          utmContent: params?.get('utm_content') || undefined,
          utmTerm: params?.get('utm_term') || undefined,
          referrer: referrer || undefined,
          companyWebsite: fd.get('companyWebsite')?.toString() ?? '',
          'cf-turnstile-response': str('cf-turnstile-response'),
        },
      });

      if (res.ok) {
        setSuccess(true);
        track('lead_form_success', { lead_mode: mode });
      } else {
        setError(res.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div
        className="card border-green-600 bg-green-50 p-6"
        role="status"
        data-lead-success=""
        data-lead-mode={mode}
      >
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-green-700">
          Request received
        </p>
        <h3 className="mt-2 font-display text-xl uppercase tracking-tight text-ink">
          You’re on the list
        </h3>
        <p className="mt-2 text-sm text-charcoal-700">
          Thanks — we got your quote request
          {operatorName && !isMatch ? (
            <>
              {' '}
              for <strong>{operatorName}</strong>
            </>
          ) : (
            ' from local operators'
          )}
          . Watch for a confirmation email. Our team reviews requests and a verified operator will
          follow up by phone or email — usually the same day.
        </p>
      </div>
    );
  }

  return (
    <form
      id={formId}
      onSubmit={handleSubmit}
      onInput={handleFirstInput}
      className="card relative space-y-4 p-6"
      data-lead-form=""
      data-lead-mode={mode}
    >
      <div>
        <p className="eyebrow text-brand-600">{isMatch ? 'Local matches' : 'Get matched'}</p>
        <h3 className="mt-1 font-display text-xl uppercase tracking-tight text-ink">{heading}</h3>
        <p className="mt-1 text-sm text-muted">{sub}</p>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-muted">
          {step === 1 ? 'Step 1 of 2 — Project' : 'Step 2 of 2 — Contact'}
        </p>
      </div>

      {error && (
        <p
          className="border-2 border-red-600 bg-red-50 px-3 py-2 text-sm font-medium text-red-800"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor={`${formId}-companyWebsite`}>Company website</label>
        <input
          id={`${formId}-companyWebsite`}
          name="companyWebsite"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className={step === 1 ? 'grid gap-4 sm:grid-cols-2' : 'hidden'}>
        <div>
          <label className="label" htmlFor={`${formId}-projectSize`}>
            Dumpster size
          </label>
          <select
            className="input"
            id={`${formId}-projectSize`}
            name="projectSize"
            defaultValue={defaultSize}
          >
            <option value="">Not sure</option>
            {DUMPSTER_SIZES.map((s) => (
              <option key={s} value={String(s)}>
                {s} yard
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={`${formId}-material`}>
            Material
          </label>
          <select
            className="input"
            id={`${formId}-material`}
            name="material"
            defaultValue={defaultMaterial}
          >
            <option value="">Select…</option>
            {MATERIALS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={`${formId}-addressOrZip`}>
            ZIP or address *
          </label>
          <input
            ref={zipRef}
            className="input"
            id={`${formId}-addressOrZip`}
            name="addressOrZip"
            defaultValue={defaultZip}
            required
            autoComplete="postal-code"
            placeholder="ZIP or street address"
          />
        </div>
        <div>
          <label className="label" htmlFor={`${formId}-timeline`}>
            Timeline
          </label>
          <input
            className="input"
            id={`${formId}-timeline`}
            name="timeline"
            placeholder="e.g. this weekend, ASAP"
          />
        </div>
      </div>

      <div className={step === 2 ? 'grid gap-4 sm:grid-cols-2' : 'hidden'}>
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`${formId}-seekerName`}>
            Your name *
          </label>
          <input
            className="input"
            id={`${formId}-seekerName`}
            name="seekerName"
            required={step === 2}
            autoComplete="name"
          />
        </div>
        <div>
          <label className="label" htmlFor={`${formId}-seekerEmail`}>
            Email *
          </label>
          <input
            className="input"
            id={`${formId}-seekerEmail`}
            name="seekerEmail"
            type="email"
            required={step === 2}
            autoComplete="email"
          />
        </div>
        <div>
          <label className="label" htmlFor={`${formId}-seekerPhone`}>
            Phone *
          </label>
          <input
            className="input"
            id={`${formId}-seekerPhone`}
            name="seekerPhone"
            type="tel"
            required={step === 2}
            autoComplete="tel"
          />
        </div>
        <div>
          <label className="label" htmlFor={`${formId}-preferredContact`}>
            Preferred contact
          </label>
          <select
            className="input"
            id={`${formId}-preferredContact`}
            name="preferredContact"
            defaultValue="phone"
          >
            {PREFERRED_CONTACTS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={`${formId}-budgetRange`}>
            Budget (optional)
          </label>
          <select className="input" id={`${formId}-budgetRange`} name="budgetRange">
            <option value="">Select…</option>
            {BUDGET_RANGES.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`${formId}-howFound`}>
            How did you find us?
          </label>
          <select className="input" id={`${formId}-howFound`} name="howFound">
            <option value="">Select…</option>
            {HOW_FOUND_OPTIONS.map((h) => (
              <option key={h.id} value={h.id}>
                {h.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor={`${formId}-notes`}>
            Project notes
          </label>
          <textarea className="input min-h-[88px]" id={`${formId}-notes`} name="notes" rows={3} />
        </div>
        {turnstileSiteKey && (
          <div className="sm:col-span-2">
            <div className="cf-turnstile" data-sitekey={turnstileSiteKey} data-action="quote" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {step === 2 && (
          <button type="button" className="btn-ghost" onClick={() => setStep(1)}>
            Back
          </button>
        )}
        {step === 1 ? (
          <button type="button" className="btn-primary w-full sm:w-auto" onClick={handleNext}>
            Continue
          </button>
        ) : (
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full sm:w-auto"
          >
            {submitting ? 'Sending…' : submitLabel}
          </button>
        )}
      </div>
      <p className="text-xs text-muted">
        By submitting, you agree we may share these details with verified local operators for
        quoting. We’ll email a confirmation next.
      </p>
    </form>
  );
}
