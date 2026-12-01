// logger.js — Hata kayıtları ve çökme dökümleri (Bölüm 14.10).
//
// Uygulama kasada çalışırken başında biz değiliz. Kullanıcı "program
// kapandı" dediğinde ne olduğunu ancak kayıtlardan öğrenebiliriz. Bu yüzden
// önemli olayları ve hataları bir dosyaya yazıyoruz:
//   Windows: %APPDATA%\Kırtasiye\logs\main.log
// Çökme olursa Electron ayrıca bir döküm (.dmp) dosyası bırakır.

import { app, crashReporter } from 'electron';
import log from 'electron-log/main';
import path from 'node:path';

export function setupLogging() {
  // Çökme dökümleri yalnızca diske yazılır, hiçbir sunucuya gönderilmez.
  // Klasörü: app.getPath('crashDumps')
  crashReporter.start({ uploadToServer: false });

  // Kayıtlar verilerin yanında dursun: <userData>/logs/main.log
  log.transports.file.resolvePathFn = (variables) =>
    path.join(app.getPath('userData'), 'logs', variables.fileName);
  log.transports.file.level = 'info';
  log.transports.file.maxSize = 1024 * 1024; // 1 MB dolunca main.old.log olur
  // console.log ve console.error da dosyaya gitsin: Önceki bölümlerde
  // yazdığımız kodu değiştirmeden kayıt almış oluruz.
  Object.assign(console, log.functions);
  // Hiçbir yerde yakalanmamış hatalar: kaydet, ama pencere açma.
  log.errorHandler.startCatching({ showDialog: false });

  // Bir pencerenin işleyici süreci ya da GPU süreci beklenmedik şekilde kapanırsa
  app.on('render-process-gone', (event, webContents, details) => {
    log.error('İşleyici süreç kapandı:', details.reason, details.exitCode);
  });
  app.on('child-process-gone', (event, details) => {
    log.error('Yardımcı süreç kapandı:', details.type, details.reason, details.exitCode);
  });

  log.info(`${app.getName()} ${app.getVersion()} başladı (Electron ${process.versions.electron}, ${process.platform})`);
  return log;
}

// "Kayıt klasörünü aç" komutu için
export function logFolder() {
  return path.dirname(log.transports.file.getFile().path);
}
