// Renderer process: this file runs in the page inside the window.
// There is no Node.js here; we behave like an ordinary web page.

const PLATFORM_NAMES = {
  win32: 'Windows',
  darwin: 'macOS',
  linux: 'Linux',
};

// The main process added ?platform=... to the page address. We read it from there.
const params = new URLSearchParams(window.location.search);
const platform = params.get('platform');

const label = document.querySelector('#platform-name');
label.textContent = PLATFORM_NAMES[platform] ?? 'an unknown system';
