// "require" ile başka bir modülü yükleriz. Uzantıyı yazmak isteğe bağlıdır.
const { greet, DEFAULT_NAME } = require('./greet.cjs');
const os = require('node:os');

console.log(greet());
console.log(greet('Electron'));
console.log('Varsayılan ad:', DEFAULT_NAME);
console.log('Bu dosyanın klasörü:', __dirname);
console.log('Kullanıcı:', os.userInfo().username);
