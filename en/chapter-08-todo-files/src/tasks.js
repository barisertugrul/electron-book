// Pure functions that work on the task list. None of them changes the
// array; they always return a NEW array. Because they do not depend on
// Electron, they are tested in plain Node.js with test/tasks.test.js.
import { randomUUID } from 'node:crypto';

export const MAX_TITLE_LENGTH = 200;

export function createTask(title) {
  return {
    id: randomUUID(), // A unique id for every task
    title: String(title).trim().slice(0, MAX_TITLE_LENGTH),
    done: false,
  };
}

// Leaves the list unchanged if the title is empty.
export function addTask(tasks, title) {
  const task = createTask(title);
  if (task.title === '') return tasks;
  return [...tasks, task];
}

export function toggleTask(tasks, id) {
  return tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
}

export function removeTask(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

export function clearCompleted(tasks) {
  return tasks.filter((task) => !task.done);
}

export function countRemaining(tasks) {
  return tasks.filter((task) => !task.done).length;
}
