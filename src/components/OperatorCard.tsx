import { Link } from '@tanstack/react-router';
import { MATERIALS } from '../lib/constants';
import { formatCurrency } from '../lib/geo';
import { getOperatorContact } from '../lib/operator-contact';
import type { OperatorResult } from '../lib/search';
import { VerifiedBadge } from './VerifiedBadge';

interface OperatorCardProps {
  operator: OperatorResult;
  selected?: boolean;
  compareChecked?: boolean;
  compareDisabled?: boolean;
  onCompareToggle?: (id: string) => void;
  /** Use 'h3' when nested under a section <h2> (e.g. city pages). Defaults to 'h2'. */
  headingLevel?: 'h2' | 'h3';
}

function CardPhoneIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M2 3.5A1.5 1.5 0 013.5 2h1.148a1.5 1.5 0 011.465 1.175l.716 3.223a1.5 1.5 0 01-1.052 1.767l-.933.267c-.41.117-.643.555-.48.95a11.542 11.542 0 006.254 6.254c.395.163.833-.07.95-.48l.267-.933a1.5 1.5 0 011.767-1.052l3.223.716A1.5 1.5 0 0118 15.352V16.5a1.5 1.5 0 01-1.5 1.5H15c-1.149 0-2.263-.15-3.326-.43A13.022 13.022 0 012.43 8.326 13.019 13.019 0 012 5V3.5z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export function OperatorCard({
  operator: op,
  selected = false,
  compareChecked = false,
  compareDisabled = false,
  onCompareToggle,
  headingLevel = 'h2',
}: OperatorCardProps) {
  const Heading = headingLevel;
  const materialLabels = op.materials
    .map((id) => MATERIALS.find((m) => m.id === id)?.label ?? id)
    .slice(0, 3);

  const hasPrice = op.pricingMin != null && op.pricingMax != null;
  const priceLabel = hasPrice
    ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
    : 'Call for quote';

  const contact = getOperatorContact(op);

  return (
    <article
      className={[
        'card p-5',
        selected ? 'outline-2 outline-offset-2 outline-brand-500' : '',
      ].join(' ')}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Heading className="text-lg font-bold text-ink">
            <Link
              to="/operator/$slug"
              params={{ slug: op.slug }}
              className="text-ink no-underline hover:text-brand-600"
            >
              {op.name}
            </Link>
          </Heading>
          <p className="mt-1 font-mono text-xs uppercase tracking-wider text-muted">
            {[op.hqCity, op.hqState].filter(Boolean).join(', ') || 'Local operator'}
            {op.distanceMiles != null && <span> · ~{op.distanceMiles.toFixed(1)} mi</span>}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-lg font-bold text-brand-600">{priceLabel}</p>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted">
            {hasPrice ? 'Published price' : 'Prices not published'}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <VerifiedBadge
          lastVerifiedAt={op.verificationStatus === 'verified' ? op.lastVerifiedAt : null}
          isBroker={op.isBroker}
          isDemo={op.isDemo}
        />
      </div>

      {op.description && (
        <p className="mt-3 line-clamp-2 text-sm text-charcoal-600">{op.description}</p>
      )}

      <div className="mt-4 flex flex-wrap gap-1.5">
        {op.sizes.map((s) => (
          <span key={s} className="chip bg-charcoal-900 text-brand-400">
            {s} yd
          </span>
        ))}
        {materialLabels.map((m) => (
          <span key={m} className="chip border-2 border-charcoal-200 text-charcoal-600">
            {m}
          </span>
        ))}
        {op.drivewaySuitable && (
          <span className="chip border-2 border-brand-500 text-brand-700">Driveway-safe</span>
        )}
        {op.sameDayCapable && (
          <span className="chip border-2 border-brand-500 text-brand-700">Same-day</span>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t-2 border-charcoal-100 pt-4">
        {contact.phone && (
          <a href={contact.phone.href} className="btn-primary text-xs">
            <CardPhoneIcon />
            <span>
              Call {contact.phone.display}
              <span className="sr-only"> ({op.name})</span>
            </span>
          </a>
        )}
        {contact.website && (
          <a
            href={contact.website.href}
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="btn-secondary text-xs"
          >
            Website
            <span className="sr-only">
              {' '}
              for {op.name} ({contact.website.label})
            </span>{' '}
            <span aria-hidden="true">↗</span>
          </a>
        )}
        <Link
          to="/operator/$slug"
          params={{ slug: op.slug }}
          className={contact.phone ? 'btn-secondary text-xs' : 'btn-primary text-xs'}
        >
          View Profile<span className="sr-only"> for {op.name}</span>
        </Link>
        {onCompareToggle && (
          <label className="ml-auto flex cursor-pointer items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-muted">
            <input
              type="checkbox"
              name="compare"
              value={op.id}
              checked={compareChecked}
              disabled={compareDisabled}
              onChange={() => onCompareToggle(op.id)}
              className="compare-check h-4 w-4"
            />
            Compare
          </label>
        )}
      </div>
    </article>
  );
}
