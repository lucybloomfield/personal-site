# lucybloomfield.com.au

A plain HTML site with no build step. GitHub Pages publishes the `master` branch to
[www.lucybloomfield.com.au](https://www.lucybloomfield.com.au).

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `create-and-sell.html`, `work-with-me.html` | The three pages. Styles live inside each page. |
| `img/` | Every image used by the pages. |
| `CNAME` | Connects the custom domain. **Don't delete it** or the domain stops working. |
| `scripts/` | Preview server, image extractor and deploy script. Not part of the site design. |

## Preview locally

```bash
npm run dev
```

Open http://localhost:4000. The page reloads by itself each time you save a file.
Nothing needs installing beyond Node.

## Swap in a new design export

Design tools often export one self-contained HTML file with the images embedded as base64.
Copy it over the page it replaces (keeping the page's filename), then run:

```bash
npm run images
```

That moves the embedded images into `img/`, named after their alt text, and points the page at
them. Deploying also does this automatically.

## Deploy

```bash
npm run deploy -- "What changed"
```

This commits everything, pushes to `master` and waits until GitHub Pages has published it.
It refuses to run from another branch or if `CNAME` is missing.
