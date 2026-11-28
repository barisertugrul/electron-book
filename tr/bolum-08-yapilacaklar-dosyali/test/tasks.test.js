import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  addTask,
  clearCompleted,
  countRemaining,
  removeTask,
  toggleTask,
} from '../src/tasks.js';

test('addTask boş başlığı eklemez, başlığı kırpar', () => {
  const tasks = addTask([], '   ');
  assert.equal(tasks.length, 0);
  const [task] = addTask([], '  Defter al  ');
  assert.equal(task.title, 'Defter al');
  assert.equal(task.done, false);
});

test('fonksiyonlar eski diziyi değiştirmez', () => {
  const before = addTask([], 'A');
  const after = toggleTask(before, before[0].id);
  assert.equal(before[0].done, false);
  assert.equal(after[0].done, true);
});

test('removeTask, clearCompleted ve countRemaining', () => {
  let tasks = ['A', 'B', 'C'].reduce((list, t) => addTask(list, t), []);
  tasks = toggleTask(tasks, tasks[1].id);
  assert.equal(countRemaining(tasks), 2);
  assert.deepEqual(clearCompleted(tasks).map((t) => t.title), ['A', 'C']);
  assert.deepEqual(removeTask(tasks, tasks[0].id).map((t) => t.title), ['B', 'C']);
});
