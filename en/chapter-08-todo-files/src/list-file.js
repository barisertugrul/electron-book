// Turning the task list into text to write to a file, and turning text read
// from a file back into a list. Does not depend on Electron; testable.
import path from 'node:path';

import { addTask, MAX_TITLE_LENGTH } from './tasks.js';

export const FORMAT = 'yapilacaklar';
export const FORMAT_VERSION = 1;
export const MAX_FILE_SIZE = 1024 * 1024; // 1 MB: plenty for a task list
export const LIST_EXTENSIONS = ['json'];
export const TEXT_EXTENSIONS = ['txt', 'md'];

// Turns the list into readable JSON text. We don't write the ids;
// new ones are generated when the file is opened.
export function serializeList(tasks) {
  const data = {
    format: FORMAT,
    version: FORMAT_VERSION,
    tasks: tasks.map(({ title, done }) => ({ title, done })),
  };
  return JSON.stringify(data, null, 2) + '\n';
}

// Turns JSON text read from a file into a task list. We don't trust the
// file: if the format is not what we expect, it throws a clear error.
export function parseList(text) {
  const data = JSON.parse(text); // Throws a SyntaxError on broken JSON.
  if (data?.format !== FORMAT || !Array.isArray(data.tasks)) {
    throw new Error('This file is not a To-Do list.');
  }
  if (data.version > FORMAT_VERSION) {
    throw new Error('This list was saved by a newer version of the app.');
  }
  let tasks = [];
  for (const item of data.tasks) {
    if (typeof item?.title !== 'string') continue; // Skip a broken entry
    const before = tasks.length;
    tasks = addTask(tasks, item.title);
    if (tasks.length > before && item.done === true) {
      tasks.at(-1).done = true;
    }
  }
  return tasks;
}

// Turns every non-empty line of a plain text or Markdown file into a task.
// Lines in the form "- [x] Task" count as completed.
export function parseTextList(text) {
  let tasks = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const match = rawLine.match(/^\s*(?:[-*]\s+)?(?:\[([ xX])\]\s+)?(.*)$/);
    const title = match[2].trim().slice(0, MAX_TITLE_LENGTH);
    if (title === '') continue;
    tasks = addTask(tasks, title);
    if (match[1] && match[1] !== ' ') tasks.at(-1).done = true;
  }
  return tasks;
}

// Turns the list into a Markdown task list (export).
export function toMarkdown(tasks) {
  const lines = tasks.map((task) => `- [${task.done ? 'x' : ' '}] ${task.title}`);
  return `# To-Do\n\n${lines.join('\n')}\n`;
}

// Tells the file's kind from its extension: 'list', 'text' or null.
export function getFileKind(filePath) {
  const extension = path.extname(filePath).slice(1).toLowerCase();
  if (LIST_EXTENSIONS.includes(extension)) return 'list';
  if (TEXT_EXTENSIONS.includes(extension)) return 'text';
  return null;
}

// Turns Node.js file error codes into sentences the user understands.
export function describeFileError(error) {
  switch (error.code) {
    case 'ENOENT':
      return 'File not found. It may have been moved or deleted.';
    case 'EACCES':
    case 'EPERM':
      return 'You do not have permission to access this file.';
    case 'EISDIR':
      return 'The selected item is a folder, not a file.';
    case 'ENOSPC':
      return 'The disk is full.';
    default:
      return error instanceof SyntaxError
        ? 'The file content is corrupt (not valid JSON).'
        : error.message;
  }
}
