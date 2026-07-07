// ໜ້າປະຕິຖິນງົບລາຍເດືອນ (Budget Calendar)
window.Pages = window.Pages || {};

window.Pages.budget = {
  perm: null,
  data: null,
  ym: null,
  LAO_MONTHS: ['ມັງກອນ','ກຸມພາ','ມີນາ','ເມສາ','ພຶດສະພາ','ມິຖຸນາ',
               'ກໍລະກົດ','ສິງຫາ','ກັນຍາ','ຕຸລາ','ພະຈິກ','ທັນວາ'],

  async render(container, perm) {
    this.perm = perm;
    this.ym = new Date().toISOString().slice(0, 7);
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h3>ປະຕິຖິນງົບລາຍເດືອນ</h3>
          <div class="subtitle">ກົດວັນ → ໃສ່ຈຳນວນຈ່າຍຈິງ | ບໍ່ກົດ = ງົບໄຫຼລວມຄຳນວນໃໝ່</div>
        </div>
        ${perm.can_edit ? `<button class="btn btn-primary" id="set-budget-btn">
          <i class="fa-solid fa-sliders"></i> ຕັ້ງງົບເດືອນ</button>` : ''}
      </div>
      <div class="budget-nav card">
        <button class="btn btn-ghost btn-sm" id="prev-month"><i class="fa-solid fa-chevron-left"></i></button>
        <div id="month-label" class="budget-month-label">—</div>
        <button class="btn btn-ghost btn-sm" id="next-month"><i class="fa-solid fa-chevron-right"></i></button>
      </div>
      <div class="stat-grid" id="budget-stats" style="margin-top:12px;">${loaderHtml()}</div>
      <div class="info-box" style="margin-top:12px;">
        <i class="fa-solid fa-circle-info"></i>
        ງົບ/ວັນ = <strong>ງົບຄົງເຫຼືອ ÷ ວັນທີຍັງເຫຼືອ</strong>.
        ກົດວັນໃດ → popup ໃສ່ຈຳນວນຈ່າຍຈິງ (ຈ່າຍເກີນ/ຫຼຸດໄດ້).
      </div>
      <div class="card" style="margin-top:12px;">
        <div id="budget-calendar">${loaderHtml()}</div>
      </div>
    `;
    document.getElementById('prev-month').onclick = () => this.changeMonth(-1);
    document.getElementById('next-month').onclick = () => this.changeMonth(1);
    if (document.getElementById('set-budget-btn'))
      document.getElementById('set-budget-btn').onclick = () => this.openBudgetForm();
    await this.loadData();
  },

  changeMonth(delta) {
    const [y, m] = this.ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    this.ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    this.loadData();
  },

  async loadData() {
    const statsEl = document.getElementById('budget-stats');
    const calEl = document.getElementById('budget-calendar');
    if (statsEl) statsEl.innerHTML = loaderHtml();
    if (calEl) calEl.innerHTML = loaderHtml();
    const [y, m] = this.ym.split('-').map(Number);
    if (document.getElementById('month-label'))
      document.getElementById('month-label').textContent = `${this.LAO_MONTHS[m - 1]} ${y}`;
    try {
      this.data = await API.get('/budget?year_month=' + this.ym);
      this.renderStats();
      this.renderCalendar();
    } catch (e) {
      if (statsEl) statsEl.innerHTML = emptyHtml(e.message, 'fa-circle-exclamation');
      if (calEl) calEl.innerHTML = '';
    }
  },

  renderStats() {
    const d = this.data;
    if (!d) return;
    const pct = d.monthly_budget > 0
      ? Math.min(100, Math.round((d.total_spent / d.monthly_budget) * 100)) : 0;
    const pctColor = pct >= 90 ? 'var(--expense)' : pct >= 70 ? 'var(--warning)' : 'var(--income)';
    const todayDay = d.days.find(x => x.is_today);
    document.getElementById('budget-stats').innerHTML = `
      <div class="stat-card accent">
        <div class="stat-icon"><i class="fa-solid fa-wallet"></i></div>
        <div><div class="stat-label">ງົບທັງເດືອນ</div>
        <div class="stat-value">${d.monthly_budget > 0 ? formatMoney(d.monthly_budget) : '— ຍັງບໍ່ໄດ້ຕັ້ງ'}</div></div>
      </div>
      <div class="stat-card income">
        <div class="stat-icon"><i class="fa-solid fa-calendar-day"></i></div>
        <div><div class="stat-label">ງົບ/ວັນ ມື້ນີ້</div>
        <div class="stat-value">${todayDay ? formatMoney(todayDay.budget) : '—'}</div></div>
      </div>
      <div class="stat-card expense">
        <div class="stat-icon"><i class="fa-solid fa-check-double"></i></div>
        <div><div class="stat-label">ຈ່າຍແລ້ວ (${d.total_paid_days} ວັນ)</div>
        <div class="stat-value">${formatMoney(d.total_spent)}</div></div>
      </div>
      
<div class="stat-card ${d.remaining_budget >= 0 ? 'count' : 'expense'}" style="grid-column: span 2;">
  <div class="stat-icon"><i class="fa-solid fa-piggy-bank"></i></div>
  <div style="flex:1;">
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">
      <div class="stat-label">ງົບຄົງເຫຼືອ</div>
      ${d.monthly_budget > 0 ? `<span style="font-size:13px;font-weight:700;color:${pctColor};">${pct}%</span>` : ''}
    </div>
    <div class="stat-value">${formatMoney(d.remaining_budget)}</div>
    ${d.monthly_budget > 0 ? `
    <div class="budget-progress-bar" style="margin-top:10px;">
      <div class="budget-progress-fill" style="width:${pct}%;background:${pctColor};"></div>
    </div>
<div style="font-size:11px;color:var(--text-mute);margin-top:4px;display:flex;justify-content:space-between;">
  <span>ໃຊ້ໄປ ${formatMoney(d.total_spent)} ຈາກ ${formatMoney(d.monthly_budget)}</span>
  <span style="color:var(--warning);"><i class="fa-solid fa-calendar-xmark"></i> ບໍ່ໄດ້ຈ່າຍ ${d.days.filter(x => x.is_past && x.paid_amount === null).length} ວັນ</span>
</div>
    
    ` : ''}
  </div>
</div>

    `;
  },

  renderCalendar() {
    const d = this.data;
    if (!d || !d.days || d.days.length === 0) {
      document.getElementById('budget-calendar').innerHTML =
        emptyHtml('ບໍ່ມີຂໍ້ມູນ', 'fa-calendar-xmark');
      return;
    }
    const canToggle = this.perm.can_create || this.perm.can_edit;
    const LAO_DOW = ['ອາ','ຈ','ອ','ພ','ພຫ','ສ','ສ'];
    const [y, m] = this.ym.split('-').map(Number);
    const firstDow = new Date(y, m - 1, 1).getDay();
    const noBudget = d.monthly_budget === 0;

    let html = `
      <div class="cal-grid-header">
        ${LAO_DOW.map(l => `<div class="cal-dow">${l}</div>`).join('')}
      </div>
      <div class="cal-grid">
        ${Array(firstDow).fill('<div class="cal-cell cal-empty"></div>').join('')}
        ${d.days.map(day => {
          const hasPaid = day.paid_amount !== null;
          // ຈ່າຍເກີນ/ຫຼຸດ
          const isOver  = hasPaid && day.paid_amount > day.budget;
          const isUnder = hasPaid && day.paid_amount < day.budget;

          let cellClass = '';
          let statusHtml = '';

          if (hasPaid) {
            cellClass = isOver ? 'cal-over' : 'cal-ok';
            statusHtml = `
              <div class="cal-spent ${isOver ? 'cal-spent-over' : 'cal-spent-ok'}">
                <i class="fa-solid fa-${isOver ? 'arrow-trend-up' : (isUnder ? 'arrow-trend-down' : 'check')}"></i>
                ${formatMoney(day.paid_amount)}
              </div>
              ${isOver
                ? `<div class="cal-diff cal-diff-over">+${formatMoney(day.paid_amount - day.budget)}</div>`
                : isUnder
                ? `<div class="cal-diff cal-diff-under">-${formatMoney(day.budget - day.paid_amount)}</div>`
                : ''}
            `;
          } else if (day.is_past) {
            cellClass = 'cal-unlogged';
            statusHtml = `<div class="cal-no-log"><i class="fa-solid fa-rotate-right"></i> ໄລ່ລວມ</div>`;
          }

          if (day.is_today) cellClass += ' cal-today';
          const clickable = canToggle && !noBudget && (day.is_past || day.is_today);

          return `
            <div class="cal-cell ${cellClass} ${clickable ? 'cal-clickable' : ''}"
                 data-date="${day.date}"
                 data-budget="${day.budget}"
                 data-paid="${day.paid_amount ?? ''}"
                 data-clickable="${clickable}">
              <div class="cal-day-num">${day.day}</div>
              ${!noBudget ? `<div class="cal-avail">${formatMoney(day.budget)}</div>` : ''}
              ${statusHtml}
            </div>`;
        }).join('')}
      </div>
      <div class="cal-legend">
        <span class="cal-legend-item"><span class="cal-dot cal-ok"></span> ຈ່າຍໃນງົບ</span>
        <span class="cal-legend-item"><span class="cal-dot cal-over"></span> ຈ່າຍເກີນງົບ</span>
        <span class="cal-legend-item"><span class="cal-dot cal-unlogged"></span> ບໍ່ໄດ້ຈ່າຍ</span>
        <span class="cal-legend-item"><span class="cal-dot cal-today-dot"></span> ມື້ນີ້</span>
      </div>
    `;

    document.getElementById('budget-calendar').innerHTML = html;

    if (noBudget && this.perm.can_edit) {
      document.getElementById('budget-calendar').insertAdjacentHTML('afterbegin', `
        <div class="info-box" style="margin-bottom:16px;background:#fff7ed;border-left:3px solid var(--warning);">
          <i class="fa-solid fa-triangle-exclamation" style="color:var(--warning);"></i>
          ຍັງບໍ່ໄດ້ຕັ້ງງົບ — <strong>ກົດ "ຕັ້ງງົບເດືອນ"</strong> ດ້ານເທິງກ່ອນ
        </div>
      `);
    }

    if (canToggle) {
      document.querySelectorAll('[data-clickable="true"]').forEach(cell => {
        cell.onclick = () => this.openDayForm(
          cell.dataset.date,
          Number(cell.dataset.budget),
          cell.dataset.paid !== '' ? Number(cell.dataset.paid) : null
        );
      });
    }
  },

  // popup ສຳລັບກວດ/ແກ້ໄຂຈຳນວນຈ່າຍ
  openDayForm(date, budget, currentPaid) {
    const [, , dd] = date.split('-');
    const [y, m] = this.ym.split('-').map(Number);
    const hasPaid = currentPaid !== null;

    Modal.open(`ວັນທີ ${Number(dd)} ${this.LAO_MONTHS[m - 1]} ${y}`, `
      <form id="day-form">
        <div class="info-box">
          <i class="fa-solid fa-wallet"></i>
          ງົບທີ່ຄວນຈ່າຍວັນນີ້: <strong>${formatMoney(budget)}</strong> ກີບ
        </div>
        <div class="field" style="margin-top:12px;">
          <label>ຈຳນວນທີ່ຈ່າຍຈິງ (ກີບ)</label>
          <input type="text" id="day-amount" inputmode="decimal"
            value="${hasPaid ? Number(currentPaid).toLocaleString('en-US') : ''}"
            placeholder="${Number(budget).toLocaleString('en-US')}" />
          <small class="hint">
            ປ່ອຍວ່າງ = ໃຊ້ງົບທີ່ຄຳນວນໄວ້ (${formatMoney(budget)})
          </small>
        </div>
        <div class="modal-actions" style="justify-content:space-between;">
          ${hasPaid ? `<button type="button" class="btn btn-ghost" id="day-cancel-pay" style="color:var(--expense);">
            <i class="fa-solid fa-xmark"></i> ຍົກເລີກການຈ່າຍ</button>` : '<div></div>'}
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-ghost" id="day-close">ປິດ</button>
            <button type="submit" class="btn btn-primary">
              <i class="fa-solid fa-floppy-disk"></i> ບັນທຶກ</button>
          </div>
        </div>
      </form>
    `);

    const inp = document.getElementById('day-amount');
    inp.focus();
    inp.select();

    inp.addEventListener('input', e => {
      let v = e.target.value.replace(/[^0-9]/g, '');
      e.target.value = v.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    });

    document.getElementById('day-close').onclick = Modal.close;

    // ຍົກເລີກການຈ່າຍ (ລຶບ)
    if (hasPaid) {
      document.getElementById('day-cancel-pay').onclick = async () => {
        const ok = await confirmDialog('ຕ້ອງການຍົກເລີກການຈ່າຍວັນນີ້ແທ້ບໍ?');
        if (!ok) return;
        try {
          await API.put('/budget/daily', { spend_date: date, amount: null });
          toast('ຍົກເລີກການຈ່າຍສຳເລັດ');
          Modal.close();
          this.loadData();
        } catch (err) { toast(err.message, 'error'); }
      };
    }

    document.getElementById('day-form').onsubmit = async e => {
      e.preventDefault();
      const raw = inp.value.replace(/[^0-9]/g, '');
      // ຖ້າປ່ອຍວ່າງ → ໃຊ້ຈຳນວນງົບທີ່ຄຳນວນໄວ້
      const amount = raw === '' ? budget : Number(raw);
      if (isNaN(amount) || amount < 0) { toast('ຈຳນວນບໍ່ຖືກຕ້ອງ', 'error'); return; }
      try {
        await API.put('/budget/daily', { spend_date: date, amount });
        toast('ບັນທຶກສຳເລັດ');
        Modal.close();
        this.loadData();
      } catch (err) { toast(err.message, 'error'); }
    };
  },

  openBudgetForm() {
    const cur = this.data?.monthly_budget ?? 0;
    const [y, m] = this.ym.split('-').map(Number);
    const daysInMonth = this.data?.days_in_month || new Date(y, m, 0).getDate();
    Modal.open(`ຕັ້ງງົບ — ${this.LAO_MONTHS[m - 1]} ${y}`, `
      <form id="budget-form">
        <div class="field">
          <label>ງົບທັງເດືອນ (ກີບ)</label>
          <input type="text" id="b-amount" inputmode="decimal"
            value="${cur > 0 ? Number(cur).toLocaleString('en-US') : ''}"
            placeholder="ເຊັ່ນ: 1,000,000" required />
          <small class="hint">ລະບົບຈະຫານ ÷ ${daysInMonth} ວັນ ແລ້ວຄຳນວນໃໝ່ທຸກວັນ</small>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-ghost" id="b-cancel">ຍົກເລີກ</button>
          <button type="submit" class="btn btn-primary">
            <i class="fa-solid fa-floppy-disk"></i> ບັນທຶກ</button>
        </div>
      </form>
    `);
    const inp = document.getElementById('b-amount');
    inp.focus();
    inp.addEventListener('input', e => {
      let v = e.target.value.replace(/[^0-9]/g, '');
      e.target.value = v.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    });
    document.getElementById('b-cancel').onclick = Modal.close;
    document.getElementById('budget-form').onsubmit = async e => {
      e.preventDefault();
      const amount = Number(inp.value.replace(/[^0-9]/g, ''));
      if (!amount || amount <= 0) { toast('ກະລຸນາປ້ອນງົບໃຫ້ຖືກຕ້ອງ', 'error'); return; }
      try {
        await API.put('/budget/monthly', { year_month: this.ym, amount });
        toast('ຕັ້ງງົບສຳເລັດ');
        Modal.close();
        this.loadData();
      } catch (err) { toast(err.message, 'error'); }
    };
  }
};