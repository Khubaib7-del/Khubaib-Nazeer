import path from 'node:path'
import sharp from 'sharp'

const [source, output, ...options] = process.argv.slice(2)
const [kind = 'poster'] = options
const widths = { poster: 1600, certificate: 1400, thumbnail: 480 }
if (!source || !output || path.resolve(source) === path.resolve(output) || !output.endsWith('.webp') || !Object.hasOwn(widths, kind)) {
  console.error('Usage: npm run media:optimize -- input output.webp [poster|certificate|thumbnail]')
  process.exit(1)
}
const { width, height, size } = await sharp(source).rotate().resize({ width: widths[kind], withoutEnlargement: true }).webp({ quality: 80 }).toFile(output)
console.log(JSON.stringify({ width, height, bytes: size }))
