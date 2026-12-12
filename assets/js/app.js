    /* ==========================================================================
       MODUL 14: ROUTER SPA & INISIALISASI APLIKASI
       ========================================================================== */
    const AppRouter = {
      routeTitles: {
        beranda: 'Ringkasan Keuangan',
        dompet: 'Multi-Dompet',
        transaksi: 'Catatan Transaksi',
        transfer: 'Transfer Antar-Dompet',
        kategori: 'Kategori Kustom',
        anggaran: 'Anggaran Bulanan',
        tabungan: 'Target Tabungan',
        utang: 'Utang & Piutang',
        laporan: 'Laporan & Ekspor',
        cadangan: 'Cadangan Data',
        kunci: 'Kunci Aplikasi (PIN)'
      },

      init() {
        document.querySelectorAll('[data-route]').forEach(el => {
          el.addEventListener('click', (e) => {
            e.preventDefault();
            const route = el.getAttribute('data-route');
            this.navigate(route);
          });
        });

        window.addEventListener('hashchange', () => {
          const hashRoute = location.hash.replace('#', '');
          if (this.routeTitles[hashRoute]) {
            this.navigate(hashRoute, false);
          }
        });

        const initialRoute = location.hash.replace('#', '');
        this.navigate(this.routeTitles[initialRoute] ? initialRoute : 'beranda', false);
      },

      navigate(route, updateHash = true) {
        if (!this.routeTitles[route]) route = 'beranda';

        document.querySelectorAll('.dk-view-section').forEach(sec => sec.classList.remove('active'));
        const targetSec = document.getElementById(`view-${route}`);
        if (targetSec) targetSec.classList.add('active');

        document.querySelectorAll('[data-route]').forEach(nav => {
          nav.classList.toggle('active', nav.getAttribute('data-route') === route);
        });

        const subEl = document.getElementById('mobilePageSubtitle');
        if (subEl) subEl.textContent = this.routeTitles[route];

        if (updateHash) {
          history.replaceState(null, '', `#${route}`);
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
        this.renderRoute(route);
      },

      renderRoute(route) {
        switch (route) {
          case 'beranda': DashboardModule.render(); break;
          case 'dompet': WalletsModule.render(); break;
          case 'transaksi': TransactionsModule.render(); break;
          case 'transfer': TransfersModule.render(); break;
          case 'kategori': CategoriesModule.render(); break;
          case 'anggaran': BudgetsModule.render(); break;
          case 'tabungan': SavingsModule.render(); break;
          case 'utang': DebtsModule.render(); break;
          case 'laporan': ReportsModule.render(); break;
          case 'cadangan': BackupModule.render(); break;
          case 'kunci': SecurityService.updateUIStatus(); break;
        }
      },

      refreshAll() {
        const activeHash = location.hash.replace('#', '') || 'beranda';
        DashboardModule.render();
        if (activeHash !== 'beranda') {
          this.renderRoute(activeHash);
        }
      }
    };

    // Bootstrap Aplikasi saat DOM siap
    document.addEventListener('DOMContentLoaded', () => {
      StorageService.init();
      SecurityService.init();
      AppRouter.init();
    });
