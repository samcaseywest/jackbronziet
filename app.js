// Renders every page from content/site.json and content/photos.json.
// Jack edits those files (via Pages CMS) — no code changes needed.

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const PAGE = document.body.dataset.page;

// The build step adds <meta name="thumbs"> when it has generated small thumbnails.
const HAS_THUMBS = !!$('meta[name="thumbs"]');

// Accept "images/x.jpg", "/images/x.jpg" or full URLs.
const src = (p) => (/^https?:/.test(p) ? p : String(p || '').replace(/^\/+/, ''));
const thumb = (p) => (HAS_THUMBS && !/^https?:/.test(p) ? 'thumbs/' + src(p) : src(p));
const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const norm = (t) => String(t).trim().toLowerCase();
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

const INSTAGRAM_ICON =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';

const NAV = [
  ['portfolio', 'portfolio.html', 'Portfolio'],
  ['blog', 'blog.html', 'Blog'],
  ['courses', 'courses.html', 'Courses'],
  ['prints', 'prints.html', 'Prints'], // only shown when turned on in the admin
  ['about', 'about.html', 'About'],
];
// Sub-pages that highlight their parent in the menu
const NAV_PARENT = { print: 'prints', post: 'blog' };

// "Bolt from the Blue" -> "bolt-from-the-blue" (used in print page links)
const slug = (t) => norm(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function renderChrome(site, showPrints) {
  const nav = $('.nav');
  nav.innerHTML = `
    <div class="nav-inner">
      <a class="brand" href="index.html"><span class="brand-name"></span><span class="brand-sub"></span></a>
      <button class="menu-toggle" aria-label="Menu" aria-expanded="false"><span></span><span></span></button>
      <nav class="nav-links">
        ${NAV.filter(([id]) => id !== 'prints' || showPrints)
          .map(([id, href, label]) => `<a href="${href}"${id === (NAV_PARENT[PAGE] || PAGE) ? ' class="active" aria-current="page"' : ''}>${label}</a>`)
          .join('')}
        <a class="nav-icon" target="_blank" rel="noopener" aria-label="Instagram">${INSTAGRAM_ICON}</a>
        <a class="nav-cta${PAGE === 'contact' ? ' active' : ''}" href="contact.html">Contact</a>
      </nav>
    </div>`;
  $('.brand-name', nav).textContent = site.name;
  $('.brand-sub', nav).textContent = site.tagline;
  const ig = $('.nav-icon', nav);
  if (site.instagram) ig.href = site.instagram;
  else ig.remove();

  const toggle = $('.menu-toggle', nav);
  toggle.onclick = () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  };
  addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 8), { passive: true });

  const f = $('footer');
  f.innerHTML = `<p class="foot-copy"></p><p class="foot-links"></p>
    <p class="foot-legal"><a href="privacy.html">Privacy</a><a href="cookies.html">Cookies</a><a href="terms.html">Terms &amp; image use</a></p>`;
  $('.foot-copy', f).textContent = `© ${new Date().getFullYear()} ${site.name}. All images copyright. No generative AI used.`;
  const links = $('.foot-links', f);
  if (site.email) {
    const a = el('a', '', site.email);
    a.href = 'mailto:' + site.email;
    links.append(a);
  }
  if (site.instagram) {
    const a = el('a', '', 'Instagram');
    a.href = site.instagram;
    a.target = '_blank';
    a.rel = 'noopener';
    links.append(a);
  }
}

// Cookie notice. The site sets no cookies; this just tells visitors so.
// Dismissal is remembered in localStorage (strictly necessary, so exempt from consent).
function cookieNotice() {
  const KEY = 'cookie-notice-dismissed';
  try {
    if (localStorage.getItem(KEY)) return;
  } catch {}
  const bar = el('div', 'cookie-notice');
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Cookie notice');
  bar.innerHTML = `<p>This site doesn’t use tracking or advertising cookies. <a href="cookies.html">Cookie Policy</a> · <a href="privacy.html">Privacy Policy</a></p>
    <button class="btn" type="button">OK</button>`;
  $('button', bar).onclick = () => {
    try { localStorage.setItem(KEY, '1'); } catch {}
    bar.remove();
  };
  document.body.append(bar);
}

