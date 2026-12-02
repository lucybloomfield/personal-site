# lucybloomfield.com.au

A plain HTML site with no build step. GitHub Pages publishes the `master` branch to
[www.lucybloomfield.com.au](https://www.lucybloomfield.com.au).

## Right now: coming soon mode

The live site shows only a coming soon page. Every other address shows it too, via `404.html`.
The full site is in `wip/`, and `_config.yml` keeps that folder from being published.

| Path | What it is |
| --- | --- |
| `index.html`, `404.html` | The coming soon page (live). |
| `wip/` | The full site: `index.html`, `create-and-sell.html`, `work-with-me.html` and `img/`. **Not published.** |
| `_config.yml` | Tells GitHub Pages what *not* to publish (`wip/`, `drafts/`, `scripts/`, ...). |
| `CNAME` | Connects the custom domain. **Don't delete it** or the domain stops working. |
| `drafts/` | Design mockups. Ignored by git. |
| `scripts/` | Preview server, image tools and deploy script. |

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

This commits everything, pushes to `master` and waits until GitHub Pages has published it.

## Launching the full site later

Move the contents of `wip/` back to the root (replacing the coming soon `index.html`), delete
`404.html` or turn it into a real "page not found" page, remove `wip/` from `_config.yml`, then deploy.
