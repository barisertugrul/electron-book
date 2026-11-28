// errors.js — Errors that are shown to the user.
//
// The services do not know which language is selected; instead of a message
// they throw a language key: new AppError('errors.outOfStock', { name: 'Eraser' }).
// The IPC layer translates the key into the current language for the renderer.

export class AppError extends Error {
  constructor(key, params = {}) {
    super(key);
    this.name = 'AppError';
    this.key = key;
    this.params = params;
  }
}
