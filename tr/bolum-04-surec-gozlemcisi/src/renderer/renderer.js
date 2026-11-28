// İŞLEYİCİ SÜREÇ (renderer). Sıradan bir web sayfası: Node.js yok.

// Bu satır pencerenin Console sekmesine düşer.
console.log('[işleyici] typeof require =', typeof require);

const info = window.processInfo;

// 1) Sayfada Node.js var mı? require ve process tanımsız olmalı.
const hasNode = typeof require !== 'undefined' || typeof process !== 'undefined';
document.querySelector('#node-check').textContent = hasNode ? 'Evet (!)' : 'Hayır';

// 2) Preload'un açtığı köprü geldi mi?
document.querySelector('#bridge-check').textContent = info ? 'Evet' : 'Hayır';

// 3) Köprüdeki düz verileri göster.
const { electron, chrome, node } = info.versions;
document.querySelector('#versions').textContent =
  `Electron ${electron} · Chromium ${chrome} · Node.js ${node} · ${info.platform}`;

// 4) Süreç listesini ana süreçten iste ve tabloya yaz.
const rows = document.querySelector('#process-rows');
const summary = document.querySelector('#summary');

async function refresh() {
  // listProcesses() bir Promise döndürür; await ile cevabı bekleriz.
  const processes = await info.listProcesses();

  rows.replaceChildren(); // Eski satırları sil
  for (const p of processes) {
    const tr = document.createElement('tr');
    for (const value of [p.pid, p.type, p.name, p.cpu.toFixed(1), p.memoryMB]) {
      const td = document.createElement('td');
      td.textContent = value;
      tr.append(td);
    }
    tr.children[3].className = 'num';
    tr.children[4].className = 'num';
    rows.append(tr);
  }

  const tabs = processes.filter((p) => p.type === 'Tab').length;
  summary.textContent = `${processes.length} süreç, bunların ${tabs} tanesi işleyici (Tab).`;
}

document.querySelector('#btn-refresh').addEventListener('click', refresh);

document.querySelector('#btn-new-window').addEventListener('click', async () => {
  await info.openWindow();
  // Yeni işleyici sürecin başlaması için kısa bir süre bekleyip yenile.
  setTimeout(refresh, 800);
});

refresh();
