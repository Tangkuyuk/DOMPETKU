    /* ==========================================================================
       MODUL 8: KATEGORI KUSTOM
       ========================================================================== */
    const CategoriesModule = {
      icons: [
        'bi-cup-hot', 'bi-egg-fried', 'bi-car-front', 'bi-fuel-pump', 'bi-bag-heart',
        'bi-cart3', 'bi-lightning-charge', 'bi-wifi', 'bi-house-heart', 'bi-controller',
        'bi-film', 'bi-heart-pulse', 'bi-book', 'bi-briefcase', 'bi-cash-coin',
        'bi-graph-up-arrow', 'bi-gift', 'bi-airplane', 'bi-phone', 'bi-tools'
      ],
      colors: ['#EF4444', '#F59E0B', '#16A34A', '#10B981', '#2563EB', '#5E43F3', '#8B5CF6', '#EC4899', '#06B6D4', '#64748B'],
      selectedIcon: 'bi-cup-hot',
      selectedColor: '#EF4444',

      render() {
        const expList = document.getElementById('expenseCategoriesList');
        const incList = document.getElementById('incomeCategoriesList');

        const expCats = StorageService.state.categories.filter(c => c.type === 'expense');
        const incCats = StorageService.state.categories.filter(c => c.type === 'income');

        expList.innerHTML = expCats.length ? expCats.map(c => this.buildCategoryRow(c)).join('') : '<p class="text-muted small">Belum ada kategori pengeluaran.</p>';
        incList.innerHTML = incCats.length ? incCats.map(c => this.buildCategoryRow(c)).join('') : '<p class="text-muted small">Belum ada kategori pemasukan.</p>';
      },

      buildCategoryRow(cat) {
        return `
          <div class="dk-tx-item">
            <div class="d-flex align-items-center gap-3">
              <div class="dk-icon-box" style="background: ${cat.color}1A; color: ${cat.color};">
                <i class="bi ${cat.icon}"></i>
              </div>
              <span class="fw-bold text-dark">${Utils.escapeHTML(cat.name)}</span>
            </div>
            <div class="btn-group btn-group-sm">
              <button type="button" class="btn btn-light border" onclick="CategoriesModule.openModal('${cat.id}')"><i class="bi bi-pencil"></i></button>
              <button type="button" class="btn btn-light border text-danger" onclick="CategoriesModule.deleteCategory('${cat.id}')"><i class="bi bi-trash"></i></button>
            </div>
          </div>
        `;
      },

      renderPickers() {
        document.getElementById('categoryColorPicker').innerHTML = this.colors.map(c => `
          <button type="button" class="dk-color-swatch ${c === this.selectedColor ? 'selected' : ''}" style="background: ${c};" onclick="CategoriesModule.selectColor('${c}')"></button>
        `).join('');

        document.getElementById('categoryIconPicker').innerHTML = this.icons.map(ic => `
          <button type="button" class="dk-picker-option ${ic === this.selectedIcon ? 'selected' : ''}" onclick="CategoriesModule.selectIcon('${ic}')">
            <i class="bi ${ic}"></i>
          </button>
        `).join('');
      },

      selectColor(color) {
        this.selectedColor = color;
        this.renderPickers();
      },

      selectIcon(icon) {
        this.selectedIcon = icon;
        this.renderPickers();
      },

      openModal(editId = null) {
        const form = document.getElementById('categoryForm');
        form.reset();
        document.getElementById('categoryId').value = '';

        if (editId) {
          const cat = StorageService.state.categories.find(c => c.id === editId);
          if (!cat) return;
          document.getElementById('categoryModalTitle').textContent = 'Edit Kategori';
          document.getElementById('categoryId').value = cat.id;
          document.getElementById('categoryName').value = cat.name;
          document.getElementById('categoryType').value = cat.type;
          this.selectedColor = cat.color;
          this.selectedIcon = cat.icon;
        } else {
          document.getElementById('categoryModalTitle').textContent = 'Tambah Kategori Baru';
          this.selectedColor = this.colors[0];
          this.selectedIcon = this.icons[0];
        }

        this.renderPickers();
        bootstrap.Modal.getOrCreateInstance(document.getElementById('categoryModal')).show();
      },

      handleSubmit(e) {
        e.preventDefault();
        const id = document.getElementById('categoryId').value;
        const name = document.getElementById('categoryName').value.trim();
        const type = document.getElementById('categoryType').value;

        if (!name) return;

        if (id) {
          const idx = StorageService.state.categories.findIndex(c => c.id === id);
          if (idx !== -1) {
            StorageService.state.categories[idx] = { id, name, type, color: this.selectedColor, icon: this.selectedIcon };
          }
          Utils.showToast('Kategori berhasil diperbarui.', 'success');
        } else {
          StorageService.state.categories.push({
            id: Utils.generateId('cat'),
            name,
            type,
            color: this.selectedColor,
            icon: this.selectedIcon
          });
          Utils.showToast('Kategori baru berhasil ditambahkan.', 'success');
        }

        StorageService.save();
        bootstrap.Modal.getInstance(document.getElementById('categoryModal')).hide();
        AppRouter.refreshAll();
      },

      deleteCategory(id) {
        const cat = StorageService.getCategoryById(id);
        Utils.showConfirm(
          'Hapus Kategori?',
          `Kategori "${cat.name}" akan dihapus.`,
          () => {
            StorageService.state.categories = StorageService.state.categories.filter(c => c.id !== id);
            StorageService.save();
            Utils.showToast('Kategori dihapus.', 'success');
            AppRouter.refreshAll();
          }
        );
      }
    };
