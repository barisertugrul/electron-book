// logger.js — Error logs and crash dumps (Chapter 14.10).
//
// While the app runs at the till, we are not sitting next to it. When the
// user says "the program closed", the logs are the only way to find out
// what happened. So we write important events and errors to a file:
//   Windows: %APPDATA%\Stationery Shop\logs\main.log
// If there is a crash, Electron also leaves a dump (.dmp) file.

import { app, crashReporter } from 'electron';
import log from 'electron-log/main';
import path from 'node:path';

export function setupLogging() {
  // Crash dumps are only written to disk, never sent to a server.
  // Their folder: app.getPath('crashDumps')
  crashReporter.start({ uploadToServer: false });

  // Keep the logs next to the data: <userData>/logs/main.log
  log.transports.file.resolvePathFn = (variables) =>
    path.join(app.getPath('userData'), 'logs', variables.fileName);
  log.transports.file.level = 'info';
  log.transports.file.maxSize = 1024 * 1024; // At 1 MB it becomes main.old.log
  // Send console.log and console.error to the file too: we get logs from
  // the code of earlier chapters without changing it.
  Object.assign(console, log.functions);
  // Errors nobody caught: log them, but do not open a window.
  log.errorHandler.startCatching({ showDialog: false });

  // When a window's renderer process or the GPU process goes away unexpectedly
  app.on('render-process-gone', (event, webContents, details) => {
    log.error('Renderer process gone:', details.reason, details.exitCode);
  });
  app.on('child-process-gone', (event, details) => {
    log.error('Child process gone:', details.type, details.reason, details.exitCode);
  });

  log.info(`${app.getName()} ${app.getVersion()} started (Electron ${process.versions.electron}, ${process.platform})`);
  return log;
}

// For the "Open log folder" command
export function logFolder() {
  return path.dirname(log.transports.file.getFile().path);
}
