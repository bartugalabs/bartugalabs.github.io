# Bartuga

Static marketing site for **Bartuga Labs s.r.o.** — cybersecurity, pentesting,
AI agent security and geointelligence. Live at [https://bartuga.com](https://bartuga.com).

Built with [Astro](https://astro.build) as a fully static site. No UI framework,
no database, no analytics and no third-party scripts.

## Stack

- Astro 7 static site generation, TypeScript strict.
- Hand-written CSS with custom properties in `src/styles/global.css`.
- Fonts self-hosted through Astro's Fontsource provider.
- Deployed to GitHub Pages by GitHub Actions, only when a release tag is pushed
  to `main`.

## Requirements

- Node.js `26.13.0` (pinned in `.node-version`; anything `>=22.23.4` should work).
- npm with the committed `package-lock.json`.

## Commands

```sh
npm ci
npm run dev          # or: astro dev --background
astro dev status     # also: astro dev logs, astro dev stop
npm run check        # astro check
npm run build        # production build to dist/
npm run preview      # preview the production build
```

Regenerate committed artifacts only when their inputs change:

```sh
node scripts/generate-europe-map.mjs   # src/data/europe.ts (hero map)
node scripts/generate-images.mjs       # og-image.png, apple-touch-icon.png
```

`generate-images.mjs` downloads brand fonts on first run and caches them in
`node_modules/.cache/bartuga-fonts`. Builds must never need the network.

## Project structure

```text
src/
├── data/site.ts        # all copy, nav, services, careers and contact details
├── layouts/Layout.astro
├── pages/
│   ├── index.astro
│   ├── careers.astro
│   ├── privacy-policy.astro
│   └── version.json.ts # deployment metadata endpoint
├── components/         # presentational section components
└── styles/global.css   # design tokens and shared primitives
public/                 # fixed URLs: favicons, manifest, CNAME, robots.txt
scripts/                # asset generation
docs/RELEASING.md       # versioning, releases and rollback
.github/workflows/      # CI and tag-triggered Pages deployment
```

## Deployment and releases

Pushes and pull requests targeting `main` run the `Validate` workflow: install
from the lockfile, type check and build. They do not deploy.

Production is deployed only when a `vMAJOR.MINOR.PATCH` tag is pushed. The
`Deploy to GitHub Pages` workflow checks out the tag, verifies that it matches
`package.json`, builds, uploads the Pages artifact and deploys it. Manual runs
accept a release tag, which also provides the rollback path.

```sh
npm version patch -m "chore(release): v%s"
git push origin main --follow-tags
gh release create v1.0.1 --generate-notes
```

The deployed version is available at:

```sh
curl -s https://bartuga.com/version.json
```

See [docs/RELEASING.md](docs/RELEASING.md) for the full versioning convention,
GitHub repository settings, verification steps and rollback instructions.

One-time repository setup:

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. **Custom domain:** `bartuga.com` (the committed `public/CNAME` binds Pages to it).
3. **Enforce HTTPS** once the certificate has been issued.

## Europe hero visual

The hero map geometry is generated from Natural Earth 1:50m admin-0 country data
([public domain](https://www.naturalearthdata.com/about/terms-of-use/)), packaged by
[`world-atlas`](https://github.com/topojson/world-atlas) and simplified with
[`topojson-simplify`](https://github.com/topojson/topojson-simplify). Regenerate it with:

```sh
node scripts/generate-europe-map.mjs
```

The generated `src/data/europe.ts` is committed, so builds do not need the data package.

## Images

Source artwork lives in `src/assets/` so Astro's `<Image />` component can resize and
re-encode it at build time. Files that must keep a fixed public URL (favicons, the web
manifest, the social card) stay in `public/`.

`public/og-image.png` and `public/apple-touch-icon.png` are generated from the artwork in
`src/assets/` plus the copy in `src/data/site.ts`. Regenerate them after changing the hero
copy or the logo:

```sh
node scripts/generate-images.mjs
```

The script downloads the brand fonts on first run and caches them in
`node_modules/.cache/bartuga-fonts`. Both outputs are committed, so builds need neither
the script nor the network.
