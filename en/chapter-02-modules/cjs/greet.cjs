// CommonJS module: what we share goes into the module.exports object.
const DEFAULT_NAME = 'world';

function greet(name = DEFAULT_NAME) {
  return `Hello, ${name}!`;
}

module.exports = { greet, DEFAULT_NAME };
