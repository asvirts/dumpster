import { createFileRoute, Link } from '@tanstack/react-router';
import { BRAND } from '../../lib/constants';
import { pageSeoHead, pageTitle } from '../../lib/seo';

const TITLE = pageTitle('Affiliate & Advertising Disclosure');
const DESCRIPTION = `How ${BRAND.name} earns affiliate commissions, Amazon Associates fees, pay-per-call referrals, and guide ad revenue without affecting editorial specs.`;

export const Route = createFileRoute('/_public/disclosure')({
  head: () =>
    pageSeoHead({
      path: '/disclosure',
      title: TITLE,
      description: DESCRIPTION,
    }),
  component: DisclosurePage,
});

function DisclosurePage() {
  return (
    <article className="container-page max-w-3xl py-12">
      <nav aria-label="Breadcrumb" className="font-mono text-xs uppercase tracking-widest text-muted">
        <Link to="/" className="text-muted no-underline hover:text-brand-600">
          Home
        </Link>
        <span className="mx-2 text-charcoal-300">/</span>
        <span className="text-brand-600">Affiliate disclosure</span>
      </nav>

      <p className="eyebrow mt-8 text-brand-600">Transparency</p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
        Affiliate &amp; Advertising Disclosure
      </h1>
      <p className="mt-3 font-mono text-xs uppercase tracking-widest text-muted">
        Effective December 2026
      </p>
      <div className="hazard-bar mt-6" aria-hidden="true" />

      <div className="prose-guide mt-8">
        <p>
          <strong>{BRAND.name}</strong> provides local dumpster rental directory data, container
          sizing manuals, permit summaries, and pricing guidance free of charge to homeowners and
          contractors. To support the site, we participate in affiliate marketing, pay-per-call,
          and display advertising programs.
        </p>

        <h2>Affiliate Partnerships</h2>
        <p>
          Some outbound quote buttons and equipment links on {BRAND.name} forward you to
          third-party home services marketplaces, dumpster rental companies, junk removal
          providers, home warranty companies, and DIY hauling equipment retailers through affiliate
          networks such as <strong>CJ Affiliate</strong> (including <strong>Angi</strong>,{' '}
          <strong>Choice Home Warranty</strong>, and <strong>GARVEE</strong>), Impact, Awin, and{' '}
          <strong>Amazon Associates</strong>. When you follow one of those links and submit a quote
          request, purchase hauling or cleanout supplies, complete a booking, or take another
          qualifying action, we may earn a referral fee or commission at{' '}
          <strong>no additional cost to you</strong>.
        </p>

        <h2>Amazon Associates Program</h2>
        <p>
          <strong>As an Amazon Associate I earn from qualifying purchases.</strong> Cleanout and
          demolition prep supply links labeled for Amazon open directly on Amazon.com with our
          Associate tracking tag. We do not display cached Amazon prices, star ratings, or product
          images — always check current pricing and availability directly on Amazon before ordering.
        </p>

        <h2>Quote Requests</h2>
        <p>
          When you send a quote request through the form on {BRAND.name}, the local dumpster company
          that takes it may pay us a one-time fee for your contact details. You pay us nothing. See
          our <Link to="/privacy">Privacy Policy</Link> for what we share and when.
        </p>

        <h2>Pay-Per-Call Connections</h2>
        <p>
          Where phone quote buttons or call-for-quote numbers appear on {BRAND.name}, calls may be
          routed through pay-per-call partner networks. We may receive compensation if your call
          connects with an eligible local service provider or meets call-qualification rules.
        </p>

        <h2>Display Advertising</h2>
        <p>
          Educational articles and field manuals under <code>/guides</code> may display third-party
          advertisements served through Google AdSense. Ad placements are kept separate from our
          editorial explanations of container sizes, materials, and local municipal permit rules.
        </p>

        <h2>Editorial Independence</h2>
        <p>
          Compensation from partners does not change the factual specifications, tonnage notes,
          permit summaries, or typical pricing ranges we research and publish for local metros and
          operators. Always confirm all-in pricing, weight allowances, rental duration, and permit
          requirements directly with the service provider before booking.
        </p>

        <h2>Questions</h2>
        <p>
          Learn more about our directory methodology on our{' '}
          <Link to="/about">About Us</Link> page, or review our{' '}
          <Link to="/privacy">Privacy Policy</Link> and <Link to="/terms">Terms of Use</Link>.
        </p>
      </div>
    </article>
  );
}
