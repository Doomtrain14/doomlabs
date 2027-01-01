import assert from 'node:assert/strict';
import test from 'node:test';
import { keepEditedNotes, notesFromCommits } from './releases.mjs';

test('uses the bullets of a commit, and leaves out credits', () => {
  const message = [
    'v0.1.59: New Piks icon.',
    '',
    '- New **Piks** logo everywhere',
    '- iOS: the app icon has light,',
    '  dark and tinted versions',
    '',
    'Co-authored-by: Someone <someone@example.com>',
  ].join('\n');
  assert.deepEqual(notesFromCommits([message]), [
    'New Piks logo everywhere',
    'iOS: the app icon has light, dark and tinted versions',
  ]);
});

test('falls back to a tidy title and skips housekeeping', () => {
  assert.deepEqual(
    notesFromCommits([
      'feat(map): show speeds on pins (v0.1.72)',
      'iOS widgets for circles',
      'chore: bump dependencies',
      'Merge branch main',
      'v0.1.73',
    ]),
    ['Show speeds on pins', 'iOS widgets for circles'],
  );
});

test('a refresh keeps edited notes and replaces the rest', () => {
  const fetched = [
    { id: 'a', highlights: [], assets: ['new file'] },
    { id: 'b', highlights: ['From GitHub'] },
  ];
  const existing = [
    { id: 'a', highlights: ['Written by hand'], notesEdited: true, assets: [] },
    { id: 'b', highlights: ['Old text'] },
  ];
  assert.deepEqual(keepEditedNotes(fetched, existing), [
    { id: 'a', highlights: ['Written by hand'], notesEdited: true, assets: ['new file'] },
    { id: 'b', highlights: ['From GitHub'] },
  ]);
});
