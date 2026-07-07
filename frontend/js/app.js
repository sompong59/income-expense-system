// ============================================================
//  ຕົວຄວບຄຸມຫຼັກ (App): ເຂົ້າສູ່ລະບົບ, ເມນູ, ການນຳທາງ, ສິດ
// ============================================================

const App = {
  user: null,
  menus: [],
  currentMenu: null,

  // ດຶງສິດຂອງເມນູໃດໜຶ່ງ
  perm(menuKey) {
    const m = this.menus.find((x) => x.menu_key === menuKey);
    return m || { can_view: 0, can_create: 0, can_edit: 0, can_delete: 0 };
  },

  // ເລີ່ມຕົ້ນແອັບ
  async init() {
    if (Auth.isLoggedIn()) {
      try {
        const data = await API.get('/auth/me');
        this.startSession(data.user, data.menus);
        return;
      } catch (e) {
        Auth.clear();
      }
    }
    this.showLogin();
  },

  showLogin() {
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('app-shell').style.display = 'none';
  },

  // ເລີ່ມ session ຫຼັງ login ສຳເລັດ
  startSession(user, menus) {
    this.user = user;
    this.menus = menus || [];
    Auth.setUser(user);

    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-shell').style.display = 'flex';

    // ຂໍ້ມູນຜູ້ໃຊ້ເທິງແຖບ
    document.getElementById('user-name').textContent = user.full_name;
    document.getElementById('user-role').textContent = user.role === 'admin' ? 'ຜູ້ດູແລລະບົບ' : 'ຜູ້ໃຊ້ງານ';
    document.getElementById('user-avatar').textContent = (user.full_name || 'U').charAt(0).toUpperCase();

    this.renderSidebar();

    // ເປີດເມນູທຳອິດທີ່ມີສິດເບິ່ງ
    const first = this.menus[0];
    if (first) this.navigate(first.menu_key);
    else {
      document.getElementById('content').innerHTML =
        emptyHtml('ເຈົ້າຍັງບໍ່ມີສິດເຂົ້າເຖິງເມນູໃດ ກະລຸນາຕິດຕໍ່ຜູ້ດູແລລະບົບ', 'fa-lock');
      document.getElementById('page-title').textContent = '—';
    }
  },

  // ສ້າງເມນູຂ້າງ
  renderSidebar() {
    const nav = document.getElementById('sidebar-nav');
    nav.innerHTML = this.menus.map((m) => `
      <button class="nav-item" data-menu="${m.menu_key}">
        <i class="fa-solid ${esc(m.icon)}"></i>
        <span>${esc(m.name_lao)}</span>
      </button>
    `).join('');

    nav.querySelectorAll('.nav-item').forEach((btn) => {
      btn.onclick = () => {
        this.navigate(btn.dataset.menu);
        this.closeSidebar();
      };
    });
  },

  // ນຳທາງໄປຍັງເມນູ
  navigate(menuKey) {
    const menu = this.menus.find((m) => m.menu_key === menuKey);
    if (!menu) return;
    this.currentMenu = menuKey;

    // ໄຮໄລ້ເມນູທີ່ເລືອກ
    document.querySelectorAll('.nav-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.menu === menuKey);
    });

    document.getElementById('page-title').textContent = menu.name_lao;

    const content = document.getElementById('content');
    const page = Pages[menuKey];
    if (page && typeof page.render === 'function') {
      content.innerHTML = loaderHtml();
      page.render(content, this.perm(menuKey));
    } else {
      content.innerHTML = emptyHtml('ໜ້ານີ້ກຳລັງພັດທະນາ', 'fa-screwdriver-wrench');
    }
  },

  closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
  },

  logout() {
    Auth.clear();
    location.reload();
  }
};

// ============================================================
//  ການຜູກ Event ຕ່າງໆ
// ============================================================
document.addEventListener('DOMContentLoaded', () => {

  // --- ຟອມເຂົ້າສູ່ລະບົບ ---
  const loginForm = document.getElementById('login-form');
  loginForm.onsubmit = async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    const btn = document.getElementById('login-btn');

    errEl.textContent = '';
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ກຳລັງເຂົ້າສູ່ລະບົບ...';

    try {
      const data = await API.post('/auth/login', { username, password });
      Auth.setToken(data.token);
      App.startSession(data.user, data.menus);
    } catch (err) {
      errEl.textContent = err.message;
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> ເຂົ້າສູ່ລະບົບ';
    }
  };

  // --- ສະແດງ/ເຊື່ອງ ລະຫັດຜ່ານ ---
  document.getElementById('toggle-login-pw').onclick = function () {
    const input = document.getElementById('login-password');
    const icon = this.querySelector('i');
    if (input.type === 'password') { input.type = 'text'; icon.className = 'fa-solid fa-eye-slash'; }
    else { input.type = 'password'; icon.className = 'fa-solid fa-eye'; }
  };

  // --- ປຸ່ມເມນູມືຖື ---
  document.getElementById('menu-toggle').onclick = () => {
    document.getElementById('sidebar').classList.toggle('open');
  };
  document.getElementById('sidebar-backdrop').onclick = () => App.closeSidebar();

  // --- ປຸ່ມອອກຈາກລະບົບ ---
  document.getElementById('logout-btn').onclick = () => App.logout();
  document.getElementById('dropdown-logout').onclick = () => App.logout();

  // --- Dropdown ຜູ້ໃຊ້ ---
  const userBox = document.getElementById('topbar-user');
  const dropdown = document.getElementById('user-dropdown');
  userBox.onclick = (e) => {
    if (e.target.closest('.user-dropdown')) return;
    dropdown.classList.toggle('open');
  };
  document.addEventListener('click', (e) => {
    if (!userBox.contains(e.target)) dropdown.classList.remove('open');
  });

  // --- ປ່ຽນລະຫັດຜ່ານ ---
  document.getElementById('change-pw-btn').onclick = () => {
    dropdown.classList.remove('open');
    Modal.open('ປ່ຽນລະຫັດຜ່ານ', `
      <form id="pw-form">
        <div class="field">
          <label>ລະຫັດຜ່ານປັດຈຸບັນ</label>
          <input type="password" id="pw-current" required />
        </div>
        <div class="field">
          <label>ລະຫັດຜ່ານໃໝ່</label>
          <input type="password" id="pw-new" required minlength="6" />
        </div>
        <div class="field">
          <label>ຢືນຢັນລະຫັດຜ່ານໃໝ່</label>
          <input type="password" id="pw-confirm" required />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="pw-cancel">ຍົກເລີກ</button>
          <button type="submit" class="btn btn-primary">ບັນທຶກ</button>
        </div>
      </form>
    `);
    document.getElementById('pw-cancel').onclick = Modal.close;
    document.getElementById('pw-form').onsubmit = async (e) => {
      e.preventDefault();
      const cur = document.getElementById('pw-current').value;
      const nw = document.getElementById('pw-new').value;
      const cf = document.getElementById('pw-confirm').value;
      if (nw !== cf) { toast('ລະຫັດຜ່ານໃໝ່ບໍ່ກົງກັນ', 'error'); return; }
      try {
        await API.post('/auth/change-password', { current_password: cur, new_password: nw });
        toast('ປ່ຽນລະຫັດຜ່ານສຳເລັດ');
        Modal.close();
      } catch (err) { toast(err.message, 'error'); }
    };
  };

  // --- ລົງທະບຽນ Service Worker (PWA) ---
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {});
  }

  // ເລີ່ມແອັບ
  App.init();
});