function bindText(site) {
  if (site.email) {
    $$('[data-mailto]').forEach((a) => {
      a.href = 'mailto:' + site.email;
      a.textContent = 'at ' + site.email;
    });
  }
  $$('[data-bind]').forEach((e) => {
    const v = get(site, e.dataset.bind);
    if (v) e.textContent = v;
  });
  $$('[data-bind-paras]').forEach((e) => {
    e.innerHTML = '';
    String(get(site, e.dataset.bindParas) || '')
      .split(/\n\s*\n/)
      .forEach((para) => para.trim() && e.appendChild(el('p', '', para.trim())));
  });
}

async function load() {
  const [site, prints] = await Promise.all([
    fetch('content/site.json').then((r) => r.json()),
    fetch('content/prints.json').then((r) => r.json()).catch(() => ({})),
  ]);
  renderChrome(site, !!prints.enabled);
  bindText(site);
  cookieNotice();

  if (PAGE === 'home') renderHome(await fetch('content/home.json').then((r) => r.json()), prints);
  if (PAGE === 'portfolio') {
    const data = await fetch('content/photos.json').then((r) => r.json());
    setupGallery((data.photos || []).filter((p) => p.image && !p.hidden));
  }
  if (PAGE === 'blog') renderBlog();
  if (PAGE === 'post') renderPost();
  if (PAGE === 'about' && site.aboutImage) {
    const img = new Image();
    img.src = thumb(site.aboutImage);
    img.alt = site.name;
    $('.about-img').appendChild(img);
  }
  if (PAGE === 'courses') renderCourses(await fetch('content/courses.json').then((r) => r.json()));
  if (PAGE === 'prints') renderPrints(prints);
  if (PAGE === 'print') renderPrint(prints);
  if (PAGE === 'contact') renderContact(site);
}

