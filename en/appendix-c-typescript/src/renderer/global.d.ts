// Tells the page code that window.systemInfo exists, and what its type is.
// This file is not compiled to JavaScript; it is type information only.
import type { SystemInfoApi } from '../shared/types.js';

declare global {
  interface Window {
    systemInfo: SystemInfoApi;
  }
}
