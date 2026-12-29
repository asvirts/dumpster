import { type ComponentProps, type ReactNode } from 'react';
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from '@tanstack/react-router';
import { AnalyticsTracker } from '../components/AnalyticsTracker';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { NotFoundView } from '../components/NotFoundView';
import { isSecretLinkPath } from '../lib/analytics';
import { ADSENSE_CLIENT, BRAND } from '../lib/constants';
import { isSpanishPath } from '../lib/es';
import { SITE_ORIGIN } from '../lib/seo';
import { getAppConfig } from '../server/config';
import appCss from '../styles/global.css?url';

export const Route = createRootRoute({
  loader: async () => getAppConfig(),
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: BRAND.name },
      { name: 'description', content: BRAND.description },
      { name: 'theme-color', content: '#121417' },
      { name: 'google-adsense-account', content: ADSENSE_CLIENT },
      // Impact.com checks `value`, not the standard `content`, to verify site ownership.
      { name: 'impact-site-verification', value: '538fdf44-87af-4730-88f2-82a9dc9aa527' } as ComponentProps<'meta'>,
      { property: 'og:site_name', content: BRAND.name },
      { property: 'og:type', content: 'website' },
      { property: 'og:image', content: `${SITE_ORIGIN}/og-image.png` },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:image', content: `${SITE_ORIGIN}/og-image.png` },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
      { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16.png' },
      { rel: 'shortcut icon', href: '/favicon.ico' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    ],
  }),
  component: RootComponent,
  notFoundComponent: RootNotFound,
});

function RootDocument({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <html lang={isSpanishPath(pathname) ? 'es' : 'en'}>
      <head>
        <HeadContent />
        {!isSecretLinkPath(pathname) && (
          <>
            <script
              src="https://analytics.ahrefs.com/analytics.js"
              data-key="iwCcxXUCA2L1/PCyM0NfZA"
              async
            />
            <script async src="https://www.googletagmanager.com/gtag/js?id=G-1EZY6X8XCW" />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-1EZY6X8XCW');`,
              }}
            />
          </>
        )}
      </head>
      <body className="flex min-h-screen flex-col">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const config = Route.useLoaderData();
  return (
    <RootDocument>
      <AnalyticsTracker config={config?.posthog} uetId={config?.uetId} />
      <Outlet />
    </RootDocument>
  );
}

function RootNotFound() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <NotFoundView />
      </main>
      <Footer />
    </>
  );
}