// ---------- Landing page ----------
// Default labels and line icons for the boxes; the admin picks which pages appear.
const BOX_PAGES = {
  portfolio: ['portfolio.html', 'Portfolio', '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3 16 5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/>'],
  blog: ['blog.html', 'Blog', '<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4M8 12h8M8 16h6"/>'],
  courses: ['courses.html', 'Courses', '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V16c0 1.5 2.5 3 5 3s5-1.5 5-3v-4.5"/>'],
  prints: ['prints.html', 'Prints', '<rect x="5" y="3" width="14" height="18" rx="1"/><rect x="8" y="6" width="8" height="9"/>'],
  about: ['about.html', 'About', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-7 8-7s7 2.5 8 7"/>'],
  contact: ['contact.html', 'Contact', '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3 7 9 6 9-6"/>'],
};

function renderHome(home, prints) {
  // If someone follows an old gallery link (index.html#mountains), send them to the portfolio.
  if (location.hash) return location.replace('portfolio.html' + location.hash);

  // Slideshow: two stacked layers cross-fade; each image waits until it has loaded.
  const slides = (home.slideshow || []).map(src).filter(Boolean);
  const layers = $$('.hero-slide');
  const secs = Math.max(2, Number(home.seconds) || 6);
  const small = matchMedia('(max-width: 700px)').matches;
  const url = (p) => (small ? thumb(p) : p);
  let i = 0, front = 0;
  const showSlide = (n) =>
    new Promise((done) => {
      const img = new Image();
      img.onload = img.onerror = () => {
        const next = layers[1 - front];
        next.style.backgroundImage = `url("${url(slides[n])}")`;
        next.classList.add('on');
        layers[front].classList.remove('on');
        front = 1 - front;
        done();
      };
      img.src = url(slides[n]);
    });
  if (slides.length) {
    showSlide(0);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (slides.length > 1 && !still) {
      const tick = async () => {
        i = (i + 1) % slides.length;
        await showSlide(i);
        setTimeout(tick, secs * 1000);
      };
      setTimeout(tick, secs * 1000);
    }
  }

  // Boxes, left to right, as set in the admin
  const wrap = $('.home-boxes');
  (home.boxes || [])
    .filter((b) => BOX_PAGES[b.page] && (b.page !== 'prints' || prints.enabled))
    .forEach((b) => {
      const [href, label, icon] = BOX_PAGES[b.page];
      const a = el('a', 'home-box');
      a.href = href;
      const ic = el('span', 'home-icon');
      if (b.icon) {
        const img = new Image();
        img.src = thumb(b.icon);
        img.alt = '';
        ic.append(img);
      } else {
        ic.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true">${icon}</svg>`;
      }
      a.append(ic, el('span', 'home-label', b.label || label));
      if (b.text) a.append(el('span', 'home-text', b.text));
      wrap.append(a);
    });
  wrap.style.setProperty('--n', wrap.children.length || 1);
}

// ---------- Blog ----------
const fmtDate = (d) => {
  const t = new Date(d);
  return isNaN(t) ? '' : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

// Post text comes from the admin's rich-text editor (HTML). Strip anything
// that could run code, and fix image paths so they work on any domain.
function cleanHTML(html) {
  const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
  doc.querySelectorAll('script, style, iframe, object, embed, form, link, meta').forEach((n) => n.remove());
  doc.querySelectorAll('*').forEach((n) => {
    [...n.attributes].forEach((a) => {
      if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name);
    });
    if (n.tagName === 'IMG') n.setAttribute('src', src(n.getAttribute('src')));
    if (n.tagName === 'A' && /^https?:/.test(n.getAttribute('href') || '')) {
      n.target = '_blank';
      n.rel = 'noopener';
    }
  });
  return doc.body.innerHTML;
}

async function renderBlog() {
  const wrap = $('.posts');
  // blog-index.json is generated by the build from content/blog/*.json
  const posts = await fetch('content/blog-index.json').then((r) => r.json()).catch(() => []);
  if (!posts.length) {
    wrap.className = 'empty';
    wrap.textContent = 'The first posts are coming soon.';
    return;
  }
  posts.forEach((p) => {
    const card = el('a', 'course post-card');
    card.href = 'post.html?p=' + encodeURIComponent(p.slug);
    if (p.cover) {
      const img = new Image();
      img.src = thumb(p.cover);
      img.alt = '';
      img.loading = 'lazy';
      card.append(img);
    }
    const body = el('div', 'course-body');
    if (p.date) body.append(el('p', 'course-meta', fmtDate(p.date)));
    body.append(el('h2', '', p.title));
    if (p.excerpt) body.append(el('p', 'course-desc', p.excerpt));
    body.append(el('span', 'btn', 'Read post'));
    card.append(body);
    wrap.append(card);
  });
}

async function renderPost() {
  const box = $('.post');
  const id = new URLSearchParams(location.search).get('p') || '';
  const post = /^[\w-]+$/.test(id) ? await fetch(`content/blog/${id}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
  if (!post || post.draft) {
    box.className = 'post empty';
    box.textContent = 'Sorry, that post couldn’t be found.';
    return;
  }
  document.title = `${post.title} — Jack Bronziet`;
  const head = el('header', 'post-head');
  if (post.date) head.append(el('p', 'course-meta', fmtDate(post.date)));
  head.append(el('h1', '', post.title || ''));
  box.append(head);
  if (post.cover) {
    const fig = el('figure', 'post-fig wide');
    const img = new Image();
    img.src = src(post.cover);
    img.alt = '';
    fig.append(img);
    box.append(fig);
  }
  (post.body || []).forEach((b) => {
    if (b._block === 'photo' && b.image) {
      const fig = el('figure', 'post-fig' + (b.wide ? ' wide' : ''));
      const img = new Image();
      img.src = src(b.image);
      img.alt = b.caption || '';
      img.loading = 'lazy';
      fig.append(img);
      if (b.caption) fig.append(el('figcaption', '', b.caption));
      box.append(fig);
    } else if (b._block === 'text' && b.text) {
      const t = el('div', 'post-text');
      t.innerHTML = cleanHTML(b.text);
      box.append(t);
    }
  });
}

// ---------- Prints ----------
const printItems = (c) => (c.items || []).filter((it) => it.title && it.image);

function printsOff(box) {
  // Page is switched off in the admin: keep it out of search results and say so.
  const robots = el('meta');
  robots.name = 'robots';
  robots.content = 'noindex';
  document.head.append(robots);
  box.className = 'empty';
  box.append(el('p', '', 'Prints aren’t available just yet. If you’re interested in buying one, please get in touch.'));
  const a = el('a', 'btn', 'Get in touch');
  a.href = 'contact.html';
  box.append(a);
}

function renderPrints(c) {
  const wrap = $('.prints');
  $$('[data-bind-prints]').forEach((e) => (e.textContent = c[e.dataset.bindPrints] || ''));
  if (!c.enabled) return printsOff(wrap);
  const items = printItems(c);
  if (!items.length) {
    wrap.className = 'empty';
    wrap.textContent = 'New prints coming soon.';
    return;
  }
  items.forEach((it) => {
    const card = el('a', 'print-card');
    card.href = 'print.html?p=' + slug(it.title);
    const img = new Image();
    img.src = thumb(it.image);
    img.alt = it.title;
    img.loading = 'lazy';
    const body = el('div', 'print-card-body');
    body.append(el('h2', '', it.title));
    if (it.soldOut) body.append(el('p', 'print-price', 'Sold out'));
    else if (it.price) body.append(el('p', 'print-price', it.price));
    card.append(img, body);
    wrap.append(card);
  });
}

function renderPrint(c) {
  const box = $('.print-detail');
  if (!c.enabled) {
    $('.back-link').hidden = true;
    return printsOff(box);
  }
  const want = new URLSearchParams(location.search).get('p');
  const it = printItems(c).find((x) => slug(x.title) === want);
  if (!it) {
    box.className = 'empty';
    box.textContent = 'Sorry, that print couldn’t be found.';
    return;
  }
  document.title = `${it.title} — Prints — Jack Bronziet`;

  const img = new Image();
  img.src = src(it.image);
  img.alt = it.title;
  const figure = el('figure', 'print-img');
  figure.append(img);

  const info = el('div', 'print-info');
  info.append(el('h1', '', it.title));
  const sizes = (it.sizes || []).filter((x) => x.size);
  const priceEl = el('p', 'print-price', it.soldOut ? 'Sold out' : it.price || '');
  info.append(priceEl);
  String(it.description || '')
    .split(/\n\s*\n/)
    .forEach((para) => para.trim() && info.append(el('p', 'print-desc', para.trim())));

  let select;
  if (sizes.length && !it.soldOut) {
    const label = el('label', 'print-size', 'Size');
    select = el('select');
    sizes.forEach((x, i) => {
      const o = el('option', '', x.price ? `${x.size} — ${x.price}` : x.size);
      o.value = i;
      select.append(o);
    });
    label.append(select);
    info.append(label);
  }

  const buy = el('a', 'btn btn-solid');
  if (it.soldOut) {
    buy.textContent = 'Enquire about this print';
    buy.href = 'contact.html?print=' + encodeURIComponent(it.title);
  } else if (it.shopifyUrl) {
    // Later: each print links to its Shopify product page.
    buy.textContent = 'Buy this print';
    buy.href = it.shopifyUrl;
    buy.target = '_blank';
    buy.rel = 'noopener';
  } else {
    buy.textContent = 'Enquire to buy';
    const update = () => {
      const size = select ? sizes[select.value] : null;
      const q = new URLSearchParams({ print: it.title });
      if (size) q.set('size', size.price ? `${size.size} (${size.price})` : size.size);
      buy.href = 'contact.html?' + q;
    };
    if (select) select.onchange = update;
    update();
  }
  info.append(buy);
  if (!it.shopifyUrl && !it.soldOut && c.buyText) info.append(el('p', 'print-note', c.buyText));
  if (it.details) {
    info.append(el('h2', '', 'Print details'));
    info.append(el('p', 'print-desc', it.details));
  }
  box.append(figure, info);
}

function renderCourses(c) {
  const wrap = $('.courses');
  const items = c.items || [];
  wrap.hidden = !items.length;
  const box = $('.interest');
  box.append(el('h2', '', c.interestTitle || 'Interested?'));
  if (c.interestText) box.append(el('p', 'lead', c.interestText));
  const cta = el('a', 'btn', 'Register your interest');
  cta.href = 'contact.html?interest=courses';
  box.append(cta);
  items.forEach((it) => {
    const card = el('article', 'course');
    if (it.image) {
      const img = new Image();
      img.src = thumb(it.image);
      img.alt = it.title || '';
      img.loading = 'lazy';
      card.append(img);
    }
    const body = el('div', 'course-body');
    const meta = [it.dates, it.price].filter(Boolean).join(' · ');
    body.append(el('h2', '', it.title || ''));
    if (meta) body.append(el('p', 'course-meta', meta));
    body.append(el('p', 'course-desc', it.description || ''));
    const btn = el('a', 'btn', 'Enquire');
    btn.href = 'contact.html?course=' + encodeURIComponent(it.title || '');
    body.append(btn);
    card.append(body);
    wrap.append(card);
  });
}

function renderContact(site) {
  if (site.email) {
    $('.email-link').href = 'mailto:' + site.email;
    $('.email-link').textContent = site.email;
  }
  if (site.instagram) $('.insta-link').href = site.instagram;
  else $('.insta-link').hidden = true;
  if (!(site.showContactForm && site.email)) return;

  const form = $('.contact-form');
  form.hidden = false;
  const course = new URLSearchParams(location.search).get('course');
  const interest = new URLSearchParams(location.search).get('interest');
  const print = new URLSearchParams(location.search).get('print');
  const size = new URLSearchParams(location.search).get('size');
  if (print) form.message.value = `Hi Jack, I'd like to buy a print of "${print}"${size ? `, size ${size}` : ''}.\n\n`;
  else if (course) form.message.value = `Hi Jack, I'm interested in the "${course}" course.\n\n`;
  else if (interest) form.message.value = `Hi Jack, I'd like to register my interest in your courses and workshops.\n\n`;

  // Sent via Web3Forms when an access key is set in Site info (fast, free),
  // otherwise via FormSubmit (no setup, but slower; first message triggers
  // a one-off "activate" email to Jack's inbox).
  form.onsubmit = async (e) => {
    e.preventDefault();
    const status = $('.form-status');
    const btn = $('button', form);
    btn.disabled = true;
    btn.textContent = 'Sending…';
    status.textContent = '';
    try {
      const data = Object.fromEntries(new FormData(form));
      const subject = print ? `Print enquiry: ${print}` : course ? `Course enquiry: ${course}` : interest ? 'Course interest' : 'New message from your website';
      const web3 = (site.formKey || '').trim();
      const url = web3 ? 'https://api.web3forms.com/submit' : 'https://formsubmit.co/ajax/' + encodeURIComponent(site.email);
      const payload = web3
        ? { access_key: web3, subject, from_name: site.name + ' website', name: data.name, email: data.email, message: data.message, botcheck: data._honey }
        : { ...data, _subject: subject };
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(25000),
      });
      const res = await r.json().catch(() => ({}));
      // Both services can reply 200 while rejecting a message, so check "success".
      if (!r.ok || String(res.success) !== 'true') throw new Error(res.message || `HTTP ${r.status}`);
      form.reset();
      status.textContent = 'Thanks — your message has been sent.';
    } catch (err) {
      console.warn('Contact form failed:', err.message);
      status.textContent = '';
      const a = el('a', '', site.email);
      a.href = 'mailto:' + site.email;
      status.append('Sorry, that didn’t send. Please email ', a, ' directly.');
    }
    btn.textContent = 'Send message';
    btn.disabled = false;
  };
}

