// ໜ້າກຳນົດສິດການເຂົ້າໃຊ້ (Permissions) — ສະເພາະ admin
window.Pages = window.Pages || {};

window.Pages.permissions = {
  perm: null,
  users: [],
  current: null,        // ຜູ້ໃຊ້ທີ່ກຳລັງເລືອກ
  rows: [],             // ສິດຂອງແຕ່ລະເມນູ
  preselect: null,      // userId ທີ່ສົ່ງມາຈາກໜ້າ "ຈັດການຜູ້ໃຊ້"

  async render(container, perm) {
    this.perm = perm;
    container.innerHTML = `
      <div class="page-header">
        <div><h3>ກຳນົດສິດການເຂົ້າໃຊ້</h3><div class="subtitle">ເລືອກວ່າຜູ້ໃຊ້ແຕ່ລະຄົນເຫັນເມນູໃດ ແລະ ເຮັດຫຍັງໄດ້ແດ</div></div>
      </div>

      <div class="card">
        <div class="field" style="max-width:420px;">
          <label>ເລືອກຜູ້ໃຊ້</label>
          <select id="perm-user"><option value="">${'— ກຳລັງໂຫຼດ... —'}</option></select>
        </div>
        <div id="perm-panel"></div>
      </div>
    `;

    await this.loadUsers();

    const sel = document.getElementById('perm-user');
    sel.onchange = () => {
      if (sel.value) this.loadPermissions(sel.value);
      else document.getElementById('perm-panel').innerHTML = '';
    };

    // ຖ້າມາຈາກໜ້າ "ຈັດການຜູ້ໃຊ້" ໃຫ້ເລືອກຜູ້ໃຊ້ນັ້ນເລີຍ
    if (this.preselect) {
      sel.value = String(this.preselect);
      if (sel.value) this.loadPermissions(sel.value);
      this.preselect = null;
    }
  },

  async loadUsers() {
    const sel = document.getElementById('perm-user');
    try {
      const data = await API.get('/users');
      // ສະແດງສະເພາະຜູ້ໃຊ້ທົ່ວໄປ (admin ມີສິດເຕັມຢູ່ແລ້ວ)
      this.users = data.filter((u) => u.role !== 'admin');
      if (this.users.length === 0) {
        sel.innerHTML = '<option value="">— ບໍ່ມີຜູ້ໃຊ້ທົ່ວໄປ —</option>';
        document.getElementById('perm-panel').innerHTML =
          emptyHtml('ຍັງບໍ່ມີຜູ້ໃຊ້ທົ່ວໄປ. ກະລຸນາເພີ່ມຜູ້ໃຊ້ກ່ອນທີ່ໜ້າ "ຈັດການຜູ້ໃຊ້"', 'fa-user-shield');
        return;
      }
      sel.innerHTML = '<option value="">— ເລືອກຜູ້ໃຊ້ —</option>' +
        this.users.map((u) => `<option value="${u.id}">${esc(u.full_name)} (${esc(u.username)})</option>`).join('');
    } catch (e) {
      sel.innerHTML = '<option value="">— ໂຫຼດບໍ່ສຳເລັດ —</option>';
    }
  },

  async loadPermissions(userId) {
    const panel = document.getElementById('perm-panel');
    panel.innerHTML = loaderHtml();
    try {
      const data = await API.get('/permissions/' + userId);
      this.current = data.user;
      this.rows = data.permissions;
      this.renderGrid();
    } catch (e) {
      panel.innerHTML = emptyHtml(e.message, 'fa-circle-exclamation');
    }
  },

  renderGrid() {
    const panel = document.getElementById('perm-panel');
    const canEdit = this.perm.can_edit;

    panel.innerHTML = `
      <div class="perm-head">
        <div class="perm-user-info">
          <div class="user-cell-avatar">${esc((this.current.full_name || 'U').charAt(0).toUpperCase())}</div>
          <div>
            <div class="perm-user-name">${esc(this.current.full_name)}</div>
            <div class="subtitle">${esc(this.current.username)}</div>
          </div>
        </div>
        <div class="perm-legend"><i class="fa-solid fa-circle-info"></i> ຖ້າບໍ່ຕິກ "ເຫັນ" ຜູ້ໃຊ້ຈະບໍ່ເຫັນເມນູນັ້ນເລີຍ</div>
      </div>

      <div class="table-wrap">
        <table class="perm-table">
          <thead>
            <tr>
              <th>ເມນູ</th>
              <th class="perm-col"><i class="fa-solid fa-eye"></i> ເຫັນ</th>
              <th class="perm-col"><i class="fa-solid fa-plus"></i> ເພີ່ມ</th>
              <th class="perm-col"><i class="fa-solid fa-pen"></i> ແກ້ໄຂ</th>
              <th class="perm-col"><i class="fa-solid fa-trash"></i> ລຶບ</th>
            </tr>
          </thead>
          <tbody>
            ${this.rows.map((r, i) => `
              <tr>
                <td><span class="perm-menu"><i class="fa-solid ${esc(r.icon)}"></i> ${esc(r.name_lao)}</span></td>
                ${['can_view', 'can_create', 'can_edit', 'can_delete'].map((k) => `
                  <td class="perm-col">
                    <label class="perm-check">
                      <input type="checkbox" data-row="${i}" data-key="${k}" ${r[k] ? 'checked' : ''} ${canEdit ? '' : 'disabled'} />
                      <span class="perm-box"><i class="fa-solid fa-check"></i></span>
                    </label>
                  </td>
                `).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      ${canEdit ? `
      <div class="perm-actions">
        <button class="btn btn-ghost btn-sm" id="perm-all"><i class="fa-solid fa-check-double"></i> ເລືອກທັງໝົດ</button>
        <button class="btn btn-ghost btn-sm" id="perm-none"><i class="fa-solid fa-xmark"></i> ລ້າງທັງໝົດ</button>
        <button class="btn btn-primary" id="perm-save"><i class="fa-solid fa-floppy-disk"></i> ບັນທຶກສິດ</button>
      </div>` : '<div class="info-box"><i class="fa-solid fa-lock"></i> ເຈົ້າບໍ່ມີສິດແກ້ໄຂການກຳນົດສິດ</div>'}
    `;

    // ຜູກ event ກັບ checkbox
    panel.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.onchange = () => {
        const i = Number(cb.dataset.row);
        const key = cb.dataset.key;
        this.rows[i][key] = cb.checked ? 1 : 0;
        // ຖ້າປິດ "ເຫັນ" → ປິດທຸກສິດທີ່ເຫຼືອ (ເພາະເຮັດຫຍັງບໍ່ໄດ້ຖ້າເບິ່ງບໍ່ໄດ້)
        if (key === 'can_view' && !cb.checked) {
          ['can_create', 'can_edit', 'can_delete'].forEach((k) => { this.rows[i][k] = 0; });
          this.syncRow(i);
        }
        // ຖ້າເປີດສິດອື່ນ → ບັງຄັບເປີດ "ເຫັນ" ນຳ
        if (key !== 'can_view' && cb.checked && !this.rows[i].can_view) {
          this.rows[i].can_view = 1;
          this.syncRow(i);
        }
      };
    });

    if (canEdit) {
      document.getElementById('perm-all').onclick = () => this.setAll(1);
      document.getElementById('perm-none').onclick = () => this.setAll(0);
      document.getElementById('perm-save').onclick = () => this.save();
    }
  },

  // ປັບ checkbox ໃຫ້ກົງກັບຂໍ້ມູນຂອງແຖວ
  syncRow(i) {
    document.querySelectorAll(`input[data-row="${i}"]`).forEach((cb) => {
      cb.checked = !!this.rows[i][cb.dataset.key];
    });
  },

  setAll(val) {
    this.rows.forEach((r, i) => {
      r.can_view = val; r.can_create = val; r.can_edit = val; r.can_delete = val;
      this.syncRow(i);
    });
  },

  async save() {
    const btn = document.getElementById('perm-save');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ກຳລັງບັນທຶກ...';
    try {
      const payload = {
        permissions: this.rows.map((r) => ({
          menu_id: r.menu_id,
          can_view: r.can_view ? 1 : 0,
          can_create: r.can_create ? 1 : 0,
          can_edit: r.can_edit ? 1 : 0,
          can_delete: r.can_delete ? 1 : 0
        }))
      };
      await API.put('/permissions/' + this.current.id, payload);
      toast('ບັນທຶກສິດການເຂົ້າໃຊ້ສຳເລັດ');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> ບັນທຶກສິດ';
    }
  }
};
