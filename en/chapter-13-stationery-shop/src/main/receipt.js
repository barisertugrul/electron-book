// receipt.js — Printing receipts.
//
// We draw the receipt in a narrow window that is never shown (as wide as the
// thermal roll) and send it to the printer with webContents.print. If no
// printer is chosen in Settings, we save the receipt as a PDF in Documents, so
// the app can be tried on a computer without a printer too.

import { app } from 'electron';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { createWindow, loadPage } from './window.js';

// Paper width (mm) -> window width (pixels; at 96 dpi 1 mm ≈ 3.78 pixels).
// Most small shops use 57/58 mm rolls; 80 mm is for wider receipts.
export const PAPER_WIDTHS = { 58: 219, 80: 302 };

// Windows we are waiting for: webContents.id -> resolve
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

// webContents.print reports its result through a callback function.
// We wrap it in a Promise so that we can use it with await (Cornerstone 4).
function print(webContents, options) {
  return new Promise((resolve, reject) => {
    webContents.print(options, (success, failureReason) => {
      if (success) resolve();
      else reject(new Error(failureReason));
    });
  });
}

// Returns { printer } or { filePath }
export async function printReceipt(saleId, { printer, folderName, paperWidth }) {
  const width = PAPER_WIDTHS[paperWidth] ?? PAPER_WIDTHS[58];
  const window = createWindow({ show: false, width, height: 600, useContentSize: true, backgroundColor: '#ffffff' });
  try {
    const ready = waitForReady(window.webContents);
    await loadPage(window, `receipt/${saleId}`);
    await ready;

    if (printer) {
      await print(window.webContents, {
        silent: true, // Straight to the chosen printer, without the print dialog
        deviceName: printer,
        margins: { marginType: 'none' },
      });
      return { printer };
    }

    // The receipt's length depends on its content; we measure the page height
    // and size the PDF paper to match (in inches).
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
