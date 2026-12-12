    /* ==========================================================================
       MODUL 4: BERANDA / DASHBOARD
       ========================================================================== */
    const DashboardModule = {
      chartInstance: null,

      render() {
        const totalBal = StorageService.getTotalBalance();
        document.getElementById('dashTotalBalance').textContent = Utils.formatCurrency(totalBal);

        const ym = Utils.currentMonthISO();
        const monthTxs = StorageService.state.transactions.filter(t => t.date && t.date.startsWith(ym));

        const monthIncome = monthTxs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
        const monthExpense = monthTxs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);

        document.getElementById('dashMonthIncome').textContent = '+ ' + Utils.formatCurrency(monthIncome);
        document.getElementById('dashMonthExpense').textContent = '- ' + Utils.formatCurrency(monthExpense);

        const [year, month] = ym.split('-').map(Number);
        const monthName = new Date(year, month - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
        document.getElementById('dashCurrentMonthLabel').textContent = monthName;

        this.renderAlerts(ym);
        this.renderSpendingOverview(monthTxs, monthExpense);
        this.renderWalletsSummary();
        this.renderRecentTransactions();
      },

      renderAlerts(ym) {
        const container = document.getElementById('dashboardAlertsContainer');
        const dotEl = document.getElementById('mobileAlertDot');
        const alerts = [];

        // Cek anggaran yang >= 80%
        StorageService.state.budgets
          .filter(b => b.month === ym)
          .forEach(b => {
            const spent = StorageService.state.transactions
              .filter(t => t.type === 'expense' && t.categoryId === b.categoryId && t.date.startsWith(ym))
              .reduce((s, t) => s + Number(t.amount), 0);
            const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
            const cat = StorageService.getCategoryById(b.categoryId);
            if (pct > 100) {
              alerts.push(`<div class="alert alert-danger py-2 px-3 rounded-3 small mb-2 d-flex align-items-center justify-content-between">
                <span><i class="bi bi-exclamation-octagon-fill me-1"></i> Anggaran <strong>${Utils.escapeHTML(cat.name)}</strong> melewati batas (${pct}%)!</span>
                <button type="button" class="btn btn-sm btn-link text-danger fw-bold p-0" onclick="AppRouter.navigate('anggaran')">Cek</button>
              </div>`);
            } else if (pct >= 80) {
              alerts.push(`<div class="alert alert-warning py-2 px-3 rounded-3 small mb-2 d-flex align-items-center justify-content-between">
                <span><i class="bi bi-exclamation-triangle-fill me-1"></i> Anggaran <strong>${Utils.escapeHTML(cat.name)}</strong> sudah terpakai ${pct}%.</span>
                <button type="button" class="btn btn-sm btn-link text-dark fw-bold p-0" onclick="AppRouter.navigate('anggaran')">Cek</button>
              </div>`);
            }
          });

        // Cek utang/piutang jatuh tempo hari ini atau lewat
        const today = Utils.todayISO();
        const dueCount = StorageService.state.debts.filter(d => !d.isPaid && d.dueDate <= today).length;
        if (dueCount > 0) {
          alerts.push(`<div class="alert alert-info py-2 px-3 rounded-3 small mb-2 d-flex align-items-center justify-content-between">
            <span><i class="bi bi-calendar-event me-1"></i> Ada <strong>${dueCount}</strong> catatan utang/piutang yang jatuh tempo.</span>
            <button type="button" class="btn btn-sm btn-link fw-bold p-0" onclick="AppRouter.navigate('utang')">Lihat</button>
          </div>`);
        }

        container.innerHTML = alerts.join('');
        if (dotEl) dotEl.classList.toggle('d-none', alerts.length === 0);
      },

      renderSpendingOverview(monthTxs, totalExpense) {
        const legendContainer = document.getElementById('dashSpendingLegend');
        const canvas = document.getElementById('dashSpendingChart');

        const map = {};
        monthTxs.filter(t => t.type === 'expense').forEach(t => {
          map[t.categoryId] = (map[t.categoryId] || 0) + Number(t.amount);
        });

        const entries = Object.entries(map)
          .map(([catId, amount]) => ({
            cat: StorageService.getCategoryById(catId),
            amount,
            pct: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0
          }))
          .sort((a, b) => b.amount - a.amount);

        if (entries.length === 0) {
          legendContainer.innerHTML = '<div class="text-muted small">Belum ada pengeluaran pada bulan ini.</div>';
        } else {
          legendContainer.innerHTML = entries.slice(0, 4).map(item => `
            <div class="d-flex align-items-center justify-content-between small">
              <div class="d-flex align-items-center gap-2 text-truncate">
                <span style="width: 10px; height: 10px; border-radius: 50%; background: ${item.cat.color}; display: inline-block; flex-shrink: 0;"></span>
                <span class="text-truncate fw-medium">${Utils.escapeHTML(item.cat.name)}</span>
              </div>
              <span class="fw-bold tabular-nums ms-2">${item.pct}%</span>
            </div>
          `).join('');
        }

        if (typeof Chart !== 'undefined' && canvas) {
          if (this.chartInstance) this.chartInstance.destroy();
          const hasData = entries.length > 0;
          this.chartInstance = new Chart(canvas, {
            type: 'doughnut',
            data: {
              labels: hasData ? entries.map(e => e.cat.name) : ['Belum ada data'],
              datasets: [{
                data: hasData ? entries.map(e => e.amount) : [1],
                backgroundColor: hasData ? entries.map(e => e.cat.color) : ['#E5E7EB'],
                borderWidth: 0,
                hoverOffset: 4
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              cutout: '68%',
              plugins: {
                legend: { display: false },
                tooltip: {
                  enabled: hasData,
                  callbacks: {
                    label: (ctx) => ` ${ctx.label}: ${Utils.formatCurrency(ctx.raw)}`
                  }
                }
              }
            }
          });
        }
      },

      renderWalletsSummary() {
        const row = document.getElementById('dashWalletsRow');
        row.innerHTML = StorageService.state.wallets.slice(0, 4).map(w => {
          const bal = StorageService.getWalletBalance(w.id);
          return `
            <div class="col-6 col-md-4">
              <div class="p-3 rounded-4 border bg-light bg-opacity-50 h-100">
                <div class="d-flex align-items-center gap-2 mb-1">
                  <span style="width: 10px; height: 10px; border-radius: 50%; background: ${w.color};"></span>
                  <small class="text-muted fw-semibold text-truncate">${Utils.escapeHTML(w.name)}</small>
                </div>
                <div class="fw-bold tabular-nums text-dark text-truncate">${Utils.formatCurrency(bal)}</div>
              </div>
            </div>
          `;
        }).join('');
      },

      renderRecentTransactions() {
        const container = document.getElementById('dashRecentTransactions');
        const sorted = [...StorageService.state.transactions]
          .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
          .slice(0, 6);

        if (sorted.length === 0) {
          container.innerHTML = `<div class="text-center py-4 text-muted small">Belum ada transaksi tercatat. Klik <strong>Tambah Transaksi</strong> untuk memulai.</div>`;
          return;
        }

        container.innerHTML = sorted.map(tx => TransactionsModule.buildTransactionRowHTML(tx, false)).join('');
      }
    };
