// Sidebar.jsx — The navigation bar on the left. Shows the number of products running
// low as a small badge next to "Stock".

import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';
import Icon from './Icon.jsx';

const ITEMS = ['pos', 'products', 'stock', 'reports', 'settings'];

export default function Sidebar({ page, onChange, lowCount }) {
  const { t } = useI18n();
  return (
    <nav className="sidebar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <Icon name="pos" />
        </span>
        {t('app.name')}
      </div>
      <ul>
        {ITEMS.map((id) => (
          <li key={id}>
            <button type="button" className={id === page ? 'nav active' : 'nav'} onClick={() => onChange(id)}>
              <Icon name={id} />
              {t(`nav.${id}`)}
              {id === 'stock' && lowCount > 0 && (
                <span className="badge" title={t('nav.lowStock', { count: lowCount })}>
                  {lowCount}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="nav display-button" onClick={() => api.openDisplay()}>
        <Icon name="display" />
        {t('nav.display')}
      </button>
    </nav>
  );
}
