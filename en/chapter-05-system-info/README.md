# Chapter 5 — System Info

A mini app that shows operating system, processor and memory information. It uses the three IPC patterns together: `invoke`/`handle` (asking for information), `send`/`on` (copying to the clipboard) and `webContents.send` (a memory update every two seconds). The "Clone experiment" button shows which values pass through IPC and how.

```bash
npm install
npm start
npm test         # without Electron, with plain Node.js
```

Written for Electron 45.5.0.
