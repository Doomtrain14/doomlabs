# doomlabs.cc

Official static studio website for **Doomlabs** (`https://doomlabs.cc`), showcasing privacy-first native iOS and Android software products—starting with **Sanka** and **Piks**—and featuring **Kuro**, the flat-vector Doomlabs mascot.

## Stack

- **Astro 5** (`output: 'static'`) + **Tailwind CSS v4** + **TypeScript**
- **Self-hosted fonts** in `public/fonts`: Dela Gothic One for headings, Zen Maru Gothic for text. No external fonts or trackers
- **Static & portable `dist/` output** deployed on Cloudflare Workers, with Docker + Nginx as a fallback

## Commands

```bash
npm install
npm run dev              # Sync VERSION -> src/data/version.json and start dev server
npm run check            # TypeScript & Astro diagnostics
npm run changelog        # Terminal app: fetch releases, write notes and publish the changelog
npm run releases:fetch   # Refresh src/data/releases.json from GitHub Releases
npm test                 # Tests for the release scripts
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

## Deployment

### Cloudflare Workers (main)

Cloudflare builds and publishes `main` on every push. `wrangler.jsonc` says what to serve, and `.node-version` sets the Node version. Dashboard settings:

- Build command: `npm run build:no-bump`
- Deploy command: `npx wrangler deploy`
- Worker name: `doomlabs`, the same as in `wrangler.jsonc`
- Custom domain: `doomlabs.cc`, added under the Worker's Domains & Routes settings. A Cloudflare redirect rule sends `www` to the bare domain.

For every release, from this folder:

```powershell
npm run build            # bumps the version and catches errors before they go live
git add -A
git commit -m "Describe the change"
git push
```

For new Sanka or Piks releases, run `npm run changelog`. It checks GitHub, drafts missing notes from the commits (`g` for one release, `G` for all), lets you edit them, and publishes with `p`, which builds, commits only the changelog and version files, and pushes. Commit messages are written for developers, so read the drafts first. Edited notes are marked `notesEdited` in `src/data/releases.json` and survive later refreshes. `npm run releases:fetch` does the same refresh without the app.

Piks releases come from the [Piks monorepo](https://github.com/Doomtrain14/Piks), and each one carries the iPhone and Android apps. Cloudflare builds with `build:no-bump`, so it always shows the version that was committed.

Headers live in `public/_headers`. Change `deploy/nginx.conf` to match. Keep Cloudflare Web Analytics and Email Address Obfuscation off: both can add scripts to the pages, and the privacy page says there is no tracking.

### VPS (Docker + Pangolin, fallback)

The server keeps a clone of this repo in `/opt/doomlabs`. Docker builds the site there and serves it with nginx on `127.0.0.1:8070`, and Pangolin handles the domain and HTTPS. The server needs git and Docker, but not Node.

After pushing a release, update the server with:

```powershell
ssh vps-contabo "cd /opt/doomlabs && git pull && docker compose up -d --build"
```

If port 8070 is taken, put `DOOMLABS_PORT=<port>` in `/opt/doomlabs/.env`. In Pangolin, each public address points at that port. nginx redirects `www.doomlabs.cc` to the bare domain.
