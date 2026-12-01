// Sayfadaki koda window.systemInfo'nun var olduğunu ve türünü anlatır.
// Bu dosya JavaScript'e çevrilmez; yalnızca tür bilgisidir.
import type { SystemInfoApi } from '../shared/types.js';

declare global {
  interface Window {
    systemInfo: SystemInfoApi;
  }
}
