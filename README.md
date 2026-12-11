# WallDrop4K

Live site: **https://walldrop4k.site**

This site is built with **Eleventy** (a static site generator) and edited through
**Decap CMS** (a free content editor that runs in your browser at `/admin`).
You never hand-write HTML pages — you fill in a form, and the page gets
built for you automatically.

If you're new to all of this, read this file top to bottom once. It's written
for a beginner, not a developer.

## What it looks like

Desktop — the homepage "Latest drops" grid:

![WallDrop4K homepage on desktop, showing the Latest drops grid](docs/screenshots/home-grid.webp)

Desktop — a wallpaper page, with resolution, file size and the download button:

![A WallDrop4K wallpaper page showing resolution, file size, format and the Download 8K button](docs/screenshots/wallpaper-page.webp)

Phone — the homepage with the Phone / Desktop switch:

<img src="docs/screenshots/mobile-home.webp" alt="WallDrop4K homepage on a phone, with the Phone and Desktop switch" width="260">

(These images live in `docs/screenshots/` and are only used by this README, not by the site.)

---

## 1. How the pieces fit together

- **`src/`** — everything the site is built from: templates, page content,
  and the wallpaper/article data files.
- **`src/wallpapers/`** — one file per wallpaper. Each file is the *data* for
  that wallpaper (title, category, tags, description...). Eleventy turns every
  one of these into a real page automatically. Resolution, file size, format
  and the SD/HD/Full HD/2K/4K/8K label are worked out from the image itself
  at build time, so you only need to upload the image.
- **`src/articles/`** — same idea, one file per journal article.
- **`src/_data/categories.json`** — the list of categories (4K, Gaming,
  iPhone, etc). The nav menu, the footer, and the category pages are all
  generated from this one file — edit a category here and it updates
  everywhere at once.
- **`src/_data/site.json`** — the site address, the author/operator name and
  the Google Analytics ID.
- **`src/_data/settings.json`** — title, tagline, description, contact email
  and social links (these are also editable from **Site Settings** in the CMS).
- **`src/_data/features.json`** — on/off switches for parts of the site that
  aren't ready yet. Right now `newsletterEnabled` is `false`, which hides the
  newsletter signup band everywhere.
- **`src/_headers`** and **`src/_redirects`** — Cloudflare Pages reads these
  for caching/security headers and for old-URL redirects. Add a line to
  `_redirects` whenever a page's address changes, so old links keep working.
- **`src/admin/`** — the CMS. This is the form-based editor you'll actually
  use day to day, instead of touching files directly.
- **`cms-auth/`** — the small Cloudflare Worker that makes "Login with GitHub"
  work in the CMS (see section 4).
- **`functions/_middleware.js`** — a Cloudflare Pages Function that redirects
  the default `walldrop-site.pages.dev` address to `walldrop4k.site`, so only
  one address ever gets indexed by Google.
- **`drafts/`** — loose notes that are not part of the site.
- **`_site/`** — the finished website, built automatically from everything
  above. You never edit this folder by hand — it gets regenerated every time
  you (or Cloudflare) run a build. It's not saved in git.

---

## 2. Preview the site on your own computer

You only need to do the install step once.

**One-time setup:**

1. Install [Node.js](https://nodejs.org) (the LTS version) if you don't have
   it already.
2. Open a terminal in this project folder and run:
   ```
   npm install
   ```
   This downloads Eleventy and its dependencies into a `node_modules`
   folder. It can take a minute.

**Every time you want to preview the site:**

```
npm start
```

This builds the site and opens a local server. Open the address it prints
(usually `http://localhost:8080`) in your browser. Leave the terminal
running — as you or anyone else edits a file, the page refreshes itself
automatically. Press `Ctrl+C` in the terminal to stop it.

If you just want to build the site once without previewing it, run:

```
npm run build
```

The finished site appears in the `_site` folder.

---

## 3. Hosting: Cloudflare Pages

The site is hosted on a Cloudflare Pages project called **walldrop-site**,
connected to this GitHub repository (`craftedbysaad/walldrop-site`).

Current settings in the Cloudflare dashboard (**Workers & Pages →
walldrop-site → Settings**):

- **Production branch:** `main`
- **Build command:** `npx @11ty/eleventy` (this does the same thing as
  `npm run build`)
- **Build output directory:** `_site`
- **Custom domain:** `walldrop4k.site` (DNS is managed in the same
  Cloudflare account)

Every time `main` on GitHub changes — including when the CMS saves an edit —
Cloudflare automatically rebuilds and redeploys within a minute or two. You
don't have to trigger anything by hand.

The `main` branch has a GitHub rule (`protect-main`) that blocks force-pushes
and branch deletion. Normal commits, and saves from the CMS, are not blocked.

`robots.txt` is generated by `src/robots.njk`. Cloudflare also adds its own
managed block of rules in front of it (it tells AI-training crawlers not to
copy the site), so the live file is a little longer than what's in this repo.

---

## 4. The CMS and how login works

The CMS lives at **https://walldrop4k.site/admin/**. Saving an entry commits
it straight to `main`, and Cloudflare rebuilds the site.

Logging in uses GitHub. Cloudflare Pages doesn't include the login middleware
that Netlify used to provide, so this repo has its own small Cloudflare
Worker for it, in the **`cms-auth/`** folder (named `walldrop4k-cms-auth` in
Cloudflare). It only starts a login for requests coming from
`https://walldrop4k.site`, and after login it checks that the GitHub account
actually has push access to this repository.

- Only people with write access to this repository can save changes. To let
  someone edit the site, add them as a collaborator on the repository.
- `src/admin/config.yml` points at the Worker with `base_url`, and at this
  repository with `repo: craftedbysaad/walldrop-site`.
- The Worker's own settings (GitHub OAuth App ID and secret, the site address
  and the repository name) are kept in Cloudflare, not in this repo. See
  `cms-auth/README.md`.
