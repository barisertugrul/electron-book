// window-manager.js — Uygulamanın bütün pencerelerini yöneten sınıf.
//
// Bu projede dört tür pencere var: kasa (ana pencere), ürün düzenleme,
// müşteri ekranı ve fişi yazdırmak için açılan gizli pencere. Hangi
// pencerenin açık olduğunu, hangisinin hangi pencerenin "çocuğu" olduğunu
// ve pencerelere toplu haber göndermeyi tek bir sınıfta topluyoruz
// (Köşe Taşı 11).

import { MessageChannelMain, screen } from 'electron';

import { createWindow, loadPage } from './window.js';

export class WindowManager {
  // # ile başlayan alanlar sınıfa özeldir; dışarıdan erişilemez.
  #windows = new Map(); // anahtar -> BrowserWindow: 'main', 'display', 'editor:12'
  #t;

  // t: o anki dilin çeviri fonksiyonunu döndüren bir fonksiyon
  constructor(getT) {
    this.#t = getT;
  }

  get main() {
    return this.#windows.get('main') ?? null;
  }

  isOpen(key) {
    return this.#windows.has(key);
  }

  // Aynı anahtarla açık bir pencere varsa onu öne getirir; yoksa açar.
  async #open(key, route, options) {
    const existing = this.#windows.get(key);
    if (existing) {
      if (existing.isMinimized()) existing.restore();
      existing.focus();
      return existing;
    }
    const window = createWindow(options);
    this.#windows.set(key, window);
    window.on('closed', () => this.#windows.delete(key));
    await loadPage(window, route);
    return window;
  }

  openMain() {
    return this.#open('main', '', {
      width: 1240,
      height: 780,
      minWidth: 980,
      minHeight: 620,
      title: this.#t()('app.name'),
    });
  }

  // productId null ise yeni ürün. Her ürün için en fazla bir pencere açılır;
  // aynı ürüne ikinci kez tıklanırsa açık olan pencere öne gelir.
  openEditor(productId = null) {
    const key = `editor:${productId ?? 'new'}`;
    return this.#open(key, `editor/${productId ?? 'new'}`, {
      parent: this.main, // Ana pencerenin üstünde durur, onunla birlikte küçülür
      width: 520,
      height: 620,
      resizable: false,
      minimizable: false,
      autoHideMenuBar: true,
      title: this.#t()(productId ? 'editor.editTitle' : 'editor.newTitle'),
    });
  }

  // Müşteri ekranı: kasiyerin karşısındaki ikinci monitörde sepeti ve
  // toplamı gösterir. İkinci bir ekran bağlıysa orada tam ekran açılır.
  async openDisplay() {
    if (this.isOpen('display')) return this.#open('display');
    const external = screen.getAllDisplays().find((d) => d.id !== screen.getPrimaryDisplay().id);
    const placement = external
      ? { x: external.bounds.x, y: external.bounds.y, fullscreen: true }
      : { width: 760, height: 480 };
    const display = await this.#open('display', 'display', {
      ...placement,
      autoHideMenuBar: true,
      title: this.#t()('display.title'),
    });
    this.#connectDisplay(display);
    display.on('closed', () => this.main?.webContents.send('display:closed'));
    return display;
  }

  // Kasa ile müşteri ekranı arasında doğrudan bir kanal (MessagePort) kurar.
  // Sepet her değiştiğinde kasa ekranı mesajı bu kanaldan gönderir; mesaj
  // ana süreçten geçmez.
  #connectDisplay(display) {
    const { port1, port2 } = new MessageChannelMain();
    this.main.webContents.postMessage('display:port', null, [port1]);
    display.webContents.postMessage('display:port', null, [port2]);
  }

  // Bir IPC isteğini gönderen pencereyi kapatır (ürün kaydedilince).
  closeSender(webContents) {
    for (const window of this.#windows.values()) {
      if (window.webContents === webContents && window !== this.main) window.close();
    }
  }

  // Bütün açık pencerelere aynı haberi gönderir: "ürünler değişti",
  // "dil değişti" gibi. Pencereler kendi verilerini yeniden yükler.
  broadcast(channel, payload) {
    for (const window of this.#windows.values()) window.webContents.send(channel, payload);
  }

  // Dil değişince pencere başlıkları da değişsin.
  retitle() {
    const t = this.#t();
    for (const [key, window] of this.#windows) {
      if (key === 'main') window.setTitle(t('app.name'));
      else if (key === 'display') window.setTitle(t('display.title'));
      else window.setTitle(t(key === 'editor:new' ? 'editor.newTitle' : 'editor.editTitle'));
    }
  }
}
