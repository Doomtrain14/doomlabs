# doomlabs.cc

Official static studio website for **Doomlabs** (`https://doomlabs.cc`), showcasing privacy-first native iOS and Android software products—starting with **Sanka** and **Piks**—and featuring **Kuro**, the flat-vector Doomlabs mascot.

## Stack

- **Astro 5** (`output: 'static'`) + **Tailwind CSS v4** + **TypeScript**
- **Self-hosted fonts** in `public/fonts`: Dela Gothic One for headings, Zen Maru Gothic for text. No external fonts or trackers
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

## Design

Flat walls of colour, with Kuro living in them. No gradients, glass, shadows or card grids.

- **Walls**: set `data-field` (`blush`, `coral`, `blue`, `milk` or `ink`) on any element and the text, buttons and panels inside pick up matching colours, lights on or off. Defined in `src/styles/tokens.css`.
- **Kuro** (`src/components/Kuro.astro`): `mood` changes his face, `gaze` makes him follow the cursor, `peek` hooks his paws over the bottom edge. Put `data-boop` on a wrapper to make him pokeable.
- **Set pieces**, one per page: `CircleMap` and `VaultWall` (home), `TripReplay` (Sanka), `PhotoLock` and `InstallBoxes` (Piks), the tail (changelog), moods (about), doors (support), the reader (`LegalLayout`), the sitter (404).
- **Scripts** (`src/scripts`): `gaze.ts` (eyes), `lights.ts` (tail switch and theme), `sound.ts` (synthesised, off by default), `eggs.ts` (surprises).
- **Motion** answers something the visitor did. Everything has a calm version under `prefers-reduced-motion`, and pages read fine without scripts.

Settings are kept in `localStorage` as `doomlabs-theme` and `doomlabs-sound`. If you add another, update `src/pages/privacy.astro`.

## Brand Assets (Kuro Mascot)

- Vector marks: `public/brand/doomlabs-mark.svg`, `public/brand/doomlabs-mark-mono.svg`, `public/brand/doomlabs-wordmark.svg`
- Favicons & social card: `public/favicon.svg`, `public/favicon.ico`, `public/favicon-32.png`, `public/apple-touch-icon.png`, `public/og-image.png`
- The share image is drawn in `scripts/render-brand-assets.mjs`. Its lettering is stored as outlines in `scripts/og-lettering.json`, so it renders the same on any machine.
- Regenerate raster favicons and the share image after editing `public/favicon.svg` or the script:

```bash
node scripts/render-brand-assets.mjs
```

## Swapping Real Piks Screenshots Later

`src/pages/piks/index.astro` shows drawings of the app inside `<PhoneFrame>` via `<PiksMockScreen />`, captioned as drawings. Once you capture real `.webp` screenshots of Piks iOS and Piks Android:
1. Drop them into `public/apps/piks/` (e.g. `screen-ios.webp`, `screen-android.webp`).
2. Pass `src="/apps/piks/screen-ios.webp"` and `alt="..."` to `<PhoneFrame>` in `src/pages/piks/index.astro`, and change the captions.

## Portable Static Deployment

Because `npm run build` outputs a pure static site in `dist/`:
- **Cloudflare Pages**: Build command `npm run build:no-bump` (or `npm run build` if committing bumps in CI), build output directory `dist`, custom domain `doomlabs.cc`.
- **GitHub Pages**: Publish `dist/` via GitHub Actions `actions/deploy-pages` and add a `public/CNAME` file containing `doomlabs.cc`.
- **VPS (Docker + Pangolin)**: see below.

### Deploying to the VPS

The server keeps a clone of this repo in `/opt/doomlabs`. Docker builds the site there and serves it with nginx on `127.0.0.1:8070`, and Pangolin handles the domain and HTTPS. The server needs git and Docker, but not Node.

For every release, from this folder:

```powershell
npm run build            # bumps the version and catches errors before they reach the server
git add -A
git commit -m "Describe the change"
git push
ssh vps-contabo "cd /opt/doomlabs && git pull && docker compose up -d --build"
```

Run `npm run releases:fetch` before the build to pick up new Sanka or Piks releases. The server builds with `build:no-bump`, so it always shows the version that was committed.

If port 8070 is taken, put `DOOMLABS_PORT=<port>` in `/opt/doomlabs/.env`. In Pangolin, each public address points at that port. nginx redirects `www.doomlabs.cc` to the bare domain.
