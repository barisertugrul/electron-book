// CustomerDisplay.jsx — The second screen that faces the customer.
//
// Shows the state that comes from checkout (display-channel.js); it never asks
// the database itself. It has three states: idle, cart and paid.

import { useEffect, useState } from 'react';

import { api } from '../api.js';
import { onDisplayState } from '../display-channel.js';
import { useI18n } from '../i18n.jsx';
import { useData } from '../useData.js';

export default function CustomerDisplay() {
  const { t, money } = useI18n();
  const [state, setState] = useState({ kind: 'idle' });
  const { data: settings } = useData(() => api.getSettings(), []);
  useEffect(() => onDisplayState(setState), []);

  const shopName = settings?.shopName || t('app.name');

  return (
    <div className="customer-display">
      <header>{shopName}</header>

      {state.kind === 'idle' && <div className="display-message">{t('display.welcome')}</div>}

      {state.kind === 'cart' && (
        <>
          <ul className="display-items">
            {state.items.slice(-6).map((item) => (
              <li key={item.id}>
                <span>
                  {item.quantity > 1 && <span className="muted">{item.quantity} × </span>}
                  {item.name}
                </span>
                <strong>{money(item.total)}</strong>
              </li>
            ))}
          </ul>
          <footer>
            <span>{t('pos.total')}</span>
            <strong>{money(state.total)}</strong>
          </footer>
        </>
      )}

      {state.kind === 'paid' && (
        <div className="display-message">
          <p>{t('display.thanks')}</p>
          {state.change > 0 && (
            <p className="display-change">
              {t('payment.change')}: <strong>{money(state.change)}</strong>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
