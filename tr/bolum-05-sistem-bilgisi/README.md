# Bölüm 5 — Sistem Bilgisi

İşletim sistemi, işlemci ve bellek bilgilerini gösteren mini uygulama. Üç IPC desenini bir arada kullanır: `invoke`/`handle` (bilgi isteme), `send`/`on` (panoya kopyalama) ve `webContents.send` (iki saniyede bir bellek güncellemesi). "Klonlama testi" düğmesi hangi verilerin IPC'den nasıl geçtiğini gösterir.

```bash
npm install
npm start
npm test         # Electron'suz, düz Node.js ile
```

Electron 45.5.0 ile yazılmıştır.
