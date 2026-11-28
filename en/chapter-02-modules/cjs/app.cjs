// We load another module with "require". Writing the extension is optional.
const { greet, DEFAULT_NAME } = require('./greet.cjs');
const os = require('node:os');

console.log(greet());
console.log(greet('Electron'));
console.log('Default name:', DEFAULT_NAME);
console.log('This file\'s folder:', __dirname);
console.log('User:', os.userInfo().username);
