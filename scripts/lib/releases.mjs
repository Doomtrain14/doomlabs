import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify, stripVTControlCharacters } from 'node:util';

const run = promisify(execFile);

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const MAX_NOTES = 8;

const outPath = path.join(root, 'src', 'data', 'releases.json');

export const REPOS = [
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
];

function stripMarkdown(line) {
  return stripVTControlCharacters(line)
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')
    .replace(/^[-*•]\s+/, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+by\s+@[a-zA-Z0-9-]+\s+in\s+https:\/\/\S+/g, '')
    .trim();
}

export function parseReleaseBody(body) {
  if (!body || typeof body !== 'string') return { highlights: [], compareUrl: null };
  const lines = body
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const highlights = [];
  let compareUrl = null;
  for (const line of lines) {
    // GitHub writes this label in bold: "**Full Changelog**: https://…"
    const compareMatch = line.match(/Full Changelog\W*(https:\/\/github\.com\/[^\s)]+)/i);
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
    const cleaned = stripMarkdown(line);
    if (highlights.length < MAX_NOTES && cleaned.length >= 10 && !/^https?:\/\//i.test(cleaned)) {
      highlights.push(cleaned);
    }
  }
  return { highlights, compareUrl };
}

function tidyTitle(title) {
  const text = stripMarkdown(title)
    .replace(/^v?\d+\.\d+\.\d+\s*[:–—-]\s*/i, '')
    .replace(/^(feat|fix|perf|refactor)(\([^)]*\))?!?:\s*/i, '')
    .replace(/\s*\(v?\d+\.\d+\.\d+\)\s*$/i, '')
    .trim();
  // Leave names such as "iOS" alone.
  return /^[a-z]+\b/.test(text) ? text[0].toUpperCase() + text.slice(1) : text;
}

/** Drafts notes from commit messages: the bullets when a commit has them, otherwise its title. */
export function notesFromCommits(messages) {
  const notes = [];
  for (const message of messages) {
    const [title = '', ...body] = message.replace(/\r\n/g, '\n').split('\n');
    if (/^(merge\b|(chore|ci|docs|test|build|style)(\([^)]*\))?!?:)/i.test(title)) continue;

    const bullets = [];
    let open = false;
    for (const line of body) {
      if (/^\s*[-*•]\s+/.test(line)) {
        bullets.push(line.trim());
        open = true;
      } else if (open && /^\s+\S/.test(line)) {
        bullets[bullets.length - 1] += ` ${line.trim()}`;
      } else {
        open = false;
      }
    }

    const found = bullets.length ? bullets.map(stripMarkdown) : [tidyTitle(title)];
    notes.push(...found.filter((note) => note.length >= 10 && !/^v?\d+\.\d+\.\d+$/.test(note)));
  }
  return [...new Set(notes)];
}

async function github(apiPath) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'doomlabs-site-release-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  try {
    const res = await fetch(`https://api.github.com/${apiPath}`, {
      headers,
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    return await res.json();
  } catch (error) {
    // The gh command line is signed in, so it still works after the anonymous limit runs out.
    try {
      const { stdout } = await run('gh', ['api', apiPath], {
        encoding: 'utf8',
        maxBuffer: 32 * 1024 * 1024,
        timeout: 30000,
      });
      return JSON.parse(stdout);
    } catch {
      throw error;
    }
  }
}

async function fetchRepoReleases(entry) {
  const data = await github(`repos/${entry.repo}/releases?per_page=30`);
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
    })
    .slice(0, entry.limit);
}

/** Notes edited by hand win over the ones on GitHub. */
export function keepEditedNotes(fetched, existing) {
  const edited = new Map(existing.filter((e) => e.notesEdited).map((e) => [e.id, e.highlights]));
  return fetched.map((entry) =>
    edited.has(entry.id)
      ? { ...entry, highlights: edited.get(entry.id), notesEdited: true }
      : entry,
  );
}

/** Fetches every repo. A repo that fails keeps the entries it already had. */
export async function fetchReleases(existing = []) {
  const errors = [];
  const original = new Map();
  const lists = await Promise.all(
    REPOS.map(async (repo) => {
      const before = existing.filter((e) => e.key === repo.key);
      try {
        const list = await fetchRepoReleases(repo);
        for (const entry of list) original.set(entry.id, entry.highlights);
        return keepEditedNotes(list, before);
      } catch (error) {
        errors.push(`${repo.label}: ${error.message}`);
        return before;
      }
    }),
  );
  const entries = lists
    .flat()
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return { entries, original, errors };
}

/** Commit messages between a release and the one before it. */
export async function fetchCommitMessages(entry, entries) {
  let range = entry.compareUrl?.match(/\/compare\/([^?#\s]+)$/)?.[1];
  if (!range) {
    const same = entries.filter((e) => e.key === entry.key);
    const previous = same[same.findIndex((e) => e.id === entry.id) + 1];
    if (!previous) throw new Error('There is no earlier release to compare with');
    range = `${encodeURIComponent(previous.tag)}...${encodeURIComponent(entry.tag)}`;
  }
  const data = await github(`repos/${entry.repo}/compare/${range}`);
  return (data.commits ?? []).map((c) => c.commit.message);
}

export function loadReleases() {
  if (!fs.existsSync(outPath)) return { entries: [] };
  return JSON.parse(fs.readFileSync(outPath, 'utf8'));
}

export function saveReleases(entries) {
  const latest = {};
  for (const { key } of REPOS) {
    const newest = entries.find((e) => e.key === key);
    if (!newest) continue;
    const { tag, name, publishedAt, url, assets } = newest;
    latest[key] = { tag, name, publishedAt, url, assets };
  }
  const payload = { fetchedAt: new Date().toISOString(), latest, entries };
  fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}
