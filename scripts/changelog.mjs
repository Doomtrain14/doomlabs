import readline from 'node:readline';
import { stripVTControlCharacters } from 'node:util';
import {
  MAX_NOTES,
  fetchCommitMessages,
  fetchReleases,
  loadReleases,
  notesFromCommits,
  saveReleases,
} from './lib/releases.mjs';
import { checkPublish, publish } from './lib/publish.mjs';

const { stdin, stdout } = process;

if (!stdin.isTTY || !stdout.isTTY) {
  console.error('The changelog editor needs a terminal. For scripts, use: npm run releases:fetch');
  process.exit(1);
}

/* ---------- Text ---------- */

const plain = Boolean(process.env.NO_COLOR);
const paint = (code) => (text) => (plain ? text : `\x1b[${code}m${text}\x1b[0m`);
const bold = paint('1');
const dim = paint('2');
const red = paint('38;2;241;84;92');
const blue = paint('38;2;107;160;255');
const green = paint('32');
const yellow = paint('33');
const inverse = (text) => `\x1b[7m${text}\x1b[0m`;

const segmenter = new Intl.Segmenter();
const split = (text) => [...segmenter.segment(text)].map((s) => s.segment);
const WIDE = /\p{Emoji_Presentation}|\ufe0f|[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/u;
const charWidth = (char) => (WIDE.test(char) ? 2 : 1);
const widthOf = (text) => split(stripVTControlCharacters(text)).reduce((n, c) => n + charWidth(c), 0);
const pad = (text, width) => text + ' '.repeat(Math.max(0, width - widthOf(text)));

/** Cuts uncoloured text to fit. */
function cut(text, width) {
  if (widthOf(text) <= width) return text;
  let out = '';
  let used = 0;
  for (const char of split(text)) {
    if (used + charWidth(char) > width - 1) break;
    out += char;
    used += charWidth(char);
  }
  return `${out}…`;
}

function wrap(text, width) {
  const lines = [];
  let line = '';
  for (let word of text.split(' ')) {
    while (widthOf(word) > width) {
      if (line) lines.push(line);
      line = '';
      let head = '';
      for (const char of split(word)) {
        if (widthOf(head + char) > width) break;
        head += char;
      }
      lines.push(head);
      word = word.slice(head.length);
    }
    const next = line ? `${line} ${word}` : word;
    if (widthOf(next) > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return [...lines, line];
}

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const title = (entry) => `${entry.label} ${entry.tag.replace(/^v/, '')}`;

/* ---------- State ---------- */

const state = {
  entries: loadReleases().entries,
  saved: '',
  savedIds: new Set(),
  original: new Map(),
  selected: 0,
  note: 0,
  focus: 'list',
  edit: null,
  confirm: null,
  steps: null,
  busy: '',
  message: '',
  tone: dim,
};

function markSaved() {
  state.saved = JSON.stringify(state.entries);
  state.savedIds = new Set(state.entries.map((e) => e.id));
}
markSaved();

const isDirty = () => JSON.stringify(state.entries) !== state.saved;
const current = () => state.entries[state.selected];

function say(message, tone = dim) {
  state.message = message;
  state.tone = tone;
}

function setNotes(entry, notes) {
  entry.highlights = notes;
  entry.notesEdited = true;
  state.note = Math.max(0, Math.min(state.note, notes.length - 1));
}

/** Runs one slow job at a time, with a spinner. */
async function work(label, job) {
  if (state.busy) return;
  state.busy = label;
  render();
  const timer = setInterval(render, 90);
  try {
    await job();
  } catch (error) {
    say(error.message, red);
  } finally {
    clearInterval(timer);
    state.busy = '';
    render();
  }
}

/* ---------- Actions ---------- */

const refresh = () =>
  work('Checking GitHub', async () => {
    const before = current()?.id;
    const known = new Set(state.entries.map((e) => e.id));
    const { entries, original, errors } = await fetchReleases(state.entries);
    state.entries = entries;
    for (const [id, notes] of original) state.original.set(id, notes);
    const fresh = entries.filter((e) => !known.has(e.id));
    const keep = fresh.length ? entries.indexOf(fresh[0]) : entries.findIndex((e) => e.id === before);
    state.selected = Math.max(0, keep);
    state.note = 0;
    if (errors.length) say(`Could not check ${errors.join('. ')}`, red);
    else if (fresh.length) say(`Found ${count(fresh.length, 'new release')}`, green);
    else say('No new releases on GitHub');
  });

async function draft(entry) {
  const found = notesFromCommits(await fetchCommitMessages(entry, state.entries));
  const added = found
    .filter((note) => !entry.highlights.includes(note))
    .slice(0, Math.max(0, MAX_NOTES - entry.highlights.length));
  if (added.length) setNotes(entry, [...entry.highlights, ...added]);
  return added.length;
}

const draftOne = () =>
  work('Reading commits', async () => {
    const entry = current();
    if (entry.highlights.length >= MAX_NOTES) return say(`${title(entry)} already has ${MAX_NOTES} notes`);
    const added = await draft(entry);
    if (added) say(`Drafted ${count(added, 'note')} from commits. Check the wording before you publish`, green);
    else say('No new notes in the commits', yellow);
  });

const draftAll = () =>
  work('Reading commits', async () => {
    const empty = state.entries.filter((e) => !e.highlights.length && !e.notesEdited);
    if (!empty.length) return say('Every release already has notes');
    let filled = 0;
    const failed = [];
    for (const entry of empty) {
      try {
        if (await draft(entry)) filled += 1;
      } catch {
        failed.push(title(entry));
      }
    }
    if (failed.length) say(`Filled ${count(filled, 'release')}. Could not read ${failed.join(', ')}`, yellow);
    else say(`Drafted notes for ${count(filled, 'release')}. Check the wording before you publish`, green);
  });

function restoreNotes() {
  const entry = current();
  const notes = state.original.get(entry.id);
  if (!notes) return say('Press r to check GitHub first', yellow);
  entry.highlights = [...notes];
  delete entry.notesEdited;
  state.note = 0;
  if (!notes.length) state.focus = 'list';
  say(`${title(entry)} uses the notes from GitHub again`);
}

function save() {
  if (!isDirty()) return say('Nothing to save');
  saveReleases(state.entries);
  markSaved();
  say('Saved. Press p to publish', green);
}

const preparePublish = () =>
  work('Checking git', async () => {
    const { hasChanges, others, waiting } = await checkPublish();
    if (!hasChanges && !isDirty()) return say('The changelog has no changes to publish');

    const lines = ['This saves the changelog, builds the site, commits and pushes to main.', 'The live site updates after Cloudflare builds it.'];
    const waitingForFiles = state.entries
      .filter((entry, i) => {
        const sameApp = (e) => e.key === entry.key;
        const older = state.entries.slice(i + 1).find(sameApp);
        return state.entries.findIndex(sameApp) === i && entry.assets.length < (older?.assets.length ?? 1);
      })
      .map((entry) => `${title(entry)} (${count(entry.assets.length, 'download')})`);
    const noNotes = state.entries.filter((e) => !e.highlights.length).length;
    if (waitingForFiles.length) {
      lines.push(
        '',
        yellow(`Fewer downloads than the release before: ${waitingForFiles.join(', ')}`),
        dim('Its build may still be running. Press n, then r to check again.'),
      );
    }
    if (noNotes) lines.push('', yellow(`${count(noNotes, 'release')} without notes`));
    if (waiting) lines.push('', yellow(`Also publishes ${count(waiting, 'commit')} you have not pushed yet`));
    if (others.length) lines.push('', dim(`Left out: ${count(others.length, 'other changed file')}`));
    state.confirm = { heading: 'Publish to doomlabs.cc?', lines, yes: startPublish };
  });

const STEPS = [
  ['build', 'Build the site'],
  ['commit', 'Commit the changelog'],
  ['push', 'Push to GitHub'],
];

function startPublish() {
  work('Publishing', async () => {
    const steps = { at: 'build', line: '', failed: null };
    state.steps = steps;
    if (isDirty()) {
      saveReleases(state.entries);
      markSaved();
    }
    const newest = [...new Set(state.entries.map((e) => e.key))].map((key) => title(state.entries.find((e) => e.key === key)));
    try {
      await publish(`content: update the changelog (${newest.join(', ')})`, {
        onStep: (at) => Object.assign(steps, { at, line: '' }),
        onLine: (line) => (steps.line = stripVTControlCharacters(line)),
      });
    } catch (error) {
      steps.failed = error.output ?? [error.message];
    }
  });
}

function quit() {
  if (!isDirty()) return leave();
  state.confirm = { heading: 'Quit without saving?', lines: ['Your changes to the changelog will be lost.'], yes: leave };
}

/* ---------- Drawing ---------- */

const SPINNER = '⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
const brand = (entry) => (entry.productId === 'piks' ? blue : red);

function listLines(width, height) {
  const top = Math.max(0, Math.min(state.selected - Math.floor(height / 2), state.entries.length - height));
  return state.entries.slice(top, top + height).map((entry, i) => {
    const active = top + i === state.selected;
    const isNew = !state.savedIds.has(entry.id);
    const tag = isNew ? 'new' : entry.highlights.length ? count(entry.highlights.length, 'note') : 'no notes';
    const tagColor = isNew ? green : entry.highlights.length ? dim : yellow;
    const name = cut(title(entry), width - 12);
    const marker = active ? (state.focus === 'list' ? red('❯') : dim('❯')) : ' ';
    const label = active ? bold(brand(entry)(name)) : brand(entry)(name);
    return `${marker} ${pad(label, width - 11)}${tagColor(tag)}`;
  });
}

function detailLines(width, height) {
  const entry = current();
  if (!entry) return [dim('No releases yet. Press r to check GitHub.')];
  const files = entry.assets.length ? count(entry.assets.length, 'download') : yellow('no downloads yet');
  const source = entry.notesEdited ? 'notes edited here' : 'notes from GitHub';
  const head = [
    bold(brand(entry)(cut(title(entry), width))),
    `${dim(day.format(new Date(entry.publishedAt)))}  ${files}  ${dim(source)}`,
    '',
  ];
  if (!entry.highlights.length && !state.edit) {
    return [...head, dim('No notes.'), '', ...wrap('Press g to draft them from the commits, or a to write one.', width)];
  }

  const blocks = entry.highlights.map((note, i) => {
    const active = state.focus === 'notes' && i === state.note;
    if (state.edit?.index === i) return editLines(width);
    return wrap(note, width - 2).map((line, n) => `${n ? ' ' : active ? red('❯') : dim('•')} ${active ? bold(line) : line}`);
  });
  if (state.edit?.index === entry.highlights.length) blocks.push(editLines(width));

  const room = Math.max(1, height - head.length);
  const focus = state.edit ? state.edit.index : state.focus === 'notes' ? state.note : 0;
  let first = 0;
  const used = (from) => blocks.slice(from, focus + 1).reduce((n, b) => n + b.length, 0);
  while (first < focus && used(first) > room) first += 1;
  return [...head, ...blocks.slice(first).flat().slice(0, room)];
}

/** Wraps by character, so the cursor always has a place to sit. */
function editLines(width) {
  const { chars, pos } = state.edit;
  const lines = [''];
  let used = 0;
  [...chars, ' '].forEach((char, i) => {
    if (used + charWidth(char) > width - 2) {
      lines.push('');
      used = 0;
    }
    lines[lines.length - 1] += i === pos ? inverse(char) : char;
    used += charWidth(char);
  });
  return lines.map((line, i) => `${i ? ' ' : green('›')} ${line}`);
}

function panelLines(width) {
  if (state.confirm) {
    const { heading, lines } = state.confirm;
    const body = lines.flatMap((line) => (line.includes('\x1b') && widthOf(line) <= width ? [line] : wrap(stripVTControlCharacters(line), width)));
    return [bold(heading), '', ...body];
  }
  const { at, line, failed } = state.steps;
  const reached = STEPS.findIndex(([id]) => id === at);
  const rows = STEPS.map(([, label], i) => {
    if (at === 'done' || i < reached) return `${green('✓')} ${label}`;
    if (i > reached) return dim(`  ${label}`);
    return failed ? `${red('✗')} ${label}` : `${red(frame())} ${label}`;
  });
  if (failed) {
    const pushed = at === 'push' ? 'The commit is saved on this PC but not on GitHub. Run "git push" to try again.' : 'Nothing was pushed. Your changelog is saved.';
    return [bold('Publishing stopped'), '', ...rows, '', ...failed.map((l) => dim(cut(stripVTControlCharacters(l), width))), '', ...wrap(pushed, width)];
  }
  if (at === 'done') {
    return [bold(green('Pushed')), '', ...rows, '', ...wrap('Cloudflare is building the site now. Check https://doomlabs.cc/changelog in a minute or two.', width)];
  }
  return [bold('Publishing'), '', ...rows, '', dim(cut(line, width))];
}

const frame = () => SPINNER[Math.floor(Date.now() / 90) % SPINNER.length];

function keys() {
  if (state.steps) return state.busy ? [] : [['enter', 'back']];
  if (state.confirm) return [['y', 'yes'], ['n', 'no']];
  if (state.edit) return [['enter', 'keep'], ['esc', 'cancel']];
  if (state.focus === 'notes') {
    return [['enter', 'edit'], ['a', 'add'], ['d', 'delete'], ['[ ]', 'move'], ['u', 'use GitHub’s'], ['esc', 'back']];
  }
  return [['enter', 'notes'], ['g', 'draft from commits'], ['G', 'draft all empty'], ['r', 'refresh'], ['s', 'save'], ['p', 'publish'], ['q', 'quit']];
}

function keyLines(width) {
  const lines = [''];
  for (const [key, label] of keys()) {
    const item = `${bold(key)} ${dim(label)}`;
    const line = lines[lines.length - 1];
    if (line && widthOf(line) + widthOf(item) + 3 > width) lines.push(item);
    else lines[lines.length - 1] = line ? `${line}   ${item}` : item;
  }
  return lines;
}

function render() {
  const columns = Math.max(24, stdout.columns || 80);
  const rows = Math.max(10, stdout.rows || 24);
  const inner = columns - 4;
  const footer = keyLines(inner);
  const height = Math.max(1, rows - 5 - footer.length);

  let body;
  if (state.confirm || state.steps) {
    body = panelLines(inner);
  } else if (columns < 76) {
    body = state.focus === 'list' ? listLines(inner, height) : detailLines(inner, height);
  } else {
    const left = 32;
    const list = listLines(left, height);
    const detail = detailLines(inner - left - 3, height);
    body = Array.from({ length: height }, (_, i) => `${pad(list[i] ?? '', left)} ${dim('│')} ${detail[i] ?? ''}`);
  }

  const status = state.busy
    ? `${red(frame())} ${state.busy}…`
    : state.tone(cut(state.message, inner));
  const lines = [
    `${red(bold('Doomlabs changelog'))}${isDirty() ? yellow('  not saved') : ''}`,
    '',
    ...Array.from({ length: height }, (_, i) => body[i] ?? ''),
    '',
    status,
    ...footer,
  ].slice(0, rows - 1);
  stdout.write(`\x1b[H${lines.map((line) => `  ${line}\x1b[K`).join('\r\n')}\x1b[J`);
}

/* ---------- Keys ---------- */

let pasting = false;

function startEdit(index, text = '') {
  const chars = split(text);
  state.focus = 'notes';
  state.edit = { index, chars, pos: chars.length };
}

function onEditKey(char, key) {
  const edit = state.edit;
  const entry = current();
  if (pasting) {
    const text = key.name === 'return' || key.name === 'enter' || key.name === 'tab' ? ' ' : char;
    if (text) insert(edit, text);
    return;
  }
  if (key.name === 'escape') {
    state.edit = null;
    if (!entry.highlights.length) state.focus = 'list';
  } else if (key.name === 'return' || key.name === 'enter') {
    const text = edit.chars.join('').replace(/\s+/g, ' ').trim();
    const notes = [...entry.highlights];
    if (text) notes[edit.index] = text;
    else notes.splice(edit.index, 1);
    state.edit = null;
    if (notes.join('\n') !== entry.highlights.join('\n')) {
      state.note = edit.index;
      setNotes(entry, notes);
    }
    if (!notes.length) state.focus = 'list';
  } else if (key.name === 'left') edit.pos = Math.max(0, edit.pos - 1);
  else if (key.name === 'right') edit.pos = Math.min(edit.chars.length, edit.pos + 1);
  else if (key.name === 'home' || (key.ctrl && key.name === 'a')) edit.pos = 0;
  else if (key.name === 'end' || (key.ctrl && key.name === 'e')) edit.pos = edit.chars.length;
  else if (key.ctrl && key.name === 'u') edit.chars.splice(0, edit.pos), (edit.pos = 0);
  else if (key.name === 'backspace') {
    if (edit.pos) edit.chars.splice(--edit.pos, 1);
  } else if (key.name === 'delete') edit.chars.splice(edit.pos, 1);
  else if (char && !key.ctrl && !key.meta) insert(edit, char);
}

function insert(edit, text) {
  const chars = split(text.replace(/[\u0000-\u001f\u007f-\u009f]/g, ''));
  edit.chars.splice(edit.pos, 0, ...chars);
  edit.pos += chars.length;
}

function onNotesKey(char, key) {
  const entry = current();
  const notes = [...entry.highlights];
  const swap = (to) => {
    if (to < 0 || to >= notes.length) return;
    [notes[state.note], notes[to]] = [notes[to], notes[state.note]];
    state.note = to;
    setNotes(entry, notes);
  };
  if (key.name === 'escape' || key.name === 'left' || char === 'q') state.focus = 'list';
  else if (key.name === 'up' || char === 'k') state.note = Math.max(0, state.note - 1);
  else if (key.name === 'down' || char === 'j') state.note = Math.min(notes.length - 1, state.note + 1);
  else if (key.name === 'return' || char === 'e') startEdit(state.note, notes[state.note]);
  else if (char === 'd' || key.name === 'delete') {
    notes.splice(state.note, 1);
    setNotes(entry, notes);
    if (!notes.length) state.focus = 'list';
  } else if (char === '[') swap(state.note - 1);
  else if (char === ']') swap(state.note + 1);
  else onSharedKey(char);
}

function onSharedKey(char) {
  const entry = current();
  if (char === 'r') refresh();
  else if (char === 's') save();
  else if (char === 'p') preparePublish();
  else if (!entry) return;
  else if (char === 'g') draftOne();
  else if (char === 'G') draftAll();
  else if (char === 'u') restoreNotes();
  else if (char === 'a') {
    if (entry.highlights.length >= MAX_NOTES) say(`A release can have up to ${MAX_NOTES} notes`, yellow);
    else startEdit(entry.highlights.length);
  }
}

function onListKey(char, key) {
  const last = state.entries.length - 1;
  const go = (to) => {
    state.selected = Math.max(0, Math.min(last, to));
    state.note = 0;
  };
  if (key.name === 'up' || char === 'k') go(state.selected - 1);
  else if (key.name === 'down' || char === 'j') go(state.selected + 1);
  else if (key.name === 'home') go(0);
  else if (key.name === 'end') go(last);
  else if (char === 'q' || key.name === 'escape') quit();
  else if (key.name === 'return' || key.name === 'right' || char === 'e') {
    if (!current()) return;
    if (current().highlights.length) state.focus = 'notes';
    else startEdit(0);
  } else onSharedKey(char);
}

/** Windows does not mark pasted text, so Enter waits a moment: more text right behind it means a paste. */
let heldEnter = null;

function onKey(char, key) {
  if (heldEnter) {
    clearTimeout(heldEnter);
    heldEnter = null;
    if (state.edit) insert(state.edit, ' ');
  }
  if (state.edit && !pasting && (key.name === 'return' || key.name === 'enter')) {
    heldEnter = setTimeout(() => {
      heldEnter = null;
      handleKey(char, key);
    }, 30);
    return;
  }
  handleKey(char, key);
}

function handleKey(char, key) {
  if (key.name === 'paste-start' || key.name === 'paste-end') {
    pasting = key.name === 'paste-start';
    return;
  }
  // Pasted text only belongs in a note. Anywhere else it would press keys.
  if (pasting && !state.edit) return;
  if (key.ctrl && key.name === 'c') {
    if (state.steps && state.busy) return;
    if (state.confirm || state.busy) return leave();
    state.edit = null;
    quit();
  } else if (state.busy) return;
  else if (state.steps) {
    if (key.name === 'return' || key.name === 'escape' || char === 'q') state.steps = null;
  } else if (state.confirm) {
    const { yes } = state.confirm;
    if (char === 'y' || char === 'Y') {
      state.confirm = null;
      yes();
    } else if (char === 'n' || char === 'N' || key.name === 'escape') state.confirm = null;
  } else {
    if (!state.edit) say('');
    if (state.edit) onEditKey(char, key);
    else if (state.focus === 'notes') onNotesKey(char, key);
    else onListKey(char, key);
  }
  render();
}

/* ---------- Terminal ---------- */

function restoreTerminal() {
  stdout.write('\x1b[?2004l\x1b[?25h\x1b[?1049l');
  if (stdin.isTTY) stdin.setRawMode(false);
}

function leave() {
  process.exit(0);
}

process.on('exit', restoreTerminal);
for (const signal of ['SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit(1));

stdout.write('\x1b[?1049h\x1b[?25l\x1b[?2004h');
// Node waits half a second after Esc by default, which feels stuck.
readline.emitKeypressEvents(stdin, { escapeCodeTimeout: 50 });
stdin.setRawMode(true);
stdin.on('keypress', onKey);
stdin.resume();
stdout.on('resize', render);

refresh();
