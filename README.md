# lucybloomfield.com.au

A plain HTML site with no build step. Vercel (project `personal-site` in the Magic Marketer team)
deploys every push to `master` to [www.lucybloomfield.com.au](https://www.lucybloomfield.com.au).
The bare domain redirects to `www`. DNS is at iWantMyName: `A @ 216.150.1.1` and
`CNAME www → 9d9fffb2c6804f71.vercel-dns-016.com.`

## Right now: coming soon mode

The live site shows only a coming soon page. Every other address shows it too, via `404.html`.
The full site is in `wip/`, and `.vercelignore` keeps that folder from being published.

| Path | What it is |
| --- | --- |
| `index.html`, `404.html` | The coming soon page (live). |
| `middleware.js` | DataFast bot tracking (see below). |
| `robots.txt`, `sitemap.xml` | For search engines and AI crawlers. |
| `wip/` | The full site: `index.html`, `create-and-sell.html`, `work-with-me.html` and `img/`. **Not published.** |
| `.vercelignore` | Tells Vercel what *not* to publish (`wip/`, `drafts/`, `scripts/`, ...). |
| `_config.yml`, `CNAME` | Left over from GitHub Pages hosting. Safe to delete once GitHub Pages is switched off. |
| `drafts/` | Design mockups. Ignored by git. |
| `scripts/` | Preview server, image tools and deploy script. |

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
in `wip/`. Only the website hides it.

## Preview locally

```bash
npm run dev
```

- Coming soon page: http://localhost:4000
- Full site (unpublished): http://localhost:4000/wip/

Pages reload by themselves each time you save. Nothing needs installing beyond Node.

## Swap in a new design export

Copy the export over the page it replaces in `wip/` (keeping the filename), then run:

```bash
npm run images
```

That moves base64-embedded images into `wip/img/`, named after their alt text.

To recolour logos to the site's ink colour:

```bash
python3 scripts/process-logos.py path/to/folder-of-pngs
```

## Deploy

```bash
npm run deploy -- "What changed"
```

This commits everything, pushes to `master` and waits until Vercel has deployed it.

## Launching the full site later

Move the contents of `wip/` back to the root (replacing the coming soon `index.html`), delete
`404.html` or turn it into a real "page not found" page, remove `wip/` from `.vercelignore`, then deploy.