- If the GitHub account name or the repository name ever changes again, update
  it in three places: `repo:` in `src/admin/config.yml`, `GITHUB_REPO` in
  `cms-auth/wrangler.toml`, and the `GITHUB_REPO` variable on the Worker in the
  Cloudflare dashboard.

### Using the CMS day to day

1. Go to `https://walldrop4k.site/admin/` and log in with GitHub.
2. You'll see three sections in the sidebar: **Wallpapers**, **Articles**,
   and **Site Settings**.
3. To add a wallpaper: click **Wallpapers → New Wallpaper**, fill in the
   form (title, whether it's Desktop or Mobile, the category, tags, a short
   description) and upload the image.
4. Click **Save**. It publishes immediately — there is no draft step. (If
   more than one person ever starts editing and you want a draft/review step
   before things go live, switch `publish_mode` back to `editorial_workflow`
   in `src/admin/config.yml`.)

### What happens automatically when you add a wallpaper

You don't need to touch any other file. Adding one wallpaper through the CMS
automatically:

- Creates its own page at `/wallpaper/<its-name>/`
- Makes the card thumbnails (WebP) for the grids at build time
- Shows up on its category page (matched by the "Format" + "Subcategory"
  fields you picked)
- Appears in "Latest drops" on the homepage (newest first)
- Appears in "Trending now" on the homepage, if you switched on the
  "Trending" toggle
- Gets added to `sitemap.xml` automatically, with an image sitemap entry
- Gets added to `feed.xml` (the RSS feed of the newest 50 wallpapers, which Pinterest can use)
- Gets a small piece of invisible "ImageObject" metadata (JSON-LD) that
  helps Google understand it's a wallpaper

Adding a category is the one thing that still means editing a file directly
— open `src/_data/categories.json` and add an entry to the `desktop` or
`mobile` list. Everything that reads from it (nav, footer, category pages)
will pick it up automatically the next time the site builds.

---

## 5. Google Analytics

Google Analytics 4 is switched on. The measurement ID is the `GA_ID` field in
`src/_data/site.json`, and every page already has the tracking code in place.
To use a different Analytics property, change that one value.

---

## 6. The site address (the `url` field)

`src/_data/site.json` has `"url": "https://walldrop4k.site"`. Every URL the
site generates — canonical links, `sitemap.xml`, `robots.txt`, `feed.xml`, the
Open Graph preview image/link used when a page is shared, the structured data
on wallpaper/article pages, and the contact form's post-submit redirect — is
built from this one field.

If the domain ever changes, update this one field and everything above
updates on the next build.

(The `site_url` / `display_url` lines near the top of `src/admin/config.yml`
are a separate, smaller thing — they only affect the CMS's own "view live"
links, and are kept matching the same address. Update them too if you switch
domains.)

---

## 7. The contact form (Web3Forms)

The contact page's form posts to **Web3Forms**, a free service that emails you
form submissions without needing any backend code of your own. The form's
public access key is in `src/contact.njk` (this kind of key is designed to
sit in the page; it is not a secret). Submissions are sent to the email
address the key is registered to at web3forms.com.

A visitor who submits the form lands on the "Message sent" thank-you page. The
form also has a hidden spam trap field (`botcheck`) that real visitors never
see or fill in.

---

## 8. A note on the design

The visual design (colors, spacing, glass effects, tabs, grids) lives
entirely in `src/style.css` and `src/script.js`. None of the content changes
you make through the CMS can affect the design; the templates in
`src/_includes/` control layout, and the stylesheet controls appearance.

Two things in `src/script.js` are saved in each visitor's own browser, not on
the server:

- **Phone / Desktop switch** (`walldrop_device`) — phone visitors see mobile
  wallpapers first; desktop wallpapers are one tap away.
- **Favorites** (`walldrop_favorites`) — the Save heart on each card. There
  are no accounts.
