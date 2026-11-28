// backup.js — Taking backups and restoring from a backup.
//
// A shop must not lose its sales and stock records. There are two kinds of backup:
// - Manual backup: the user saves it to a file from the menu or from Settings
//   (for example, to a USB stick).
// - Automatic backup: on the first launch of each day, the app leaves a copy
//   in the user data folder; the last 7 days are kept.

import { app, dialog } from 'electron';
import { mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

import { today } from '../shared/money.js';
import { Shop } from './shop.js';

const AUTO_KEEP = 7;

export async function autoBackup(shop) {
  const folder = path.join(app.getPath('userData'), 'backups');
  await mkdir(folder, { recursive: true });
  const file = path.join(folder, `auto-${today()}.sqlite`);
  const files = (await readdir(folder)).filter((name) => /^auto-\d{4}-\d{2}-\d{2}\.sqlite$/.test(name)).sort();
  if (!files.includes(path.basename(file))) {
    await shop.backupTo(file);
    files.push(path.basename(file));
  }
  // Since the date is in the name, alphabetical order is date order.
  for (const old of files.slice(0, -AUTO_KEEP)) await rm(path.join(folder, old));
}

export async function createBackup(shop, parent, t) {
  const { canceled, filePath } = await dialog.showSaveDialog(parent, {
    title: t('backup.saveTitle'),
    defaultPath: path.join(app.getPath('documents'), `${t('backup.fileName')}-${today()}.sqlite`),
    filters: [{ name: t('backup.fileType'), extensions: ['sqlite'] }],
  });
  if (canceled) return { canceled: true };
  await shop.backupTo(filePath);
  return { filePath };
}

export async function restoreBackup(shop, parent, t) {
  const { canceled, filePaths } = await dialog.showOpenDialog(parent, {
    title: t('backup.openTitle'),
    defaultPath: app.getPath('documents'),
    properties: ['openFile'],
    filters: [{ name: t('backup.fileType'), extensions: ['sqlite'] }],
  });
  if (canceled) return { canceled: true };

  // Check the file first, then ask the user: restoring overwrites today's
  // data and cannot be undone.
  const count = Shop.checkBackup(filePaths[0]);
  const { response } = await dialog.showMessageBox(parent, {
    type: 'warning',
    title: t('backup.confirmTitle'),
    message: t('backup.confirmMessage', { count }),
    detail: t('backup.confirmDetail'),
    buttons: [t('backup.confirmYes'), t('common.cancel')],
    defaultId: 1,
    cancelId: 1,
  });
  if (response !== 0) return { canceled: true };

  // Right before restoring, back up today's data too, so we can go back
  // if the wrong file was chosen.
  await shop.backupTo(path.join(app.getPath('userData'), 'backups', `before-restore-${Date.now()}.sqlite`));
  await shop.restoreFrom(filePaths[0]);
  return { restored: true };
}
