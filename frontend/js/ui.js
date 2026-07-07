// ຕົວຊ່ວຍ UI ທີ່ໃຊ້ຮ່ວມກັນ (Toast / Modal / Confirm / Format)

// --- ຈັດຮູບແບບຕົວເລກເງິນ (ກີບ) ---
function formatMoney(n) {
  const num = Number(n || 0);
  return num.toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' ກີບ';
}

// --- ຈັດຮູບແບບວັນທີ ---
function formatDate(str) {
  if (!str) return '';
  const d = new Date(str);
  if (isNaN(d)) return str;
  return d.toLocaleDateString('en-GB'); // dd/mm/yyyy
}

// --- ວັນທີວັນນີ້ (yyyy-mm-dd) ---
function today() {
  return new Date().toISOString().slice(0, 10);
}

// --- ກັນ XSS ---
function esc(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

// --- ແຈ້ງເຕືອນ (Toast) ---
function toast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  const icon = type === 'success' ? 'fa-circle-check'
             : type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-info';
  el.innerHTML = `<i class="fa-solid ${icon}"></i><span>${esc(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(40px)';
    el.style.transition = 'all .25s';
    setTimeout(() => el.remove(), 250);
  }, 2800);
}

// --- Modal ---
const Modal = {
  open(title, bodyHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-overlay').classList.add('open');
  },
  close() {
    document.getElementById('modal-overlay').classList.remove('open');
    document.getElementById('modal-body').innerHTML = '';
  }
};

// --- ກ່ອງຢືນຢັນ (ສົ່ງຄືນ Promise<boolean>) ---
function confirmDialog(message) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('confirm-overlay');
    document.getElementById('confirm-message').textContent = message;
    overlay.classList.add('open');

    const ok = document.getElementById('confirm-ok');
    const cancel = document.getElementById('confirm-cancel');

    function cleanup(result) {
      overlay.classList.remove('open');
      ok.replaceWith(ok.cloneNode(true));
      cancel.replaceWith(cancel.cloneNode(true));
      resolve(result);
    }
    ok.onclick = () => cleanup(true);
    cancel.onclick = () => cleanup(false);
  });
}

// --- ສະຖານະໂຫຼດ ---
function loaderHtml() {
  return '<div class="loader"><div class="spinner"></div></div>';
}

// --- ສະຖານະວ່າງເປົ່າ ---
function emptyHtml(message, icon = 'fa-inbox') {
  return `<div class="empty-state"><i class="fa-solid ${icon}"></i><p>${esc(message)}</p></div>`;
}

// ປິດ Modal ເມື່ອກົດປຸ່ມ X ຫຼື ກົດພື້ນຫຼັງ
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('modal-close').onclick = Modal.close;
  document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'modal-overlay') Modal.close();
  });
});
