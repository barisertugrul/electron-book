// useData.js — Veri yükleyen kancalar (hook).
//
//   const version = useChanges();
//   const { data } = useData(() => api.listProducts(filter), [filter, version]);

import { useEffect, useState } from 'react';

export function useData(load, deps) {
  const [state, setState] = useState({ data: null, error: null });

  useEffect(() => {
    let active = true;
    load()
      .then((data) => active && setState({ data, error: null }))
      .catch((error) => active && setState({ data: null, error: error.message }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}

// Başka bir pencere veriyi değiştirdiğinde (ürün kaydedildi, satış yapıldı)
// ana süreç bütün pencerelere 'data:changed' gönderir. Bu kanca her haberde
// bir artan bir sayı döndürür; useData'nın deps listesine koyunca veri
// kendiliğinden yenilenir.
export function useChanges() {
  const [version, setVersion] = useState(0);
  useEffect(() => window.shop.onDataChanged(() => setVersion((v) => v + 1)), []);
  return version;
}
