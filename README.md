# lucybloomfield.com.au

A plain HTML site with no build step. Vercel (project `personal-site` in the Magic Marketer team)
deploys every push to `master` to [www.lucybloomfield.com.au](https://www.lucybloomfield.com.au).
The bare domain redirects to `www`. DNS is at iWantMyName: `A @ 216.150.1.1` and
`CNAME www → 9d9fffb2c6804f71.vercel-dns-016.com.`

## What's where

The full site is live. Every page sits at the root and links to the others with plain relative links;
`vercel.json` turns on clean URLs, so `/about.html` is served as `/about`.

| Path | What it is |
| --- | --- |
| `index.html`, `about.html`, `work-with-me.html`, `products.html`, `collaborate.html` | The site's pages. |
| `privacy.html`, `terms.html` | Legal pages (live at `/privacy` and `/terms`). |
| `404.html` | The "page not found" page. It uses root-relative links (`/about`, `/img/...`) so it works at any address. |
| `paper.css`, `delights.js`, `img/` | Shared styles, small interactions and images (only images the pages use). |
| `analytics.js` | Google Analytics and Meta Pixel. Only runs on the live domain, never in local previews. |
| `img/share/` | Link preview images (1200x630) for each page. |
| `api/` | Vercel Function for the pitch and 1:1 forms (see below). |
| `middleware.js` | DataFast bot tracking (see below). |
| `robots.txt`, `sitemap.xml` | For search engines and AI crawlers. |
| `wip/` | Work in progress. **Not published** (`.vercelignore`). |
| `drafts/` | Design mockups. Ignored by git. |
| `scripts/` | Preview server, image tool and deploy script. |

## Analytics and bot tracking

- **Visitors:** the DataFast script in each page's `<head>` (website ID `dfid_rIoPOWcxVZrWQAJnQQcKE`).
- **AI crawlers and search bots** (GPTBot, ClaudeBot, PerplexityBot, Googlebot...) don't run JavaScript,
  so `middleware.js` reports their page requests to DataFast from Vercel's servers. They appear in the
  **Bot traffic** card in DataFast. Humans and static files are skipped, and any failure is ignored, so
  the site is never affected. DataFast only counts real crawlers (it checks their IP addresses), so a
  fake test request won't show up there.
- To check it's running: `curl -sI -A "GPTBot/1.2" https://www.lucybloomfield.com.au/` should include
  `x-datafast-bot: reported`.

Note: the repo itself is public on GitHub, so anyone browsing the repository can still see what's
in `wip/` and in the git history (including the old coming soon page). Only the website hides them.

## Pitch and 1:1 enquiry forms

`collaborate.html` (brands, speaking, podcasts, press) and the 1:1 enquiry form on
`work-with-me.html` post to `api/pitch.mjs`, which emails the message to you through Resend
with Reply-To set to the sender.

- Needs `RESEND_API_KEY` and `PITCH_TO_EMAIL` (the inbox pitches go to) in the Vercel project's
  environment variables. The address is kept out of the code because this repo is public.
- Optional `PITCH_FROM` overrides the default sender, `website@lucybloomfield.com.au`.

## Preview locally

```bash
npm run dev
```

- The site: http://localhost:4000

Pages reload by themselves each time you save. Nothing needs installing beyond Node.

## Swap in a new design export

Copy the export over the page it replaces (keeping the filename), then run:

```bash
npm run images
```

That moves base64-embedded images into `img/`, named after their alt text.

## Deploy

```bash
npm run deploy -- "What changed"
```

This commits everything, pushes to `master` and waits until Vercel has deployed it.
