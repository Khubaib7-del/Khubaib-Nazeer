import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { SITE_URL, profile, projects, certificates } from '@/lib/content';

const anton = localFont({
  src: '../fonts/anton.woff2',
  weight: '400',
  variable: '--font-anton',
  display: 'block',
  preload: true
});
const inter = localFont({
  src: [
    { path: '../fonts/inter-tight-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/inter-tight-500.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/inter-tight-700.woff2', weight: '700', style: 'normal' }
  ],
  variable: '--font-inter',
  display: 'swap',
  preload: true
});
const serif = localFont({
  src: [
    { path: '../fonts/instrument-serif-italic.woff2', weight: '400', style: 'italic' },
    { path: '../fonts/instrument-serif.woff2', weight: '400', style: 'normal' }
  ],
  variable: '--font-serif',
  display: 'swap',
  preload: true
});
const mono = localFont({
  src: '../fonts/jetbrains-mono.woff2',
  weight: '400',
  variable: '--font-mono',
  display: 'swap',
  preload: false
});

const title = 'Khubaib Nazeer — Portfolio';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description: profile.description,
  applicationName: 'Khubaib Nazeer',
  authors: [{ name: profile.name, url: SITE_URL }],
  creator: profile.name,
  keywords: ['Khubaib Nazeer', 'Oxyn UI', 'Lahore', 'FAST NUCES', 'portfolio', 'Thruline', 'GitAtlas'],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
  openGraph: {
    type: 'profile',
    url: SITE_URL,
    siteName: 'Khubaib Nazeer',
    title,
    description: profile.description,
    firstName: profile.first,
    lastName: profile.last,
    locale: 'en_US'
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description: profile.description,
    creator: '@KhubaibNazeer_'
  },
  formatDetection: { telephone: false }
};

export const viewport: Viewport = {
  themeColor: '#0C0C0E',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1
};

const personId = `${SITE_URL}/#person`;
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      '@id': personId,
      name: profile.name,
      givenName: profile.first,
      familyName: profile.last,
      url: SITE_URL,
      image: `${SITE_URL}${profile.portraitJpg}`,
      email: `mailto:${profile.email}`,
      jobTitle: 'Co-founder, Oxyn UI',
      worksFor: { '@type': 'Organization', '@id': `${profile.links.oxyn}/#org`, name: 'Oxyn UI', url: profile.links.oxyn },
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'FAST NUCES Lahore', alternateName: 'National University of Computer and Emerging Sciences, Lahore' },
      address: { '@type': 'PostalAddress', addressLocality: 'Lahore', addressCountry: 'PK' },
      sameAs: [profile.links.github, profile.links.linkedin, profile.links.x, profile.links.oxyn],
      hasCredential: certificates.map((c) => ({
        '@type': 'EducationalOccupationalCredential',
        name: c.title,
        credentialCategory: 'certificate',
        recognizedBy: { '@type': 'Organization', name: c.issuer },
        ...(c.isoDate ? { dateCreated: c.isoDate } : {}),
        ...(c.verifyUrl ? { url: c.verifyUrl } : {})
      }))
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'Khubaib Nazeer',
      inLanguage: 'en',
      publisher: { '@id': personId }
    },
    {
      '@type': 'ProfilePage',
      '@id': `${SITE_URL}/#profilepage`,
      url: SITE_URL,
      name: title,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      mainEntity: { '@id': personId },
      about: { '@id': personId }
    },
    {
      '@type': 'ItemList',
      '@id': `${SITE_URL}/#projects`,
      name: 'Selected work by Khubaib Nazeer',
      itemListElement: projects.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'SoftwareApplication',
          name: p.name,
          description: p.description,
          applicationCategory: 'DeveloperApplication',
          keywords: p.tech.join(', '),
          creator: { '@id': personId },
          image: `${SITE_URL}${p.poster}`,
          ...(p.live ? { url: p.live } : p.github ? { url: p.github } : {}),
          ...(p.github ? { codeRepository: p.github } : {}),
          sameAs: [p.live, p.github].filter(Boolean)
        }
      }))
    }
  ]
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anton.variable} ${inter.variable} ${serif.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script
          // Runs before paint: enables the loader only when JS runs and motion is allowed.
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var d=document.documentElement;d.classList.add('js');try{if(matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('rm')}else{d.classList.add('loading')}}catch(e){}window.__knT=setTimeout(function(){d.classList.remove('loading')},9000);if('scrollRestoration' in history)history.scrollRestoration='manual';})();"
          }}
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
