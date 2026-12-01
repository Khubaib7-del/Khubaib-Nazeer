import { z } from 'zod'

const label = z.string().trim().min(1)
const link = z.url({ protocol: /^https?$/ })
const asset = z.union([z.string().regex(/^\/(?:media|brand)\/[\w./-]+$/).refine(value => !value.includes('..')), link])
const image = z.strictObject({ src: asset, width: z.number().int().positive(), height: z.number().int().positive() })
const project = z.strictObject({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: label, role: label, year: label, team: label, tags: z.array(label), description: label,
  status: z.enum(['draft', 'published']), featured: z.boolean().optional(), stack: label.optional(),
  deployment: label.optional(), poster: image.optional(), demo: asset.optional(), loop: asset.optional(),
  repoUrl: link.optional(), liveUrl: link.optional(),
})

export const ContentSchema = z.strictObject({
  profile: z.strictObject({
    name: label, role: label, positioning: label, location: label, university: label,
    portrait: asset, status: z.strictObject({ text: label, visible: z.boolean() }),
    socials: z.strictObject({ github: link, linkedin: link, x: link.optional() }),
  }),
  about: z.strictObject({ lines: z.array(label), focus: label }),
  projects: z.array(project).refine(items => new Set(items.map(item => item.slug)).size === items.length, 'Project slugs must be unique'),
  certificates: z.array(z.strictObject({
    id: label, title: label, issuer: label, date: label, alt: label,
    verifyUrl: link.optional(), image, thumbnail: image,
  })),
  capabilities: z.array(z.strictObject({ title: label, skills: z.array(z.strictObject({ name: label, detail: label, icon: asset.optional() })) })),
  contact: z.strictObject({ email: z.email(), categories: z.array(label), bookingUrl: link.optional() }),
  githubNote: label,
})

export type Content = z.infer<typeof ContentSchema>
