// receipt.js — Fiş yazdırma.
//
// Fişi, ekranda görünmeyen dar bir pencerede (termal rulonun genişliğinde)
// çizip webContents.print ile yazıcıya göndeririz. Ayarlarda yazıcı
// seçilmemişse fişi PDF olarak Belgeler klasörüne kaydederiz; yazıcısı
// olmayan bir bilgisayarda da uygulama denenebilsin.

import { app } from 'electron';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { createWindow, loadPage } from './window.js';

// Kâğıt genişliği (mm) -> pencere genişliği (piksel, 96 dpi'de 1 mm ≈ 3,78 piksel).
// Çoğu küçük işletme 57/58 mm rulo kullanır; 80 mm daha geniş fişler içindir.
export const PAPER_WIDTHS = { 58: 219, 80: 302 };

// Hazır olmasını beklediğimiz pencereler: webContents.id -> resolve
const waiting = new Map();

export function pageReady(webContents) {
  waiting.get(webContents.id)?.();
}

function waitForReady(webContents, timeoutMs = 10_000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiting.delete(webContents.id);
      reject(new Error('timeout'));
    }, timeoutMs);
    waiting.set(webContents.id, () => {
      clearTimeout(timer);
      waiting.delete(webContents.id);
      resolve();
    });
  });
}

// webContents.print, sonucu bir geri çağırma (callback) fonksiyonuyla bildirir.
// Onu await ile kullanabilmek için bir Promise'e sarıyoruz (Köşe Taşı 4).
function print(webContents, options) {
  return new Promise((resolve, reject) => {
    webContents.print(options, (success, failureReason) => {
      if (success) resolve();
      else reject(new Error(failureReason));
    });
  });
}

// Dönüş: { printer } ya da { filePath }
export async function printReceipt(saleId, { printer, folderName, paperWidth }) {
  const width = PAPER_WIDTHS[paperWidth] ?? PAPER_WIDTHS[58];
  const window = createWindow({ show: false, width, height: 600, useContentSize: true, backgroundColor: '#ffffff' });
  try {
    const ready = waitForReady(window.webContents);
    await loadPage(window, `receipt/${saleId}`);
    await ready;

    if (printer) {
      await print(window.webContents, {
        silent: true, // Yazdırma penceresi açılmadan doğrudan seçili yazıcıya
        deviceName: printer,
        margins: { marginType: 'none' },
      });
      return { printer };
    }

    // Fişin boyu içeriğe göre değişir; sayfanın yüksekliğini ölçüp PDF'in
    // kâğıt boyunu ona göre veriyoruz (inç cinsinden).
    const height = await window.webContents.executeJavaScript("document.querySelector('.receipt').scrollHeight");
    const pdf = await window.webContents.printToPDF({
      pageSize: { width: width / 96, height: (height + 8) / 96 },
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      printBackground: true,
    });
    const folder = path.join(app.getPath('documents'), folderName);
    await mkdir(folder, { recursive: true });
    const filePath = path.join(folder, `${String(saleId).padStart(6, '0')}.pdf`);
    await writeFile(filePath, pdf);
    return { filePath };
  } finally {
    window.destroy();
  }
}
