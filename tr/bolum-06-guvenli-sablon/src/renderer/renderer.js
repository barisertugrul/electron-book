const api = window.app;

// Uygulama bilgisi
const { name, version, electron } = await api.getInfo();
document.querySelector('#app-info').textContent =
  `${name} ${version} · Electron ${electron} · ${window.location.origin}`;

// --- Selamlama: kullanıcının yazdığı metni GÜVENLE göstermek ---------------
const form = document.querySelector('#greet-form');
const input = document.querySelector('#name-input');
const greeting = document.querySelector('#greeting');

form.addEventListener('submit', (event) => {
  event.preventDefault(); // Formun sayfayı yeniden yüklemesini engelle.
  const userName = input.value.trim() || 'misafir';
  // textContent, metni HTML olarak YORUMLAMAZ; olduğu gibi gösterir.
  greeting.textContent = `Merhaba, ${userName}!`;
  // YANLIŞ olan: greeting.innerHTML = `Merhaba, ${userName}!`;
});

// --- Bağlantılar: tıklamayı yakalayıp kararı ana sürece bırakmak -----------
const linkStatus = document.querySelector('#link-status');

document.querySelector('.links').addEventListener('click', async (event) => {
  const link = event.target.closest('a');
  if (!link) return;
  event.preventDefault(); // Pencerenin kendisi bağlantıya gitmesin.
  const opened = await api.openExternal(link.href);
  linkStatus.textContent = opened
    ? `Tarayıcıda açıldı: ${link.href}`
    : `Engellendi: ${link.href}`;
});
