import { useEffect, useId, useRef, useState } from 'react';
import { BRAND } from '../lib/constants';

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Generates a clean, self-contained HTML badge snippet linking to an operator's
 * canonical Find A Dumpster profile with natural branded anchor text.
 */
export function buildFindADumpsterBadgeHtml(operatorUrl: string, operatorName: string): string {
  const safeUrl = escapeHtmlAttr(operatorUrl);
  const safeName = escapeHtmlAttr(operatorName);

  return `<a href="${safeUrl}" target="_blank" rel="noopener nofollow" title="${safeName} — ${BRAND.name}" style="display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border:2px solid #121417;background:#121417;color:#ffffff;font-family:system-ui,-apple-system,sans-serif;font-size:13px;font-weight:700;text-decoration:none;border-radius:4px;"><span style="display:inline-block;width:10px;height:10px;border-radius:9999px;background:#ffc800;" aria-hidden="true"></span><span>Listed on ${BRAND.name}</span></a>`;
}

function legacyCopy(text: string): boolean {
  if (typeof document === 'undefined') return false;
  const previousFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.appendChild(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export interface VerifiedBadgeEmbedProps {
  operatorName: string;
  operatorUrl: string;
}

export function VerifiedBadgeEmbed({ operatorName, operatorUrl }: VerifiedBadgeEmbedProps) {
  const codeLabelId = useId();
  const statusRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMessageRef = useRef('');
  const [feedback, setFeedback] = useState<'copied' | 'failed' | null>(null);

  const badgeHtml = buildFindADumpsterBadgeHtml(operatorUrl, operatorName);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const report = (ok: boolean) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const tip = statusRef.current;
    let message = ok ? 'Copied' : 'Copy failed';
    if (message === lastMessageRef.current) {
      message += '\u00A0';
    }
    lastMessageRef.current = message;

    setFeedback(ok ? 'copied' : 'failed');
    if (tip) {
      tip.textContent = '';
      requestAnimationFrame(() => {
        if (statusRef.current) {
          statusRef.current.textContent = message;
        }
      });
    }

    timerRef.current = setTimeout(() => {
      setFeedback(null);
      if (statusRef.current) {
        statusRef.current.textContent = '';
      }
      timerRef.current = null;
    }, 2000);
  };

  const handleCopy = async () => {
    if (typeof window === 'undefined') return;
    try {
      try {
        await navigator.clipboard.writeText(badgeHtml);
      } catch {
        if (!legacyCopy(badgeHtml)) {
          throw new Error('Copy failed');
        }
      }
      report(true);
    } catch {
      report(false);
    }
  };

  return (
    <section data-nosnippet="" aria-label={`Directory listing badge for ${operatorName}`}>
      <details className="group card overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-5 text-sm font-bold text-ink hover:bg-surface [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-widest text-brand-600">
              For {operatorName}
            </span>
            <span className="mt-0.5 block text-base font-bold text-ink">
              Add a &ldquo;Listed on {BRAND.name}&rdquo; badge to your website
            </span>
          </span>
          <svg
            className="h-5 w-5 shrink-0 text-charcoal-600 transition-transform duration-150 group-open:rotate-180 motion-reduce:transition-none"
            viewBox="0 0 20 20"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </summary>

        <div className="space-y-4 border-t-2 border-charcoal-100 bg-surface p-5">
          <p className="text-sm leading-relaxed text-charcoal-700">
            Are you with <strong>{operatorName}</strong>? Display this lightweight badge on your
            website footer or About page so customers can view your independent directory profile.
          </p>

          {/* Inline SVG badge preview */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-2 border-charcoal-200 bg-white p-4">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-muted">
                Badge preview
              </p>
              <div className="mt-2 inline-flex items-center">
                <svg
                  width="242"
                  height="46"
                  viewBox="0 0 242 46"
                  role="img"
                  aria-label={`Listed on ${BRAND.name} badge`}
                  className="h-auto max-w-full"
                >
                  <rect
                    x="1"
                    y="1"
                    width="240"
                    height="44"
                    rx="4"
                    fill="#121417"
                    stroke="#121417"
                    strokeWidth="2"
                  />
                  <rect x="1" y="1" width="6" height="44" fill="#ffc800" />
                  <circle cx="25" cy="23" r="9" fill="#ffc800" />
                  <path
                    d="M21 23.2l2.6 2.6 5.4-5.6"
                    fill="none"
                    stroke="#121417"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text
                    x="42"
                    y="18"
                    fill="#ffc800"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fontSize="9"
                    fontWeight="700"
                    letterSpacing="1.1"
                  >
                    DIRECTORY LISTING
                  </text>
                  <text
                    x="42"
                    y="33"
                    fill="#ffffff"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fontSize="13"
                    fontWeight="700"
                  >
                    Listed on {BRAND.name}
                  </text>
                </svg>
              </div>
            </div>

            <div className="inline-flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                data-copied={feedback === 'copied' ? '' : undefined}
                data-failed={feedback === 'failed' ? '' : undefined}
                className="btn-primary min-h-9 min-w-9 text-xs"
              >
                {feedback === 'copied' ? (
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M7 3.5A1.5 1.5 0 018.5 2h6A1.5 1.5 0 0116 3.5v9a1.5 1.5 0 01-1.5 1.5h-6A1.5 1.5 0 017 12.5v-9z" />
                    <path d="M5.5 6A1.5 1.5 0 004 7.5v8A1.5 1.5 0 005.5 17h6a1.5 1.5 0 001.5-1.5V15h-4.5A2.5 2.5 0 016 12.5V6h-.5z" />
                  </svg>
                )}
                <span>Copy badge HTML</span>
              </button>
              <span
                ref={statusRef}
                role="status"
                className={`font-mono text-xs font-semibold transition-opacity duration-150 ${
                  feedback === 'failed'
                    ? 'text-red-700 opacity-100'
                    : feedback === 'copied'
                      ? 'text-emerald-700 opacity-100'
                      : 'opacity-0'
                }`}
              />
            </div>
          </div>

          <div>
            <p
              id={codeLabelId}
              className="font-mono text-[11px] font-semibold uppercase tracking-widest text-muted"
            >
              HTML embed code
            </p>
            <pre
              role="region"
              aria-labelledby={codeLabelId}
              tabIndex={0}
              className="mt-1.5 overflow-x-auto border-2 border-charcoal-900 bg-charcoal-900 p-3.5 text-xs leading-relaxed text-charcoal-100"
            >
              <code className="font-mono">{badgeHtml}</code>
            </pre>
          </div>
        </div>
      </details>
    </section>
  );
}
