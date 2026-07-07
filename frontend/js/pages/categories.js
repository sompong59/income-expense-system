// ໜ້າໝວດໝູ່ (Categories)
window.Pages = window.Pages || {};

window.Pages.categories = {
  perm: null,
  selectedIcon: 'fa-tag',
  selectedColor: '#2563eb',

  async render(container, perm) {
    this.perm = perm;
    container.innerHTML = `
      <div class="page-header">
        <div><h3>ໝວດໝູ່</h3><div class="subtitle">ຈັດການໝວດໝູ່ລາຍຮັບ ແລະ ລາຍຈ່າຍ</div></div>
        ${perm.can_create ? `<button class="btn btn-primary" id="add-cat"><i class="fa-solid fa-plus"></i> ເພີ່ມໝວດໝູ່</button>` : ''}
      </div>
      <div id="cat-list">${loaderHtml()}</div>
    `;
    if (document.getElementById('add-cat')) {
      document.getElementById('add-cat').onclick = () => this.openForm();
    }
    this.loadList();
  },

  async loadList() {
    const box = document.getElementById('cat-list');
    try {
      const data = await API.get('/categories');
      const income = data.filter((c) => c.type === 'income');
      const expense = data.filter((c) => c.type === 'expense');

      const renderGroup = (items) => items.length === 0
        ? `<div style="color:var(--text-mute);font-size:14px;padding:8px 0;">ຍັງບໍ່ມີໝວດໝູ່</div>`
        : `<div class="cat-grid">${items.map((c) => `
            <div class="cat-item">
              <div class="cat-item-icon" style="background:${c.color};"><i class="fa-solid ${esc(c.icon)}"></i></div>
              <div class="cat-item-name">${esc(c.name_lao)}</div>
              <div class="row-actions">
                ${this.perm.can_edit ? `<button class="action-btn action-edit" data-edit="${c.id}"><i class="fa-solid fa-pen"></i></button>` : ''}
                ${this.perm.can_delete ? `<button class="action-btn action-delete" data-del="${c.id}"><i class="fa-solid fa-trash"></i></button>` : ''}
              </div>
            </div>`).join('')}</div>`;

      box.innerHTML = `
        <div class="card">
          <div class="cat-section-title"><i class="fa-solid fa-arrow-trend-up" style="color:var(--income);"></i> ໝວດໝູ່ລາຍຮັບ</div>
          ${renderGroup(income)}
          <div class="cat-section-title"><i class="fa-solid fa-arrow-trend-down" style="color:var(--expense);"></i> ໝວດໝູ່ລາຍຈ່າຍ</div>
          ${renderGroup(expense)}
        </div>
      `;

      box.querySelectorAll('[data-edit]').forEach((b) => {
        b.onclick = () => this.openForm(data.find((x) => String(x.id) === b.dataset.edit));
      });
      box.querySelectorAll('[data-del]').forEach((b) => {
        b.onclick = () => this.remove(b.dataset.del);
      });
    } catch (e) {
      box.innerHTML = emptyHtml(e.message, 'fa-circle-exclamation');
    }
  },

  openForm(cat) {
    const editing = !!cat;
    this.selectedIcon = cat ? cat.icon : 'fa-tag';
    this.selectedColor = cat ? cat.color : '#2563eb';

    Modal.open(editing ? 'ແກ້ໄຂໝວດໝູ່' : 'ເພີ່ມໝວດໝູ່', `
      <form id="cat-form">
        <div class="field">
          <label>ຊື່ໝວດໝູ່</label>
          <input type="text" id="cat-name" value="${cat ? esc(cat.name_lao) : ''}" required />
        </div>
        <div class="field">
          <label>ປະເພດ</label>
          <select id="cat-type">
            <option value="expense" ${cat && cat.type === 'expense' ? 'selected' : ''}>ລາຍຈ່າຍ</option>
            <option value="income" ${cat && cat.type === 'income' ? 'selected' : ''}>ລາຍຮັບ</option>
          </select>
        </div>
        <div class="field">
          <label>ໄອຄອນ</label>
          <div class="icon-picker" id="icon-picker">
            ${CONFIG.ICONS.map((ic) => `<button type="button" class="icon-pick ${ic === this.selectedIcon ? 'selected' : ''}" data-icon="${ic}"><i class="fa-solid ${ic}"></i></button>`).join('')}
          </div>
        </div>
        <div class="field">
          <label>ສີ</label>
          <div class="color-picker" id="color-picker">
            ${CONFIG.COLORS.map((cl) => `<button type="button" class="color-pick ${cl === this.selectedColor ? 'selected' : ''}" data-color="${cl}" style="background:${cl};"></button>`).join('')}
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="cat-cancel">ຍົກເລີກ</button>
          <button type="submit" class="btn btn-primary">${editing ? 'ບັນທຶກ' : 'ເພີ່ມ'}</button>
        </div>
      </form>
    `);

    document.querySelectorAll('#icon-picker .icon-pick').forEach((b) => {
      b.onclick = () => {
        document.querySelectorAll('#icon-picker .icon-pick').forEach((x) => x.classList.remove('selected'));
        b.classList.add('selected');
        this.selectedIcon = b.dataset.icon;
      };
    });
    document.querySelectorAll('#color-picker .color-pick').forEach((b) => {
      b.onclick = () => {
        document.querySelectorAll('#color-picker .color-pick').forEach((x) => x.classList.remove('selected'));
        b.classList.add('selected');
        this.selectedColor = b.dataset.color;
      };
    });

    document.getElementById('cat-cancel').onclick = Modal.close;
    document.getElementById('cat-form').onsubmit = async (e) => {
      e.preventDefault();
      const payload = {
        name_lao: document.getElementById('cat-name').value.trim(),
        type: document.getElementById('cat-type').value,
        icon: this.selectedIcon,
        color: this.selectedColor
      };
      try {
        if (editing) await API.put('/categories/' + cat.id, payload);
        else await API.post('/categories', payload);
        toast(editing ? 'ແກ້ໄຂໝວດໝູ່ສຳເລັດ' : 'ເພີ່ມໝວດໝູ່ສຳເລັດ');
        Modal.close();
        this.loadList();
      } catch (err) { toast(err.message, 'error'); }
    };
  },

  async remove(id) {
    const ok = await confirmDialog('ຕ້ອງການລຶບໝວດໝູ່ນີ້ແທ້ບໍ? ລາຍການທີ່ໃຊ້ໝວດນີ້ຈະບໍ່ມີໝວດໝູ່');
    if (!ok) return;
    try {
      await API.del('/categories/' + id);
      toast('ລຶບໝວດໝູ່ສຳເລັດ');
      this.loadList();
    } catch (err) { toast(err.message, 'error'); }
  }
};
