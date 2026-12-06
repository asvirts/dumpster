import { Link } from '@tanstack/react-router';
import { MATERIALS } from '../lib/constants';
import { formatCurrency, formatPhone } from '../lib/geo';
import type { OperatorResult } from '../lib/search';
import { VerifiedBadge } from './VerifiedBadge';

interface OperatorCardProps {
  operator: OperatorResult;
  selected?: boolean;
  compareChecked?: boolean;
  compareDisabled?: boolean;
  onCompareToggle?: (id: string) => void;
}

export function OperatorCard({
  operator: op,
  selected = false,
  compareChecked = false,
  compareDisabled = false,
  onCompareToggle,
}: OperatorCardProps) {
  const materialLabels = op.materials
    .map((id) => MATERIALS.find((m) => m.id === id)?.label ?? id)
    .slice(0, 3);

  const hasPrice = op.pricingMin != null && op.pricingMax != null;
  const priceLabel = hasPrice
    ? `${formatCurrency(op.pricingMin)}–${formatCurrency(op.pricingMax)}`
    : 'Request quote';

  return (
    <article
      className={[
        'card p-5',
        selected ? 'outline-2 outline-offset-2 outline-brand-500' : '',
      ].join(' ')}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">
            <Link
              to="/operator/$slug"
              params={{ slug: op.slug }}
              className="text-ink no-underline hover:text-brand-600"
            >
              {op.name}
            </Link>
          </h2>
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
        <Link to="/operator/$slug" params={{ slug: op.slug }} hash="quote" className="btn-primary">
          Get a free quote
        </Link>
        <Link to="/operator/$slug" params={{ slug: op.slug }} className="btn-secondary">
          View profile
        </Link>
        {op.phone && (
          <a
            href={`tel:${op.phone}`}
            className="btn-ghost font-mono normal-case tracking-normal"
          >
            {formatPhone(op.phone)}
          </a>
        )}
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
