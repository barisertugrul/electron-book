// App.jsx — Decides which window to draw.
//
// Every window opens the same page; only the # part of the address differs:
//   #/             checkout and the other pages (main window)
//   #/editor/12    product editor window (#/editor/new: a new product)
//   #/display      customer display
//   #/receipt/5    receipt (hidden window, for printing)

import { useEffect, useState } from 'react';

import { api } from './api.js';
import Sidebar from './components/Sidebar.jsx';
import { useI18n } from './i18n.jsx';
import Pos from './pages/Pos.jsx';
import Products from './pages/Products.jsx';
import Reports from './pages/Reports.jsx';
import Settings from './pages/Settings.jsx';
import Stock from './pages/Stock.jsx';
import { useChanges, useData } from './useData.js';
import CustomerDisplay from './windows/CustomerDisplay.jsx';
import ProductEditor from './windows/ProductEditor.jsx';
import Receipt from './windows/Receipt.jsx';

const PAGES = { pos: Pos, products: Products, stock: Stock, reports: Reports, settings: Settings };

export default function App() {
  const route = window.location.hash.replace(/^#\/?/, '');
  const [kind, param] = route.split('/');
  if (kind === 'editor') return <ProductEditor productId={param === 'new' ? null : Number(param)} />;
  if (kind === 'display') return <CustomerDisplay />;
  if (kind === 'receipt') return <Receipt saleId={Number(param)} />;
  return <MainWindow />;
}

function MainWindow() {
  const { t } = useI18n();
  const [page, setPage] = useState('pos');
  const [notice, setNotice] = useState(null); // The notice bar at the bottom
  const version = useChanges();
  const { data: lowStock } = useData(() => api.listProducts({ lowOnly: true }), [version]);

  // The notice bar closes by itself after a few seconds; errors and
  // notices with a button stay until the user closes them.
  useEffect(() => {
    if (!notice || notice.kind === 'error' || notice.action) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  // "Check for updates" in the menu asks us to open the Settings page.
  useEffect(() => window.shop.onNavigate(setPage), []);

  // When a new version has downloaded, say so, whatever page we are on.
  useEffect(
    () =>
      window.shop.onUpdatesChanged((status) => {
        if (status.state !== 'ready') return;
        setNotice({
          text: t('updates.readyNotice', { version: status.version }),
          action: { label: t('updates.restart'), run: () => api.installUpdate() },
        });
      }),
    [t],
  );

  const Page = PAGES[page];
  return (
    <div className="app">
      <Sidebar page={page} onChange={setPage} lowCount={lowStock?.length ?? 0} />
      <main className="content">
        <Page version={version} notify={setNotice} onNavigate={setPage} />
      </main>

      {notice && (
        <div className={`notice ${notice.kind ?? ''}`} role="status">
          <span>{notice.text}</span>
          {notice.action && (
            <button type="button" className="link" onClick={notice.action.run}>
              {notice.action.label}
            </button>
          )}
          <button type="button" className="icon" aria-label={t('common.close')} onClick={() => setNotice(null)}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}
