// api.js — A small wrapper around the preload bridge (window.shop)
// (as in Chapter 12). If the main process returns { error }, it throws a real
// error that components can catch with try/catch.

async function call(name, ...args) {
  const result = await window.shop[name](...args);
  if (result && typeof result === 'object' && 'error' in result) throw new Error(result.error);
  return result;
}

// Subscription functions (onDataChanged...) and pageReady are not wrapped;
// we use them directly through window.shop.
export const api = Object.fromEntries(
  Object.keys(window.shop)
    .filter((name) => !name.startsWith('on') && name !== 'pageReady')
    .map((name) => [name, (...args) => call(name, ...args)]),
);
