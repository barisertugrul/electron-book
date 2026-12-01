// PaymentDialog.jsx — The payment dialog (F9 at checkout).
//
// For cash, the cashier types the amount received or presses a quick button;
// the change is worked out at once. For a card, the amount paid is the total.
// Enter completes the sale, Esc cancels.

import { useEffect, useRef, useState } from 'react';

import { parseAmount } from '../../shared/money.js';
import { useI18n } from '../i18n.jsx';

// Round amounts above the total: 13.75 -> 20, 50, 100
function quickAmounts(total) {
  const amounts = [total];
  for (const step of [1000, 5000, 10000, 20000]) {
    const rounded = Math.ceil(total / step) * step;
    if (!amounts.includes(rounded)) amounts.push(rounded);
  }
  return amounts.slice(0, 4);
}

export default function PaymentDialog({ total, busy, onPay, onCancel }) {
  const { t, money, language } = useI18n();
  const [payment, setPayment] = useState('cash');
  const [paidText, setPaidText] = useState('');
  const input = useRef(null);

  useEffect(() => input.current?.focus(), [payment]);

  const paid = payment === 'card' ? total : paidText.trim() ? parseAmount(paidText, language) : total;
  const enough = paid !== null && paid >= total;

  function submit(event) {
    event.preventDefault();
    if (enough && !busy) onPay({ payment, paid });
  }

  return (
    <div className="overlay" onKeyDown={(event) => event.key === 'Escape' && onCancel()}>
      <form className="dialog payment" onSubmit={submit} aria-label={t('payment.title')}>
        <h2>{t('payment.title')}</h2>
        <div className="payment-total">
          <span>{t('payment.total')}</span>
          <strong>{money(total)}</strong>
        </div>

        <div className="segmented" role="radiogroup">
          {['cash', 'card'].map((kind) => (
            <button
              key={kind}
              type="button"
              role="radio"
              aria-checked={payment === kind}
              className={payment === kind ? 'active' : ''}
              onClick={() => setPayment(kind)}
            >
              {t(`payment.${kind}`)}
            </button>
          ))}
        </div>

        {payment === 'cash' ? (
          <>
            <label className="field">
              <span>{t('payment.paid')}</span>
              <input
                ref={input}
                inputMode="decimal"
                placeholder={money(total)}
                value={paidText}
                onChange={(event) => setPaidText(event.target.value)}
              />
            </label>
            <div className="quick-amounts">
              {quickAmounts(total).map((amount) => (
                <button key={amount} type="button" onClick={() => onPay({ payment, paid: amount })} disabled={busy}>
                  {money(amount)}
                </button>
              ))}
            </div>
            <div className={`change ${enough ? '' : 'short'}`}>
              <span>{enough ? t('payment.change') : t('payment.missing')}</span>
              <strong>{paid === null ? '—' : money(Math.abs(paid - total))}</strong>
            </div>
          </>
        ) : (
          <p className="muted">{t('payment.cardHint')}</p>
        )}

        <div className="dialog-actions">
          <button type="button" onClick={onCancel}>
            {t('common.cancel')} <kbd>Esc</kbd>
          </button>
          <button ref={payment === 'card' ? input : null} type="submit" className="primary" disabled={!enough || busy}>
            {t('payment.complete')} <kbd>Enter</kbd>
          </button>
        </div>
      </form>
    </div>
  );
}
