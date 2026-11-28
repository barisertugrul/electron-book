import { defineConfig } from 'vite';

// Vite bundles the main process code into a single file. Node.js's own
// modules are not copied into it; they are loaded with require at run time.
// Forge keeps this list ready, but the fairly new node:sqlite is missing from it,
// so we add it. Without it we get "DatabaseSync is not a constructor".
export default defineConfig({
  build: {
    rollupOptions: {
      external: ['node:sqlite'],
    },
  },
});
