import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { cookies } from 'next/headers'
import { Cinzel, Lato } from 'next/font/google'
import localFont from 'next/font/local'
import { ThemeProvider } from '@/components/theme-provider'
import { SessionProvider } from '@/components/session-provider'
import { AuthProvider } from '@/contexts/auth-context'
import { LanguageProvider, type Lang } from '@/contexts/language-context'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site'
import './globals.css'

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-cinzel',
  display: 'swap',
})

// Cormorant Garamond is kept in the project (app/fonts, the Google Fonts latin files) instead of being
// downloaded from Google at build time: that download failed on Vercel and broke a deploy.
const cormorant = localFont({
  src: [
    { path: './fonts/cormorant-garamond-latin.woff2', weight: '300 400', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-italic.woff2', weight: '300 400', style: 'italic' },
  ],
  variable: '--font-cormorant',
  display: 'swap',
  preload: false,
})

const lato = Lato({
  subsets: ['latin'],
  weight: ['300', '400', '700'],
  variable: '--font-lato',
  display: 'swap',
})

export const metadata: Metadata = {
  // Every page title ends with "| Kingdom Library" (pages give only their own name).
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — Digital Library, E-Learning & Services`, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // What WhatsApp, Facebook, LinkedIn and X show when a link is shared.
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Digital Library, E-Learning & Services`,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    images: [{ url: '/kls-logo.jpg', width: 1134, height: 771, alt: SITE_NAME }],
  },
  twitter: { card: 'summary_large_image', images: ['/kls-logo.jpg'] },
  // Google Search Console "HTML tag" check — only needed if the site is not verified through DNS.
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION && {
    verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION },
  }),
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

function resolveInitialLang(langValue: string | undefined): Lang {
  return langValue === 'en' || langValue === 'fr' || langValue === 'rw' ? langValue : 'en'
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const cookieStore = await cookies()
  const initialLang = resolveInitialLang(cookieStore.get('kls_lang')?.value)
  return (
    <html lang={initialLang} suppressHydrationWarning className={`${cinzel.variable} ${cormorant.variable} ${lato.variable}`}>
      <body suppressHydrationWarning className="bg-white text-w-950 antialiased font-lato font-normal">
        <ThemeProvider>
          <SessionProvider>
            <AuthProvider>
              <LanguageProvider initialLang={initialLang}>
                {children}
                {process.env.NODE_ENV === 'production' && <Analytics />}
              </LanguageProvider>
            </AuthProvider>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