function setupGallery(photos) {
  const grid = $('.grid');
  const bar = $('.filters');

  // Filter buttons come from the tags actually in use, most-used first
  const counts = {};
  photos.forEach((p) => (p.tags || []).forEach((t) => (counts[norm(t)] = (counts[norm(t)] || 0) + 1)));
  const tags = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);

  const mk = (label, tag, n) => {
    const b = el('button');
    b.type = 'button';
    b.dataset.tag = tag;
    b.append(el('span', '', label), el('span', 'count', n));
    b.onclick = () => toggleTag(tag);
    bar.appendChild(b);
  };
  mk('All', '', photos.length);
  tags.forEach((t) => mk(t, t, counts[t]));

  const figs = photos.map((p, i) => {
    const f = el('figure');
    const img = new Image();
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = p.title || `${(p.tags || []).join(', ')} photograph`;
    img.onload = () => img.classList.add('loaded');
    img.onerror = () => { if (img.src.includes('thumbs/')) img.src = src(p.image); };
    img.src = thumb(p.image);
    f.appendChild(img);
    if (p.title) f.appendChild(el('figcaption', '', p.title));
    f.onclick = () => openLightbox(i);
    grid.appendChild(f);
    return f;
  });

  // Several filters can be on at once: a photo shows if it has ANY selected tag.
  // "All" clears the selection.
  let selected = [];
  let visible = photos.map((_, i) => i);
  function toggleTag(tag) {
    if (!tag) selected = [];
    else if (selected.includes(tag)) selected = selected.filter((t) => t !== tag);
    else selected = [...selected, tag];
    applyFilter();
  }
  function applyFilter() {
    $$('button', bar).forEach((b) => {
      const on = b.dataset.tag ? selected.includes(b.dataset.tag) : !selected.length;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on);
    });
    visible = [];
    photos.forEach((p, i) => {
      const show = !selected.length || (p.tags || []).some((t) => selected.includes(norm(t)));
      figs[i].hidden = !show;
      if (show) visible.push(i);
    });
    const hash = selected.map(encodeURIComponent).join(',');
    history.replaceState(null, '', hash ? '#' + hash : location.pathname);
  }
  selected = decodeURIComponent(location.hash.slice(1)).split(',').filter((t) => counts[t]);
  applyFilter();

  // Lightbox — steps through whichever photos are currently filtered
  const lb = $('.lightbox');
  const lbImg = $('img', lb);
  let pos = 0;
  function show() {
    const p = photos[visible[pos]];
    lbImg.src = src(p.image);
    lbImg.alt = p.title || '';
    $('figcaption', lb).textContent = p.title || '';
    [1, -1].forEach((d) => { new Image().src = src(photos[visible[(pos + d + visible.length) % visible.length]].image); });
  }
  function openLightbox(i) {
    pos = visible.indexOf(i);
    show();
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; };
  const step = (d) => { pos = (pos + d + visible.length) % visible.length; show(); };
  $('.lb-close').onclick = close;
  $('.lb-prev').onclick = (e) => { e.stopPropagation(); step(-1); };
  $('.lb-next').onclick = (e) => { e.stopPropagation(); step(1); };
  lb.onclick = (e) => { if (e.target === lb) close(); };
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  let x0 = null;
  lb.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
    x0 = null;
  });
}

// Discourage saving images: no right-click menu, dragging, long-press save,
// or Ctrl/Cmd+S / Ctrl/Cmd+P. (Screenshots can't be blocked by any website.)
function protectImages() {
  const guarded = (t) => t instanceof Element && t.closest('img, figure, .about-img, .course, .lightbox, .grid, .print-card, .hero, .post');
  document.addEventListener('contextmenu', (e) => { if (guarded(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (guarded(e.target)) e.preventDefault(); });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && ['s', 'p'].includes(e.key.toLowerCase())) e.preventDefault();
  });
}
protectImages();

load().catch((err) => {
  console.error(err);
  $('main').prepend(el('p', 'section', 'Could not load content.'));
});
