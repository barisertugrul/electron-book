// window-manager.js — The class that manages all of the app's windows.
//
// This project has four kinds of window: checkout (the main window), product
// editor, customer display and the hidden window for printing receipts. We keep
// track of which windows are open, which window is the "child" of which,
// and how to send news to all windows, in a single class
// (Cornerstone 11).

import { MessageChannelMain, screen } from 'electron';

import { createWindow, loadPage } from './window.js';

export class WindowManager {
  // Fields starting with # are private to the class; outside code cannot reach them.
  #windows = new Map(); // key -> BrowserWindow: 'main', 'display', 'editor:12'
  #t;

  // getT: a function that returns the translation function of the current language
  constructor(getT) {
    this.#t = getT;
  }

  get main() {
    return this.#windows.get('main') ?? null;
  }

  isOpen(key) {
    return this.#windows.has(key);
  }

  // If a window with the same key is open, brings it forward; otherwise opens it.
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

  // A productId of null means a new product. At most one window opens per product;
  // clicking the same product again brings its open window forward.
  openEditor(productId = null) {
    const key = `editor:${productId ?? 'new'}`;
    return this.#open(key, `editor/${productId ?? 'new'}`, {
      parent: this.main, // Stays above the main window and minimizes with it
      width: 520,
      height: 620,
      resizable: false,
      minimizable: false,
      autoHideMenuBar: true,
      title: this.#t()(productId ? 'editor.editTitle' : 'editor.newTitle'),
    });
  }

  // Customer display: shows the cart and the total on a second monitor that
  // faces the customer. If a second screen is connected, it opens full screen there.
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

  // Sets up a direct channel (MessagePort) between checkout and the customer display.
  // Whenever the cart changes, the checkout sends a message through this channel;
  // the message does not pass through the main process.
  #connectDisplay(display) {
    const { port1, port2 } = new MessageChannelMain();
    this.main.webContents.postMessage('display:port', null, [port1]);
    display.webContents.postMessage('display:port', null, [port2]);
  }

  // Closes the window that sent an IPC request (after a product is saved).
  closeSender(webContents) {
    for (const window of this.#windows.values()) {
      if (window.webContents === webContents && window !== this.main) window.close();
    }
  }

  // Sends the same news to every open window, such as "products changed" or
  // "language changed". Each window reloads its own data.
  broadcast(channel, payload) {
    for (const window of this.#windows.values()) window.webContents.send(channel, payload);
  }

  // When the language changes, the window titles change too.
  retitle() {
    const t = this.#t();
    for (const [key, window] of this.#windows) {
      if (key === 'main') window.setTitle(t('app.name'));
      else if (key === 'display') window.setTitle(t('display.title'));
      else window.setTitle(t(key === 'editor:new' ? 'editor.newTitle' : 'editor.editTitle'));
    }
  }
}
