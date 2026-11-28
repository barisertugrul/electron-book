// Settings.jsx — İşletme ayarları, yazıcı, yedekler ve örnek veri.

import { useEffect, useState } from 'react';

import { api } from '../api.js';
import { useI18n } from '../i18n.jsx';
import { useData } from '../useData.js';

export default function Settings({ notify, version }) {
  const { t } = useI18n();
  const { data: saved } = useData(() => api.getSettings(), [version]);
  const { data: printers } = useData(() => api.listPrinters(), []);
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (saved) setForm(saved);
  }, [saved]);

  if (!form) return null;
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  async function save(event) {
    event.preventDefault();
    try {
      await api.updateSettings(form);
      notify({ text: t('settings.saved') });
    } catch (error) {
      notify({ kind: 'error', text: error.message });
    }
  }

  // Hata dışındaki sonuçlar: { canceled } ya da { filePath } / { restored }
  async function run(action, message) {
    try {
      const result = await action();
      if (!result?.canceled) notify({ text: message(result) });
    } catch (error) {
      notify({ kind: 'error', text: error.message });
    }
  }

  return (
    <div className="page settings">
      <header className="page-header">
        <h1>{t('nav.settings')}</h1>
      </header>

      <form className="card" onSubmit={save}>
        <h2>{t('settings.shop')}</h2>
        <label className="field">
          <span>{t('settings.language')}</span>
          <select value={form.language} onChange={(event) => set({ language: event.target.value })}>
            <option value="">{t('settings.systemLanguage')}</option>
            <option value="tr">Türkçe</option>
            <option value="en">English</option>
          </select>
        </label>
        <label className="field">
          <span>{t('settings.shopName')}</span>
          <input value={form.shopName} maxLength={60} onChange={(event) => set({ shopName: event.target.value })} />
        </label>
        <label className="field">
          <span>{t('settings.receiptFooter')}</span>
          <input
            value={form.receiptFooter}
            maxLength={120}
            placeholder={t('settings.receiptFooterPlaceholder')}
            onChange={(event) => set({ receiptFooter: event.target.value })}
          />
        </label>

        <h2>{t('settings.printing')}</h2>
        <label className="field">
          <span>{t('settings.printer')}</span>
          <select value={form.printer} onChange={(event) => set({ printer: event.target.value })}>
            <option value="">{t('settings.savePdf')}</option>
            {(printers ?? []).map((p) => (
              <option key={p.name} value={p.name}>
                {p.displayName || p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('settings.paperWidth')}</span>
          <select value={form.paperWidth} onChange={(event) => set({ paperWidth: Number(event.target.value) })}>
            <option value={58}>57/58 mm</option>
            <option value={80}>80 mm</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={form.autoPrint} onChange={(event) => set({ autoPrint: event.target.checked })} />
          {t('settings.autoPrint')}
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={form.lowStockAlerts}
            onChange={(event) => set({ lowStockAlerts: event.target.checked })}
          />
          {t('settings.lowStockAlerts')}
        </label>

        <div className="form-actions">
          <button type="submit" className="primary">
            {t('common.save')}
          </button>
        </div>
      </form>

      <section className="card">
        <h2>{t('settings.backups')}</h2>
        <p className="muted">{t('settings.backupHint')}</p>
        <div className="button-row">
          <button type="button" onClick={() => run(api.createBackup, (r) => t('settings.backupSaved', { file: r.filePath }))}>
            {t('menu.backup')}
          </button>
          <button type="button" onClick={() => run(api.restoreBackup, () => t('settings.restored'))}>
            {t('menu.restore')}
          </button>
        </div>
      </section>

      <section className="card">
        <h2>{t('settings.demoTitle')}</h2>
        <p className="muted">{t('settings.demoHint')}</p>
        <button type="button" onClick={() => run(api.loadDemo, (r) => t('settings.demoLoaded', { count: r.count }))}>
          {t('settings.loadDemo')}
        </button>
      </section>
    </div>
  );
}
