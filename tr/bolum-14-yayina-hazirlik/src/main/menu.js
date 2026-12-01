// menu.js — Uygulama menüsü. Metinler seçili dilde; dil değişince menü
// yeniden kurulur.

import { Menu, app } from 'electron';

// actions: menü öğelerinin çağıracağı fonksiyonlar (main.js verir)
export function buildMenu(t, actions) {
  const template = [
    {
      label: t('menu.file'),
      submenu: [
        { label: t('menu.backup'), click: actions.backup },
        { label: t('menu.restore'), click: actions.restore },
        { type: 'separator' },
        { label: t('menu.quit'), role: 'quit' },
      ],
    },
    {
      label: t('menu.view'),
      submenu: [
        { label: t('menu.customerDisplay'), accelerator: 'CmdOrCtrl+D', click: actions.openDisplay },
        { type: 'separator' },
        { label: t('menu.fullscreen'), role: 'togglefullscreen' },
        // Geliştirici araçları yalnızca geliştirirken (paketlenmemiş uygulamada)
        ...(app.isPackaged ? [] : [{ label: t('menu.devTools'), role: 'toggleDevTools' }]),
      ],
    },
    {
      label: t('menu.help'),
      submenu: [
        { label: t('menu.checkUpdates'), click: actions.checkUpdates },
        { label: t('menu.openLogs'), click: actions.openLogs },
        { type: 'separator' },
        { label: t('menu.about'), click: actions.about },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
