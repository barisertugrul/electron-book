// Görev listesini dosyaya yazılacak metne çevirmek ve dosyadan okunan
// metni yeniden listeye çevirmek. Electron'a bağlı değil, test edilebilir.
import path from 'node:path';

import { addTask, MAX_TITLE_LENGTH } from './tasks.js';

export const FORMAT = 'yapilacaklar';
export const FORMAT_VERSION = 1;
export const MAX_FILE_SIZE = 1024 * 1024; // 1 MB: bir görev listesi için bol bol yeter
export const LIST_EXTENSIONS = ['json'];
export const TEXT_EXTENSIONS = ['txt', 'md'];

// Listeyi okunaklı bir JSON metnine çevirir. Kimlikleri (id) yazmıyoruz;
// dosya açılınca yenileri üretilir.
export function serializeList(tasks) {
  const data = {
    format: FORMAT,
    version: FORMAT_VERSION,
    tasks: tasks.map(({ title, done }) => ({ title, done })),
  };
  return JSON.stringify(data, null, 2) + '\n';
}

// Dosyadan okunan JSON metnini görev listesine çevirir. Dosyaya
// güvenmiyoruz: biçim beklediğimiz gibi değilse anlaşılır bir hata fırlatır.
export function parseList(text) {
  const data = JSON.parse(text); // Bozuk JSON'da SyntaxError fırlatır.
  if (data?.format !== FORMAT || !Array.isArray(data.tasks)) {
    throw new Error('Bu dosya bir Yapılacaklar listesi değil.');
  }
  if (data.version > FORMAT_VERSION) {
    throw new Error('Bu liste uygulamanın daha yeni bir sürümüyle kaydedilmiş.');
  }
  let tasks = [];
  for (const item of data.tasks) {
    if (typeof item?.title !== 'string') continue; // Bozuk satırı atla
    const before = tasks.length;
    tasks = addTask(tasks, item.title);
    if (tasks.length > before && item.done === true) {
      tasks.at(-1).done = true;
    }
  }
  return tasks;
}

// Düz metin ya da Markdown dosyasındaki her dolu satırı bir göreve çevirir.
// "- [x] Görev" biçimindeki satırlar tamamlanmış sayılır.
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

// Listeyi Markdown yapılacaklar listesine çevirir (dışa aktarma).
export function toMarkdown(tasks) {
  const lines = tasks.map((task) => `- [${task.done ? 'x' : ' '}] ${task.title}`);
  return `# Yapılacaklar\n\n${lines.join('\n')}\n`;
}

// Dosya uzantısına bakarak dosyanın türünü söyler: 'list', 'text' ya da null.
export function getFileKind(filePath) {
  const extension = path.extname(filePath).slice(1).toLowerCase();
  if (LIST_EXTENSIONS.includes(extension)) return 'list';
  if (TEXT_EXTENSIONS.includes(extension)) return 'text';
  return null;
}

// Node.js'in dosya hata kodlarını kullanıcının anlayacağı cümlelere çevirir.
export function describeFileError(error) {
  switch (error.code) {
    case 'ENOENT':
      return 'Dosya bulunamadı. Taşınmış ya da silinmiş olabilir.';
    case 'EACCES':
    case 'EPERM':
      return 'Bu dosyaya erişim izniniz yok.';
    case 'EISDIR':
      return 'Seçilen şey bir dosya değil, bir klasör.';
    case 'ENOSPC':
      return 'Diskte yer kalmamış.';
    default:
      return error instanceof SyntaxError
        ? 'Dosyanın içeriği bozuk (geçerli JSON değil).'
        : error.message;
  }
}
