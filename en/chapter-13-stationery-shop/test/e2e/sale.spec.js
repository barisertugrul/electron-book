// sale.spec.js — End-to-end test: opens the real app, scans barcodes like a
// cashier, takes payment and checks the result on screen and in stock (Chapter 13.15).
//
// To run it: npm run test:e2e
// (It builds the app first, then runs the tests in this file.)

import { _electron as electron, expect, test } from '@playwright/test';
import { mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
let app;
let window;
let dataDir;

test.beforeEach(async () => {
  // Each test starts with an empty data folder; your real data is never touched.
  dataDir = mkdtempSync(path.join(os.tmpdir(), 'stationery-test-'));
  app = await electron.launch({
    executablePath: require('electron'), // The Electron in node_modules
    args: [
      '.',
      '--lang=en-US', // We will look for English text
      // Needed on Linux when running as root (for example on a CI machine).
      ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
    ],
    env: { ...process.env, SHOP_USER_DATA: dataDir },
  });
  window = await app.firstWindow();
});

test.afterEach(async () => {
  await app.close();
  rmSync(dataDir, { recursive: true, force: true });
});

test('a sale by barcode reduces the stock', async () => {
  // Load the sample products (the button on the empty Products page).
  await window.getByRole('button', { name: 'Products' }).click();
  await window.getByRole('button', { name: 'Load sample products' }).click();
  await expect(window.getByRole('row', { name: /Eraser/ })).toBeVisible();

  // Back to checkout: scan two barcodes. A barcode scanner does exactly
  // this: it types the digits and presses Enter.
  await window.getByRole('button', { name: 'Checkout' }).click();
  const scan = window.getByLabel('Barcode or product name');
  await scan.fill('3*8690000000011'); // 3 squared notebooks, $4.50 each
  await scan.press('Enter');
  await scan.fill('8690000000080'); // 1 eraser, $1.00
  await scan.press('Enter');
  await expect(window.getByTestId('cart-total')).toHaveText('$14.50');

  // Take payment with F9: $20 in cash, $5.50 change.
  await window.keyboard.press('F9');
  await window.getByLabel('Cash received').fill('20');
  await expect(window.getByText('$5.50')).toBeVisible();
  await window.keyboard.press('Enter');
  await expect(window.getByRole('status')).toContainText('Sale #1 completed. Change: $5.50.');

  // Stock: 3 of the 46 notebooks were sold.
  await window.getByRole('button', { name: 'Products' }).click();
  await expect(window.getByRole('row', { name: /Squared notebook/ })).toContainText('43');
});

test('cannot sell more than is in stock', async () => {
  await window.getByRole('button', { name: 'Products' }).click();
  await window.getByRole('button', { name: 'Load sample products' }).click();
  await window.getByRole('button', { name: 'Checkout' }).click();

  // There are 4 yellow highlighters in stock; let's scan 5.
  const scan = window.getByLabel('Barcode or product name');
  await scan.fill('5*8690000000073');
  await scan.press('Enter');
  await expect(window.getByText('Only 4 in stock')).toBeVisible();

  await window.keyboard.press('F9');
  await window.getByRole('button', { name: /Complete sale/ }).click();
  await expect(window.getByRole('status')).toContainText('Not enough stock');
});
