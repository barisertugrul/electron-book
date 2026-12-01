// Stock.jsx — Mal girişi, sayım ve stok hareketleri.
//
// Stoğu hiçbir zaman doğrudan "düzeltmiyoruz": her değişiklik bir hareket
// olarak kaydedilir (satış, mal girişi, sayım farkı). Böylece "bu silgiler
// nereye gitti?" sorusunun cevabı her zaman bulunur.

import { useState } from 'react';

import { formatDateTime } from '../../shared/money.js';
import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';
import { useData } from '../useData.js';

const KINDS = ['receive', 'adjust'];

export default function Stock({ version, notify }) {
  const { t, language } = useI18n();
  const { data: products } = useData(() => api.listProducts({}), [version]);
  const { data: movements } = useData(() => api.movements({}), [version]);
  const [form, setForm] = useState({ productId: '', kind: 'receive', amount: '', note: '' });

  const tracked = (products ?? []).filter((p) => p.tracksStock);
  const low = tracked.filter((p) => p.low);
  const current = tracked.find((p) => p.id === Number(form.productId));
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  async function submit(event) {
    event.preventDefault();
    const amount = Number(form.amount);
    try {
      const product =
        form.kind === 'receive'
          ? await api.receiveStock({ productId: current.id, quantity: amount, note: form.note })
          : await api.adjustStock({ productId: current.id, stock: amount, note: form.note });
      notify({ text: t('stock.saved', { name: product.name, stock: product.stock }) });
      set({ amount: '', note: '' });
    } catch (error) {
      notify({ kind: 'error', text: error.message });
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('nav.stock')}</h1>
      </header>

      <div className="stock-layout">
        <form className="card stock-form" onSubmit={submit}>
          <h2>{t('stock.formTitle')}</h2>
          <div className="segmented">
            {KINDS.map((kind) => (
              <button key={kind} type="button" className={form.kind === kind ? 'active' : ''} onClick={() => set({ kind })}>
                {t(`stock.${kind}`)}
              </button>
            ))}
          </div>
          <label className="field">
            <span>{t('stock.product')}</span>
            <select value={form.productId} onChange={(event) => set({ productId: event.target.value })} required>
              <option value="">{t('stock.choose')}</option>
              {tracked.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.stock})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>{form.kind === 'receive' ? t('stock.quantity') : t('stock.counted')}</span>
            <input
              type="number"
              min={form.kind === 'receive' ? 1 : 0}
              value={form.amount}
              onChange={(event) => set({ amount: event.target.value })}
              required
            />
          </label>
          {current && form.kind === 'adjust' && form.amount !== '' && (
            <p className="muted">{t('stock.difference', { difference: signed(Number(form.amount) - current.stock) })}</p>
          )}
          <label className="field">
            <span>{t('stock.note')}</span>
            <input
              value={form.note}
              maxLength={120}
              placeholder={t(`stock.${form.kind}Placeholder`)}
              onChange={(event) => set({ note: event.target.value })}
            />
          </label>
          <button type="submit" className="primary" disabled={!current}>
            {t('common.save')}
          </button>
        </form>

        <section className="card">
          <h2>{t('stock.lowTitle', { count: low.length })}</h2>
          {low.length === 0 ? (
            <p className="muted">{t('stock.noLow')}</p>
          ) : (
            <ul className="low-list">
              {low.map((p) => (
                <li key={p.id}>
                  <button type="button" className="link" onClick={() => set({ productId: String(p.id), kind: 'receive' })}>
                    {p.name}
                  </button>
                  <span className="pill low">
                    {p.stock} / {p.minStock}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <h2>{t('stock.movements')}</h2>
        <table className="table">
          <thead>
            <tr>
              <th>{t('stock.date')}</th>
              <th>{t('stock.product')}</th>
              <th>{t('stock.kind')}</th>
              <th className="number">{t('stock.change')}</th>
              <th className="number">{t('stock.after')}</th>
              <th>{t('stock.note')}</th>
            </tr>
          </thead>
          <tbody>
            {(movements ?? []).map((m) => (
              <tr key={m.id}>
                <td className="muted">{formatDateTime(m.createdAt, language)}</td>
                <td>{m.productName}</td>
                <td>{t(`stock.kinds.${m.kind}`)}</td>
                <td className={`number ${m.quantity < 0 ? 'negative' : 'positive'}`}>{signed(m.quantity)}</td>
                <td className="number">{m.stock}</td>
                <td className="muted">{m.saleId ? t('stock.saleNote', { id: m.saleId }) : m.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

const signed = (n) => (n > 0 ? `+${n}` : String(n));
