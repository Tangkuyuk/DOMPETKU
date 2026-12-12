    /* ==========================================================================
       MODUL 5: MULTI-DOMPET
       ========================================================================== */
    const WalletsModule = {
      colors: ['#4B32C3', '#0F766E', '#2563EB', '#D97706', '#DC2626', '#7C3AED', '#059669', '#1E293B'],
      selectedColor: '#4B32C3',

      render() {
        document.getElementById('walletsTotalBalance').textContent = Utils.formatCurrency(StorageService.getTotalBalance());
        const grid = document.getElementById('walletsGrid');

        grid.innerHTML = StorageService.state.wallets.map(w => {
          const currentBal = StorageService.getWalletBalance(w.id);
          return `
            <div class="col-12 col-md-6 col-xl-4">
              <div class="dk-wallet-card h-100 d-flex flex-column justify-content-between" style="background: linear-gradient(135deg, ${w.color} 0%, #1E1B4B 140%);">
                <div class="d-flex justify-content-between align-items-start mb-3">
                  <div>
                    <span class="badge bg-white bg-opacity-25 text-white rounded-pill mb-2">${Utils.escapeHTML(w.type)}</span>
                    <h5 class="text-white mb-0">${Utils.escapeHTML(w.name)}</h5>
                  </div>
                  <div class="dropdown">
                    <button class="btn btn-sm text-white bg-white bg-opacity-10 rounded-circle" type="button" data-bs-toggle="dropdown" aria-label="Opsi Dompet">
                      <i class="bi bi-three-dots-vertical"></i>
                    </button>
                    <ul class="dropdown-menu dropdown-menu-end rounded-3 shadow border-0">
                      <li><button class="dropdown-item" type="button" onclick="WalletsModule.openModal('${w.id}')"><i class="bi bi-pencil me-2"></i>Edit Dompet</button></li>
                      <li><button class="dropdown-item text-danger" type="button" onclick="WalletsModule.deleteWallet('${w.id}')"><i class="bi bi-trash me-2"></i>Hapus Dompet</button></li>
                    </ul>
                  </div>
                </div>
                <div>
                  <div class="small text-white-50">Saldo Saat Ini</div>
                  <h4 class="text-white fw-extrabold tabular-nums mb-1">${Utils.formatCurrency(currentBal)}</h4>
                  <small class="text-white-50" style="font-size: 0.74rem;">Saldo Awal: ${Utils.formatCurrency(w.initialBalance)}</small>
                </div>
              </div>
            </div>
          `;
        }).join('');
      },

      renderColorPicker() {
        const container = document.getElementById('walletColorPicker');
        container.innerHTML = this.colors.map(c => `
          <button type="button" class="dk-color-swatch ${c === this.selectedColor ? 'selected' : ''}" style="background: ${c};" onclick="WalletsModule.selectColor('${c}')"></button>
        `).join('');
      },

      selectColor(color) {
        this.selectedColor = color;
        this.renderColorPicker();
      },

      openModal(id = null) {
        const form = document.getElementById('walletForm');
        form.reset();
        document.getElementById('walletId').value = '';

        if (id) {
          const w = StorageService.state.wallets.find(item => item.id === id);
          if (!w) return;
          document.getElementById('walletModalTitle').textContent = 'Edit Dompet';
          document.getElementById('walletId').value = w.id;
          document.getElementById('walletName').value = w.name;
          document.getElementById('walletType').value = w.type;
          document.getElementById('walletInitialBalance').value = w.initialBalance;
          this.selectedColor = w.color || this.colors[0];
        } else {
          document.getElementById('walletModalTitle').textContent = 'Tambah Dompet Baru';
          this.selectedColor = this.colors[0];
        }

        this.renderColorPicker();
        bootstrap.Modal.getOrCreateInstance(document.getElementById('walletModal')).show();
      },

      handleSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('walletId').value;
        const name = document.getElementById('walletName').value.trim();
        const type = document.getElementById('walletType').value;
        const initialBalance = Number(document.getElementById('walletInitialBalance').value) || 0;

        if (!name) return;

        if (id) {
          const idx = StorageService.state.wallets.findIndex(w => w.id === id);
          if (idx !== -1) {
            StorageService.state.wallets[idx] = { ...StorageService.state.wallets[idx], name, type, initialBalance, color: this.selectedColor };
          }
          Utils.showToast('Dompet berhasil diperbarui.', 'success');
        } else {
          StorageService.state.wallets.push({
            id: Utils.generateId('w'),
            name,
            type,
            initialBalance,
            color: this.selectedColor
          });
          Utils.showToast('Dompet baru berhasil ditambahkan.', 'success');
        }

        StorageService.save();
        bootstrap.Modal.getInstance(document.getElementById('walletModal')).hide();
        AppRouter.refreshAll();
      },

      deleteWallet(id) {
        if (StorageService.state.wallets.length <= 1) {
          Utils.showToast('Minimal harus ada 1 dompet aktif.', 'warning');
          return;
        }
        const w = StorageService.getWalletById(id);
        Utils.showConfirm(
          'Hapus Dompet?',
          `Dompet "${w.name}" akan dihapus. Transaksi terkait tidak terhapus tetapi label dompetnya akan berubah.`,
          () => {
            StorageService.state.wallets = StorageService.state.wallets.filter(item => item.id !== id);
            StorageService.save();
            Utils.showToast('Dompet berhasil dihapus.', 'success');
            AppRouter.refreshAll();
          }
        );
      }
    };
