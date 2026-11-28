// i18n.jsx — Arayüzün dili.
//
// Dil ve para birimini ana süreçten bir kez alır, Ayarlar'da dil değişince
// ('settings:changed') bütün pencerelerde yeniler. Bileşenler useI18n() ile
// t(), money() ve language değerlerine ulaşır.

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { createT } from '../shared/i18n.js';
import { formatMoney, localeOf } from '../shared/money.js';

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    window.shop.info().then(setInfo);
    return window.shop.onSettingsChanged(setInfo);
  }, []);

  const value = useMemo(() => {
    if (!info) return null;
    const { language, currency } = info;
    return {
      language,
      currency,
      t: createT(language),
      money: (cents) => formatMoney(cents, language, currency),
    };
  }, [info]);

  useEffect(() => {
    if (info) document.documentElement.lang = localeOf(info.language);
  }, [info]);

  // Dil gelene kadar hiçbir şey çizmiyoruz (bir an için yanlış dilde
  // metin görünmesin).
  if (!value) return null;
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
