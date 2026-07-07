// ໜ້າຫຼັກ (Dashboard)
window.Pages = window.Pages || {};

window.Pages.dashboard = {
  charts: {},

  async render(container) {
    container.innerHTML = `
      <div class="stat-grid" id="dash-stats">${loaderHtml()}</div>
      <div class="grid-2">
        <div class="card">
          <div class="page-header"><h3>ແນວໂນ້ມ 12 ເດືອນ</h3></div>
          <div class="chart-wrap"><canvas id="chart-monthly"></canvas></div>
        </div>
        <div class="card">
          <div class="page-header"><h3>ລາຍຈ່າຍຕາມໝວດໝູ່</h3></div>
          <div class="chart-wrap"><canvas id="chart-category"></canvas></div>
        </div>
      </div>
      <div class="card" style="margin-top:16px;">
        <div class="page-header"><h3>ລາຍການຫຼ້າສຸດ</h3></div>
        <div id="dash-recent">${loaderHtml()}</div>
      </div>
    `;

    this.loadStats();
    this.loadMonthly();
    this.loadCategory();
    this.loadRecent();
  },

  async loadStats() {
    try {
      const s = await API.get('/dashboard/summary');
      document.getElementById('dash-stats').innerHTML = `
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
      document.getElementById('dash-stats').innerHTML = emptyHtml(e.message, 'fa-circle-exclamation');
    }
  },

  async loadMonthly() {
    try {
      const data = await API.get('/dashboard/monthly');
      const labels = data.map((d) => d.month);
      const income = data.map((d) => Number(d.income));
      const expense = data.map((d) => Number(d.expense));

      if (this.charts.monthly) this.charts.monthly.destroy();
      const ctx = document.getElementById('chart-monthly');
      if (!ctx) return;
      this.charts.monthly = new Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            { label: 'ລາຍຮັບ', data: income, backgroundColor: '#16a34a', borderRadius: 6 },
            { label: 'ລາຍຈ່າຍ', data: expense, backgroundColor: '#ef4444', borderRadius: 6 }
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
    try {
      const data = await API.get('/dashboard/by-category?type=expense');
      if (this.charts.category) this.charts.category.destroy();
      const ctx = document.getElementById('chart-category');
      if (!ctx) return;
      if (data.length === 0) {
        ctx.parentElement.innerHTML = emptyHtml('ຍັງບໍ່ມີຂໍ້ມູນລາຍຈ່າຍ', 'fa-chart-pie');
        return;
      }
      this.charts.category = new Chart(ctx, {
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
    } catch (e) { /* ບໍ່ສະແດງ error */ }
  },

  async loadRecent() {
    try {
      const data = await API.get('/dashboard/recent');
      const box = document.getElementById('dash-recent');
      if (!data || data.length === 0) {
        box.innerHTML = emptyHtml('ຍັງບໍ່ມີລາຍການ', 'fa-receipt');
        return;
      }
      box.innerHTML = `
        <div class="table-wrap"><table>
          <thead><tr><th>ວັນທີ</th><th>ໝວດໝູ່</th><th>ລາຍລະອຽດ</th><th>ປະເພດ</th><th style="text-align:right;">ຈຳນວນ</th></tr></thead>
          <tbody>
            ${data.map((t) => `
              <tr>
                <td>${formatDate(t.transaction_date)}</td>
                <td>${t.category_name ? `<span class="cat-chip" style="background:${t.category_color}1a;color:${t.category_color};"><i class="fa-solid ${esc(t.category_icon)}"></i>${esc(t.category_name)}</span>` : '—'}</td>
                <td>${esc(t.description) || '—'}</td>
                <td><span class="badge badge-${t.type}">${t.type === 'income' ? 'ລາຍຮັບ' : 'ລາຍຈ່າຍ'}</span></td>
                <td style="text-align:right;" class="amount-${t.type}">${t.type === 'income' ? '+' : '-'}${formatMoney(t.amount)}</td>
              </tr>`).join('')}
          </tbody>
        </table></div>
      `;
    } catch (e) {
      document.getElementById('dash-recent').innerHTML = emptyHtml(e.message, 'fa-circle-exclamation');
    }
  }
};
