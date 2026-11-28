import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';

import { isAppUrl, isSafeExternalUrl, resolveAppFile } from '../src/security.js';

test('yalnızca izin listesindeki https adresleri dışarıda açılır', () => {
  assert.equal(isSafeExternalUrl('https://github.com/electron/electron'), true);
  assert.equal(isSafeExternalUrl('http://github.com'), false); // https değil
  assert.equal(isSafeExternalUrl('https://example.com'), false); // listede yok
  assert.equal(isSafeExternalUrl('https://github.com.evil.example'), false); // benzer ad
  assert.equal(isSafeExternalUrl('file:///C:/Windows/System32/calc.exe'), false);
  assert.equal(isSafeExternalUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalUrl('bu bir adres değil'), false);
});

test('yalnızca app://bundle adresleri bizim sayfamız sayılır', () => {
  assert.equal(isAppUrl('app://bundle/index.html'), true);
  assert.equal(isAppUrl('app://baska/index.html'), false);
  assert.equal(isAppUrl('https://bundle/index.html'), false);
  assert.equal(isAppUrl('file:///index.html'), false);
});

test('özel protokol, sayfa klasörünün dışındaki dosyaları vermez', () => {
  const root = path.resolve('renderer');
  assert.equal(resolveAppFile(root, 'app://bundle/style.css'), path.join(root, 'style.css'));
  assert.equal(resolveAppFile(root, 'app://bundle/'), path.join(root, 'index.html'));
  // Adres çözümlenirken "/../" kendiliğinden atılır; klasörün içinde kalırız.
  assert.equal(resolveAppFile(root, 'app://bundle/../main.js'), path.join(root, 'main.js'));
  // Ama "%2f" ile gizlenmiş bölü işaretleri ancak decode edilince ortaya çıkar.
  assert.equal(resolveAppFile(root, 'app://bundle/..%2f..%2fgizli.txt'), null);
});
