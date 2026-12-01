// useData.js — Hooks that load data.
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

// When another window changes data (a product was saved, a sale was made),
// the main process sends 'data:changed' to every window. This hook returns a
// number that goes up by one with each message; put it in useData's deps list
// and the data refreshes by itself.
export function useChanges() {
  const [version, setVersion] = useState(0);
  useEffect(() => window.shop.onDataChanged(() => setVersion((v) => v + 1)), []);
  return version;
}
