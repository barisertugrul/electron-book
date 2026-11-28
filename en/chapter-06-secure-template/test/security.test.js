import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';

import { isAppUrl, isSafeExternalUrl, resolveAppFile } from '../src/security.js';

test('only https addresses on the allowlist open externally', () => {
  assert.equal(isSafeExternalUrl('https://github.com/electron/electron'), true);
  assert.equal(isSafeExternalUrl('http://github.com'), false); // not https
  assert.equal(isSafeExternalUrl('https://example.com'), false); // not on the list
  assert.equal(isSafeExternalUrl('https://github.com.evil.example'), false); // look-alike name
  assert.equal(isSafeExternalUrl('file:///C:/Windows/System32/calc.exe'), false);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('this is not an address'), false);
});

test('only app://bundle addresses count as our page', () => {
  assert.equal(isAppUrl('app://bundle/index.html'), true);
  assert.equal(isAppUrl('app://other/index.html'), false);
  assert.equal(isAppUrl('https://bundle/index.html'), false);
  assert.equal(isAppUrl('file:///index.html'), false);
});

test('the custom protocol does not serve files outside the page folder', () => {
  const root = path.resolve('renderer');
  assert.equal(resolveAppFile(root, 'app://bundle/style.css'), path.join(root, 'style.css'));
  assert.equal(resolveAppFile(root, 'app://bundle/'), path.join(root, 'index.html'));
  // "/../" is dropped automatically when the address is parsed; we stay inside the folder.
  assert.equal(resolveAppFile(root, 'app://bundle/../main.js'), path.join(root, 'main.js'));
  // But slashes hidden as "%2f" only appear after decoding.
  assert.equal(resolveAppFile(root, 'app://bundle/..%2f..%2fsecret.txt'), null);
});
