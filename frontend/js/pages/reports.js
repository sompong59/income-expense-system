// ໜ້າລາຍງານ (Reports)
window.Pages = window.Pages || {};

window.Pages.reports = {
  charts: {},
  perm: null,

  async render(container, perm) {
    this.perm = perm;
    const first = new Date();
    first.setDate(1);
    const firstDay = first.toISOString().slice(0, 10);

    container.innerHTML = `
      <div class="page-header">
        <div><h3>ລາຍງານ</h3><div class="subtitle">ສະຫຼຸບ ແລະ ວິເຄາະຂໍ້ມູນການເງິນ</div></div>
      </div>

      <div class="card">
        <div class="filter-bar">
          <div class="field">
            <label>ຈາກວັນທີ</label>
            <input type="date" id="r-start" value="${firstDay}" />
          </div>
          <div class="field">
            <label>ຫາວັນທີ</label>
            <input type="date" id="r-end" value="${today()}" />
          </div>
          <button class="btn btn-primary" id="r-apply"><i class="fa-solid fa-chart-line"></i> ສະແດງລາຍງານ</button>
          <div class="quick-range">
            <button class="btn btn-ghost btn-sm" data-range="month">ເດືອນນີ້</button>
            <button class="btn btn-ghost btn-sm" data-range="last-month">ເດືອນແລ້ວ</button>
            <button class="btn btn-ghost btn-sm" data-range="year">ປີນີ້</button>
            <button class="btn btn-ghost btn-sm" data-range="all">ທັງໝົດ</button>
          </div>
        </div>
      </div>

      <div class="stat-grid" id="r-stats" style="margin-top:16px;">${loaderHtml()}</div>

      <div class="grid-2" style="margin-top:16px;">
        <div class="card">
          <div class="page-header"><h3>ສະຫຼຸບຕາມເດືອນ</h3></div>
          <div class="chart-wrap"><canvas id="r-chart-month"></canvas></div>
        </div>
        <div class="card">
          <div class="page-header">
            <h3>ແຍກຕາມໝວດໝູ່</h3>
            <select id="r-cat-type" class="inline-select">
              <option value="expense">ລາຍຈ່າຍ</option>
              <option value="income">ລາຍຮັບ</option>
            </select>
          </div>
          <div class="chart-wrap"><canvas id="r-chart-cat"></canvas></div>
        </div>
      </div>

      <div class="card" style="margin-top:16px;">
        <div class="page-header"><h3>ຕາຕະລາງລາຍລະອຽດຕາມໝວດໝູ່</h3></div>
        <div id="r-cat-table">${loaderHtml()}</div>
      </div>
    `;

    document.getElementById('r-apply').onclick = () => this.loadAll();
    document.getElementById('r-cat-type').onchange = () => this.loadCategory();
    container.querySelectorAll('[data-range]').forEach((b) => {
      b.onclick = () => { this.setRange(b.dataset.range); this.loadAll(); };
    });

    this.loadAll();
  },

  setRange(range) {
    const start = document.getElementById('r-start');
    const end = document.getElementById('r-end');
    const now = new Date();
    if (range === 'month') {
      start.value = new Date(now.getFullYear(), now.getMonth(), 1).toLocaleDateString('en-CA');
      end.value = today();
    } else if (range === 'last-month') {
      start.value = new Date(now.getFullYear(), now.getMonth() - 1, 1).toLocaleDateString('en-CA');
      end.value = new Date(now.getFullYear(), now.getMonth(), 0).toLocaleDateString('en-CA');
    } else if (range === 'year') {
      start.value = new Date(now.getFullYear(), 0, 1).toLocaleDateString('en-CA');
      end.value = today();
    } else if (range === 'all') {
      start.value = '';
      end.value = '';
    }
  },

  query() {
    const p = new URLSearchParams();
    const s = document.getElementById('r-start').value;
    const e = document.getElementById('r-end').value;
    if (s) p.set('start_date', s);
    if (e) p.set('end_date', e);
    return p;
  },

  loadAll() {
    this.loadSummary();
    this.loadMonth();
    this.loadCategory();
  },

  async loadSummary() {
    const box = document.getElementById('r-stats');
    try {
      const q = this.query().toString();
      const s = await API.get('/reports/summary' + (q ? '?' + q : ''));
      box.innerHTML = `
        <div class="stat-card accent">
          <div class="stat-icon"><i class="fa-solid fa-wallet"></i></div>
          <div><div class="stat-label">ຍອດເຫຼືອ</div><div class="stat-value">${formatMoney(s.balance)}</div></div>
        </div>
        <div class="stat-card income">
          <div class="stat-icon"><i class="fa-solid fa-arrow-trend-up"></i></div>
          <div><div class="stat-label">ລາຍຮັບລວມ</div><div class="stat-value">${formatMoney(s.total_income)}</div></div>
        </div>
        <div class="stat-card expense">
          <div class="stat-icon"><i class="fa-solid fa-arrow-trend-down"></i></div>
          <div><div class="stat-label">ລາຍຈ່າຍລວມ</div><div class="stat-value">${formatMoney(s.total_expense)}</div></div>
        </div>
        <div class="stat-card count">
          <div class="stat-icon"><i class="fa-solid fa-list"></i></div>
          <div><div class="stat-label">ຈຳນວນລາຍການ</div><div class="stat-value">${s.total_count}</div></div>
        </div>
      `;
    } catch (e) {
      box.innerHTML = emptyHtml(e.message, 'fa-circle-exclamation');
    }
  },

  async loadMonth() {
    try {
      const q = this.query().toString();
      const data = await API.get('/reports/by-month' + (q ? '?' + q : ''));
      if (this.charts.month) this.charts.month.destroy();
      const ctx = document.getElementById('r-chart-month');
      if (!ctx) return;
      if (!data || data.length === 0) {
        ctx.parentElement.innerHTML = emptyHtml('ບໍ່ມີຂໍ້ມູນໃນຊ່ວງນີ້', 'fa-chart-column');
        return;
      }
      this.charts.month = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: data.map((d) => d.month),
          datasets: [
            { label: 'ລາຍຮັບ', data: data.map((d) => Number(d.income)), backgroundColor: '#16a34a', borderRadius: 6 },
            { label: 'ລາຍຈ່າຍ', data: data.map((d) => Number(d.expense)), backgroundColor: '#ef4444', borderRadius: 6 }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { labels: { font: { family: 'Noto Sans Lao Looped' } } } },
          scales: {
            y: { ticks: { font: { family: 'Noto Sans Lao Looped' }, callback: (v) => v.toLocaleString() } },
            x: { ticks: { font: { family: 'Noto Sans Lao Looped' } } }
          }
        }
      });
    } catch (e) { /* ບໍ່ສະແດງ error ໃນກຣາຟ */ }
  },

  async loadCategory() {
    const type = document.getElementById('r-cat-type').value;
    const q = this.query();
    q.set('type', type);
    let data = [];
    try {
      data = await API.get('/reports/by-category?' + q.toString());
    } catch (e) { data = []; }

    // ກຣາຟວົງມົນ
    if (this.charts.cat) this.charts.cat.destroy();
    const ctx = document.getElementById('r-chart-cat');
    if (ctx) {
      if (!data || data.length === 0) {
        ctx.parentElement.innerHTML = emptyHtml('ບໍ່ມີຂໍ້ມູນ', 'fa-chart-pie');
      } else {
        this.charts.cat = new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: data.map((d) => d.name_lao || 'ບໍ່ມີໝວດ'),
            datasets: [{ data: data.map((d) => Number(d.total)), backgroundColor: data.map((d) => d.color || '#64748b'), borderWidth: 2, borderColor: '#fff' }]
          },
          options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { position: 'right', labels: { font: { family: 'Noto Sans Lao Looped' }, boxWidth: 14 } } }
          }
        });
      }
    }

    // ຕາຕະລາງ
    const tbox = document.getElementById('r-cat-table');
    if (!tbox) return;
    if (!data || data.length === 0) {
      tbox.innerHTML = emptyHtml('ບໍ່ມີຂໍ້ມູນໃນຊ່ວງນີ້', 'fa-table');
      return;
    }
    const total = data.reduce((s, d) => s + Number(d.total), 0);
    tbox.innerHTML = `
      <div class="table-wrap"><table>
        <thead><tr><th>ໝວດໝູ່</th><th style="text-align:right;">ຈຳນວນລາຍການ</th><th style="text-align:right;">ຍອດລວມ</th><th style="text-align:right;">ສັດສ່ວນ</th></tr></thead>
        <tbody>
          ${data.map((d) => {
            const pct = total > 0 ? ((Number(d.total) / total) * 100).toFixed(1) : '0.0';
            return `<tr>
              <td><span class="cat-chip" style="background:${(d.color || '#64748b')}1a;color:${d.color || '#64748b'};"><i class="fa-solid ${esc(d.icon || 'fa-tag')}"></i>${esc(d.name_lao || 'ບໍ່ມີໝວດ')}</span></td>
              <td style="text-align:right;">${d.count}</td>
              <td style="text-align:right;" class="amount-${type}">${formatMoney(d.total)}</td>
              <td style="text-align:right;">${pct}%</td>
            </tr>`;
          }).join('')}
        </tbody>

<tfoot><tr>
  <td></td>
  <td style="font-weight:700; white-space: nowrap;">ລວມທັງໝົດ</td>
  <td style="text-align:right; font-weight:700; white-space: nowrap;">${formatMoney(total)}</td>
  <td style="text-align:right; font-weight:700; white-space: nowrap; padding-right: 15px;">100%</td>
</tr></tfoot>

      </table></div>

    `;
  }
};
