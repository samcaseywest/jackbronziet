// Builds the deployable site into _site/:
//  - copies the static files
//  - shrinks any big uploaded photo to max 2400px (so Jack can upload straight from the camera/Lightroom)
//  - generates 900px thumbnails into _site/thumbs/ for the grid
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const OUT = '_site';
const FULL = 2400, THUMB = 900;
const COPY = ['index.html', 'portfolio.html', 'blog.html', 'post.html', 'about.html', 'courses.html', 'contact.html', 'prints.html', 'print.html', 'privacy.html', 'cookies.html', 'terms.html', 'style.css', 'app.js', 'content', 'favicon.ico', 'icons', 'site.webmanifest'];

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
// Blog: list published posts (newest first) for the Blog page, since the
// browser can't list a folder itself.
const posts = [];
for (const f of (await readdir('content/blog').catch(() => [])).filter((f) => f.endsWith('.json'))) {
  const p = JSON.parse(await readFile(path.join('content/blog', f), 'utf8'));
  if (p.draft || !p.title) continue;
  const firstText = (p.body || []).find((b) => b._block === 'text' && b.text)?.text || '';
  const plain = firstText.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  posts.push({
    slug: f.replace(/\.json$/, ''),
    title: p.title,
    date: p.date || '',
    cover: p.cover || (p.body || []).find((b) => b._block === 'photo' && b.image)?.image || '',
    excerpt: (p.excerpt || '').trim() || (plain.length > 180 ? plain.slice(0, 180).replace(/\s+\S*$/, '') + '…' : plain),
  });
}
posts.sort((a, b) => String(b.date).localeCompare(String(a.date)));
await writeFile(path.join(OUT, 'content/blog-index.json'), JSON.stringify(posts, null, 2));

console.log(`Built ${OUT}/ with ${n} images and ${posts.length} blog posts`);
