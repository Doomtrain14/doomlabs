import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(root, 'src', 'data', 'releases.json');

const REPOS = [
  {
    key: 'sanka',
    productId: 'sanka',
    label: 'Sanka',
    platform: 'iOS, iPadOS & Android',
    repo: 'Doomtrain14/sanka',
    limit: 6,
  },
  {
    key: 'piks',
    productId: 'piks',
    label: 'Piks',
    platform: 'iOS & Android',
    repo: 'Doomtrain14/Piks',
    limit: 6,
  },
  // Piks lived in these two until v0.1.57. They only fill in versions the monorepo doesn't have.
  {
    key: 'piks-ios',
    productId: 'piks',
    label: 'Piks iOS',
    platform: 'iOS',
    repo: 'Doomtrain14/piks-ios',
    limit: 6,
    movedTo: 'piks',
  },
  {
    key: 'piks-android',
    productId: 'piks',
    label: 'Piks Android',
    platform: 'Android',
    repo: 'Doomtrain14/piks-android',
    limit: 6,
    movedTo: 'piks',
  },
];

function parseReleaseBody(body) {
  if (!body || typeof body !== 'string') return { highlights: [], compareUrl: null };
  const lines = body
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const highlights = [];
  let compareUrl = null;
  for (const line of lines) {
    const compareMatch = line.match(/Full Changelog:\s*(https:\/\/github\.com\/[^\s)]+)/i);
    if (compareMatch) {
      compareUrl = compareMatch[1];
      continue;
    }
    if (
      line.startsWith('#') ||
      line.startsWith('|') ||
      line.startsWith('---') ||
      line.startsWith('```') ||
      /^sha256/i.test(line) ||
      /checksum/i.test(line)
    ) {
      continue;
    }
    const cleaned = line
      .replace(/^[-*•]\s+/, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/\s+by\s+@[a-zA-Z0-9-]+\s+in\s+https:\/\/\S+/g, '')
      .trim();
    if (cleaned.length >= 10 && !/^https?:\/\//i.test(cleaned)) {
      highlights.push(cleaned);
    }
    if (highlights.length >= 4) break;
  }
  return { highlights, compareUrl };
}

async function fetchRepoReleases(entry) {
  const apiPath = `repos/${entry.repo}/releases?per_page=30`;
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'doomlabs-site-release-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  let data;
  try {
    const res = await fetch(`https://api.github.com/${apiPath}`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch {
    const raw = execFileSync('gh', ['api', apiPath], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    data = JSON.parse(raw);
  }

  if (!Array.isArray(data)) return [];
  return data
    .filter((rel) => !rel.draft)
    .map((rel) => {
      const assets = Array.isArray(rel.assets)
        ? rel.assets.map((a) => ({
            name: a.name,
            size: a.size,
            downloadUrl: a.browser_download_url,
          }))
        : [];
      const { highlights, compareUrl } = parseReleaseBody(rel.body);
      return {
        id: `${entry.key}-${rel.tag_name}`,
        key: entry.key,
        productId: entry.productId,
        label: entry.label,
        platform: entry.platform,
        repo: entry.repo,
        tag: rel.tag_name,
        name: rel.name || `${entry.label} ${rel.tag_name}`,
        publishedAt: rel.published_at || rel.created_at,
        prerelease: Boolean(rel.prerelease),
        url: rel.html_url,
        compareUrl,
        highlights,
        assets,
      };
    });
}

async function main() {
  const existing = fs.existsSync(outPath)
    ? JSON.parse(fs.readFileSync(outPath, 'utf8'))
    : null;

  const latest = {};
  const entries = [];

  for (const repo of REPOS) {
    const isNew = (rel) => !entries.some((e) => e.key === repo.movedTo && e.tag === rel.tag);
    try {
      const list = (await fetchRepoReleases(repo)).filter(isNew).slice(0, repo.limit);
      if (repo.movedTo) {
        entries.push(...list);
      } else if (list.length > 0) {
        latest[repo.key] = {
          tag: list[0].tag,
          name: list[0].name,
          publishedAt: list[0].publishedAt,
          url: list[0].url,
          assets: list[0].assets,
        };
        entries.push(...list);
      }
    } catch (err) {
      console.warn(`[releases] skipped ${repo.repo}: ${err.message}`);
      if (existing?.latest?.[repo.key]) {
        latest[repo.key] = existing.latest[repo.key];
      }
      if (Array.isArray(existing?.entries)) {
        entries.push(...existing.entries.filter((e) => e.key === repo.key && isNew(e)));
      }
    }
  }

  entries.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  const payload = {
    fetchedAt: new Date().toISOString(),
    latest,
    entries,
  };

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`[releases] wrote ${entries.length} release entries from ${REPOS.length} repos`);
}

main();
