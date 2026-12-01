// Pos.jsx — The checkout screen.
//
// The cashier's hands are on the keyboard and the barcode scanner, so
// everything can be done from the keyboard:
//   Scan / type a barcode + Enter  add to cart (3 pieces if it starts with "3*")
//   Type a product name + Enter   add the first suggestion; ↑ ↓ to choose
//   F9                            take payment
//   F2                            back to the search box

import { useEffect, useRef, useState } from 'react';

import { parseScan } from '../../shared/barcode.js';
import { api } from '../api.js';
import { disconnectDisplay, sendToDisplay } from '../display-channel.js';
import Icon from '../components/Icon.jsx';
import PaymentDialog from '../components/PaymentDialog.jsx';
import { useI18n } from '../i18n.jsx';

export default function Pos({ notify, version }) {
  const { t, money } = useI18n();
  const [cart, setCart] = useState([]); // [{ product, quantity }]
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selected, setSelected] = useState(0);
  const [paying, setPaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastSale, setLastSale] = useState(null);
  const input = useRef(null);

  const total = cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);

  // If a product changes in another window (price, stock), refresh it in the cart.
  useEffect(() => {
    if (version === 0) return;
    Promise.all(cart.map((line) => api.getProduct(line.product.id))).then((products) =>
      setCart((current) =>
        current
          .map((line) => ({ ...line, product: products.find((p) => p?.id === line.product.id) ?? line.product }))
          .filter((line) => line.product.active),
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  // Send the latest cart to the customer display.
  useEffect(() => {
    if (cart.length > 0) {
      sendToDisplay({
        kind: 'cart',
        items: cart.map(({ product, quantity }) => ({
          id: product.id,
          name: product.name,
          quantity,
          total: product.price * quantity,
        })),
        total,
      });
    } else if (lastSale) {
      sendToDisplay({ kind: 'paid', total: lastSale.total, paid: lastSale.paid, change: lastSale.change });
    } else {
      sendToDisplay({ kind: 'idle' });
    }
  }, [cart, total, lastSale]);

  useEffect(() => window.shop.onDisplayClosed(disconnectDisplay), []);

  // Fetch suggestions while typing (not for text that looks like a barcode).
  useEffect(() => {
    const scan = parseScan(query);
    if (!scan || scan.isBarcode || scan.query.length < 2) {
      setSuggestions([]);
      return;
    }
    let active = true;
    api.suggest(scan.query).then((list) => {
      if (active) {
        setSuggestions(list);
        setSelected(0);
      }
    });
    return () => {
      active = false;
    };
  }, [query]);

  // The shortcut keys work on the whole page.
  useEffect(() => {
    function onKey(event) {
      if (event.key === 'F9' && cart.length > 0 && !paying) {
        event.preventDefault();
        setPaying(true);
      } else if (event.key === 'F2') {
        event.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cart.length, paying]);

  function add(product, quantity = 1) {
    setLastSale(null);
    setCart((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) {
        return current.map((line) => (line === existing ? { ...line, quantity: line.quantity + quantity } : line));
      }
      return [...current, { product, quantity }];
    });
  }

  function changeQuantity(productId, delta) {
    setCart((current) =>
      current
        .map((line) => (line.product.id === productId ? { ...line, quantity: line.quantity + delta } : line))
        .filter((line) => line.quantity > 0),
    );
  }

  async function submitQuery(event) {
    event.preventDefault();
    const scan = parseScan(query);
    if (!scan || !scan.query) return;
    if (!scan.isBarcode) {
      const product = suggestions[selected];
      if (product) {
        add(product, scan.quantity);
        setQuery('');
      }
      return;
    }
    // We empty the box right away: the scanner may start typing the next
    // barcode before the answer for this one arrives.
    setQuery('');
    const product = await api.findBarcode(scan.query);
    if (product) add(product, scan.quantity);
    else notify({ kind: 'error', text: t('pos.notFound', { barcode: scan.query }) });
  }

  function onQueryKey(event) {
    if (suggestions.length === 0) return;
    if (event.key === 'ArrowDown') setSelected((i) => Math.min(i + 1, suggestions.length - 1));
    else if (event.key === 'ArrowUp') setSelected((i) => Math.max(i - 1, 0));
    else return;
    event.preventDefault();
  }

  async function pay({ payment, paid }) {
    setBusy(true);
    try {
      const items = cart.map(({ product, quantity }) => ({ productId: product.id, quantity }));
      const { sale, printed } = await api.completeSale({ items, payment, paid });
      setCart([]);
      setPaying(false);
      setLastSale(sale);
      notify(saleNotice(sale, printed));
    } catch (error) {
      notify({ kind: 'error', text: error.message });
    } finally {
      setBusy(false);
      input.current?.focus();
    }
  }

  function saleNotice(sale, printed) {
    const text = t('pos.completed', { id: sale.id, change: money(sale.change) });
    if (printed?.error) return { kind: 'error', text: `${text} ${printed.error}` };
    if (printed?.filePath) {
      return { text: `${text} ${t('pos.savedPdf')}`, action: { label: t('common.showInFolder'), run: () => api.showLastFile() } };
    }
    if (printed?.printer) return { text: `${text} ${t('pos.printed')}` };
    return { text, action: { label: t('pos.printReceipt'), run: () => printAgain(sale.id) } };
  }

  async function printAgain(saleId) {
    try {
      const result = await api.printReceipt(saleId);
      notify(
        result.filePath
          ? { text: t('pos.savedPdf'), action: { label: t('common.showInFolder'), run: () => api.showLastFile() } }
          : { text: t('pos.printed') },
      );
    } catch (error) {
      notify({ kind: 'error', text: error.message });
    }
  }

  return (
    <div className="pos">
      <section className="pos-main">
        <form className="scan" onSubmit={submitQuery}>
          <Icon name="scan" />
          <input
            ref={input}
            autoFocus
            aria-label={t('pos.scanLabel')}
            placeholder={t('pos.scanPlaceholder')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onQueryKey}
          />
          <kbd>F2</kbd>
          {suggestions.length > 0 && (
            <ul className="suggestions" role="listbox">
              {suggestions.map((product, index) => (
                <li key={product.id} role="option" aria-selected={index === selected}>
                  <button
                    type="button"
                    className={index === selected ? 'active' : ''}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      add(product, parseScan(query)?.quantity ?? 1);
                      setQuery('');
                      input.current?.focus();
                    }}
                  >
                    <span>{product.name}</span>
                    <span className="muted">{product.tracksStock ? t('pos.inStock', { stock: product.stock }) : ''}</span>
                    <strong>{money(product.price)}</strong>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        {cart.length === 0 ? (
          <div className="empty">
            <Icon name="scan" />
            <p>{t('pos.empty')}</p>
            <p className="muted">{t('pos.emptyHint')}</p>
          </div>
        ) : (
          <table className="table cart">
            <thead>
              <tr>
                <th>{t('pos.product')}</th>
                <th className="number">{t('pos.unitPrice')}</th>
                <th className="center">{t('pos.quantity')}</th>
                <th className="number">{t('pos.lineTotal')}</th>
              </tr>
            </thead>
            <tbody>
              {cart.map(({ product, quantity }) => {
                const short = product.tracksStock && quantity > product.stock;
                return (
                  <tr key={product.id} className={short ? 'warning' : ''}>
                    <td>
                      {product.name}
                      {short && <div className="hint">{t('pos.shortStock', { stock: product.stock })}</div>}
                    </td>
                    <td className="number">{money(product.price)}</td>
                    <td className="center">
                      <div className="stepper">
                        <button type="button" className="icon" aria-label={t('pos.decrease')} onClick={() => changeQuantity(product.id, -1)}>
                          <Icon name="minus" />
                        </button>
                        <span>{quantity}</span>
                        <button type="button" className="icon" aria-label={t('pos.increase')} onClick={() => changeQuantity(product.id, 1)}>
                          <Icon name="plus" />
                        </button>
                      </div>
                    </td>
                    <td className="number">{money(product.price * quantity)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <aside className="pos-side">
        <div className="total-box">
          <span>{t('pos.total')}</span>
          <strong data-testid="cart-total">{money(total)}</strong>
          <span className="muted">{t('pos.itemCount', { count })}</span>
        </div>
        <button type="button" className="primary pay-button" disabled={cart.length === 0} onClick={() => setPaying(true)}>
          {t('pos.pay')} <kbd>F9</kbd>
        </button>
        <button type="button" disabled={cart.length === 0} onClick={() => setCart([])}>
          {t('pos.clear')}
        </button>
        {lastSale && (
          <div className="last-sale">
            <span>{t('pos.lastSale', { id: lastSale.id })}</span>
            <strong>{money(lastSale.total)}</strong>
            <span className="muted">{t('pos.change', { change: money(lastSale.change) })}</span>
            <button type="button" onClick={() => printAgain(lastSale.id)}>
              <Icon name="print" />
              {t('pos.printReceipt')}
            </button>
          </div>
        )}
      </aside>

      {paying && <PaymentDialog total={total} busy={busy} onPay={pay} onCancel={() => setPaying(false)} />}
    </div>
  );
}
