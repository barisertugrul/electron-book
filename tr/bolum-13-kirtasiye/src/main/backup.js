// backup.js — Yedek alma ve yedekten geri yükleme.
//
// Bir işletmenin satış ve stok kaydı kaybolmamalı. İki tür yedek var:
// - Elle yedek: kullanıcı menüden ya da Ayarlar'dan bir dosyaya kaydeder
//   (örneğin bir USB belleğe).
// - Otomatik yedek: uygulama her gün ilk açılışta kullanıcı verisi klasörüne
//   bir kopya bırakır; son 7 gün saklanır.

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
  // Ada tarih yazdığımız için alfabetik sıra, tarih sırasıdır.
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

  // Önce dosyayı denetle, sonra kullanıcıya sor: geri yükleme bugünkü
  // verinin üzerine yazar ve geri alınamaz.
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

  // Geri yüklemeden hemen önce bugünkü veriyi de yedekle: yanlış dosya
  // seçildiyse geri dönülebilsin.
  await shop.backupTo(path.join(app.getPath('userData'), 'backups', `before-restore-${Date.now()}.sqlite`));
  await shop.restoreFrom(filePaths[0]);
  return { restored: true };
}
