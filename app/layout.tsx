import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { JsonLd } from '@/components/JsonLd';
import { MobileCTABar } from '@/components/MobileCTABar';
import { NoticeBar } from '@/components/NoticeBar';
import { localBusinessSchema, websiteSchema } from '@/lib/schema';
import { asset, site } from '@/lib/site';

/**
 * Fonts are committed in app/fonts (Latin, from Fontsource; SIL Open Font
 * License) and served from our own origin: no request to fonts.googleapis.com,
 * no layout shift on first paint, and the build never depends on Google Fonts
 * being reachable — a failed font download used to stop the whole deploy.
 */
const inter = localFont({
  src: [
    { path: './fonts/inter-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/inter-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/inter-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/inter-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-inter',
  fallback: ['system-ui', 'Arial', 'sans-serif'],
});

const jakarta = localFont({
  src: [
    { path: './fonts/plus-jakarta-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/plus-jakarta-sans-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  display: 'swap',
  variable: '--font-jakarta',
  fallback: ['system-ui', 'Arial', 'sans-serif'],
});

function siteVerification(): Metadata['verification'] {
  const google = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
  const bing = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;
  if (!google && !bing) return undefined;
  return {
    ...(google && { google }),
    ...(bing && { other: { 'msvalidate.01': bing } }),
  };
}

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `Driver Service in ${site.region} — 24/7 · ${site.name}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.legalName }],
  creator: site.legalName,
  publisher: site.legalName,
  keywords: [
    'driver service Chhattisgarh',
    'driver on call',
    'driver on demand',
    'hire driver Raipur',
    'driver service Bhilai',
    'night driver Chhattisgarh',
    'personal driver Durg',
    'call driver Bilaspur',
  ],
  category: 'Transportation',
  // Links to other sites carry only "thedrivebuddy.in", never the page or its query.
  referrer: 'strict-origin-when-cross-origin',
  formatDetection: { telephone: true, address: false, email: true },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  alternates: { canonical: '/' },
  // Google Search Console ownership check. Copy the code from Search Console
  // (Add property → HTML tag → the content="..." value) into
  // NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION in .env.production, then redeploy.
  // Left unset, no tag is emitted — so this is safe to ship as-is.
  //
  // Bing Webmaster Tools works the same way (Add site → HTML Meta Tag → the
  // content="..." value) via NEXT_PUBLIC_BING_SITE_VERIFICATION. Bing matters more
  // than its search share suggests: ChatGPT search, Copilot and DuckDuckGo all draw
  // on its index. Easier still: Bing can import the site straight from Search
  // Console with no tag at all — the variable is here for when that is not an option.
  verification: siteVerification(),
  icons: {
    icon: [{ url: asset('/assets/logo.png'), type: 'image/png' }],
    apple: [{ url: asset('/assets/logo.png') }],
  },
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
};

/**
 * GitHub Pages sends no security headers, so each page sets what a meta tag can
 * (docs/security.md). Scripts and frames only from this site and the Google
 * services the site uses: Firebase login and database, reCAPTCHA (phone code,
 * App Check), the alerts robot (script.google.com). 'unsafe-inline' is needed
 * by Next's own inline page data. A new outside service must be added here, or
 * the browser blocks it (the console says so).
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.google.com https://www.gstatic.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.googleapis.com https://script.google.com https://script.googleusercontent.com https://www.google.com",
  'frame-src https://*.firebaseapp.com https://www.google.com https://recaptcha.google.com',
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ');

/**
 * No other site may show these pages inside a frame (a fake page laid over the
 * admin's buttons): a framed page stays invisible, and asks to take over the
 * window (browsers may refuse that part).
 */
const FRAME_GUARD =
  "if (window.top !== window.self) { var s = document.createElement('style'); s.textContent = 'html { visibility: hidden !important; }'; document.head.appendChild(s); try { window.top.location.replace(window.location.href); } catch (e) {} }";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    /* data-scroll-behavior tells Next the smooth scroll in globals.css is
       intentional, so it doesn't warn and doesn't force auto on route changes. */
    <html
      lang="en-IN"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${jakarta.variable}`}
    >
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
        <script dangerouslySetInnerHTML={{ __html: FRAME_GUARD }} />
      </head>
      <body>
        <a href="#main" className="sr-only-focusable bg-accent text-ink top-3 left-3 z-50 rounded-xl px-4 py-2.5 text-sm font-semibold shadow-md">
          Skip to content
        </a>

        <NoticeBar />

        <Header />

        <main id="main">{children}</main>

        <Footer />

        <MobileCTABar />
        {/* Reserves room so the sticky mobile bar never covers the footer's last row. */}
        <div aria-hidden="true" className="h-[4.625rem] lg:hidden" />

        {/* Site-wide business entity; page-level schema references it by @id. */}
        <JsonLd data={localBusinessSchema()} />
        {/* Brand → domain anchor: makes "DriveBuddy"/"Drive Buddy" resolve to this site. */}
        <JsonLd data={websiteSchema()} />
      </body>
    </html>
  );
}
