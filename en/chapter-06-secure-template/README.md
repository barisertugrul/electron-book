# Chapter 6 — Secure Template

The secure Electron template that the book's later projects build on:

- Secure defaults on (`contextIsolation`, `sandbox`, `nodeIntegration: false`)
- A strict Content Security Policy (CSP)
- Pages load from a custom `app://bundle` protocol instead of `file://`
- The IPC sender is validated; navigation and new windows are restricted
- `shell.openExternal` only for allowlisted addresses
- Permission requests (camera, notifications...) are denied
- Electron Fuses (`forge.config.js`)

```bash
npm install
npm start
npm test
```

Written for Electron 45.5.0.
