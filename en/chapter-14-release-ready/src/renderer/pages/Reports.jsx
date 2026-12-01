// Reports.jsx — The end-of-day report: revenue, payment types, gross profit, best
// sellers and the day's sales. The receipt of an old sale can be
// printed again from here.

import { useState } from 'react';

import { formatDay, formatTime, today } from '../../shared/money.js';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { useI18n } from '../i18n.jsx';
import { useData } from '../useData.js';

export default function Reports({ version, notify }) {
  const { t, money, language } = useI18n();
  const [day, setDay] = useState(today());
  const { data: summary, error } = useData(() => api.daySummary(day), [day, version]);

  async function print(saleId) {
    try {
      const result = await api.printReceipt(saleId);
      notify(
        result.filePath
          ? { text: t('pos.savedPdf'), action: { label: t('common.showInFolder'), run: () => api.showLastFile() } }
          : { text: t('pos.printed') },
      );
    } catch (err) {
      notify({ kind: 'error', text: err.message });
    }
  }

  const best = summary?.topProducts[0]?.revenue ?? 0;

  return (
    <div className="page">
      <header className="page-header">
        <h1>{t('reports.title')}</h1>
        <input type="date" value={day} max={today()} onChange={(event) => event.target.value && setDay(event.target.value)} />
      </header>

      {error && <p className="error">{error}</p>}

      {summary && (
        <>
          <p className="muted">{formatDay(summary.day, language)}</p>
          <div className="cards">
            <Card label={t('reports.revenue')} value={money(summary.revenue)} />
            <Card label={t('reports.count')} value={summary.count} />
            <Card label={t('reports.cash')} value={money(summary.cash)} />
            <Card label={t('reports.card')} value={money(summary.card)} />
            <Card label={t('reports.profit')} value={money(summary.profit)} accent />
          </div>

          <div className="report-layout">
            <section className="card">
              <h2>{t('reports.top')}</h2>
              {summary.topProducts.length === 0 && <p className="muted">{t('reports.noSales')}</p>}
              <ul className="bars">
                {summary.topProducts.map((p) => (
                  <li key={p.productId}>
                    <div className="bar-label">
                      <span>{p.name}</span>
                      <span className="muted">
                        {t('reports.pieces', { count: p.quantity })} · {money(p.revenue)}
                      </span>
                    </div>
                    <div className="bar">
                      <span style={{ width: `${(p.revenue / best) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card">
              <h2>{t('reports.sales')}</h2>
              {summary.sales.length === 0 && <p className="muted">{t('reports.noSales')}</p>}
              <table className="table compact">
                <tbody>
                  {summary.sales.map((sale) => (
                    <tr key={sale.id}>
                      <td className="mono muted">#{sale.id}</td>
                      <td>{formatTime(sale.createdAt, language)}</td>
                      <td className="muted">{t('reports.pieces', { count: sale.itemCount })}</td>
                      <td>{t(`payment.${sale.payment}`)}</td>
                      <td className="number">{money(sale.total)}</td>
                      <td className="actions">
                        <button type="button" className="icon" aria-label={t('pos.printReceipt')} onClick={() => print(sale.id)}>
                          <Icon name="print" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function Card({ label, value, accent }) {
  return (
    <div className={accent ? 'card stat accent' : 'card stat'}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
