import { type ReactNode } from 'react';
import { ClerkProvider } from '@clerk/tanstack-react-start';
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from '@tanstack/react-router';
import { ClerkEnabledContext } from '../components/ClerkWidgets';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { NotFoundView } from '../components/NotFoundView';
import { BRAND } from '../lib/constants';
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
      { property: 'og:site_name', content: BRAND.name },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
      { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16.png' },
      { rel: 'shortcut icon', href: '/favicon.ico' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&family=Archivo+Black&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap',
      },
    ],
  }),
  component: RootComponent,
  notFoundComponent: RootNotFound,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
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
  const hasClerk = Boolean(config.clerkPublishableKey);

  const content = (
    <ClerkEnabledContext.Provider value={hasClerk}>
      <RootDocument>
        <Outlet />
      </RootDocument>
    </ClerkEnabledContext.Provider>
  );

  if (hasClerk) {
    return (
      <ClerkProvider publishableKey={config.clerkPublishableKey}>{content}</ClerkProvider>
    );
  }

  return content;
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
