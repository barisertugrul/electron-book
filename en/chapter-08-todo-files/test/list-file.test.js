import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  describeFileError,
  getFileKind,
  parseList,
  parseTextList,
  serializeList,
  toMarkdown,
} from '../src/list-file.js';
import { addTask, toggleTask } from '../src/tasks.js';

function sampleTasks() {
  const tasks = addTask(addTask([], 'Buy a notebook'), 'Buy a pen');
  return toggleTask(tasks, tasks[1].id);
}

test('a saved list reads back with the same titles and states', () => {
  const restored = parseList(serializeList(sampleTasks()));
  assert.deepEqual(
    restored.map(({ title, done }) => ({ title, done })),
    [
      { title: 'Buy a notebook', done: false },
      { title: 'Buy a pen', done: true },
    ],
  );
});

test('JSON files in other formats are rejected', () => {
  assert.throws(() => parseList('{"name":"package"}'), /not a To-Do list/);
  assert.throws(() => parseList('{bozuk'), SyntaxError);
});

test('lines in a text file become tasks', () => {
  const tasks = parseTextList('Milk\r\n\n- [x] Bread\n* [ ] Cheese\n');
  assert.deepEqual(tasks.map((t) => [t.title, t.done]), [
    ['Milk', false],
    ['Bread', true],
    ['Cheese', false],
  ]);
});

test('Markdown export and file kind', () => {
  assert.match(toMarkdown(sampleTasks()), /- \[ \] Buy a notebook\n- \[x\] Buy a pen/);
  assert.equal(getFileKind('C:\\Lists\\HOME.JSON'), 'list');
  assert.equal(getFileKind('notes.md'), 'text');
  assert.equal(getFileKind('picture.png'), null);
  assert.equal(describeFileError({ code: 'ENOENT' }), 'File not found. It may have been moved or deleted.');
});
