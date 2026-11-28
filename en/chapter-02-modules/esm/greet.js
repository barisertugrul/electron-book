// ES module: we mark what we want to share with "export".
export const DEFAULT_NAME = 'world';

export function greet(name = DEFAULT_NAME) {
  return `Hello, ${name}!`;
}

// A file can have a single "default" export.
export default function shout(text) {
  return text.toUpperCase();
}
