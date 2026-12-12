    /* ==========================================================================
       MODUL 1: UTILITAS FORMAT & UI HELPER (TOAST & CONFIRM MODAL)
       ========================================================================== */
    const Utils = {
      formatCurrency(amount) {
        const num = Number(amount) || 0;
        return new Intl.NumberFormat('id-ID', {
          style: 'currency',
          currency: 'IDR',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        }).format(num);
      },

      formatDate(dateStr) {
        if (!dateStr) return '-';
        try {
          const [y, m, d] = dateStr.split('-').map(Number);
          const date = new Date(y, m - 1, d);
          return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
        } catch (e) {
          return dateStr;
        }
      },

      todayISO() {
        const now = new Date();
        const offset = now.getTimezoneOffset();
        const local = new Date(now.getTime() - offset * 60000);
        return local.toISOString().slice(0, 10);
      },

      currentMonthISO() {
        return this.todayISO().slice(0, 7);
      },

      generateId(prefix) {
        return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      },

      escapeHTML(str) {
        if (!str) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#039;');
      },

      showToast(message, type = 'success') {
        const toastEl = document.getElementById('dkToast');
        const bodyEl = document.getElementById('dkToastBody');
        toastEl.className = 'toast align-items-center text-white border-0 rounded-3 shadow';
        if (type === 'success') toastEl.classList.add('bg-success');
        else if (type === 'danger') toastEl.classList.add('bg-danger');
        else if (type === 'warning') toastEl.classList.add('bg-warning', 'text-dark');
        else toastEl.classList.add('bg-dark');

        bodyEl.textContent = message;
        const bsToast = bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3000 });
        bsToast.show();
      },

      showConfirm(title, message, onConfirm, btnText = 'Ya, Hapus', btnClass = 'btn-danger') {
        document.getElementById('confirmModalTitle').textContent = title;
        document.getElementById('confirmModalMessage').textContent = message;
        const actionBtn = document.getElementById('confirmModalActionBtn');
        actionBtn.textContent = btnText;
        actionBtn.className = `btn ${btnClass} flex-grow-1 rounded-3 fw-semibold`;

        const modalEl = document.getElementById('customConfirmModal');
        const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);

        actionBtn.onclick = () => {
          bsModal.hide();
          if (typeof onConfirm === 'function') onConfirm();
        };
        bsModal.show();
      }
    };
