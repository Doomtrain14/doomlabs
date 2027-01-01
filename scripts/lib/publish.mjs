import { spawn } from 'node:child_process';
import { root } from './releases.mjs';

const DATA = 'src/data/releases.json';
const FILES = [DATA, 'VERSION', 'package.json', 'src/data/version.json'];

function exec(command, args, { cwd = root, shell = false, onLine } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      shell,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      // Fail instead of waiting for a password nobody can see being asked for.
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', NO_COLOR: '1' },
    });
    let out = '';
    let all = '';
    const read = (chunk, isOut) => {
      if (isOut) out += chunk;
      all += chunk;
      const line = chunk.trim().split(/\r?\n/).pop();
      if (line) onLine?.(line);
    };
    child.stdout.setEncoding('utf8').on('data', (chunk) => read(chunk, true));
    child.stderr.setEncoding('utf8').on('data', (chunk) => read(chunk, false));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) return resolve(out.trimEnd());
      const error = new Error(`"${[command, args[0]].filter(Boolean).join(' ')}" failed`);
      error.output = all.trim().split(/\r?\n/).slice(-8);
      reject(error);
    });
  });
}

const git = (args, options) => exec('git', args, options);

/** Looks for anything that would publish more, or less, than the changelog. */
export async function checkPublish(cwd = root) {
  const branch = await git(['branch', '--show-current'], { cwd });
  if (branch !== 'main') throw new Error(`You are on "${branch || 'no branch'}". Switch to main to publish`);

  await git(['fetch', '--quiet', 'origin', 'main'], { cwd });
  const [behind, ahead] = (await git(['rev-list', '--left-right', '--count', 'origin/main...HEAD'], { cwd }))
    .split(/\s+/)
    .map(Number);
  if (behind) throw new Error('GitHub has newer commits. Run "git pull" first');

  const packageDiff = (await git(['diff', 'HEAD', '-U0', '--', 'package.json'], { cwd }))
    .split(/\r?\n/)
    .filter((line) => /^[+-](?![+-]{2})/.test(line) && !/^[+-]\s*"version":/.test(line));
  if (packageDiff.length) throw new Error('package.json has other changes. Commit them first');

  const status = await git(['status', '--porcelain', '--untracked-files=all'], { cwd });
  const changed = status.split(/\r?\n/).filter(Boolean).map((line) => line.slice(3));
  return {
    waiting: ahead,
    hasChanges: changed.includes(DATA),
    others: changed.filter((file) => !FILES.includes(file)),
  };
}

export async function publish(message, { cwd = root, onStep = () => {}, onLine } = {}) {
  onStep('build');
  await exec('npm run build', [], { cwd, shell: true, onLine });
  onStep('commit');
  // Naming the files leaves anything else, staged or not, out of the commit.
  await git(['commit', '--quiet', '-m', message, '--', ...FILES], { cwd, onLine });
  onStep('push');
  await git(['push', 'origin', 'main'], { cwd, onLine });
  onStep('done');
}
