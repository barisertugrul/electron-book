import { test } from 'node:test';
import assert from 'node:assert/strict';

import { formatUptime, getMemoryUsage, getSystemInfo } from '../src/system-info.js';

test('formatUptime writes days, hours and minutes', () => {
  assert.equal(formatUptime(59), '0 min');
  assert.equal(formatUptime(3 * 3600 + 5 * 60), '3 h 5 min');
  assert.equal(formatUptime(2 * 86400 + 60), '2 d 1 min');
});

test('getSystemInfo returns only plain data that can be sent over IPC', () => {
  const info = getSystemInfo();
  // structuredClone is the copy algorithm that IPC uses.
  assert.deepEqual(structuredClone(info), info);
  assert.ok(info.cpuCount > 0);
});

test('getMemoryUsage gives a percentage between 0 and 100', () => {
  const { usedPercent } = getMemoryUsage();
  assert.ok(usedPercent >= 0 && usedPercent <= 100);
});
