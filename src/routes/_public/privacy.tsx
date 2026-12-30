import { createFileRoute, Link } from '@tanstack/react-router';
import { BRAND } from '../../lib/constants';
import { pageSeoHead, pageTitle } from '../../lib/seo';

const TITLE = pageTitle('Privacy Policy');
const DESCRIPTION = `Privacy Policy for ${BRAND.name} (findadumpster.net), covering quote requests, cookieless analytics, affiliate referral cookies, guide ads, and outbound partner links.`;

export const Route = createFileRoute('/_public/privacy')({
  head: () =>
    pageSeoHead({
      path: '/privacy',
      title: TITLE,
      description: DESCRIPTION,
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
            <strong>Quote requests:</strong> When you send our quote form, we collect your name,
            phone number, email address, ZIP code, and the project details you enter. We also keep a
            scrambled (hashed) version of your IP address to limit spam.
          </li>
          <li>
            <strong>Partner links and calls:</strong> When you click an outbound quote button or tap
            a partner phone number, you interact directly with that third-party partner under their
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
            and site performance. PostHog also counts how far you scroll, which partner links appear
            on your screen, which links you follow, how far you get in a quote form, and page errors.
            It never receives what you type.
          </li>
        </ul>

        <h2>2. How We Share Quote Requests</h2>
        <p>
          We send the project details, city, and ZIP code from your request to a few local dumpster
          companies, without your name, phone number, email address, or notes. The first company to
          take the request gets those details so it can contact you about your project, and{' '}
          <strong>it may pay {BRAND.name} for them</strong>. No other dumpster company gets your
          contact details. We ask for your agreement on the form before you send it.
        </p>
        <p>
          We use service providers to run this: Cloudflare hosts the site and stores requests,
          Resend delivers our emails, and Stripe processes payments from companies. To have your
          request deleted, email{' '}
          <a href="mailto:privacy@findadumpster.net">privacy@findadumpster.net</a>.
        </p>

        <h2>3. Affiliate Tracking &amp; Third-Party Cookies</h2>
        <p>
          When you click an outbound quote button on {BRAND.name}, you may be forwarded through
          affiliate networks including <strong>CJ Affiliate</strong>, <strong>Impact</strong>, or{' '}
          <strong>Awin</strong> to a third-party service marketplace or hauling provider. Those
          networks and partner websites may set cookies or read referral parameters in your browser
          to attribute bookings or quote requests back to {BRAND.name}.
        </p>

        <h2>4. Display Advertising (Google AdSense)</h2>
        <p>
          Guide pages under <code>/guides</code> may load Google AdSense to display advertisements.
          Google and its partners may use cookies or device identifiers to serve and measure ads
          based on your visits to this and other websites. You can manage personalized ad settings
          through your Google Account Ad Settings or browser cookie controls.
        </p>

        <h2>5. Third-Party Websites &amp; Calls</h2>
        <p>
          External partner websites and pay-per-call services operate independently of{' '}
          {BRAND.name}. We encourage you to review the privacy policy and terms of any partner site
          before submitting your contact details or project information.
        </p>

        <h2>6. Managing Cookies &amp; Contact</h2>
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
