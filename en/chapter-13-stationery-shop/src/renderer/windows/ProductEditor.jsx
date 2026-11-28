// ProductEditor.jsx — The window for adding and editing a product.
//
// It opens as a "child" of the main window (window-manager.js). After saving,
// the main process closes it and tells every window "products changed".

import { useEffect, useState } from 'react';

import { formatAmount, parseAmount } from '../../shared/money.js';
import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';
import { useData } from '../useData.js';

const EMPTY = { barcode: '', name: '', category: '', price: '', cost: '', tracksStock: true, stock: '0', minStock: '0' };

export default function ProductEditor({ productId }) {
  const { t, money, language } = useI18n();
  const { data: categories } = useData(() => api.categories(), []);
  const [form, setForm] = useState(productId ? null : EMPTY);
  const [error, setError] = useState(null);

  // When editing, load the product and turn the amounts into text for the boxes.
  useEffect(() => {
    if (!productId) return;
    api.getProduct(productId).then((product) =>
      setForm({
        ...product,
        price: formatAmount(product.price, language),
        cost: formatAmount(product.cost, language),
        stock: String(product.stock),
        minStock: String(product.minStock),
      }),
    );
  }, [productId, language]);

  if (!form) return null;
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const price = parseAmount(form.price, language);
  const cost = form.cost.trim() ? parseAmount(form.cost, language) : 0;
  const margin = price > 0 && cost !== null ? Math.round(((price - cost) / price) * 100) : null;

  async function save(event) {
    event.preventDefault();
    if (price === null || cost === null) {
      setError(t('errors.invalidPrice'));
      return;
    }
    try {
      await api.saveProduct({
        id: productId ?? undefined,
        barcode: form.barcode,
        name: form.name,
        category: form.category,
        price,
        cost,
        tracksStock: form.tracksStock,
        stock: Number(form.stock),
        minStock: Number(form.minStock),
      });
      // The main process closes the window.
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="editor" onSubmit={save}>
      <h1>{t(productId ? 'editor.editTitle' : 'editor.newTitle')}</h1>

      <label className="field">
        <span>{t('products.name')}</span>
        <input autoFocus required maxLength={80} value={form.name} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <div className="field-row">
        <label className="field">
          <span>{t('products.barcode')}</span>
          <input
            inputMode="numeric"
            maxLength={14}
            placeholder={t('editor.barcodeHint')}
            value={form.barcode}
            onChange={(e) => set({ barcode: e.target.value.replace(/\D/g, '') })}
          />
        </label>
        <label className="field">
          <span>{t('products.category')}</span>
          <input list="categories" maxLength={40} value={form.category} onChange={(e) => set({ category: e.target.value })} />
          <datalist id="categories">
            {(categories ?? []).map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span>{t('editor.price')}</span>
          <input required inputMode="decimal" value={form.price} onChange={(e) => set({ price: e.target.value })} />
        </label>
        <label className="field">
          <span>{t('editor.cost')}</span>
          <input inputMode="decimal" value={form.cost} onChange={(e) => set({ cost: e.target.value })} />
        </label>
      </div>
      {margin !== null && (
        <p className="muted">{t('editor.margin', { profit: money(price - cost), percent: margin })}</p>
      )}

      <label className="check">
        <input type="checkbox" checked={form.tracksStock} onChange={(e) => set({ tracksStock: e.target.checked })} />
        {t('editor.tracksStock')}
      </label>
      {form.tracksStock && (
        <div className="field-row">
          <label className="field">
            <span>{t(productId ? 'products.stock' : 'editor.stock')}</span>
            <input
              type="number"
              min="0"
              value={form.stock}
              disabled={Boolean(productId)}
              title={productId ? t('editor.stockHint') : undefined}
              onChange={(e) => set({ stock: e.target.value })}
            />
          </label>
          <label className="field">
            <span>{t('editor.minStock')}</span>
            <input type="number" min="0" value={form.minStock} onChange={(e) => set({ minStock: e.target.value })} />
          </label>
        </div>
      )}
      {productId && form.tracksStock && <p className="muted small">{t('editor.stockHint')}</p>}

      {error && <p className="error">{error}</p>}

      <div className="form-actions">
        <button type="button" onClick={() => api.closeWindow()}>
          {t('common.cancel')}
        </button>
        <button type="submit" className="primary">
          {t('common.save')}
        </button>
      </div>
    </form>
  );
}
