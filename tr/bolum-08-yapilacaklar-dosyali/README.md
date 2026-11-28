# Bölüm 8 — Yapılacaklar (dosyalı)

Bölüm 7'deki Yapılacaklar'ın dosyalarla çalışan hâli:

- **Dosya** menüsü: Yeni Liste, Aç, Kaydet, Farklı Kaydet, Markdown olarak dışa aktar
- `.json` listeleri açar; `.txt` ve `.md` dosyalarının satırlarını göreve çevirir
- Pencereye sürükleyip bırakılan dosyayı açar (`webUtils.getPathForFile`)
- Kaydedilmemiş değişiklikte başlıkta nokta; kapatırken, yeni liste açarken "Değişiklikler kaydedilsin mi?" sorusu
- Tema, pencere boyutu ve son açılan liste `userData/settings.json` dosyasında saklanır

Denemek için `ornekler/` klasöründeki `kirtasiye.json` ve `alisveris.txt` dosyalarını pencereye sürükleyin.

```bash
npm install
npm start
npm test
```

Electron 45.5.0 ile yazılmıştır.
