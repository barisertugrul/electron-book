// We take things from another module with "import". In a relative path the extension (.js) is required.
import shout, { greet, DEFAULT_NAME } from './greet.js';
import os from 'node:os';

console.log(greet());
console.log(greet('Electron'));
console.log(shout(greet(DEFAULT_NAME)));
console.log('This file\'s folder:', import.meta.dirname);
console.log('User:', os.userInfo().username);
