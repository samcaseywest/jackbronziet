// Builds the deployable site into _site/:
//  - copies the static files
//  - shrinks any big uploaded photo to max 2400px (so Jack can upload straight from the camera/Lightroom)
//  - generates 900px thumbnails into _site/thumbs/ for the grid
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT = '_site';
const FULL = 2400, THUMB = 900;
const COPY = ['index.html', 'about.html', 'courses.html', 'contact.html', 'prints.html', 'print.html', 'privacy.html', 'cookies.html', 'terms.html', 'style.css', 'app.js', 'content', 'favicon.ico', 'icons', 'site.webmanifest'];

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const f of COPY) await cp(f, path.join(OUT, f), { recursive: true }).catch(() => {});

async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(jpe?g|png|webp)$/i.test(e.name)) yield p;
  }
}

let n = 0;
for await (const file of walk('images')) {
  const full = path.join(OUT, file), small = path.join(OUT, 'thumbs', file);
  await mkdir(path.dirname(full), { recursive: true });
  await mkdir(path.dirname(small), { recursive: true });
  const img = sharp(file).rotate(); // respect camera orientation
  await img.clone().resize(FULL, FULL, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 84, mozjpeg: true }).toFile(full);
  await img.clone().resize(THUMB, THUMB, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toFile(small);
  n++;
}

for (const page of COPY.filter((f) => f.endsWith('.html'))) {
  const file = path.join(OUT, page);
  const html = await readFile(file, 'utf8');
  await writeFile(file, html.replace('</head>', '  <meta name="thumbs" content="1">\n</head>'));
}
console.log(`Built ${OUT}/ with ${n} images`);
