import { createFileRoute, Link } from '@tanstack/react-router';
import { BRAND } from '../../lib/constants';
import { pageTitle } from '../../lib/seo';

const TITLE = pageTitle('Privacy Policy');
const DESCRIPTION = `Privacy Policy for ${BRAND.name}, covering analytics, affiliate referral cookies, guide ads, and outbound links.`;

export const Route = createFileRoute('/_public/privacy')({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: 'description', content: DESCRIPTION },
      { property: 'og:title', content: TITLE },
      { property: 'og:description', content: DESCRIPTION },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <article className="container-page max-w-3xl py-12">
      <nav aria-label="Breadcrumb" className="font-mono text-xs uppercase tracking-widest text-muted">
        <Link to="/" className="text-muted no-underline hover:text-brand-600">
          Home
        </Link>
        <span className="mx-2 text-charcoal-300">/</span>
        <span className="text-brand-600">Privacy policy</span>
      </nav>

      <p className="eyebrow mt-8 text-brand-600">Legal</p>
      <h1 className="mt-2 font-display text-3xl uppercase tracking-tight text-ink sm:text-4xl">
        Privacy Policy
      </h1>
      <p className="mt-3 font-mono text-xs uppercase tracking-widest text-muted">
        Effective December 2026
      </p>
      <div className="hazard-bar mt-6" aria-hidden="true" />

      <div className="prose-guide mt-8">
        <p>
          This Privacy Policy explains how <strong>{BRAND.name}</strong> (“we,” “our,” or “us”)
          collects and uses information when you browse our website at{' '}
          <code>findadumpster.net</code>.
        </p>

        <h2>1. Information We Collect</h2>
        <ul>
          <li>
            <strong>No on-site quote forms or account sales:</strong> {BRAND.name} does not collect
            or sell personal quote forms on-site. When you click an outbound quote button or tap a
            partner phone number, you interact directly with that third-party partner under their
            privacy policy.
          </li>
          <li>
            <strong>Site usage &amp; click metrics:</strong> We log aggregate page search terms,
            outbound partner redirect clicks (<code>/go/*</code>), and call-button taps along with
            non-identifying page context (such as city, state, or dumpster size selected) to measure
            which directory pages are useful.
          </li>
          <li>
            <strong>Analytics:</strong> We use Google Analytics (GA4), Ahrefs Web Analytics, and
            cookieless PostHog analytics to understand aggregate traffic patterns, referring pages,
            and site performance.
          </li>
        </ul>

        <h2>2. Affiliate Tracking &amp; Third-Party Cookies</h2>
        <p>
          When you click an outbound quote button on {BRAND.name}, you may be forwarded through
          affiliate networks including <strong>CJ Affiliate</strong>, <strong>Impact</strong>, or{' '}
          <strong>Awin</strong> to a third-party service marketplace or hauling provider. Those
          networks and partner websites may set cookies or read referral parameters in your browser
          to attribute bookings or quote requests back to {BRAND.name}.
        </p>

        <h2>3. Display Advertising (Google AdSense)</h2>
        <p>
          Guide pages under <code>/guides</code> may load Google AdSense to display advertisements.
          Google and its partners may use cookies or device identifiers to serve and measure ads
          based on your visits to this and other websites. You can manage personalized ad settings
          through your Google Account Ad Settings or browser cookie controls.
        </p>

        <h2>4. Third-Party Websites &amp; Calls</h2>
        <p>
          External partner websites and pay-per-call services operate independently of{' '}
          {BRAND.name}. We encourage you to review the privacy policy and terms of any partner site
          before submitting your contact details or project information.
        </p>

        <h2>5. Managing Cookies &amp; Contact</h2>
        <p>
          You can block or clear cookies at any time through your browser settings. For privacy
          inquiries or to request removal/correction of a business directory listing, email{' '}
          <a href="mailto:privacy@findadumpster.net">privacy@findadumpster.net</a>. See also our{' '}
          <Link to="/disclosure">Affiliate Disclosure</Link> and <Link to="/terms">Terms of Use</Link>.
        </p>
      </div>
    </article>
  );
}
