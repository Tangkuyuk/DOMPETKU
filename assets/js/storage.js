    /* ==========================================================================
       MODUL 2: DATA AWAL (SEED DATA) & PENYIMPANAN LOCALSTORAGE
       ========================================================================== */
    const SeedData = {
      createDefault() {
        const today = Utils.todayISO();
        const ym = Utils.currentMonthISO();
        return {
          version: '1.0',
          exportedAt: new Date().toISOString(),
          security: {
            pinEnabled: false,
            pinHash: ''
          },
          wallets: [
            { id: 'w_tunai', name: 'Dompet Tunai', type: 'Tunai', initialBalance: 750000, color: '#4B32C3' },
            { id: 'w_bank', name: 'Rekening Bank', type: 'Rekening Bank', initialBalance: 5250000, color: '#0F766E' },
            { id: 'w_ewallet', name: 'E-Wallet', type: 'E-Wallet', initialBalance: 650000, color: '#2563EB' }
          ],
          categories: [
            { id: 'cat_makan', name: 'Makan & Minum', type: 'expense', icon: 'bi-cup-hot', color: '#EF4444' },
            { id: 'cat_trans', name: 'Transportasi', type: 'expense', icon: 'bi-car-front', color: '#F59E0B' },
            { id: 'cat_belanja', name: 'Belanja', type: 'expense', icon: 'bi-bag-heart', color: '#8B5CF6' },
            { id: 'cat_tagihan', name: 'Tagihan & Listrik', type: 'expense', icon: 'bi-lightning-charge', color: '#EC4899' },
            { id: 'cat_hiburan', name: 'Hiburan', type: 'expense', icon: 'bi-controller', color: '#06B6D4' },
            { id: 'cat_gaji', name: 'Gaji Bulanan', type: 'income', icon: 'bi-briefcase', color: '#16A34A' },
            { id: 'cat_bonus', name: 'Bonus / Usaha', type: 'income', icon: 'bi-graph-up-arrow', color: '#10B981' }
          ],
          transactions: [
            { id: 'tx_1', type: 'income', amount: 6500000, date: `${ym}-01`, categoryId: 'cat_gaji', walletId: 'w_bank', note: 'Gaji bulanan' },
            { id: 'tx_2', type: 'expense', amount: 45000, date: today, categoryId: 'cat_makan', walletId: 'w_tunai', note: 'Makan siang & kopi' },
            { id: 'tx_3', type: 'expense', amount: 120000, date: today, categoryId: 'cat_trans', walletId: 'w_ewallet', note: 'Isi bensin & transportasi' },
            { id: 'tx_4', type: 'expense', amount: 350000, date: `${ym}-05`, categoryId: 'cat_belanja', walletId: 'w_bank', note: 'Belanja kebutuhan rumah' },
            { id: 'tx_5', type: 'expense', amount: 280000, date: `${ym}-08`, categoryId: 'cat_tagihan', walletId: 'w_bank', note: 'Token listrik & internet' }
          ],
          transfers: [
            { id: 'tr_1', fromWalletId: 'w_bank', toWalletId: 'w_ewallet', amount: 300000, date: `${ym}-03`, note: 'Top up saldo e-wallet' }
          ],
          budgets: [
            { id: 'b_1', month: ym, categoryId: 'cat_makan', limit: 1500000 },
            { id: 'b_2', month: ym, categoryId: 'cat_trans', limit: 600000 },
            { id: 'b_3', month: ym, categoryId: 'cat_belanja', limit: 1000000 }
          ],
          savings: [
            { id: 's_1', title: 'Dana Darurat', targetAmount: 15000000, currentAmount: 4500000, deadline: '2027-06-30', note: 'Target cadangan 6 bulan' },
            { id: 's_2', title: 'Liburan Akhir Tahun', targetAmount: 5000000, currentAmount: 2250000, deadline: '2027-12-15', note: 'Tabungan wisata keluarga' }
          ],
          debts: [
            { id: 'd_1', kind: 'receivable', person: 'Raka', amount: 350000, dueDate: today, note: 'Patungan makan bersama', isPaid: false },
            { id: 'd_2', kind: 'debt', person: 'Cicilan Laptop', amount: 1200000, dueDate: `${ym}-25`, note: 'Angsuran bulan ini', isPaid: false }
          ]
        };
      },

      createEmpty() {
        return {
          version: '1.0',
          exportedAt: new Date().toISOString(),
          security: { pinEnabled: false, pinHash: '' },
          wallets: [
            { id: 'w_default', name: 'Dompet Utama', type: 'Tunai', initialBalance: 0, color: '#4B32C3' }
          ],
          categories: [
            { id: 'cat_makan', name: 'Makan & Minum', type: 'expense', icon: 'bi-cup-hot', color: '#EF4444' },
            { id: 'cat_gaji', name: 'Gaji', type: 'income', icon: 'bi-briefcase', color: '#16A34A' }
          ],
          transactions: [],
          transfers: [],
          budgets: [],
          savings: [],
          debts: []
        };
      }
    };

    const StorageService = {
      KEY: 'dompetku_data_v1',
      state: null,

      init() {
        try {
          const raw = localStorage.getItem(this.KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            this.state = this.normalize(parsed);
          } else {
            this.state = SeedData.createDefault();
            this.save();
          }
        } catch (err) {
          console.error('Gagal membaca localStorage:', err);
          this.state = SeedData.createDefault();
          this.save();
        }
      },

      normalize(data) {
        const def = SeedData.createEmpty();
        return {
          version: data.version || '1.0',
          exportedAt: data.exportedAt || new Date().toISOString(),
          security: {
            pinEnabled: Boolean(data.security && data.security.pinEnabled),
            pinHash: (data.security && data.security.pinHash) || ''
          },
          wallets: Array.isArray(data.wallets) && data.wallets.length ? data.wallets : def.wallets,
          categories: Array.isArray(data.categories) && data.categories.length ? data.categories : def.categories,
          transactions: Array.isArray(data.transactions) ? data.transactions : [],
          transfers: Array.isArray(data.transfers) ? data.transfers : [],
          budgets: Array.isArray(data.budgets) ? data.budgets : [],
          savings: Array.isArray(data.savings) ? data.savings : [],
          debts: Array.isArray(data.debts) ? data.debts : []
        };
      },

      save() {
        try {
          this.state.exportedAt = new Date().toISOString();
          localStorage.setItem(this.KEY, JSON.stringify(this.state));
        } catch (err) {
          Utils.showToast('Gagal menyimpan ke penyimpanan browser (kuota penuh).', 'danger');
        }
      },

      getWalletBalance(walletId) {
        const wallet = this.state.wallets.find(w => w.id === walletId);
        if (!wallet) return 0;
        let bal = Number(wallet.initialBalance) || 0;

        this.state.transactions.forEach(tx => {
          if (tx.walletId === walletId) {
            if (tx.type === 'income') bal += Number(tx.amount) || 0;
            else if (tx.type === 'expense') bal -= Number(tx.amount) || 0;
          }
        });

        this.state.transfers.forEach(tr => {
          if (tr.fromWalletId === walletId) bal -= Number(tr.amount) || 0;
          if (tr.toWalletId === walletId) bal += Number(tr.amount) || 0;
        });

        return bal;
      },

      getTotalBalance() {
        return this.state.wallets.reduce((sum, w) => sum + this.getWalletBalance(w.id), 0);
      },

      getCategoryById(id) {
        return this.state.categories.find(c => c.id === id) || {
          id: 'unknown',
          name: 'Tanpa Kategori',
          type: 'expense',
          icon: 'bi-tag',
          color: '#6B7280'
        };
      },

      getWalletById(id) {
        return this.state.wallets.find(w => w.id === id) || {
          id: 'unknown',
          name: 'Dompet Dihapus',
          type: '-',
          color: '#6B7280'
        };
      }
    };
