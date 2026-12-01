# Appendix C — Moving to TypeScript: System Info

The System Info app from Chapter 5, written in TypeScript. The main process, the preload and the page share the same type definitions (`src/shared/types.ts`); if an IPC channel's name or returned data does not match, the error shows up at compile time.

```bash
npm install
npm start        # compiles to dist/ with tsc first, then opens the app
npm test         # tsc + node:test
npx tsc --noEmit # type check only, writes no files
```

Written for Electron 45.5.0 and TypeScript 7.0.
