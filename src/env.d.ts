declare global {
  namespace Cloudflare {
    interface Env {
      PUBLIC_SITE_NAME?: string;
      PUBLIC_SITE_URL?: string;
      /** Google Analytics 4 measurement ID (e.g. G-1EZY6X8XCW); set empty string "" to disable */
      PUBLIC_GA_MEASUREMENT_ID?: string;
      /** Optional Microsoft Advertising UET tag ID */
      MICROSOFT_UET_ID?: string;
      /** Local DEV only (with import.meta.env.DEV): skip Access checks */
      ADMIN_BYPASS?: string;
      /** Cloudflare Access team domain, e.g. myteam.cloudflareaccess.com */
      CF_ACCESS_TEAM_DOMAIN?: string;
      /** Cloudflare Access application AUD tag */
      CF_ACCESS_AUD?: string;
      /** Optional affiliate tracking URLs or templates (supports {city}, {state}, {citySlug}, {stateSlug}, {zip}, {size}, {subid}) */
      AFFILIATE_THUMBTACK_URL?: string;
      AFFILIATE_ANGI_URL?: string;
      AFFILIATE_BARK_URL?: string;
      AFFILIATE_LOADUP_URL?: string;
      AFFILIATE_GOTJUNK_URL?: string;
      AFFILIATE_GARVEE_URL?: string;
      AFFILIATE_CHOICE_HOME_WARRANTY_URL?: string;
      /** Optional Amazon Associates tracking tag (e.g. findadumpster-20); set empty string "" to disable */
      AFFILIATE_AMAZON_TAG?: string;
      /** Pay-per-call tracking number & optional presentation/attribution metadata */
      PAY_PER_CALL_PHONE?: string;
      PAY_PER_CALL_LABEL?: string;
      PAY_PER_CALL_HOURS?: string;
      PAY_PER_CALL_PARTNER?: string;
      /** Lead emails and pay-by-link unlocks (docs/leads.md) */
      RESEND_API_KEY?: string;
      ADMIN_NOTIFY_EMAIL?: string;
      STRIPE_SECRET_KEY?: string;
      STRIPE_WEBHOOK_SECRET?: string;
      /** Public IndexNow ownership key (8-128 chars) hosted at /<INDEXNOW_KEY>.txt */
      INDEXNOW_KEY?: string;
    }
  }
}

export {};
