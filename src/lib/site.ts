export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://khubaibnazeer.vercel.app')
export const sections = [
  { id: 'work', label: 'Work' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'certificates', label: 'Certificates' },
  { id: 'contact', label: 'Contact' },
] as const
