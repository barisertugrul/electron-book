# Ek C — TypeScript'e geçiş: Sistem Bilgisi

Bölüm 5'teki Sistem Bilgisi uygulamasının TypeScript ile yazılmış hâli. Ana süreç, preload ve sayfa aynı tür tanımlarını (`src/shared/types.ts`) kullanır; IPC kanalının adı ya da döndürdüğü veri uyuşmazsa hata derleme sırasında görünür.

```bash
npm install
npm start        # önce tsc ile dist/ klasörüne çevirir, sonra uygulamayı açar
npm test         # tsc + node:test
npx tsc --noEmit # yalnızca tür denetimi, dosya yazmaz
```

Electron 45.5.0 ve TypeScript 7.0 ile yazılmıştır.
