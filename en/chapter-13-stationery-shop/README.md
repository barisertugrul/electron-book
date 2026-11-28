# Chapter 13 — Stationery Shop Stock and Sales

A checkout, stock and receipt app for a neighbourhood stationery shop. Sales with a barcode scanner, stock movements, an end-of-day report, receipt printing, a second screen facing the customer, automatic backups and two languages (English and Turkish).

![Stationery Shop](screenshot.png)

## Running

```bash
npm install
npm start
```

To try it, press **Load sample products** on the **Products** page (20 products). At checkout, typing a barcode and pressing Enter is the same as scanning it: `8690000000011` adds a squared notebook, `3*8690000000080` adds three erasers. **F9** takes payment.

Unit tests run with Vitest, without opening Electron (`node:sqlite` needs Node.js 22.13 or newer). End-to-end tests build the app and open it with Playwright:

```bash
npm test
npm run test:e2e
```

## Features

- Keyboard-first checkout: add products by barcode or name, `3*barcode` for a quantity, F9 to pay, change for cash
- Adding and editing products in a separate window; every window refreshes after saving
- Stock movements: sales, deliveries, counts; every change is recorded
- A low-stock badge and a system notification after a sale
- End-of-day report: revenue, cash/card, gross profit, best sellers
- Receipts: silent printing to a 57/58 mm or 80 mm thermal printer (chosen in Settings); PDF when there is no printer
- Customer display: the cart and total on a second monitor (`MessageChannelMain`)
- Automatic daily backup (last 7 days), manual backup and restore
- English and Turkish UI; menus, dialogs and notifications follow the selected language
- Light and dark themes

## Files

| File | Process | Job |
| --- | --- | --- |
| `src/main/main.js` | Main | Startup: database, language, menu, IPC |
| `src/main/shop.js` | Main | Database, services, backup |
| `src/main/product-service.js` | Main | Products and stock movements |
| `src/main/sale-service.js` | Main | Sales and the end-of-day report |
| `src/main/settings-service.js` | Main | Shop settings |
| `src/main/window-manager.js` | Main | Windows, the customer display channel |
| `src/main/receipt.js` | Main | Receipt printing and PDF |
| `src/main/backup.js` | Main | Automatic and manual backup, restore |
| `src/main/ipc.js`, `menu.js` | Main | IPC channels, application menu |
| `src/preload.js` | Preload | The `window.shop` bridge |
| `src/shared/` | Both | Language files, money, barcodes, sample products |
| `src/renderer/` | Renderer | React UI (`pages/`, `windows/`, `components/`) |
| `test/` | — | Vitest and Playwright tests |

## npm packages used

- [`react`](https://react.dev/), `react-dom`: the UI
- [`vite`](https://vite.dev/), [`@vitejs/plugin-react`](https://github.com/vitejs/vite-plugin-react), [`@electron-forge/plugin-vite`](https://www.electronforge.io/config/plugins/vite): building
- [`vitest`](https://vitest.dev/): unit tests
- [`@playwright/test`](https://playwright.dev/): end-to-end tests

No extra package for the database: SQLite is used through the `node:sqlite` module that comes with the Node.js inside Electron 45.
