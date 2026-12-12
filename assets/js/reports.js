    /* ==========================================================================
       MODUL 12: LAPORAN & EKSPOR (CHART.JS, EXCEL .XLSX, PDF .PDF)
       ========================================================================== */
    const ReportsModule = {
      trendChart: null,
      catChart: null,

      initDates() {
        const startEl = document.getElementById('reportStartDate');
        const endEl = document.getElementById('reportEndDate');
        if (!startEl.value || !endEl.value) {
          this.handlePresetChange();
        }
      },

      handlePresetChange() {
        const preset = document.getElementById('reportPeriodPreset').value;
        const now = new Date();
        let start, end;

        const toISO = (d) => {
          const offset = d.getTimezoneOffset();
          return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
        };

        if (preset === 'thisMonth') {
          start = new Date(now.getFullYear(), now.getMonth(), 1);
          end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        } else if (preset === 'lastMonth') {
          start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          end = new Date(now.getFullYear(), now.getMonth(), 0);
        } else if (preset === 'last3Months') {
          start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
          end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        } else if (preset === 'thisYear') {
          start = new Date(now.getFullYear(), 0, 1);
          end = new Date(now.getFullYear(), 11, 31);
        } else {
          return;
        }

        document.getElementById('reportStartDate').value = toISO(start);
        document.getElementById('reportEndDate').value = toISO(end);
        this.render();
      },

      getFilteredData() {
        this.initDates();
        const startDate = document.getElementById('reportStartDate').value;
        const endDate = document.getElementById('reportEndDate').value;

        const txs = StorageService.state.transactions
          .filter(t => (!startDate || t.date >= startDate) && (!endDate || t.date <= endDate))
          .sort((a, b) => b.date.localeCompare(a.date));

        const totalIncome = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
        const totalExpense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
        return { startDate, endDate, txs, totalIncome, totalExpense, net: totalIncome - totalExpense };
      },

      render() {
        const { txs, totalIncome, totalExpense, net } = this.getFilteredData();

        document.getElementById('reportTotalIncome').textContent = '+ ' + Utils.formatCurrency(totalIncome);
        document.getElementById('reportTotalExpense').textContent = '- ' + Utils.formatCurrency(totalExpense);
        const netEl = document.getElementById('reportNetBalance');
        netEl.textContent = (net >= 0 ? '+ ' : '- ') + Utils.formatCurrency(Math.abs(net));
        netEl.className = `tabular-nums mb-0 ${net >= 0 ? 'text-income' : 'text-expense'}`;

        this.renderCharts(txs, totalExpense);
        this.renderTable(txs);
      },

      renderCharts(txs, totalExpense) {
        // 1. Tren Pemasukan vs Pengeluaran per tanggal
        const dateMap = {};
        [...txs].reverse().forEach(t => {
          if (!dateMap[t.date]) dateMap[t.date] = { income: 0, expense: 0 };
          if (t.type === 'income') dateMap[t.date].income += Number(t.amount);
          else dateMap[t.date].expense += Number(t.amount);
        });

        const labels = Object.keys(dateMap).map(d => Utils.formatDate(d));
        const incSeries = Object.values(dateMap).map(v => v.income);
        const expSeries = Object.values(dateMap).map(v => v.expense);

        const trendCanvas = document.getElementById('reportTrendChart');
        if (typeof Chart !== 'undefined' && trendCanvas) {
          if (this.trendChart) this.trendChart.destroy();
          this.trendChart = new Chart(trendCanvas, {
            type: 'bar',
            data: {
              labels: labels.length ? labels : ['Tidak ada data'],
              datasets: [
                { label: 'Pemasukan', data: incSeries.length ? incSeries : [0], backgroundColor: '#16A34A', borderRadius: 6 },
                { label: 'Pengeluaran', data: expSeries.length ? expSeries : [0], backgroundColor: '#DC2626', borderRadius: 6 }
              ]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'top' } },
              scales: { y: { beginAtZero: true } }
            }
          });
        }

        // 2. Pengeluaran per Kategori
        const catMap = {};
        txs.filter(t => t.type === 'expense').forEach(t => {
          catMap[t.categoryId] = (catMap[t.categoryId] || 0) + Number(t.amount);
        });

        const catEntries = Object.entries(catMap)
          .map(([catId, amount]) => ({
            cat: StorageService.getCategoryById(catId),
            amount,
            pct: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0
          }))
          .sort((a, b) => b.amount - a.amount);

        const breakdownEl = document.getElementById('reportCategoryBreakdown');
        breakdownEl.innerHTML = catEntries.length
          ? catEntries.map(e => `
              <div class="d-flex justify-content-between align-items-center small mb-2">
                <div class="d-flex align-items-center gap-2">
                  <span style="width: 10px; height: 10px; border-radius: 50%; background: ${e.cat.color};"></span>
                  <span>${Utils.escapeHTML(e.cat.name)} (${e.pct}%)</span>
                </div>
                <strong class="tabular-nums">${Utils.formatCurrency(e.amount)}</strong>
              </div>
            `).join('')
          : '<div class="text-muted small text-center">Belum ada pengeluaran pada periode ini.</div>';

        const catCanvas = document.getElementById('reportCategoryChart');
        if (typeof Chart !== 'undefined' && catCanvas) {
          if (this.catChart) this.catChart.destroy();
          const hasData = catEntries.length > 0;
          this.catChart = new Chart(catCanvas, {
            type: 'doughnut',
            data: {
              labels: hasData ? catEntries.map(e => e.cat.name) : ['Kosong'],
              datasets: [{
                data: hasData ? catEntries.map(e => e.amount) : [1],
                backgroundColor: hasData ? catEntries.map(e => e.cat.color) : ['#E5E7EB'],
                borderWidth: 0
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              cutout: '64%',
              plugins: { legend: { display: false } }
            }
          });
        }
      },

      renderTable(txs) {
        const tbody = document.getElementById('reportTransactionsTableBody');
        if (txs.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">Tidak ada transaksi pada periode ini.</td></tr>';
          return;
        }

        tbody.innerHTML = txs.map(tx => {
          const cat = StorageService.getCategoryById(tx.categoryId);
          const wallet = StorageService.getWalletById(tx.walletId);
          const isInc = tx.type === 'income';
          return `
            <tr>
              <td class="small">${Utils.formatDate(tx.date)}</td>
              <td><span class="fw-semibold">${Utils.escapeHTML(cat.name)}</span></td>
              <td><span class="badge bg-light text-dark border">${Utils.escapeHTML(wallet.name)}</span></td>
              <td class="small text-muted">${Utils.escapeHTML(tx.note || '-')}</td>
              <td class="text-end fw-bold tabular-nums ${isInc ? 'text-income' : 'text-expense'}">
                ${isInc ? '+' : '-'} ${Utils.formatCurrency(tx.amount)}
              </td>
            </tr>
          `;
        }).join('');
      },

      exportExcel() {
        const { startDate, endDate, txs, totalIncome, totalExpense, net } = this.getFilteredData();
        if (typeof XLSX === 'undefined') {
          Utils.showToast('Pustaka Excel sedang memuat atau tidak tersedia offline.', 'warning');
          return;
        }

        const wb = XLSX.utils.book_new();

        // Sheet 1: Ringkasan
        const summaryRows = [
          ['LAPORAN KEUANGAN DOMPETKU'],
          ['Periode', `${startDate} s/d ${endDate}`],
          ['Tanggal Ekspor', Utils.todayISO()],
          [],
          ['Total Pemasukan', totalIncome],
          ['Total Pengeluaran', totalExpense],
          ['Selisih Bersih', net],
          ['Total Saldo Semua Dompet Saat Ini', StorageService.getTotalBalance()]
        ];
        const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
        XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');

        // Sheet 2: Rincian Transaksi
        const txRows = txs.map(t => ({
          Tanggal: t.date,
          Jenis: t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
          Kategori: StorageService.getCategoryById(t.categoryId).name,
          Dompet: StorageService.getWalletById(t.walletId).name,
          Nominal: Number(t.amount),
          Catatan: t.note || ''
        }));
        const wsTx = XLSX.utils.json_to_sheet(txRows.length ? txRows : [{ Info: 'Tidak ada transaksi' }]);
        XLSX.utils.book_append_sheet(wb, wsTx, 'Transaksi');

        XLSX.writeFile(wb, `Laporan-DompetKu-${startDate}-sd-${endDate}.xlsx`);
        Utils.showToast('File Excel (.xlsx) berhasil diunduh!', 'success');
      },

      exportPDF() {
        const { startDate, endDate, txs, totalIncome, totalExpense, net } = this.getFilteredData();
        if (!window.jspdf || !window.jspdf.jsPDF) {
          Utils.showToast('Pustaka PDF sedang memuat atau tidak tersedia offline.', 'warning');
          return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        doc.setFillColor(75, 50, 195);
        doc.rect(0, 0, 210, 32, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(16);
        doc.text('DompetKu — Laporan Keuangan Pribadi', 14, 15);
        doc.setFontSize(10);
        doc.text(`Periode: ${startDate} s/d ${endDate}`, 14, 24);

        doc.setTextColor(30, 27, 75);
        doc.setFontSize(11);
        doc.text(`Total Pemasukan : ${Utils.formatCurrency(totalIncome)}`, 14, 42);
        doc.text(`Total Pengeluaran : ${Utils.formatCurrency(totalExpense)}`, 14, 49);
        doc.text(`Selisih Bersih : ${Utils.formatCurrency(net)}`, 14, 56);

        const body = txs.map(t => [
          t.date,
          t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
          StorageService.getCategoryById(t.categoryId).name,
          StorageService.getWalletById(t.walletId).name,
          t.note || '-',
          `${t.type === 'income' ? '+' : '-'} ${Utils.formatCurrency(t.amount)}`
        ]);

        if (typeof doc.autoTable === 'function') {
          doc.autoTable({
            startY: 64,
            head: [['Tanggal', 'Jenis', 'Kategori', 'Dompet', 'Catatan', 'Nominal']],
            body: body.length ? body : [['-', '-', 'Tidak ada transaksi', '-', '-', '-']],
            headStyles: { fillColor: [75, 50, 195] },
            styles: { fontSize: 8.5 }
          });
        }

        doc.save(`Laporan-DompetKu-${startDate}-sd-${endDate}.pdf`);
        Utils.showToast('File PDF (.pdf) berhasil diunduh!', 'success');
      }
    };
