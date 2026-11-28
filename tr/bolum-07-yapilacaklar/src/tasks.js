// Görev listesi üzerinde çalışan saf fonksiyonlar. Hiçbiri diziyi
// değiştirmez; her zaman YENİ bir dizi döndürür. Electron'a bağlı
// olmadıkları için test/tasks.test.js ile düz Node.js'te test edilirler.
import { randomUUID } from 'node:crypto';

export const MAX_TITLE_LENGTH = 200;

export function createTask(title) {
  return {
    id: randomUUID(), // Her göreve benzersiz bir kimlik
    title: String(title).trim().slice(0, MAX_TITLE_LENGTH),
    done: false,
  };
}

// Başlık boşsa listeyi olduğu gibi bırakır.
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
