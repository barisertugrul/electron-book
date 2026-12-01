// Receipt.jsx — Yazdırılacak fiş. Görünmeyen, kâğıt genişliğinde (57/58 ya da 80 mm) bir
// pencerede çizilir (main/receipt.js). Çizim bitince ana sürece "hazırım"
// der; ana süreç o zaman yazdırır ya da PDF'e çevirir.

import { useEffect, useState } from 'react';

import { formatDateTime } from '../../shared/money.js';
import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';

export default function Receipt({ saleId }) {
  const { t, money, language } = useI18n();
  const [data, setData] = useState(null);

  useEffect(() => {
    document.body.classList.add('receipt-body');
    Promise.all([api.getSale(saleId), api.getSettings()]).then(([sale, settings]) => setData({ sale, settings }));
  }, [saleId]);

  // React çizdikten sonra çalışır: fiş artık sayfada.
  useEffect(() => {
    if (data) window.shop.pageReady();
  }, [data]);

  if (!data) return null;
  const { sale, settings } = data;

  return (
    <div className={`receipt paper-${settings.paperWidth}`}>
      <h1>{settings.shopName || t('app.name')}</h1>
      <p className="center">
        {formatDateTime(sale.createdAt, language)}
        <br />
        {t('receipt.number', { id: String(sale.id).padStart(6, '0') })}
      </p>
      <hr />
      <table>
        <tbody>
          {sale.items.map((item, index) => (
            <tr key={index}>
              <td>
                {item.name}
                {item.quantity > 1 && (
                  <div className="small">
                    {item.quantity} × {money(item.price)}
                  </div>
                )}
              </td>
              <td className="number">{money(item.price * item.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <hr />
      <table>
        <tbody>
          <tr className="grand">
            <td>{t('pos.total')}</td>
            <td className="number">{money(sale.total)}</td>
          </tr>
          <tr>
            <td>{t(`payment.${sale.payment}`)}</td>
            <td className="number">{money(sale.paid)}</td>
          </tr>
          {sale.change > 0 && (
            <tr>
              <td>{t('payment.change')}</td>
              <td className="number">{money(sale.change)}</td>
            </tr>
          )}
        </tbody>
      </table>
      <hr />
      <p className="center">{settings.receiptFooter || t('receipt.thanks')}</p>
      <p className="center small">{t('receipt.notFiscal')}</p>
    </div>
  );
}
