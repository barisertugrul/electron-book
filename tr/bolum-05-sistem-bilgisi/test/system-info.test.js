import { test } from 'node:test';
import assert from 'node:assert/strict';

import { formatUptime, getMemoryUsage, getSystemInfo } from '../src/system-info.js';

test('formatUptime günleri, saatleri ve dakikaları yazar', () => {
  assert.equal(formatUptime(59), '0 dk');
  assert.equal(formatUptime(3 * 3600 + 5 * 60), '3 sa 5 dk');
  assert.equal(formatUptime(2 * 86400 + 60), '2 gün 1 dk');
});

test('getSystemInfo yalnızca IPC ile gönderilebilecek düz veri döndürür', () => {
  const info = getSystemInfo();
  // structuredClone, IPC'nin kullandığı kopyalama algoritmasıdır.
  assert.deepEqual(structuredClone(info), info);
  assert.ok(info.cpuCount > 0);
});

test('getMemoryUsage yüzdeyi 0 ile 100 arasında verir', () => {
  const { usedPercent } = getMemoryUsage();
  assert.ok(usedPercent >= 0 && usedPercent <= 100);
});
