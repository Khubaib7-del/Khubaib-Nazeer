import defaults from '../../content/default-content.json'
import { ContentSchema } from './schema'

const content = ContentSchema.parse(defaults)

export async function getContent() {
  return content
}

export function isKnown(value: string) {
  return !value.includes('TODO(khubaib)')
}
