# Bölüm 13 — Kırtasiye Stok ve Satış

Bir mahalle kırtasiyesi için kasa, stok ve fiş uygulaması. Barkod okuyucuyla satış, stok hareketleri, gün sonu raporu, fiş yazdırma, müşteriye dönük ikinci ekran, otomatik yedek ve iki dil (Türkçe, İngilizce).

![Kırtasiye](ekran.png)

## Çalıştırma

```bash
npm install
npm start
```

Denemek için **Ürünler** sayfasındaki **Örnek ürünleri yükle** düğmesine basın (20 ürün). Kasada barkodu yazıp Enter'a basmak, barkod okuyucuyla okutmakla aynıdır: `8690000000011` kareli defter, `3*8690000000080` üç silgi ekler. **F9** ödeme alır.

Birim testleri Electron açılmadan, Vitest ile çalışır (`node:sqlite` için Node.js 22.13 ya da daha yenisi gerekir). Uçtan uca testler uygulamayı derleyip Playwright ile açar:

```bash
npm test
npm run test:e2e
```

## Özellikler

- Klavyeyle kasa: barkod ya da ad ile ürün ekleme, `3*barkod` ile adet, F9 ödeme, nakitte para üstü
- Ürün ekleme ve düzenleme ayrı bir pencerede; kaydedince bütün pencereler yenilenir
- Stok hareketleri: satış, mal girişi, sayım; her değişiklik kayıtlı
- Kritik stok rozeti ve satıştan sonra sistem bildirimi
- Gün sonu raporu: ciro, nakit/kart, brüt kâr, en çok satanlar
- Fiş: 57/58 mm ya da 80 mm termal yazıcıya sessiz yazdırma (Ayarlar'dan seçilir); yazıcı yoksa PDF
- Müşteri ekranı: ikinci monitörde sepet ve toplam (`MessageChannelMain`)
- Otomatik günlük yedek (son 7 gün), elle yedek ve geri yükleme
- Türkçe ve İngilizce arayüz; menü, diyalog ve bildirimler de seçili dilde
- Açık ve koyu tema

## Dosyalar

| Dosya | Süreç | Görevi |
| --- | --- | --- |
| `src/main/main.js` | Ana süreç | Başlangıç: veritabanı, dil, menü, IPC |
| `src/main/shop.js` | Ana süreç | Veritabanı, servisler, yedek |
| `src/main/product-service.js` | Ana süreç | Ürünler ve stok hareketleri |
| `src/main/sale-service.js` | Ana süreç | Satış ve gün sonu raporu |
| `src/main/settings-service.js` | Ana süreç | İşletme ayarları |
| `src/main/window-manager.js` | Ana süreç | Pencereler, müşteri ekranı kanalı |
| `src/main/receipt.js` | Ana süreç | Fiş yazdırma ve PDF |
| `src/main/backup.js` | Ana süreç | Otomatik ve elle yedek, geri yükleme |
| `src/main/ipc.js`, `menu.js` | Ana süreç | IPC kanalları, uygulama menüsü |
| `src/preload.js` | Preload | `window.shop` köprüsü |
| `src/shared/` | İki süreç | Dil dosyaları, para, barkod, örnek ürünler |
| `src/renderer/` | İşleyici | React arayüzü (`pages/`, `windows/`, `components/`) |
| `test/` | — | Vitest ve Playwright testleri |

## Kullanılan npm paketleri

- [`react`](https://react.dev/), `react-dom`: arayüz
- [`vite`](https://vite.dev/), [`@vitejs/plugin-react`](https://github.com/vitejs/vite-plugin-react), [`@electron-forge/plugin-vite`](https://www.electronforge.io/config/plugins/vite): derleme
- [`vitest`](https://vitest.dev/): birim testleri
- [`@playwright/test`](https://playwright.dev/): uçtan uca testler

Veritabanı için ek paket yok: SQLite, Electron 45'in içindeki Node.js ile gelen `node:sqlite` modülüyle kullanılır.
