    /* ==========================================================================
       MODUL 7: TRANSFER ANTAR-DOMPET
       ========================================================================== */
    const TransfersModule = {
      render() {
        const fromSel = document.getElementById('transferFromWallet');
        const toSel = document.getElementById('transferToWallet');
        const optionsHTML = StorageService.state.wallets
          .map(w => `<option value="${w.id}">${Utils.escapeHTML(w.name)} (${Utils.formatCurrency(StorageService.getWalletBalance(w.id))})</option>`)
          .join('');

        fromSel.innerHTML = optionsHTML;
        toSel.innerHTML = optionsHTML;
        if (StorageService.state.wallets.length > 1) {
          toSel.selectedIndex = 1;
        }
        if (!document.getElementById('transferDate').value) {
          document.getElementById('transferDate').value = Utils.todayISO();
        }

        const listContainer = document.getElementById('transfersListContainer');
        const sorted = [...StorageService.state.transfers].sort((a, b) => b.date.localeCompare(a.date));

        if (sorted.length === 0) {
          listContainer.innerHTML = '<div class="text-center py-4 text-muted small">Belum ada riwayat transfer antar-dompet.</div>';
          return;
        }

        listContainer.innerHTML = sorted.map(tr => {
          const fromW = StorageService.getWalletById(tr.fromWalletId);
          const toW = StorageService.getWalletById(tr.toWalletId);
          return `
            <div class="dk-tx-item">
              <div class="d-flex align-items-center gap-3 overflow-hidden">
                <div class="dk-icon-box" style="background: var(--dk-primary-soft); color: var(--dk-primary);">
                  <i class="bi bi-arrow-left-right"></i>
                </div>
                <div class="overflow-hidden">
                  <div class="fw-bold text-dark text-truncate">
                    ${Utils.escapeHTML(fromW.name)} <i class="bi bi-arrow-right mx-1 text-primary"></i> ${Utils.escapeHTML(toW.name)}
                  </div>
                  <div class="small text-muted text-truncate">
                    ${Utils.formatDate(tr.date)} ${tr.note ? `&bull; ${Utils.escapeHTML(tr.note)}` : ''}
                  </div>
                </div>
              </div>
              <div class="d-flex align-items-center gap-2 flex-shrink-0">
                <span class="fw-bold tabular-nums text-primary">${Utils.formatCurrency(tr.amount)}</span>
                <button type="button" class="btn btn-sm btn-light border text-danger" title="Hapus Transfer" onclick="TransfersModule.deleteTransfer('${tr.id}')">
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </div>
          `;
        }).join('');
      },

      handleSubmit(e) {
        e.preventDefault();
        const fromWalletId = document.getElementById('transferFromWallet').value;
        const toWalletId = document.getElementById('transferToWallet').value;
        const amount = Number(document.getElementById('transferAmount').value);
        const date = document.getElementById('transferDate').value;
        const note = document.getElementById('transferNote').value.trim();

        if (fromWalletId === toWalletId) {
          Utils.showToast('Dompet asal dan dompet tujuan tidak boleh sama.', 'danger');
          return;
        }
        if (!amount || amount <= 0) {
          Utils.showToast('Nominal transfer harus lebih dari 0.', 'danger');
          return;
        }

        StorageService.state.transfers.push({
          id: Utils.generateId('tr'),
          fromWalletId,
          toWalletId,
          amount,
          date,
          note
        });

        StorageService.save();
        document.getElementById('transferAmount').value = '';
        document.getElementById('transferNote').value = '';
        Utils.showToast('Transfer antar-dompet berhasil dicatat!', 'success');
        AppRouter.refreshAll();
      },

      deleteTransfer(id) {
        Utils.showConfirm(
          'Hapus Riwayat Transfer?',
          'Saldo kedua dompet terkait akan dikembalikan seperti sebelum transfer ini.',
          () => {
            StorageService.state.transfers = StorageService.state.transfers.filter(t => t.id !== id);
            StorageService.save();
            Utils.showToast('Riwayat transfer dihapus.', 'success');
            AppRouter.refreshAll();
          }
        );
      }
    };
