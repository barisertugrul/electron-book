// Templates for the app menu and the context (right-click) menu.
import { Menu, nativeTheme, shell } from 'electron';

const isMac = process.platform === 'darwin';

// actions: functions provided by main.js. The menu only calls them;
// it does not know how the actual work is done.
export function buildAppMenu(actions) {
  const template = [
    // On macOS the first menu always carries the app's name.
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        { label: 'New List', accelerator: 'CmdOrCtrl+Shift+N', click: () => actions.newList() },
        { label: 'Open…', accelerator: 'CmdOrCtrl+O', click: () => actions.openList() },
        { type: 'separator' },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => actions.save() },
        { label: 'Save As…', accelerator: 'CmdOrCtrl+Shift+S', click: () => actions.saveAs() },
        { label: 'Export as Markdown…', accelerator: 'CmdOrCtrl+E', click: () => actions.exportMarkdown() },
        { type: 'separator' },
        { label: 'Show Settings Folder', click: () => actions.showSettingsFolder() },
        { type: 'separator' },
        isMac ? { role: 'close', label: 'Close Window' } : { role: 'quit', label: 'Quit' },
      ],
    },
    {
      label: 'Task',
      submenu: [
        {
          label: 'New Task',
          accelerator: 'CmdOrCtrl+N',
          click: () => actions.focusNewTask(),
        },
        {
          label: 'Clear Completed',
          accelerator: 'CmdOrCtrl+Shift+Backspace',
          click: () => actions.clearCompleted(),
        },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo', label: 'Undo' },
        { role: 'redo', label: 'Redo' },
        { type: 'separator' },
        { role: 'cut', label: 'Cut' },
        { role: 'copy', label: 'Copy' },
        { role: 'paste', label: 'Paste' },
        { role: 'selectAll', label: 'Select All' },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Theme',
          submenu: [
            themeItem('system', 'Follow System', actions),
            themeItem('light', 'Light', actions),
            themeItem('dark', 'Dark', actions),
          ],
        },
        { type: 'separator' },
        { role: 'zoomIn', label: 'Zoom In' },
        { role: 'zoomOut', label: 'Zoom Out' },
        { role: 'resetZoom', label: 'Actual Size' },
        { type: 'separator' },
        { role: 'reload', label: 'Reload' },
        { role: 'toggleDevTools', label: 'Developer Tools' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Electron Documentation',
          click: () => shell.openExternal('https://www.electronjs.org/docs/latest'),
        },
      ],
    },
  ];

  return Menu.buildFromTemplate(template);
}

// A single option in the Theme menu. Among "radio" items in the same
// submenu, only one can be checked.
function themeItem(source, label, actions) {
  return {
    label,
    type: 'radio',
    checked: nativeTheme.themeSource === source,
    click: () => actions.setTheme(source),
  };
}

// The menu that opens when a task is right-clicked.
export function buildTaskContextMenu(task, actions) {
  return Menu.buildFromTemplate([
    {
      label: task.done ? 'Mark as Not Done' : 'Mark as Done',
      click: () => actions.toggleTask(task.id),
    },
    { type: 'separator' },
    {
      label: 'Delete',
      click: () => actions.removeTask(task.id),
    },
  ]);
}
