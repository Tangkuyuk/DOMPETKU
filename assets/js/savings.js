    /* ==========================================================================
       MODUL 10: TARGET TABUNGAN
       ========================================================================== */
    const SavingsModule = {
      render() {
        const container = document.getElementById('savingsListContainer');
        if (StorageService.state.savings.length === 0) {
          container.innerHTML = `<div class="col-12"><div class="dk-card text-center py-5 text-muted">
            Belum ada target tabungan. Klik <strong>Target Baru</strong> untuk membuat tujuan menabung.
          </div></div>`;
          return;
        }

        container.innerHTML = StorageService.state.savings.map(s => {
          const target = Number(s.targetAmount) || 0;
          const current = Number(s.currentAmount) || 0;
          const pct = target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0;
          const remaining = Math.max(target - current, 0);
          const isCompleted = current >= target && target > 0;

          return `
            <div class="col-12 col-md-6">
              <div class="dk-card h-100 d-flex flex-column justify-content-between">
                <div>
                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <div class="d-flex align-items-center gap-3">
                      <div class="dk-icon-box ${isCompleted ? 'bg-income-soft' : ''}" style="${!isCompleted ? 'background: var(--dk-primary-soft); color: var(--dk-primary);' : ''}">
                        <i class="bi ${isCompleted ? 'bi-trophy-fill' : 'bi-piggy-bank-fill'}"></i>
                      </div>
                      <div>
                        <h6 class="mb-0">${Utils.escapeHTML(s.title)}</h6>
                        <small class="text-muted"><i class="bi bi-calendar3 me-1"></i>Tenggat: ${Utils.formatDate(s.deadline)}</small>
                      </div>
                    </div>
                    <div class="btn-group btn-group-sm">
                      <button type="button" class="btn btn-light border" onclick="SavingsModule.openModal('${s.id}')"><i class="bi bi-pencil"></i></button>
                      <button type="button" class="btn btn-light border text-danger" onclick="SavingsModule.deleteSaving('${s.id}')"><i class="bi bi-trash"></i></button>
                    </div>
                  </div>

                  ${s.note ? `<p class="small text-muted mb-2">${Utils.escapeHTML(s.note)}</p>` : ''}

                  <div class="d-flex justify-content-between align-items-baseline mt-3 mb-1">
                    <span class="fw-bold text-primary tabular-nums">${Utils.formatCurrency(current)}</span>
                    <span class="small text-muted tabular-nums">Target: ${Utils.formatCurrency(target)} (${pct}%)</span>
                  </div>
                  <div class="progress rounded-pill mb-2" style="height: 11px;">
                    <div class="progress-bar ${isCompleted ? 'bg-success' : ''}" style="width: ${pct}%; ${!isCompleted ? 'background: var(--dk-primary);' : ''}"></div>
                  </div>
                </div>

                <div class="d-flex justify-content-between align-items-center pt-2 border-top mt-2">
                  <small class="text-muted">${isCompleted ? '<span class="text-success fw-bold">Target Tercapai!</span>' : `Kurang ${Utils.formatCurrency(remaining)}`}</small>
                  <button type="button" class="btn btn-sm btn-dk-soft" onclick="SavingsModule.openDepositModal('${s.id}')">
                    <i class="bi bi-plus-circle me-1"></i> Setor Dana
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join('');
      },

      openModal(editId = null) {
        const form = document.getElementById('savingForm');
        form.reset();
        document.getElementById('savingId').value = '';

        if (editId) {
          const s = StorageService.state.savings.find(item => item.id === editId);
          if (!s) return;
          document.getElementById('savingModalTitle').textContent = 'Edit Target Tabungan';
          document.getElementById('savingId').value = s.id;
          document.getElementById('savingTitle').value = s.title;
          document.getElementById('savingTargetAmount').value = s.targetAmount;
          document.getElementById('savingCurrentAmount').value = s.currentAmount;
          document.getElementById('savingDeadline').value = s.deadline;
          document.getElementById('savingNote').value = s.note || '';
        } else {
          document.getElementById('savingModalTitle').textContent = 'Buat Target Tabungan';
          document.getElementById('savingDeadline').value = Utils.todayISO();
        }

        bootstrap.Modal.getOrCreateInstance(document.getElementById('savingModal')).show();
      },

      handleSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('savingId').value;
        const title = document.getElementById('savingTitle').value.trim();
        const targetAmount = Number(document.getElementById('savingTargetAmount').value);
        const currentAmount = Number(document.getElementById('savingCurrentAmount').value) || 0;
        const deadline = document.getElementById('savingDeadline').value;
        const note = document.getElementById('savingNote').value.trim();

        if (id) {
          const idx = StorageService.state.savings.findIndex(s => s.id === id);
          if (idx !== -1) StorageService.state.savings[idx] = { id, title, targetAmount, currentAmount, deadline, note };
          Utils.showToast('Target tabungan diperbarui.', 'success');
        } else {
          StorageService.state.savings.push({
            id: Utils.generateId('s'),
            title,
            targetAmount,
            currentAmount,
            deadline,
            note
          });
          Utils.showToast('Target tabungan baru dibuat!', 'success');
        }

        StorageService.save();
        bootstrap.Modal.getInstance(document.getElementById('savingModal')).hide();
        AppRouter.refreshAll();
      },

      openDepositModal(id) {
        const s = StorageService.state.savings.find(item => item.id === id);
        if (!s) return;
        document.getElementById('depositSavingId').value = s.id;
        document.getElementById('depositSavingName').textContent = s.title;
        document.getElementById('depositAmountInput').value = '';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('savingDepositModal')).show();
      },

      handleDepositSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('depositSavingId').value;
        const addAmount = Number(document.getElementById('depositAmountInput').value);
        const idx = StorageService.state.savings.findIndex(s => s.id === id);
        if (idx !== -1 && addAmount > 0) {
          StorageService.state.savings[idx].currentAmount = (Number(StorageService.state.savings[idx].currentAmount) || 0) + addAmount;
          StorageService.save();
          bootstrap.Modal.getInstance(document.getElementById('savingDepositModal')).hide();
          Utils.showToast(`Berhasil menambahkan setoran ${Utils.formatCurrency(addAmount)}!`, 'success');
          AppRouter.refreshAll();
        }
      },

      deleteSaving(id) {
        Utils.showConfirm('Hapus Target Tabungan?', 'Target tabungan ini akan dihapus dari daftar.', () => {
          StorageService.state.savings = StorageService.state.savings.filter(s => s.id !== id);
          StorageService.save();
          Utils.showToast('Target tabungan dihapus.', 'success');
          AppRouter.refreshAll();
        });
      }
    };
