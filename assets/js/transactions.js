    /* ==========================================================================
       MODUL 6: PENCATATAN TRANSAKSI
       ========================================================================== */
    const TransactionsModule = {
      populateFilterDropdowns() {
        const walletSelect = document.getElementById('txWalletFilter');
        const catSelect = document.getElementById('txCategoryFilter');
        const prevWallet = walletSelect.value;
        const prevCat = catSelect.value;

        walletSelect.innerHTML = '<option value="all">Semua Dompet</option>' +
          StorageService.state.wallets.map(w => `<option value="${w.id}">${Utils.escapeHTML(w.name)}</option>`).join('');

        catSelect.innerHTML = '<option value="all">Semua Kategori</option>' +
          StorageService.state.categories.map(c => `<option value="${c.id}">${Utils.escapeHTML(c.name)} (${c.type === 'income' ? '+' : '-'})</option>`).join('');

        if ([...walletSelect.options].some(o => o.value === prevWallet)) walletSelect.value = prevWallet;
        if ([...catSelect.options].some(o => o.value === prevCat)) catSelect.value = prevCat;
      },

      render() {
        this.populateFilterDropdowns();
        const search = document.getElementById('txSearchInput').value.trim().toLowerCase();
        const typeFilter = document.getElementById('txTypeFilter').value;
        const walletFilter = document.getElementById('txWalletFilter').value;
        const catFilter = document.getElementById('txCategoryFilter').value;
        const monthFilter = document.getElementById('txMonthFilter').value;

        const filtered = StorageService.state.transactions
          .filter(tx => {
            if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
            if (walletFilter !== 'all' && tx.walletId !== walletFilter) return false;
            if (catFilter !== 'all' && tx.categoryId !== catFilter) return false;
            if (monthFilter && (!tx.date || !tx.date.startsWith(monthFilter))) return false;
            if (search) {
              const cat = StorageService.getCategoryById(tx.categoryId);
              const wallet = StorageService.getWalletById(tx.walletId);
              const hay = `${tx.note || ''} ${cat.name} ${wallet.name}`.toLowerCase();
              if (!hay.includes(search)) return false;
            }
            return true;
          })
          .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

        const totalInc = filtered.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
        const totalExp = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
        const net = totalInc - totalExp;

        document.getElementById('txFilterIncome').textContent = '+ ' + Utils.formatCurrency(totalInc);
        document.getElementById('txFilterExpense').textContent = '- ' + Utils.formatCurrency(totalExp);
        const netEl = document.getElementById('txFilterNet');
        netEl.textContent = (net >= 0 ? '+ ' : '- ') + Utils.formatCurrency(Math.abs(net));
        netEl.className = `fw-bold tabular-nums ${net >= 0 ? 'text-income' : 'text-expense'}`;

        const container = document.getElementById('transactionsListContainer');
        if (filtered.length === 0) {
          container.innerHTML = `<div class="text-center py-5 text-muted">
            <i class="bi bi-receipt fs-1 d-block mb-2 opacity-50"></i>
            Tidak ada transaksi yang sesuai dengan filter saat ini.
          </div>`;
          return;
        }

        container.innerHTML = filtered.map(tx => this.buildTransactionRowHTML(tx, true)).join('');
      },

      buildTransactionRowHTML(tx, showActions = true) {
        const cat = StorageService.getCategoryById(tx.categoryId);
        const wallet = StorageService.getWalletById(tx.walletId);
        const isIncome = tx.type === 'income';
        const sign = isIncome ? '+' : '-';
        const amountClass = isIncome ? 'text-income' : 'text-expense';

        return `
          <div class="dk-tx-item">
            <div class="d-flex align-items-center gap-3 overflow-hidden">
              <div class="dk-icon-box" style="background: ${cat.color}1A; color: ${cat.color};">
                <i class="bi ${cat.icon}"></i>
              </div>
              <div class="overflow-hidden">
                <div class="fw-bold text-dark text-truncate">${Utils.escapeHTML(cat.name)}</div>
                <div class="small text-muted text-truncate">
                  <span>${Utils.formatDate(tx.date)}</span>
                  <span class="mx-1">&bull;</span>
                  <span class="badge bg-light text-dark border fw-normal">${Utils.escapeHTML(wallet.name)}</span>
                  ${tx.note ? `<span class="ms-1 text-secondary">— ${Utils.escapeHTML(tx.note)}</span>` : ''}
                </div>
              </div>
            </div>
            <div class="d-flex align-items-center gap-2 flex-shrink-0">
              <span class="fw-bold tabular-nums ${amountClass}">${sign} ${Utils.formatCurrency(tx.amount)}</span>
              ${showActions ? `
                <div class="btn-group btn-group-sm">
                  <button type="button" class="btn btn-light border" title="Edit" onclick="TransactionsModule.openModal(null, '${tx.id}')"><i class="bi bi-pencil"></i></button>
                  <button type="button" class="btn btn-light border text-danger" title="Hapus" onclick="TransactionsModule.deleteTransaction('${tx.id}')"><i class="bi bi-trash"></i></button>
                </div>
              ` : ''}
            </div>
          </div>
        `;
      },

      openModal(defaultType = 'expense', editId = null) {
        const form = document.getElementById('transactionForm');
        form.reset();
        document.getElementById('txId').value = '';

        // Populate Wallets
        const walletSelect = document.getElementById('txWallet');
        walletSelect.innerHTML = StorageService.state.wallets
          .map(w => `<option value="${w.id}">${Utils.escapeHTML(w.name)} (${Utils.formatCurrency(StorageService.getWalletBalance(w.id))})</option>`)
          .join('');

        if (editId) {
          const tx = StorageService.state.transactions.find(t => t.id === editId);
          if (!tx) return;
          document.getElementById('transactionModalTitle').textContent = 'Edit Transaksi';
          document.getElementById('txId').value = tx.id;
          document.getElementById(tx.type === 'income' ? 'txTypeIncome' : 'txTypeExpense').checked = true;
          this.onTypeChange();
          document.getElementById('txAmount').value = tx.amount;
          document.getElementById('txCategory').value = tx.categoryId;
          document.getElementById('txWallet').value = tx.walletId;
          document.getElementById('txDate').value = tx.date;
          document.getElementById('txNote').value = tx.note || '';
        } else {
          document.getElementById('transactionModalTitle').textContent = 'Catat Transaksi Baru';
          document.getElementById(defaultType === 'income' ? 'txTypeIncome' : 'txTypeExpense').checked = true;
          this.onTypeChange();
          document.getElementById('txDate').value = Utils.todayISO();
        }

        bootstrap.Modal.getOrCreateInstance(document.getElementById('transactionModal')).show();
      },

      onTypeChange() {
        const type = document.querySelector('input[name="txTypeRadio"]:checked').value;
        const catSelect = document.getElementById('txCategory');
        const cats = StorageService.state.categories.filter(c => c.type === type);
        catSelect.innerHTML = cats.map(c => `<option value="${c.id}">${Utils.escapeHTML(c.name)}</option>`).join('');
      },

      handleSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('txId').value;
        const type = document.querySelector('input[name="txTypeRadio"]:checked').value;
        const amount = Number(document.getElementById('txAmount').value);
        const categoryId = document.getElementById('txCategory').value;
        const walletId = document.getElementById('txWallet').value;
        const date = document.getElementById('txDate').value;
        const note = document.getElementById('txNote').value.trim();

        if (!amount || amount <= 0) {
          Utils.showToast('Nominal transaksi harus lebih dari 0.', 'danger');
          return;
        }

        if (id) {
          const idx = StorageService.state.transactions.findIndex(t => t.id === id);
          if (idx !== -1) {
            StorageService.state.transactions[idx] = { id, type, amount, categoryId, walletId, date, note };
          }
          Utils.showToast('Transaksi berhasil diperbarui.', 'success');
        } else {
          StorageService.state.transactions.push({
            id: Utils.generateId('tx'),
            type,
            amount,
            categoryId,
            walletId,
            date,
            note
          });
          Utils.showToast('Transaksi berhasil dicatat!', 'success');
        }

        StorageService.save();
        bootstrap.Modal.getInstance(document.getElementById('transactionModal')).hide();
        AppRouter.refreshAll();
      },

      deleteTransaction(id) {
        Utils.showConfirm(
          'Hapus Transaksi?',
          'Catatan transaksi ini akan dihapus permanen dan saldo dompet akan disesuaikan kembali.',
          () => {
            StorageService.state.transactions = StorageService.state.transactions.filter(t => t.id !== id);
            StorageService.save();
            Utils.showToast('Transaksi dihapus.', 'success');
            AppRouter.refreshAll();
          }
        );
      }
    };
