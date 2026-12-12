    /* ==========================================================================
       MODUL 3: KUNCI APLIKASI (PIN LOKAL OPSIONAL)
       ========================================================================== */
    const SecurityService = {
      SESSION_KEY: 'dompetku_unlocked_session',
      enteredPin: '',

      async hashPin(pin) {
        try {
          if (window.crypto && window.crypto.subtle) {
            const encoder = new TextEncoder();
            const data = encoder.encode('dompetku_salt_' + pin);
            const hashBuffer = await crypto.subtle.digest('SHA-256', data);
            return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
          }
        } catch (e) {
          // Fallback jika dijalankan tanpa secure context
        }
        let hash = 0;
        const salted = 'dompetku_salt_' + pin;
        for (let i = 0; i < salted.length; i++) {
          hash = ((hash << 5) - hash) + salted.charCodeAt(i);
          hash |= 0;
        }
        return 'fb_' + Math.abs(hash).toString(16);
      },

      init() {
        this.bindKeypad();
        this.updateUIStatus();
        if (StorageService.state.security.pinEnabled && StorageService.state.security.pinHash) {
          const isUnlocked = sessionStorage.getItem(this.SESSION_KEY) === 'true';
          if (!isUnlocked) {
            this.showLockScreen();
          }
        }
      },

      bindKeypad() {
        document.querySelectorAll('[data-pin-key]').forEach(btn => {
          btn.addEventListener('click', () => {
            if (this.enteredPin.length < 6) {
              this.enteredPin += btn.getAttribute('data-pin-key');
              this.renderPinDots();
              document.getElementById('lockErrorMsg').textContent = '';
            }
          });
        });

        document.getElementById('pinClearBtn').addEventListener('click', () => {
          this.enteredPin = '';
          this.renderPinDots();
          document.getElementById('lockErrorMsg').textContent = '';
        });

        document.getElementById('pinBackspaceBtn').addEventListener('click', () => {
          this.enteredPin = this.enteredPin.slice(0, -1);
          this.renderPinDots();
        });

        document.getElementById('pinSubmitBtn').addEventListener('click', () => this.verifyPin());

        // Keyboard support saat layar kunci aktif
        document.addEventListener('keydown', (e) => {
          const overlay = document.getElementById('lockOverlay');
          if (!overlay.classList.contains('active')) return;
          if (/^[0-9]$/.test(e.key) && this.enteredPin.length < 6) {
            this.enteredPin += e.key;
            this.renderPinDots();
            document.getElementById('lockErrorMsg').textContent = '';
          } else if (e.key === 'Backspace') {
            this.enteredPin = this.enteredPin.slice(0, -1);
            this.renderPinDots();
          } else if (e.key === 'Enter') {
            this.verifyPin();
          }
        });
      },

      renderPinDots() {
        const container = document.getElementById('lockPinDots');
        const count = Math.max(4, this.enteredPin.length);
        let html = '';
        for (let i = 0; i < count; i++) {
          html += `<span class="dk-pin-dot ${i < this.enteredPin.length ? 'filled' : ''}"></span>`;
        }
        container.innerHTML = html;
      },

      showLockScreen() {
        this.enteredPin = '';
        this.renderPinDots();
        document.getElementById('lockErrorMsg').textContent = '';
        document.getElementById('lockOverlay').classList.add('active');
      },

      lockNow() {
        if (!StorageService.state.security.pinEnabled) {
          Utils.showToast('Aktifkan PIN terlebih dahulu.', 'warning');
          return;
        }
        sessionStorage.removeItem(this.SESSION_KEY);
        this.showLockScreen();
      },

      async verifyPin() {
        if (this.enteredPin.length < 4) {
          document.getElementById('lockErrorMsg').textContent = 'Masukkan minimal 4 digit PIN.';
          return;
        }
        const hashed = await this.hashPin(this.enteredPin);
        if (hashed === StorageService.state.security.pinHash) {
          sessionStorage.setItem(this.SESSION_KEY, 'true');
          document.getElementById('lockOverlay').classList.remove('active');
          this.enteredPin = '';
          Utils.showToast('Berhasil membuka DompetKu!', 'success');
        } else {
          document.getElementById('lockErrorMsg').textContent = 'PIN salah, silakan coba lagi.';
          this.enteredPin = '';
          this.renderPinDots();
        }
      },

      updateUIStatus() {
        const enabled = StorageService.state.security.pinEnabled;
        const switchEl = document.getElementById('pinEnableSwitch');
        const statusEl = document.getElementById('pinStatusLabel');
        const testBtn = document.getElementById('testLockBtn');
        const desktopLockBtn = document.getElementById('desktopLockNowBtn');
        const mobileLockBtn = document.getElementById('mobileLockNowBtn');

        if (switchEl) switchEl.checked = enabled;
        if (statusEl) {
          statusEl.textContent = enabled ? 'Aktif (Aplikasi terlindungi PIN lokal)' : 'Nonaktif (Tanpa kunci layar)';
          statusEl.className = enabled ? 'small text-success fw-semibold' : 'small text-muted';
        }
        if (testBtn) testBtn.classList.toggle('d-none', !enabled);
        if (desktopLockBtn) desktopLockBtn.classList.toggle('d-none', !enabled);
        if (mobileLockBtn) mobileLockBtn.classList.toggle('d-none', !enabled);
      },

      handleToggleSwitch(checkbox) {
        if (!checkbox.checked) {
          StorageService.state.security.pinEnabled = false;
          StorageService.state.security.pinHash = '';
          StorageService.save();
          sessionStorage.removeItem(this.SESSION_KEY);
          this.updateUIStatus();
          Utils.showToast('Kunci PIN dinonaktifkan.', 'info');
        } else {
          if (!StorageService.state.security.pinHash) {
            checkbox.checked = false;
            Utils.showToast('Isi dan simpan PIN baru pada formulir di bawah untuk mengaktifkan.', 'warning');
            document.getElementById('newPinInput').focus();
          } else {
            StorageService.state.security.pinEnabled = true;
            StorageService.save();
            this.updateUIStatus();
          }
        }
      },

      async handleSavePin(e) {
        e.preventDefault();
        const pin1 = document.getElementById('newPinInput').value.trim();
        const pin2 = document.getElementById('confirmPinInput').value.trim();

        if (!/^\d{4,6}$/.test(pin1)) {
          Utils.showToast('PIN harus terdiri dari 4 sampai 6 digit angka.', 'danger');
          return;
        }
        if (pin1 !== pin2) {
          Utils.showToast('Konfirmasi PIN tidak cocok.', 'danger');
          return;
        }

        StorageService.state.security.pinHash = await this.hashPin(pin1);
        StorageService.state.security.pinEnabled = true;
        StorageService.save();
        sessionStorage.setItem(this.SESSION_KEY, 'true');

        document.getElementById('pinSetupForm').reset();
        this.updateUIStatus();
        Utils.showToast('PIN berhasil disimpan dan diaktifkan!', 'success');
      }
    };
