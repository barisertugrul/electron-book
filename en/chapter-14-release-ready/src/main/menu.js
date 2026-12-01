// menu.js — The application menu. Its labels are in the selected language;
// the menu is rebuilt when the language changes.

import { Menu, app } from 'electron';

// actions: the functions that menu items call (main.js provides them)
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
        // Developer tools only during development (in the unpackaged app)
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
