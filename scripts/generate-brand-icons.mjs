// Renders public/uims-brand-mark.svg into the 180px home-screen icon and favicon-32x32.png.
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const publicDir = path.resolve(__dirname, '../public')
const sourceSvg = path.join(publicDir, 'uims-brand-mark.svg')

const { default: sharp } = await import('sharp')

await sharp(sourceSvg)
  .resize(180, 180)
  .png()
  .toFile(path.join(publicDir, 'uims-home-icon.png'))

await sharp(sourceSvg)
  .resize(32, 32)
  .png()
  .toFile(path.join(publicDir, 'favicon-32x32.png'))

console.log('Generated apple-touch-icon.png and favicon-32x32.png from public/uims-brand-mark.svg')
