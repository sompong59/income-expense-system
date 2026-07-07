// ໜ້າຈັດການຜູ້ໃຊ້ (Users) — ສະເພາະ admin
window.Pages = window.Pages || {};

window.Pages.users = {
  perm: null,

  async render(container, perm) {
    this.perm = perm;
    container.innerHTML = `
      <div class="page-header">
        <div><h3>ຈັດການຜູ້ໃຊ້</h3><div class="subtitle">ເພີ່ມ ແລະ ຈັດການບັນຊີຜູ້ໃຊ້ງານ</div></div>
        ${perm.can_create ? `<button class="btn btn-primary" id="add-user"><i class="fa-solid fa-user-plus"></i> ເພີ່ມຜູ້ໃຊ້</button>` : ''}
      </div>
      <div class="card"><div id="user-list">${loaderHtml()}</div></div>
    `;
    if (document.getElementById('add-user')) {
      document.getElementById('add-user').onclick = () => this.openForm();
    }
    this.loadList();
  },

  async loadList() {
    const box = document.getElementById('user-list');
    box.innerHTML = loaderHtml();
    try {
      const data = await API.get('/users');
      if (!data || data.length === 0) {
        box.innerHTML = emptyHtml('ຍັງບໍ່ມີຜູ້ໃຊ້', 'fa-users');
        return;
      }
      const showActions = this.perm.can_edit || this.perm.can_delete;
      box.innerHTML = `
        <div class="table-wrap"><table>
          <thead><tr>
            <th>ຊື່ ແລະ ນາມສະກຸນ</th><th>ຊື່ຜູ້ໃຊ້</th><th>ສິດ</th><th>ສະຖານະ</th>${showActions ? '<th></th>' : ''}
          </tr></thead>
          <tbody>
            ${data.map((u) => `
              <tr>
                <td>
                  <div class="user-cell">
                    <div class="user-cell-avatar">${esc((u.full_name || 'U').charAt(0).toUpperCase())}</div>
                    <span>${esc(u.full_name)}</span>
                  </div>
                </td>
                <td>${esc(u.username)}</td>
                <td><span class="badge ${u.role === 'admin' ? 'badge-admin' : 'badge-user'}">${u.role === 'admin' ? 'ຜູ້ດູແລ' : 'ຜູ້ໃຊ້'}</span></td>
                <td><span class="badge ${u.is_active ? 'badge-income' : 'badge-expense'}">${u.is_active ? 'ໃຊ້ງານ' : 'ປິດ'}</span></td>
                ${showActions ? `<td><div class="row-actions">
                  ${u.role !== 'admin' ? `<button class="action-btn action-perm" data-perm="${u.id}" title="ກຳນົດສິດ"><i class="fa-solid fa-shield-halved"></i></button>` : ''}
                  ${this.perm.can_edit ? `<button class="action-btn action-edit" data-edit="${u.id}" title="ແກ້ໄຂ"><i class="fa-solid fa-pen"></i></button>` : ''}
                  ${this.perm.can_delete ? `<button class="action-btn action-delete" data-del="${u.id}" title="ລຶບ"><i class="fa-solid fa-trash"></i></button>` : ''}
                </div></td>` : ''}
              </tr>`).join('')}
          </tbody>
        </table></div>
      `;

      box.querySelectorAll('[data-edit]').forEach((b) => {
        b.onclick = () => this.openForm(data.find((x) => String(x.id) === b.dataset.edit));
      });
      box.querySelectorAll('[data-del]').forEach((b) => {
        b.onclick = () => this.remove(b.dataset.del, data.find((x) => String(x.id) === b.dataset.del));
      });
      box.querySelectorAll('[data-perm]').forEach((b) => {
        b.onclick = () => {
          // ໄປໜ້າກຳນົດສິດ ພ້ອມເລືອກຜູ້ໃຊ້ນີ້ໄວ້ລ່ວງໜ້າ
          if (window.Pages.permissions) window.Pages.permissions.preselect = b.dataset.perm;
          if (App.menus.find((m) => m.menu_key === 'permissions')) {
            App.navigate('permissions');
          } else {
            toast('ບໍ່ມີສິດເຂົ້າເຖິງໜ້າກຳນົດສິດ', 'error');
          }
        };
      });
    } catch (e) {
      box.innerHTML = emptyHtml(e.message, 'fa-circle-exclamation');
    }
  },

  openForm(user) {
    const editing = !!user;
    Modal.open(editing ? 'ແກ້ໄຂຜູ້ໃຊ້' : 'ເພີ່ມຜູ້ໃຊ້ໃໝ່', `
      <form id="user-form">
        <div class="field">
          <label>ຊື່ ແລະ ນາມສະກຸນ</label>
          <input type="text" id="u-fullname" value="${user ? esc(user.full_name) : ''}" required />
        </div>
        <div class="field">
          <label>ຊື່ຜູ້ໃຊ້ (Username)</label>
          <input type="text" id="u-username" value="${user ? esc(user.username) : ''}" ${editing ? 'disabled' : 'required'} />
          ${editing ? '<small class="hint">ບໍ່ສາມາດປ່ຽນຊື່ຜູ້ໃຊ້ໄດ້</small>' : ''}
        </div>
        <div class="field">
          <label>ລະຫັດຜ່ານ ${editing ? '(ປ່ອຍວ່າງໄວ້ຖ້າບໍ່ປ່ຽນ)' : ''}</label>
          <input type="password" id="u-password" ${editing ? '' : 'required minlength="6"'} placeholder="${editing ? '••••••' : 'ຢ່າງໜ້ອຍ 6 ຕົວ'}" />
        </div>
        <div class="field-row">
          <div class="field">
            <label>ສິດການໃຊ້ງານ</label>
            <select id="u-role">
              <option value="user" ${user && user.role === 'user' ? 'selected' : ''}>ຜູ້ໃຊ້ງານ</option>
              <option value="admin" ${user && user.role === 'admin' ? 'selected' : ''}>ຜູ້ດູແລລະບົບ</option>
            </select>
          </div>
          <div class="field">
            <label>ສະຖານະ</label>
            <select id="u-active">
              <option value="1" ${!user || user.is_active ? 'selected' : ''}>ໃຊ້ງານ</option>
              <option value="0" ${user && !user.is_active ? 'selected' : ''}>ປິດການໃຊ້ງານ</option>
            </select>
          </div>
        </div>
        <div class="info-box"><i class="fa-solid fa-circle-info"></i> ຜູ້ໃຊ້ໃໝ່ຈະຍັງບໍ່ເຫັນເມນູໃດ ຈົນກວ່າຈະກຳນົດສິດໃຫ້ໃນໜ້າ "ກຳນົດສິດ"</div>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="u-cancel">ຍົກເລີກ</button>
          <button type="submit" class="btn btn-primary">${editing ? 'ບັນທຶກ' : 'ເພີ່ມ'}</button>
        </div>
      </form>
    `);

    document.getElementById('u-cancel').onclick = Modal.close;
    document.getElementById('user-form').onsubmit = async (e) => {
      e.preventDefault();
      const full_name = document.getElementById('u-fullname').value.trim();
      const password = document.getElementById('u-password').value;
      const role = document.getElementById('u-role').value;
      const is_active = document.getElementById('u-active').value === '1';

      try {
        if (editing) {
          const payload = { full_name, role, is_active };
          if (password) payload.password = password;
          await API.put('/users/' + user.id, payload);
          toast('ແກ້ໄຂຜູ້ໃຊ້ສຳເລັດ');
        } else {
          const username = document.getElementById('u-username').value.trim();
          await API.post('/users', { username, password, full_name, role });
          toast('ເພີ່ມຜູ້ໃຊ້ສຳເລັດ');
        }
        Modal.close();
        this.loadList();
      } catch (err) { toast(err.message, 'error'); }
    };
  },

  async remove(id, user) {
    if (user && Number(id) === App.user.id) {
      toast('ບໍ່ສາມາດລຶບບັນຊີຕົນເອງໄດ້', 'error');
      return;
    }
    const ok = await confirmDialog('ຕ້ອງການລຶບຜູ້ໃຊ້ນີ້ແທ້ບໍ? ຂໍ້ມູນທີ່ກ່ຽວຂ້ອງຈະຖືກລຶບໄປນຳ');
    if (!ok) return;
    try {
      await API.del('/users/' + id);
      toast('ລຶບຜູ້ໃຊ້ສຳເລັດ');
      this.loadList();
    } catch (err) { toast(err.message, 'error'); }
  }
};
