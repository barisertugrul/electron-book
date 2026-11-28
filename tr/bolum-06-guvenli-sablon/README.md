# Bölüm 6 — Güvenli Şablon

Kitabın sonraki projelerine temel olan güvenli Electron şablonu:

- Varsayılan güvenlik ayarları açık (`contextIsolation`, `sandbox`, `nodeIntegration: false`)
- Sıkı İçerik Güvenlik Politikası (CSP)
- Sayfalar `file://` yerine özel `app://bundle` protokolünden yüklenir
- IPC göndericisi doğrulanır; gezinme ve yeni pencere açılması sınırlanır
- `shell.openExternal` yalnızca izin listesindeki adreslere
- İzin istekleri (kamera, bildirim...) reddedilir
- Electron Fuses (`forge.config.js`)

```bash
npm install
npm start
npm test
```

Electron 45.5.0 ile yazılmıştır.
