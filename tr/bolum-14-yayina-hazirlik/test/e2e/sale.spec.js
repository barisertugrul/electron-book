// sale.spec.js — Uçtan uca test: gerçek uygulamayı açar, bir kasiyer gibi
// barkod okutur, ödeme alır ve sonucu ekranda ve stokta denetler (Bölüm 13.15).
//
// Çalıştırmak için: npm run test:e2e
// (Önce uygulamayı derler, sonra bu dosyadaki testleri çalıştırır.)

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
  // Her test boş bir veri klasörüyle başlar; gerçek verilerinize dokunmaz.
  dataDir = mkdtempSync(path.join(os.tmpdir(), 'kirtasiye-test-'));
  app = await electron.launch({
    executablePath: require('electron'), // node_modules'teki Electron
    args: [
      '.',
      '--lang=tr-TR', // Metinleri Türkçe arayacağız
      // Linux'ta root kullanıcısıyla (örneğin bir CI makinesinde) gerekir.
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

test('barkodla satış yapılır, stok düşer', async () => {
  // Örnek ürünleri yükle (Ürünler sayfasındaki boş liste düğmesi).
  await window.getByRole('button', { name: 'Ürünler' }).click();
  await window.getByRole('button', { name: 'Örnek ürünleri yükle' }).click();
  await expect(window.getByRole('row', { name: /Silgi/ })).toBeVisible();

  // Kasaya dön: iki barkod okut. Barkod okuyucu da tam olarak bunu yapar:
  // rakamları yazar ve Enter'a basar.
  await window.getByRole('button', { name: 'Kasa' }).click();
  const scan = window.getByLabel('Barkod ya da ürün adı');
  await scan.fill('3*8690000000011'); // 3 kareli defter, 45,00 ₺
  await scan.press('Enter');
  await scan.fill('8690000000080'); // 1 silgi, 10,00 ₺
  await scan.press('Enter');
  await expect(window.getByTestId('cart-total')).toHaveText('₺145,00');

  // F9 ile ödeme al: 200 ₺ nakit, para üstü 55 ₺.
  await window.keyboard.press('F9');
  await window.getByLabel('Alınan para').fill('200');
  await expect(window.getByText('₺55,00')).toBeVisible();
  await window.keyboard.press('Enter');
  await expect(window.getByRole('status')).toContainText('Satış #1 tamamlandı. Para üstü: ₺55,00.');

  // Stok: 46 defterden 3'ü satıldı.
  await window.getByRole('button', { name: 'Ürünler' }).click();
  await expect(window.getByRole('row', { name: /Kareli defter/ })).toContainText('43');
});

test('stokta olmayan adet satılamaz', async () => {
  await window.getByRole('button', { name: 'Ürünler' }).click();
  await window.getByRole('button', { name: 'Örnek ürünleri yükle' }).click();
  await window.getByRole('button', { name: 'Kasa' }).click();

  // Fosforlu kalemden stokta 4 tane var; 5 tane okutalım.
  const scan = window.getByLabel('Barkod ya da ürün adı');
  await scan.fill('5*8690000000073');
  await scan.press('Enter');
  await expect(window.getByText('Stokta yalnızca 4 adet var')).toBeVisible();

  await window.keyboard.press('F9');
  await window.getByRole('button', { name: /Satışı tamamla/ }).click();
  await expect(window.getByRole('status')).toContainText('stok yetersiz');
});
