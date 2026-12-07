import { createFileRoute, Link } from '@tanstack/react-router';
import { BRAND } from '../../lib/constants';
import { pageTitle } from '../../lib/seo';

const TITLE = pageTitle('Terms of Use');
const DESCRIPTION = `Terms of Use for ${BRAND.name}, covering directory accuracy, pricing estimates, and third-party partner links.`;

export const Route = createFileRoute('/_public/terms')({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: 'description', content: DESCRIPTION },
      { property: 'og:title', content: TITLE },
      { property: 'og:description', content: DESCRIPTION },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <article className="container-page max-w-3xl py-12">
      <nav aria-label="Breadcrumb" className="font-mono text-xs uppercase tracking-widest text-muted">
        <Link to="/" className="text-muted no-underline hover:text-brand-600">
          Home
        </Link>
        <span className="mx-2 text-charcoal-300">/</span>
        <span className="text-brand-600">Terms of use</span>
      </nav>

      <p className="eyebrow mt-8 text-brand-600">Legal</p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
        Terms of Use
      </h1>
      <p className="mt-3 font-mono text-xs uppercase tracking-widest text-muted">
        Effective December 2026
      </p>
      <div className="hazard-bar mt-6" aria-hidden="true" />

      <div className="prose-guide mt-8">
        <p>
          By accessing <strong>{BRAND.name}</strong> (<code>findadumpster.net</code>), you agree to
          these Terms of Use. If you do not agree, please do not use the website.
        </p>

        <h2>1. Informational Directory &amp; Referral Service</h2>
        <p>
          {BRAND.name} is an informational directory, educational resource, and referral portal. We
          do not own roll-off trucks, haul waste, issue municipal permits, or guarantee pricing or
          container availability.
        </p>

        <h2>2. Estimates &amp; Local Rules</h2>
        <p>
          All pricing bands, tonnage estimates, size recommendations, prohibited-item lists, and
          municipal permit summaries on this site are provided for general planning purposes only
          and may change without notice. Always confirm final pricing, weight limits, overage fees,
          rental windows, and local right-of-way permit rules directly with the hauler and your
          local municipality before booking.
        </p>

        <h2>3. Third-Party Partner Links &amp; Calls</h2>
        <p>
          Quote links and phone connections on {BRAND.name} may connect you with independent
          service marketplaces or providers (see our{' '}
          <Link to="/disclosure">Affiliate Disclosure</Link>). We are not a party to any transaction,
          quote, or service agreement you enter into with a third party, and we are not responsible
          for third-party acts, omissions, pricing, or service quality.
        </p>

        <h2>4. Disclaimer &amp; Limitation of Liability</h2>
        <p>
          {BRAND.name} is provided “as is” and “as available” without warranties of any kind,
          express or implied. To the fullest extent permitted by law, {BRAND.name} and its operators
          will not be liable for any indirect, incidental, consequential, or special damages arising
          from your use of the site or any third-party services accessed through it.
        </p>

        <h2>5. Related Policies</h2>
        <p>
          Please review our <Link to="/privacy">Privacy Policy</Link> and{' '}
          <Link to="/disclosure">Affiliate Disclosure</Link>. For listing updates or terms
          questions, contact{' '}
          <a href="mailto:support@findadumpster.net">support@findadumpster.net</a>.
        </p>
      </div>
    </article>
  );
}
