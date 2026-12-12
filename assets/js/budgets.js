    /* ==========================================================================
       MODUL 9: ANGGARAN BULANAN
       ========================================================================== */
    const BudgetsModule = {
      render() {
        const monthInput = document.getElementById('budgetMonthSelector');
        if (!monthInput.value) monthInput.value = Utils.currentMonthISO();
        const selectedMonth = monthInput.value;

        const budgets = StorageService.state.budgets.filter(b => b.month === selectedMonth);
        let totalLimit = 0;
        let totalSpent = 0;

        const container = document.getElementById('budgetsListContainer');

        if (budgets.length === 0) {
          document.getElementById('budgetTotalLimit').textContent = 'Rp 0';
          document.getElementById('budgetTotalSpent').textContent = 'Rp 0';
          document.getElementById('budgetTotalRemaining').textContent = 'Rp 0';
          container.innerHTML = `<div class="col-12"><div class="dk-card text-center py-5 text-muted">
            Belum ada batas anggaran untuk bulan <strong>${selectedMonth}</strong>. Klik <strong>Atur Anggaran</strong> untuk menambahkan.
          </div></div>`;
          return;
        }

        container.innerHTML = budgets.map(b => {
          const cat = StorageService.getCategoryById(b.categoryId);
          const spent = StorageService.state.transactions
            .filter(t => t.type === 'expense' && t.categoryId === b.categoryId && t.date && t.date.startsWith(selectedMonth))
            .reduce((s, t) => s + Number(t.amount), 0);

          const limit = Number(b.limit) || 0;
          totalLimit += limit;
          totalSpent += spent;

          const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
          const barPct = Math.min(pct, 100);
          const remaining = limit - spent;

          let barColor = 'bg-success';
          let statusBadge = `<span class="badge bg-income-soft">Aman (${pct}%)</span>`;
          if (pct > 100) {
            barColor = 'bg-danger';
            statusBadge = `<span class="badge bg-expense-soft"><i class="bi bi-exclamation-circle me-1"></i>Melewati Batas (${pct}%)</span>`;
          } else if (pct >= 80) {
            barColor = 'bg-warning';
            statusBadge = `<span class="badge" style="background: var(--dk-warning-soft); color: var(--dk-warning);"><i class="bi bi-exclamation-triangle me-1"></i>Hampir Batas (${pct}%)</span>`;
          }

          return `
            <div class="col-12 col-md-6">
              <div class="dk-card h-100">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <div class="d-flex align-items-center gap-3">
                    <div class="dk-icon-box" style="background: ${cat.color}1A; color: ${cat.color};">
                      <i class="bi ${cat.icon}"></i>
                    </div>
                    <div>
                      <h6 class="mb-0">${Utils.escapeHTML(cat.name)}</h6>
                      ${statusBadge}
                    </div>
                  </div>
                  <div class="btn-group btn-group-sm">
                    <button type="button" class="btn btn-light border" onclick="BudgetsModule.openModal('${b.id}')"><i class="bi bi-pencil"></i></button>
                    <button type="button" class="btn btn-light border text-danger" onclick="BudgetsModule.deleteBudget('${b.id}')"><i class="bi bi-trash"></i></button>
                  </div>
                </div>

                <div class="d-flex justify-content-between small mt-3 mb-1">
                  <span class="text-muted">Terpakai: <strong class="text-dark tabular-nums">${Utils.formatCurrency(spent)}</strong></span>
                  <span class="text-muted">Batas: <strong class="text-dark tabular-nums">${Utils.formatCurrency(limit)}</strong></span>
                </div>
                <div class="progress rounded-pill" style="height: 10px;">
                  <div class="progress-bar ${barColor}" role="progressbar" style="width: ${barPct}%;"></div>
                </div>
                <div class="small mt-2 ${remaining < 0 ? 'text-expense fw-semibold' : 'text-muted'}">
                  ${remaining >= 0 ? `Sisa anggaran: ${Utils.formatCurrency(remaining)}` : `Kelebihan pengeluaran: ${Utils.formatCurrency(Math.abs(remaining))}`}
                </div>
              </div>
            </div>
          `;
        }).join('');

        document.getElementById('budgetTotalLimit').textContent = Utils.formatCurrency(totalLimit);
        document.getElementById('budgetTotalSpent').textContent = Utils.formatCurrency(totalSpent);
        const remTotal = totalLimit - totalSpent;
        const remEl = document.getElementById('budgetTotalRemaining');
        remEl.textContent = Utils.formatCurrency(remTotal);
        remEl.className = `mb-0 mt-1 tabular-nums ${remTotal >= 0 ? 'text-income' : 'text-expense'}`;
      },

      openModal(editId = null) {
        const form = document.getElementById('budgetForm');
        form.reset();
        document.getElementById('budgetId').value = '';

        const catSel = document.getElementById('budgetCategory');
        const expenseCats = StorageService.state.categories.filter(c => c.type === 'expense');
        catSel.innerHTML = expenseCats.map(c => `<option value="${c.id}">${Utils.escapeHTML(c.name)}</option>`).join('');

        if (editId) {
          const b = StorageService.state.budgets.find(item => item.id === editId);
          if (!b) return;
          document.getElementById('budgetModalTitle').textContent = 'Edit Batas Anggaran';
          document.getElementById('budgetId').value = b.id;
          document.getElementById('budgetMonth').value = b.month;
          document.getElementById('budgetCategory').value = b.categoryId;
          document.getElementById('budgetLimit').value = b.limit;
        } else {
          document.getElementById('budgetModalTitle').textContent = 'Atur Batas Anggaran';
          document.getElementById('budgetMonth').value = document.getElementById('budgetMonthSelector').value || Utils.currentMonthISO();
        }

        bootstrap.Modal.getOrCreateInstance(document.getElementById('budgetModal')).show();
      },

      handleSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('budgetId').value;
        const month = document.getElementById('budgetMonth').value;
        const categoryId = document.getElementById('budgetCategory').value;
        const limit = Number(document.getElementById('budgetLimit').value);

        if (!limit || limit <= 0) {
          Utils.showToast('Batas anggaran harus lebih dari 0.', 'danger');
          return;
        }

        if (id) {
          const idx = StorageService.state.budgets.findIndex(b => b.id === id);
          if (idx !== -1) StorageService.state.budgets[idx] = { id, month, categoryId, limit };
        } else {
          // Cek apakah kategori di bulan tersebut sudah punya anggaran
          const existingIdx = StorageService.state.budgets.findIndex(b => b.month === month && b.categoryId === categoryId);
          if (existingIdx !== -1) {
            StorageService.state.budgets[existingIdx].limit = limit;
          } else {
            StorageService.state.budgets.push({ id: Utils.generateId('b'), month, categoryId, limit });
          }
        }

        StorageService.save();
        bootstrap.Modal.getInstance(document.getElementById('budgetModal')).hide();
        Utils.showToast('Anggaran bulanan berhasil disimpan.', 'success');
        AppRouter.refreshAll();
      },

      deleteBudget(id) {
        Utils.showConfirm('Hapus Anggaran?', 'Batas anggaran kategori ini akan dihapus.', () => {
          StorageService.state.budgets = StorageService.state.budgets.filter(b => b.id !== id);
          StorageService.save();
          Utils.showToast('Anggaran dihapus.', 'success');
          AppRouter.refreshAll();
        });
      }
    };
