// Generates the browser / phone icons from Jack's portrait.
// Run once after changing the portrait or crop:  node scripts/icons.mjs
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

const SRC = 'images/jack-portrait.jpg';
const CROP = { left: 500, top: 880, width: 1480, height: 1480 }; // square around the face
const OUT = 'icons';

await mkdir(OUT, { recursive: true });
const face = () => sharp(SRC).rotate().extract(CROP);

const sizes = { 'favicon-16.png': 16, 'favicon-32.png': 32, 'favicon-48.png': 48, 'apple-touch-icon.png': 180, 'icon-192.png': 192, 'icon-512.png': 512 };
for (const [name, size] of Object.entries(sizes)) {
  await face().resize(size, size).png({ compressionLevel: 9 }).toFile(`${OUT}/${name}`);
}

// favicon.ico containing 16, 32 and 48px PNGs (supported by every browser)
const pngs = await Promise.all([16, 32, 48].map((s) => face().resize(s, s).png().toBuffer()));
const header = Buffer.alloc(6 + 16 * pngs.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(pngs.length, 4);
let offset = header.length;
pngs.forEach((buf, i) => {
  const s = [16, 32, 48][i];
  const e = 6 + i * 16;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(buf.length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += buf.length;
});
await writeFile('favicon.ico', Buffer.concat([header, ...pngs]));

await writeFile(
  'site.webmanifest',
  JSON.stringify(
    {
      name: 'Jack Bronziet Photography',
      short_name: 'Jack Bronziet',
      icons: [
        { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
      start_url: './',
      display: 'browser',
    },
    null,
    2
  ) + '\n'
);
console.log('Icons written to icons/, favicon.ico and site.webmanifest');
