# Quantum Electronics group website

A static site: plain HTML and CSS, no framework, generated from a few JSON files.

- **Editing:** through web forms at [app.pagescms.org](https://app.pagescms.org) (Pages CMS).
  See [EDITING.md](EDITING.md) for the one-time setup and day-to-day editing.
- **Publishing:** every save on GitHub runs `.github/workflows/deploy.yml`, which builds the
  pages and publishes them with GitHub Pages. Nothing needs to be run by hand.

## Where things are

| Path | What it is |
| --- | --- |
| `content/news.json` | News items (any order; the site shows the newest first) |
| `content/publications.json` | Journal articles |
| `content/team.json` | PI, current members, alumni |
| `content/research.json` | Research introduction, areas (groups) and themes |
| `content/home.json` | Front-page headline and text |
| `content/photos.json` | The front-page slideshow and the photo at the top of each page |
| `content/site.json` | Address, phone numbers, page introductions |
| `.pages.yml` | Defines the Pages CMS editing forms for the files above |
| `assets/` | Styles, photos, portraits, research art |
| `tools/build.mjs` | Turns `content/*.json` into the `*.html` pages |
| `tools/art.mjs` | Generates the research art in `assets/art/` |

Text fields accept a little HTML: `MoS<sub>2</sub>` for subscripts, `<b>137</b>` for bold.
Image sizes are read from the files, so a new photo only needs to be uploaded and selected.

## Working on your own computer (optional)

```bash
node tools/build.mjs
```

```bash
node tools/serve.mjs
```

Then open http://localhost:4173. The generated `*.html` files are not stored in Git; GitHub
rebuilds them on every change.
