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
  const tasks = addTask(addTask([], 'Defter al'), 'Kalem al');
  return toggleTask(tasks, tasks[1].id);
}

test('kaydedilen liste aynı başlık ve durumlarla geri okunur', () => {
  const restored = parseList(serializeList(sampleTasks()));
  assert.deepEqual(
    restored.map(({ title, done }) => ({ title, done })),
    [
      { title: 'Defter al', done: false },
      { title: 'Kalem al', done: true },
    ],
  );
});

test('başka biçimdeki JSON dosyaları reddedilir', () => {
  assert.throws(() => parseList('{"name":"package"}'), /Yapılacaklar listesi değil/);
  assert.throws(() => parseList('{bozuk'), SyntaxError);
});

test('metin dosyasındaki satırlar göreve dönüşür', () => {
  const tasks = parseTextList('Süt\r\n\n- [x] Ekmek\n* [ ] Peynir\n');
  assert.deepEqual(tasks.map((t) => [t.title, t.done]), [
    ['Süt', false],
    ['Ekmek', true],
    ['Peynir', false],
  ]);
});

test('Markdown dışa aktarma ve dosya türü', () => {
  assert.match(toMarkdown(sampleTasks()), /- \[ \] Defter al\n- \[x\] Kalem al/);
  assert.equal(getFileKind('C:\\Listeler\\EV.JSON'), 'list');
  assert.equal(getFileKind('notlar.md'), 'text');
  assert.equal(getFileKind('resim.png'), null);
  assert.equal(describeFileError({ code: 'ENOENT' }), 'Dosya bulunamadı. Taşınmış ya da silinmiş olabilir.');
});
