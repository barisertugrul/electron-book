# Bölüm 2 — İlk Proje

Electron Forge'un `npm init electron-app@latest` komutuyla oluşturduğu projenin kitapta kullandığımız hâli: ESM ana süreç (`"type": "module"`), `.cjs` preload ve Türkçe yorumlu `forge.config.js`.

```bash
npm install
npm start        # geliştirme modunda aç
npm run make     # dağıtım paketi oluştur (out/make)
```

Electron 45.5.0 ve Electron Forge 8 ile yazılmıştır.
