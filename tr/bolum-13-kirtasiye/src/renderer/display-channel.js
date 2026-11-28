// display-channel.js — Kasa ile müşteri ekranı arasındaki doğrudan kanal.
//
// Ana süreç müşteri ekranı açılınca bir MessageChannelMain kurar ve iki
// ucunu (port) iki pencereye gönderir. Preload portu window.postMessage ile
// sayfaya iletir (preload.js). Bu modül portu yakalar ve saklar.
//
// Modül yüklenir yüklenmez dinlemeye başlar: port, kullanıcı hangi sayfadaysa
// o anda gelebilir; React bileşeninin açılmasını beklersek kaçırırız.

let port = null;
let lastSent = null; // Kasa: son gönderilen durum (ekran sonradan açılırsa)
let lastReceived = null; // Ekran: son gelen durum (bileşen sonradan bağlanırsa)
const listeners = new Set();

window.addEventListener('message', (event) => {
  // Yalnızca kendi preload'umuzdan gelen mesaj
  if (event.source !== window || event.data !== 'display:port') return;
  port = event.ports[0];
  port.onmessage = ({ data }) => {
    lastReceived = data;
    for (const listener of listeners) listener(data);
  };
  if (lastSent) port.postMessage(lastSent);
});

// Kasa tarafı: sepet her değiştiğinde çağrılır.
export function sendToDisplay(state) {
  lastSent = state;
  port?.postMessage(state);
}

// Müşteri ekranı kapanınca port artık işe yaramaz.
export function disconnectDisplay() {
  port?.close();
  port = null;
}

// Ekran tarafı: gelen durumları dinler. Dönen fonksiyon dinlemeyi bırakır.
export function onDisplayState(listener) {
  listeners.add(listener);
  if (lastReceived) listener(lastReceived);
  return () => listeners.delete(listener);
}
