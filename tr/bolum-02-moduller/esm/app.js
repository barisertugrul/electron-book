// "import" ile başka bir modülden alırız. Göreli yolda uzantı (.js) zorunludur.
import shout, { greet, DEFAULT_NAME } from './greet.js';
import os from 'node:os';

console.log(greet());
console.log(greet('Electron'));
console.log(shout(greet(DEFAULT_NAME)));
console.log('Bu dosyanın klasörü:', import.meta.dirname);
console.log('Kullanıcı:', os.userInfo().username);
