// Generates PNG app icons from public/icons/icon.svg.
// Run with: npm run icons   (requires the `sharp` dev dependency)
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const iconsDir = join(here, '..', 'public', 'icons');
const svg = readFileSync(join(iconsDir, 'icon.svg'));

const targets = [
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'maskable-512.png', size: 512 },
];

const { default: sharp } = await import('sharp');

for (const target of targets) {
  await sharp(svg, { density: 384 })
    .resize(target.size, target.size, { fit: 'contain', background: '#0F1115' })
    .png()
    .toFile(join(iconsDir, target.name));
  console.log('wrote', target.name);
}
