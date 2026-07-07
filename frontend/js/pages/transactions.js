// ໜ້າລາຍຮັບ-ລາຍຈ່າຍ (Transactions)
window.Pages = window.Pages || {};

window.Pages.transactions = {
  categories: [],
  perm: null,

  async render(container, perm) {
    this.perm = perm;
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h3>ລາຍຮັບ-ລາຍຈ່າຍ</h3>
          <div class="subtitle">ບັນທຶກ ແລະ ຈັດການລາຍການການເງິນ</div>
        </div>
        ${perm.can_create ? `<button class="btn btn-primary" id="add-tx"><i class="fa-solid fa-plus"></i> ເພີ່ມລາຍການ</button>` : ''}
      </div>

      <div class="card">
        <div class="filter-bar">
          <div class="field">
            <label>ປະເພດ</label>
            <select id="f-type"><option value="">ທັງໝົດ</option><option value="income">ລາຍຮັບ</option><option value="expense">ລາຍຈ່າຍ</option></select>
          </div>
          <div class="field">
            <label>ໝວດໝູ່</label>
            <select id="f-category"><option value="">ທັງໝົດ</option></select>
          </div>
          <div class="field">
            <label>ຈາກວັນທີ</label>
            <input type="date" id="f-start" />
          </div>
          <div class="field">
            <label>ຫາວັນທີ</label>
            <input type="date" id="f-end" />
          </div>
          <div class="field" style="flex:1;">
            <label>ຄົ້ນຫາ</label>
            <input type="text" id="f-search" placeholder="ຄົ້ນຫາລາຍລະອຽດ..." />
          </div>
          <button class="btn btn-outline" id="f-apply"><i class="fa-solid fa-filter"></i> ກອງ</button>
        </div>
        <div id="tx-list">${loaderHtml()}</div>
      </div>
    `;

    await this.loadCategories();
    if (document.getElementById('add-tx')) {
      document.getElementById('add-tx').onclick = () => this.openForm();
    }
    document.getElementById('f-apply').onclick = () => this.loadList();
    document.getElementById('f-search').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.loadList();
    });
    this.loadList();
  },

  async loadCategories() {
    try {
      this.categories = await API.get('/categories');
      const sel = document.getElementById('f-category');
      if (sel) {
        sel.innerHTML = '<option value="">ທັງໝົດ</option>' +
          this.categories.map((c) => `<option value="${c.id}">${esc(c.name_lao)}</option>`).join('');
      }
    } catch (e) { this.categories = []; }
  },

  buildQuery() {
    const p = new URLSearchParams();
    const type = document.getElementById('f-type').value;
    const cat = document.getElementById('f-category').value;
    const start = document.getElementById('f-start').value;
    const end = document.getElementById('f-end').value;
    const search = document.getElementById('f-search').value.trim();
    if (type) p.set('type', type);
    if (cat) p.set('category_id', cat);
    if (start) p.set('start_date', start);
    if (end) p.set('end_date', end);
    if (search) p.set('search', search);
    return p.toString();
  },

  async loadList() {
    const box = document.getElementById('tx-list');
    box.innerHTML = loaderHtml();
    try {
      const q = this.buildQuery();
      const data = await API.get('/transactions' + (q ? '?' + q : ''));
      if (!data || data.length === 0) {
        box.innerHTML = emptyHtml('ບໍ່ພົບລາຍການ', 'fa-receipt');
        return;
      }
      const showActions = this.perm.can_edit || this.perm.can_delete;
      const isAdmin = App.user.role === 'admin';
box.innerHTML = `
  <div class="table-wrap"><table>
    <thead><tr>
      <th style="width: 60px; text-align: center;">ລຳດັບ</th>
      <th>ວັນທີ</th>${isAdmin ? '<th>ຜູ້ໃຊ້</th>' : ''}<th>ໝວດໝູ່</th><th>ລາຍລະອຽດ</th>
      <th>ປະເພດ</th><th style="text-align:right;">ຈຳນວນ</th>${showActions ? '<th></th>' : ''}
    </tr></thead>
    <tbody>
      ${data.map((t, i) => `
        <tr>
          <td style="text-align: center;">${i + 1}</td>
          <td>${formatDate(t.transaction_date)}</td>

                ${isAdmin ? `<td>${esc(t.user_name) || '—'}</td>` : ''}
                <td>${t.category_name ? `<span class="cat-chip" style="background:${t.category_color}1a;color:${t.category_color};"><i class="fa-solid ${esc(t.category_icon)}"></i>${esc(t.category_name)}</span>` : '—'}</td>
                <td>${esc(t.description) || '—'}</td>
                <td><span class="badge badge-${t.type}">${t.type === 'income' ? 'ລາຍຮັບ' : 'ລາຍຈ່າຍ'}</span></td>
                <td style="text-align:right;" class="amount-${t.type}">${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount)}</td>
                ${showActions ? `<td><div class="row-actions">
                  ${this.perm.can_edit ? `<button class="action-btn action-edit" data-edit="${t.id}"><i class="fa-solid fa-pen"></i></button>` : ''}
                  ${this.perm.can_delete ? `<button class="action-btn action-delete" data-del="${t.id}"><i class="fa-solid fa-trash"></i></button>` : ''}
                </div></td>` : ''}
              </tr>`).join('')}
          </tbody>
        </table></div>
      `;

      box.querySelectorAll('[data-edit]').forEach((b) => {
        b.onclick = () => {
          const tx = data.find((x) => String(x.id) === b.dataset.edit);
          this.openForm(tx);
        };
      });
      box.querySelectorAll('[data-del]').forEach((b) => {
        b.onclick = () => this.remove(b.dataset.del);
      });
    } catch (e) {
      box.innerHTML = emptyHtml(e.message, 'fa-circle-exclamation');
    }
  },

  openForm(tx) {
    const editing = !!tx;
    const catOptions = (type) => this.categories
      .filter((c) => c.type === type)
      .map((c) => `<option value="${c.id}" ${tx && tx.category_id === c.id ? 'selected' : ''}>${esc(c.name_lao)}</option>`)
      .join('');

    Modal.open(editing ? 'ແກ້ໄຂລາຍການ' : 'ເພີ່ມລາຍການ', `
      <form id="tx-form">

<div class="field">
  <label>ປະເພດ</label>
  <div class="type-btn-group" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
    <button type="button" class="btn type-btn ${!tx || tx.type === 'expense' ? 'active btn-danger' : 'btn-outline'}" data-type="expense" style="padding: 10px; font-weight: bold;">ລາຍຈ່າຍ</button>
    <button type="button" class="btn type-btn ${tx && tx.type === 'income' ? 'active btn-success' : 'btn-outline'}" data-type="income" style="padding: 10px; font-weight: bold;">ລາຍຮັບ</button>
  </div>
  <input type="hidden" id="tx-type" value="${tx ? tx.type : 'expense'}" />
</div>

        <div class="field">
          <label>ໝວດໝູ່</label>
          <select id="tx-category"></select>
        </div>
        <div class="field-row">
          <div class="field">
            <label>ຈຳນວນເງິນ (ກີບ)</label>
<input type="text" id="tx-amount" value="${tx ? formatMoney(tx.amount) : ''}" required placeholder="0" />            
          </div>
          <div class="field">
            <label>ວັນທີ</label>
            <input type="date" id="tx-date" value="${tx ? tx.transaction_date : today()}" required />
          </div>
        </div>
        <div class="field">
          <label>ລາຍລະອຽດ</label>
          <input type="text" id="tx-desc" value="${tx ? esc(tx.description || '') : ''}" placeholder="ບໍ່ບັງຄັບ" />
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="tx-cancel">ຍົກເລີກ</button>
          <button type="submit" class="btn btn-primary">${editing ? 'ບັນທຶກ' : 'ເພີ່ມ'}</button>
        </div>
      </form>
    `);

const typeInput = document.getElementById('tx-type');
const catSel = document.getElementById('tx-category');
const typeButtons = document.querySelectorAll('.type-btn');

const refreshCats = () => { 
  catSel.innerHTML = '<option value="">— ບໍ່ລະບຸ —</option>' + catOptions(typeInput.value); 
};
refreshCats();

// ເພີ່ມ Event ໃຫ້ປຸ່ມກົດ ທັງປ່ຽນ Style ແລະ ອັບເດດຄ່າ
typeButtons.forEach(btn => {
  btn.onclick = () => {
    typeButtons.forEach(b => {
      b.classList.remove('active', 'btn-danger', 'btn-success');
      b.classList.add('btn-outline');
    });
    
    const type = btn.dataset.type;
    typeInput.value = type; // ເກັບຄ່າລົງ input hidden
    
    if (type === 'expense') {
      btn.classList.add('active', 'btn-danger');
    } else {
      btn.classList.add('active', 'btn-success');
    }
    btn.classList.remove('btn-outline');
    
    refreshCats(); // ໂຫຼດໝວດໝູ່ໃໝ່ໃຫ້ກົງກັບປະເພດທີ່ເລືອກ
  };
});

    // ຈັດການໃສ່ຈຸດຄັ່ນຫຼັກພັນເວລາພິມ
    const amountInput = document.getElementById('tx-amount');
    amountInput.addEventListener('input', (e) => {
      // ລຶບໂຕອັກສອນທີ່ບໍ່ແມ່ນຕົວເລກອອກ (ຍົກເວັ້ນຈຸດທົດສະນິຍົມ ຖ້າມີ)
      let value = e.target.value.replace(/[^0-9.]/g, '');
      
      // ແຍກສ່ວນເລກຫຼັກ ແລະ ທົດສະນິຍົມ
      let parts = value.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      
      // ເອົາມາລວມກັນຄືເກົ່າ
      e.target.value = parts.join('.');
    });

    document.getElementById('tx-cancel').onclick = Modal.close;
    document.getElementById('tx-form').onsubmit = async (e) => {
      e.preventDefault();
      const payload = {
        type: typeSel.value,
        category_id: catSel.value || null,
amount: document.getElementById('tx-amount').value.replace(/,/g, ''),        
        transaction_date: document.getElementById('tx-date').value,
        description: document.getElementById('tx-desc').value.trim()
      };
      try {
        if (editing) await API.put('/transactions/' + tx.id, payload);
        else await API.post('/transactions', payload);
        toast(editing ? 'ແກ້ໄຂລາຍການສຳເລັດ' : 'ເພີ່ມລາຍການສຳເລັດ');
        Modal.close();
        this.loadList();
      } catch (err) { toast(err.message, 'error'); }
    };
  },

  async remove(id) {
    const ok = await confirmDialog('ຕ້ອງການລຶບລາຍການນີ້ແທ້ບໍ?');
    if (!ok) return;
    try {
      await API.del('/transactions/' + id);
      toast('ລຶບລາຍການສຳເລັດ');
      this.loadList();
    } catch (err) { toast(err.message, 'error'); }
  }
};
