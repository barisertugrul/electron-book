// ES modülü: dışarıya açmak istediklerimizi "export" ile işaretleriz.
export const DEFAULT_NAME = 'dünya';

export function greet(name = DEFAULT_NAME) {
  return `Merhaba, ${name}!`;
}

// Bir dosyanın tek bir "varsayılan" dışa aktarımı olabilir.
export default function shout(text) {
  return text.toUpperCase();
}
