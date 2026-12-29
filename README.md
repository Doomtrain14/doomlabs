# doomlabs.cc

Official static studio website for **Doomlabs** (`https://doomlabs.cc`), showcasing privacy-first native iOS and Android software products—starting with **Sanka** and **Piks**—and featuring **Kuro**, the flat-vector Doomlabs mascot.

## Stack

- **Astro 5** (`output: 'static'`) + **Tailwind CSS v4** + **TypeScript**
- **Self-hosted Outfit variable font** (`public/fonts/outfit_variable.ttf`) — zero external fonts or trackers
- **Static & portable `dist/` output** ready for Cloudflare Pages, GitHub Pages, Vercel/Netlify, or Docker + Nginx

## Commands

```bash
npm install
npm run dev              # Sync VERSION -> src/data/version.json and start dev server
npm run check            # TypeScript & Astro diagnostics
npm run releases:fetch   # Refresh src/data/releases.json from GitHub Releases
npm run build            # Auto-increments build in VERSION (major.minor.build) and builds dist/
npm run build:no-bump    # Builds dist/ without incrementing VERSION
npm run preview          # Preview the built static site locally
```

## Versioning

Versions follow `major.minor.build` in `VERSION`:
- Every `npm run build` automatically increments the `build` segment via `scripts/bump-version.mjs` and syncs `package.json` and `src/data/version.json`.
- Update `major` or `minor` manually in `VERSION` only when cutting a major/minor milestone.

## Brand Assets (Kuro Mascot)

- Vector marks: `public/brand/doomlabs-mark.svg`, `public/brand/doomlabs-mark-mono.svg`, `public/brand/doomlabs-wordmark.svg`
- Favicons & social card: `public/favicon.svg`, `public/favicon.ico`, `public/favicon-32.png`, `public/apple-touch-icon.png`, `public/og-image.png`
- Regenerate raster favicons and OpenGraph PNG after editing `public/favicon.svg`:

```bash
node scripts/render-brand-assets.mjs
```

## Swapping Real Piks Screenshots Later

`src/pages/piks/index.astro` and `src/pages/index.astro` currently render authentic Piks UI previews inside `<PhoneFrame>` via `<PiksMockScreen />`. Once you capture real `.webp` screenshots of Piks iOS and Piks Android:
1. Drop them into `public/apps/piks/` (e.g. `screen-ios.webp`, `screen-android.webp`).
2. Pass `src="/apps/piks/screen-ios.webp"` and `alt="..."` to `<PhoneFrame>` in `src/pages/piks/index.astro` and `src/pages/index.astro`.

## Portable Static Deployment

Because `npm run build` outputs a pure static site in `dist/`:
- **Cloudflare Pages**: Build command `npm run build:no-bump` (or `npm run build` if committing bumps in CI), build output directory `dist`, custom domain `doomlabs.cc`.
- **GitHub Pages**: Publish `dist/` via GitHub Actions `actions/deploy-pages` and add a `public/CNAME` file containing `doomlabs.cc`.
- **VPS (Nginx / Docker)**: Serve `dist/` with standard static file caching and `error_page 404 /404.html;`.
