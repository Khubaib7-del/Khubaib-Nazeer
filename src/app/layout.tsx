import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { getContent } from '@/content/get-content'
import { siteUrl } from '@/lib/site'
import './globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getContent()
  const title = `${profile.name} · ${profile.role}`
  return {
    metadataBase: siteUrl,
    title: { default: title, template: `%s · ${profile.name}` },
    description: profile.positioning,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website', url: '/', title, description: profile.positioning,
      images: [{ url: '/media/share/portfolio.webp', width: 1200, height: 630, alt: `${profile.name} portfolio` }],
    },
    twitter: { card: 'summary_large_image' },
  }
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
    <body><a className="skip" href="#main">Skip to content</a>{children}</body>
  </html>
}
