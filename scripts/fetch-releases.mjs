import { REPOS, fetchReleases, loadReleases, saveReleases } from './lib/releases.mjs';

const { entries, errors } = await fetchReleases(loadReleases().entries);
for (const error of errors) console.warn(`[releases] kept the old entries for ${error}`);
saveReleases(entries);
console.log(`[releases] wrote ${entries.length} release entries from ${REPOS.length} repos`);
