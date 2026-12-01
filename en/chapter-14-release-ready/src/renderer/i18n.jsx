// i18n.jsx — The language of the UI.
//
// Gets the language and currency from the main process once, and updates them
// in every window when the language changes in Settings ('settings:changed').
// Components reach t(), money() and language through useI18n().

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

  // We draw nothing until the language arrives (so that text never
  // flashes up in the wrong language).
  if (!value) return null;
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
