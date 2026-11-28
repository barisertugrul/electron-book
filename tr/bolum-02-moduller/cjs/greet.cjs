// CommonJS modülü: dışarıya açılacaklar module.exports nesnesine konur.
const DEFAULT_NAME = 'dünya';

function greet(name = DEFAULT_NAME) {
  return `Merhaba, ${name}!`;
}

module.exports = { greet, DEFAULT_NAME };
