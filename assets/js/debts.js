    /* ==========================================================================
       MODUL 11: CATATAN UTANG & PIUTANG
       ========================================================================== */
    const DebtsModule = {
      kindFilter: 'all',

      setKindFilter(kind, btnEl) {
        this.kindFilter = kind;
        document.querySelectorAll('[data-debt-kind]').forEach(b => {
          b.className = b === btnEl ? 'btn btn-sm btn-dk-primary' : 'btn btn-sm btn-light border';
        });
        this.render();
      },

      render() {
        const unpaidDebts = StorageService.state.debts.filter(d => d.kind === 'debt' && !d.isPaid).reduce((s, d) => s + Number(d.amount), 0);
        const unpaidRec = StorageService.state.debts.filter(d => d.kind === 'receivable' && !d.isPaid).reduce((s, d) => s + Number(d.amount), 0);

        document.getElementById('debtTotalOwe').textContent = Utils.formatCurrency(unpaidDebts);
        document.getElementById('debtTotalReceivable').textContent = Utils.formatCurrency(unpaidRec);

        const statusFilter = document.getElementById('debtStatusFilter').value;
        const filtered = StorageService.state.debts
          .filter(d => {
            if (this.kindFilter !== 'all' && d.kind !== this.kindFilter) return false;
            if (statusFilter === 'paid' && !d.isPaid) return false;
            if (statusFilter === 'unpaid' && d.isPaid) return false;
            return true;
          })
          .sort((a, b) => Number(a.isPaid) - Number(b.isPaid) || a.dueDate.localeCompare(b.dueDate));

        const container = document.getElementById('debtsListContainer');
        if (filtered.length === 0) {
          container.innerHTML = `<div class="col-12"><div class="dk-card text-center py-5 text-muted">
            Tidak ada catatan utang atau piutang pada filter ini.
          </div></div>`;
          return;
        }

        const today = Utils.todayISO();
        container.innerHTML = filtered.map(d => {
          const isDebt = d.kind === 'debt';
          const isOverdue = !d.isPaid && d.dueDate < today;
          return `
            <div class="col-12 col-md-6">
              <div class="dk-card h-100 ${d.isPaid ? 'opacity-75' : ''}">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <span class="badge ${isDebt ? 'bg-expense-soft' : 'bg-income-soft'} rounded-pill mb-1">
                      ${isDebt ? 'Utang Saya' : 'Piutang'}
                    </span>
                    <h6 class="mb-0">${Utils.escapeHTML(d.person)}</h6>
                  </div>
                  <div class="btn-group btn-group-sm">
                    <button type="button" class="btn btn-light border" onclick="DebtsModule.openModal('${d.id}')"><i class="bi bi-pencil"></i></button>
                    <button type="button" class="btn btn-light border text-danger" onclick="DebtsModule.deleteDebt('${d.id}')"><i class="bi bi-trash"></i></button>
                  </div>
                </div>

                <h5 class="fw-extrabold tabular-nums ${isDebt ? 'text-expense' : 'text-income'} my-2">
                  ${Utils.formatCurrency(d.amount)}
                </h5>

                <div class="small text-muted mb-2">
                  <i class="bi bi-calendar-event me-1"></i> Jatuh Tempo:
                  <strong class="${isOverdue ? 'text-danger' : ''}">${Utils.formatDate(d.dueDate)}</strong>
                  ${isOverdue ? '<span class="badge bg-danger ms-1">Terlambat</span>' : ''}
                </div>

                ${d.note ? `<p class="small text-muted mb-3">${Utils.escapeHTML(d.note)}</p>` : '<div class="mb-3"></div>'}

                <div class="pt-2 border-top d-flex justify-content-between align-items-center">
                  <span class="small fw-semibold ${d.isPaid ? 'text-success' : 'text-warning'}">
                    <i class="bi ${d.isPaid ? 'bi-check-circle-fill' : 'bi-hourglass-split'} me-1"></i>
                    ${d.isPaid ? 'Sudah Lunas' : 'Belum Lunas'}
                  </span>
                  <button type="button" class="btn btn-sm ${d.isPaid ? 'btn-outline-secondary' : 'btn-success'} rounded-3" onclick="DebtsModule.togglePaid('${d.id}')">
                    ${d.isPaid ? 'Batalkan Lunas' : 'Tandai Lunas'}
                  </button>
                </div>
              </div>
            </div>
          `;
        }).join('');
      },

      openModal(editId = null) {
        const form = document.getElementById('debtForm');
        form.reset();
        document.getElementById('debtId').value = '';

        if (editId) {
          const d = StorageService.state.debts.find(item => item.id === editId);
          if (!d) return;
          document.getElementById('debtModalTitle').textContent = 'Edit Catatan Utang / Piutang';
          document.getElementById('debtId').value = d.id;
          document.getElementById('debtKind').value = d.kind;
          document.getElementById('debtPerson').value = d.person;
          document.getElementById('debtAmount').value = d.amount;
          document.getElementById('debtDueDate').value = d.dueDate;
          document.getElementById('debtNote').value = d.note || '';
        } else {
          document.getElementById('debtModalTitle').textContent = 'Tambah Utang / Piutang';
          document.getElementById('debtDueDate').value = Utils.todayISO();
        }

        bootstrap.Modal.getOrCreateInstance(document.getElementById('debtModal')).show();
      },

      handleSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('debtId').value;
        const kind = document.getElementById('debtKind').value;
        const person = document.getElementById('debtPerson').value.trim();
        const amount = Number(document.getElementById('debtAmount').value);
        const dueDate = document.getElementById('debtDueDate').value;
        const note = document.getElementById('debtNote').value.trim();

        if (id) {
          const idx = StorageService.state.debts.findIndex(d => d.id === id);
          if (idx !== -1) {
            StorageService.state.debts[idx] = { ...StorageService.state.debts[idx], kind, person, amount, dueDate, note };
          }
          Utils.showToast('Catatan berhasil diperbarui.', 'success');
        } else {
          StorageService.state.debts.push({
            id: Utils.generateId('d'),
            kind,
            person,
            amount,
            dueDate,
            note,
            isPaid: false
          });
          Utils.showToast('Catatan utang/piutang ditambahkan.', 'success');
        }

        StorageService.save();
        bootstrap.Modal.getInstance(document.getElementById('debtModal')).hide();
        AppRouter.refreshAll();
      },

      togglePaid(id) {
        const idx = StorageService.state.debts.findIndex(d => d.id === id);
        if (idx !== -1) {
          StorageService.state.debts[idx].isPaid = !StorageService.state.debts[idx].isPaid;
          StorageService.save();
          Utils.showToast(StorageService.state.debts[idx].isPaid ? 'Ditandai sudah lunas!' : 'Status dikembalikan ke belum lunas.', 'success');
          AppRouter.refreshAll();
        }
      },

      deleteDebt(id) {
        Utils.showConfirm('Hapus Catatan?', 'Catatan utang/piutang ini akan dihapus permanen.', () => {
          StorageService.state.debts = StorageService.state.debts.filter(d => d.id !== id);
          StorageService.save();
          Utils.showToast('Catatan dihapus.', 'success');
          AppRouter.refreshAll();
        });
      }
    };
