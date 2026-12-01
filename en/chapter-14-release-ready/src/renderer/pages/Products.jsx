// Products.jsx — The product list. Editing opens in a separate window
// (windows/ProductEditor.jsx); after saving, this list refreshes by itself.

import { useState } from 'react';

import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { useI18n } from '../i18n.jsx';
import { useData } from '../useData.js';

export default function Products({ version, notify }) {
  const { t, money } = useI18n();
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const { data: products, error } = useData(() => api.listProducts({ search, lowOnly }), [search, lowOnly, version]);

  async function remove(product) {
    try {
      const { removed } = await api.removeProduct(product.id);
      if (removed) notify({ text: t('products.removed', { name: product.name }) });
    } catch (err) {
      notify({ kind: 'error', text: err.message });
    }
  }

  async function loadDemo() {
    try {
      const { count } = await api.loadDemo();
      notify({ text: t('settings.demoLoaded', { count }) });
    } catch (err) {
      notify({ kind: 'error', text: err.message });
    }
  }

  const isEmpty = products && products.length === 0 && !search && !lowOnly;

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('nav.products')}</h1>
        <button type="button" className="primary" onClick={() => api.openEditor(null)}>
          <Icon name="plus" />
          {t('products.new')}
        </button>
      </header>

      <div className="toolbar">
        <input
          type="search"
          placeholder={t('products.search')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className="check">
          <input type="checkbox" checked={lowOnly} onChange={(event) => setLowOnly(event.target.checked)} />
          {t('products.lowOnly')}
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      {isEmpty ? (
        <div className="empty">
          <Icon name="products" />
          <p>{t('products.empty')}</p>
          <button type="button" onClick={loadDemo}>
            {t('settings.loadDemo')}
          </button>
        </div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>{t('products.name')}</th>
              <th>{t('products.category')}</th>
              <th>{t('products.barcode')}</th>
              <th className="number">{t('products.price')}</th>
              <th className="number">{t('products.stock')}</th>
              <th aria-label={t('common.actions')} />
            </tr>
          </thead>
          <tbody>
            {(products ?? []).map((product) => (
              <tr key={product.id} onDoubleClick={() => api.openEditor(product.id)}>
                <td>{product.name}</td>
                <td className="muted">{product.category}</td>
                <td className="mono muted">{product.barcode}</td>
                <td className="number">{money(product.price)}</td>
                <td className="number">
                  {product.tracksStock ? (
                    <span className={product.low ? 'pill low' : 'pill'}>{product.stock}</span>
                  ) : (
                    <span className="muted">{t('products.service')}</span>
                  )}
                </td>
                <td className="actions">
                  <button type="button" className="icon" aria-label={t('common.edit')} onClick={() => api.openEditor(product.id)}>
                    <Icon name="edit" />
                  </button>
                  <button type="button" className="icon" aria-label={t('common.remove')} onClick={() => remove(product)}>
                    <Icon name="delete" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
