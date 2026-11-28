// display-channel.js — The direct channel between checkout and the customer display.
//
// When the customer display opens, the main process creates a MessageChannelMain
// and sends its two ends (ports) to the two windows. The preload passes the port
// to the page with window.postMessage (preload.js). This module catches and keeps it.
//
// The module starts listening as soon as it loads: the port can arrive while the
// user is on any page; if we waited for a React component, we could miss it.

let port = null;
let lastSent = null; // Checkout: the last state sent (in case the display opens later)
let lastReceived = null; // Display: the last state received (in case the component subscribes later)
const listeners = new Set();

window.addEventListener('message', (event) => {
  // Only the message from our own preload
  if (event.source !== window || event.data !== 'display:port') return;
  port = event.ports[0];
  port.onmessage = ({ data }) => {
    lastReceived = data;
    for (const listener of listeners) listener(data);
  };
  if (lastSent) port.postMessage(lastSent);
});

// Checkout side: called whenever the cart changes.
export function sendToDisplay(state) {
  lastSent = state;
  port?.postMessage(state);
}

// Once the customer display closes, the port is of no use.
export function disconnectDisplay() {
  port?.close();
  port = null;
}

// Display side: listens for incoming states. The returned function stops listening.
export function onDisplayState(listener) {
  listeners.add(listener);
  if (lastReceived) listener(lastReceived);
  return () => listeners.delete(listener);
}
