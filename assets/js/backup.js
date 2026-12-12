    /* ==========================================================================
       MODUL 13: CADANGAN DATA (EKSPOR & IMPOR JSON)
       ========================================================================== */
    const BackupModule = {
      render() {
        const s = StorageService.state;
        const sizeKB = (new Blob([JSON.stringify(s)]).size / 1024).toFixed(1);
        const items = [
          { label: 'Dompet', count: s.wallets.length },
          { label: 'Transaksi', count: s.transactions.length },
          { label: 'Transfer', count: s.transfers.length },
          { label: 'Kategori', count: s.categories.length },
          { label: 'Anggaran', count: s.budgets.length },
          { label: 'Tabungan', count: s.savings.length },
          { label: 'Utang/Piutang', count: s.debts.length },
          { label: 'Ukuran Data', count: `${sizeKB} KB` }
        ];

        document.getElementById('backupStatsGrid').innerHTML = items.map(it => `
          <div class="col-6 col-md-3">
            <div class="p-2 rounded-3 bg-light">
              <div class="fw-bold text-primary">${it.count}</div>
              <small class="text-muted">${it.label}</small>
            </div>
          </div>
        `).join('');
      },

      exportJSON() {
        const dataStr = JSON.stringify(StorageService.state, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dompetku-backup-${Utils.todayISO()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        Utils.showToast('File cadangan JSON berhasil diunduh!', 'success');
      },

      handleImportClick() {
        const input = document.getElementById('importJsonFileInput');
        if (!input.files || !input.files[0]) {
          Utils.showToast('Pilih file cadangan .json terlebih dahulu.', 'warning');
          return;
        }

        const file = input.files[0];
        const reader = new FileReader();
        reader.onload = (ev) => {
          try {
            const parsed = JSON.parse(ev.target.result);
            if (!parsed || typeof parsed !== 'object' || (!Array.isArray(parsed.wallets) && !Array.isArray(parsed.transactions))) {
              Utils.showToast('Format file JSON tidak valid untuk DompetKu.', 'danger');
              return;
            }

            Utils.showConfirm(
              'Pulihkan Data Cadangan?',
              `Data saat ini akan diganti dengan isi file "${file.name}" (${(parsed.transactions || []).length} transaksi).`,
              () => {
                StorageService.state = StorageService.normalize(parsed);
                StorageService.save();
                input.value = '';
                SecurityService.updateUIStatus();
                AppRouter.refreshAll();
                Utils.showToast('Data berhasil dipulihkan dari cadangan JSON!', 'success');
              },
              'Ya, Pulihkan',
              'btn-success'
            );
          } catch (err) {
            Utils.showToast('Gagal membaca file JSON. Pastikan file tidak rusak.', 'danger');
          }
        };
        reader.readAsText(file);
      },

      confirmResetSample() {
        Utils.showConfirm(
          'Muat Ulang Data Contoh?',
          'Seluruh data saat ini akan digantikan oleh data contoh bawaan DompetKu.',
          () => {
            StorageService.state = SeedData.createDefault();
            StorageService.save();
            SecurityService.updateUIStatus();
            AppRouter.refreshAll();
            Utils.showToast('Data contoh berhasil dimuat.', 'success');
          },
          'Muat Contoh',
          'btn-primary'
        );
      },

      confirmClearAll() {
        Utils.showConfirm(
          'Hapus Semua Data?',
          'Seluruh catatan transaksi, anggaran, tabungan, dan utang akan dikosongkan.',
          () => {
            StorageService.state = SeedData.createEmpty();
            StorageService.save();
            SecurityService.updateUIStatus();
            AppRouter.refreshAll();
            Utils.showToast('Semua data berhasil dikosongkan.', 'success');
          },
          'Hapus Semua',
          'btn-danger'
        );
      }
    };
