# Chapter 7 — To-Do

A to-do list that feels like a desktop app: app menu, context menu, keyboard shortcuts, a light/dark/system theme (`nativeTheme`) and its own title bar (`titleBarStyle: 'hidden'`). The list lives in the main process; in this chapter it is kept in memory only.

```bash
npm install
npm start
npm test
```

| Shortcut | Action |
| --- | --- |
| `Ctrl+N` (`Cmd+N` on macOS) | Focus the new task box |
| `Ctrl+Shift+Backspace` | Clear completed tasks |

Written for Electron 45.5.0.
