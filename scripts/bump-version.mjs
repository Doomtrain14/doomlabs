import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const versionPath = path.join(root, 'VERSION');
const packageJsonPath = path.join(root, 'package.json');
const versionOutPath = path.join(root, 'src', 'data', 'version.json');

const shouldBump = process.argv.includes('--bump');

const raw = fs.readFileSync(versionPath, 'utf8').trim();
const match = raw.match(/^(\d+)\.(\d+)\.(\d+)$/);
if (!match) {
  throw new Error(`Invalid VERSION "${raw}". Expected major.minor.build (e.g. 0.1.0).`);
}

const major = Number(match[1]);
const minor = Number(match[2]);
const build = Number(match[3]) + (shouldBump ? 1 : 0);
const version = `${major}.${minor}.${build}`;

if (shouldBump) {
  fs.writeFileSync(versionPath, `${version}\n`, 'utf8');
  if (fs.existsSync(packageJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    if (pkg.version !== version) {
      pkg.version = version;
      fs.writeFileSync(packageJsonPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
    }
  }
}

fs.mkdirSync(path.dirname(versionOutPath), { recursive: true });
fs.writeFileSync(
  versionOutPath,
  `${JSON.stringify({ version, major, minor, build }, null, 2)}\n`,
  'utf8',
);

console.log(`[version] ${shouldBump ? 'bumped to' : 'synced'} v${version}`);
