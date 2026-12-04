# Jack Bronziet — Photography site

A simple, fast portfolio site with four pages:

- **Home** (`index.html`) — full-screen photo slideshow with boxes linking to the main sections
- **Portfolio** (`portfolio.html`) — one big gallery with filter buttons (Mountains, Water, Trees, Wildlife, Mist…)
- **About** (`about.html`)
- **Blog** (`blog.html`, posts open in `post.html`)
- **Courses** (`courses.html`) — workshops/courses, each with an *Enquire* button that pre-fills the contact form
- **Contact** (`contact.html`) — email, Instagram and a contact form

- **Hosting:** GitHub Pages (free)
- **Editing:** [Pages CMS](https://pagescms.org) (free) — a friendly web editor, no code needed
- **All content lives in** `content/photos.json`, `content/site.json` and `content/courses.json`, plus photos in `images/`

---

## For Jack: editing the site

1. Go to **https://app.pagescms.org** and sign in with GitHub.
2. Open the site's repository. Sections in the sidebar:
   - **Home page** — *Slideshow photos*: pick several photos (they fade from one to the next in that order); *Seconds each photo stays on screen*; *Boxes*: choose what each box links to (Blog, Portfolio, Courses, Prints, About or Contact), its title, a short line, and an optional icon photo. Top of the list is the left box; drag to reorder, add or remove boxes.
   - **Blog** — click *Add an entry* for a new post. Give it a title, date and cover photo, then build the post from blocks: *Text* (with bold, italics, headings, links and lists) and *Photo* (with an optional caption, and *Wide* to let it run wider than the text). Drag blocks to put photos exactly where you want them. Tick *Draft* to keep a post off the site while you work on it. An *Example post* draft is there to show how it works — delete it whenever you like.
   - **Photos** — the gallery. Each photo has:
     - *Photo* — upload a new one or choose an existing one
     - *Title* — optional; shown on hover and in the full-screen view
     - *Tags* — one per line, e.g. `mountains`, `mist`. **Filter buttons are created automatically from the tags you use**, so adding a new tag like `snow` instantly creates a "Snow" filter. Keep spelling consistent.
     - *Hide this photo* — takes it off the site without deleting it
     - Drag photos up/down to change the order (top of the list = top of the page).
   - **Site info** — name, tagline, About text and photo, email, Instagram, contact form on/off.
   - **Courses** — the intro text and the list of courses (title, dates, price, description, photo). Remove them all and the page shows a "coming soon" message instead.
   - **Prints** — the *Show the Prints page* switch at the top puts the page live (and adds "Prints" to the menu); switch it off to hide it again. Add prints with a photo, title, price, optional sizes with their own prices, a description and print details. Each print gets its own page with an *Enquire to buy* button that pre-fills the contact form. Paste a **Shopify link** into a print and its button becomes *Buy this print* and goes straight to Shopify. Tick *Sold out* to stop sales of one print.
3. Click **Save**. The live site updates about a minute later.

Upload photos at full size if you like — they're automatically resized for the web (2400px, plus small thumbnails for the grid).
Exporting at ~2400px on the long edge first keeps the repository smaller, though.

**Contact form:** messages are delivered to the email in *Site info* via [FormSubmit](https://formsubmit.co) (free, no account).
The very first message sent triggers a one-off "Activate form" email to that inbox — click the link in it and you're set.

---

## Setup (one-off)

1. Create a GitHub repository (e.g. `jackbronziet`) and push this folder to the `main` branch.
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds and publishes on every push/save.
   The site will be at `https://<github-username>.github.io/<repo-name>/`.
4. Give Jack access: either create the repo under his GitHub account, or add him as a collaborator.
5. **Custom domain (optional):** buy a domain (~£10/yr), add it under Settings → Pages → Custom domain, and point the DNS as GitHub instructs.

## Local development

```bash
npm install
npm run preview   # builds to _site/ and serves it at http://localhost:8080
```

`npm run dev` serves the raw source without building (full-size images, no thumbnails).

## How it works

- `index.html`, `about.html`, `courses.html`, `contact.html` + `style.css` + `app.js` — plain static site, no framework. `app.js` builds the shared navigation/footer and fills each page from the JSON files in `content/`.
- `scripts/build.mjs` — copies the site to `_site/`, resizes images (max 2400px) and generates 900px thumbnails into `_site/thumbs/`.
- `.pages.yml` — defines the editing forms in Pages CMS.
