(() => {
  const CATEGORIES = ['Semua', 'Skincare & Beauty', 'Cafe & Snacks', 'Home & Room', 'Outfit', 'Essentials'];
  const BUDGET_KEY = 'ios_shopping_budget_v1';
  const TITLES = {
    list: 'List Belanja',
    budget: 'Budget & Ringkasan',
    settings: 'Lainnya'
  };

  let statusFilter = 'all';
  let categoryFilter = 'Semua';

  const els = {
    pageTitle: document.getElementById('pageTitle'),
    topBadge: document.getElementById('topBadge'),
    openSheetBtn: document.getElementById('openSheetBtn'),
    closeSheetBtn: document.getElementById('closeSheetBtn'),
    sheetBackdrop: document.getElementById('sheetBackdrop'),
    itemForm: document.getElementById('itemForm'),
    itemName: document.getElementById('itemName'),
    itemCategory: document.getElementById('itemCategory'),
    itemPriority: document.getElementById('itemPriority'),
    itemQty: document.getElementById('itemQty'),
    itemPrice: document.getElementById('itemPrice'),
    itemNote: document.getElementById('itemNote'),
    categoryPills: document.getElementById('categoryPills'),
    shoppingList: document.getElementById('shoppingList'),
    totalEstimate: document.getElementById('totalEstimate'),
    totalBought: document.getElementById('totalBought'),
    progressText: document.getElementById('progressText'),
    progressPct: document.getElementById('progressPct'),
    progressFill: document.getElementById('progressFill'),
    budgetLimitInput: document.getElementById('budgetLimitInput'),
    saveBudgetBtn: document.getElementById('saveBudgetBtn'),
    budgetStatusText: document.getElementById('budgetStatusText'),
    budgetPct: document.getElementById('budgetPct'),
    budgetFill: document.getElementById('budgetFill'),
    categoryBreakdown: document.getElementById('categoryBreakdown'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    backupJsonBtn: document.getElementById('backupJsonBtn'),
    importJsonBtn: document.getElementById('importJsonBtn'),
    importFileInput: document.getElementById('importFileInput'),
    clearDoneBtn: document.getElementById('clearDoneBtn'),
    toast: document.getElementById('toast')
  };

  const rp = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.remove('show'), 1800);
  }

  function setSheet(open) {
    els.sheetBackdrop.classList.toggle('open', open);
    els.sheetBackdrop.setAttribute('aria-hidden', String(!open));
    if (open) setTimeout(() => els.itemName.focus(), 60);
  }

  function switchTab(tab) {
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    document.querySelectorAll('.tab-btn[data-tab]').forEach((b) => b.classList.remove('active'));
    const targetView = document.getElementById(`view-${tab}`);
    const targetBtn = document.querySelector(`.tab-btn[data-tab="${tab}"]`);
    if (targetView) targetView.classList.add('active');
    if (targetBtn) targetBtn.classList.add('active');
    els.pageTitle.textContent = TITLES[tab] || 'List Belanja';
    render();
  }

  function renderCategoryPills() {
    els.categoryPills.innerHTML = CATEGORIES.map((cat) =>
      `<button type="button" class="cat-chip ${cat === categoryFilter ? 'active' : ''}" data-cat="${esc(cat)}">${esc(cat)}</button>`
    ).join('');
  }

  function render() {
    renderCategoryPills();
    const items = ShoppingStorage.load();

    const est = items.reduce((s, it) => s + (Number(it.qty) || 1) * (Number(it.price) || 0), 0);
    const bought = items
      .filter((it) => it.done)
      .reduce((s, it) => s + (Number(it.qty) || 1) * (Number(it.price) || 0), 0);
    const doneCount = items.filter((it) => it.done).length;
    const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

    els.topBadge.textContent = `${items.length} item`;
    els.totalEstimate.textContent = rp(est);
    els.totalBought.textContent = rp(bought);
    els.progressText.textContent = `${doneCount} dari ${items.length} item selesai`;
    els.progressPct.textContent = `${pct}%`;
    els.progressFill.style.width = `${pct}%`;

    // Budget view
    const budget = Number(localStorage.getItem(BUDGET_KEY)) || 0;
    if (document.activeElement !== els.budgetLimitInput) {
      els.budgetLimitInput.value = budget > 0 ? String(budget) : '';
    }
    if (budget > 0) {
      const bpct = Math.min(100, Math.round((est / budget) * 100));
      const diff = budget - est;
      els.budgetStatusText.textContent = diff >= 0 ? `Sisa ${rp(diff)}` : `Lebih ${rp(Math.abs(diff))}`;
      els.budgetPct.textContent = `${bpct}%`;
      els.budgetFill.style.width = `${bpct}%`;
    } else {
      els.budgetStatusText.textContent = 'Belum diatur';
      els.budgetPct.textContent = '0%';
      els.budgetFill.style.width = '0%';
    }

    // Breakdown kategori
    els.categoryBreakdown.innerHTML = CATEGORIES.slice(1).map((cat) => {
      const sum = items
        .filter((it) => it.category === cat)
        .reduce((s, it) => s + (Number(it.qty) || 1) * (Number(it.price) || 0), 0);
      const cpct = est > 0 ? Math.min(100, (sum / est) * 100) : 0;
      return `
        <div>
          <div class="break-top"><span>${esc(cat)}</span><strong>${rp(sum)}</strong></div>
          <div class="progress-track"><div class="progress-fill" style="width:${cpct.toFixed(1)}%"></div></div>
        </div>
      `;
    }).join('');

    // List
    const visible = items
      .filter((it) => statusFilter === 'all' || (statusFilter === 'done' ? it.done : !it.done))
      .filter((it) => categoryFilter === 'Semua' || it.category === categoryFilter)
      .sort((a, b) => Number(a.done) - Number(b.done) || (b.priority === 'urgent') - (a.priority === 'urgent') || b.id - a.id);

    if (!visible.length) {
      els.shoppingList.innerHTML = '<div class="empty-state">Belum ada item di sini. Ketuk tombol + di bawah.</div>';
      return;
    }

    els.shoppingList.innerHTML = visible.map((it) => {
      const subtotal = (Number(it.qty) || 1) * (Number(it.price) || 0);
      const meta = [it.category, `${it.qty}x`, it.note].filter(Boolean).join(' • ');
      return `
        <div class="row-item ${it.done ? 'done' : ''}">
          <button type="button" class="check-btn" data-id="${it.id}" aria-label="Tandai selesai">${it.done ? '✓' : ''}</button>
          <div class="row-main">
            <div class="row-title-line">
              <span class="row-title">${esc(it.name)}</span>
              ${it.priority === 'urgent' ? '<span class="badge-urgent">Penting</span>' : ''}
            </div>
            <div class="row-sub">${esc(meta)}</div>
          </div>
          <div class="row-right">
            <div class="row-price">${rp(subtotal)}</div>
            <button type="button" class="del-link" data-del="${it.id}">Hapus</button>
          </div>
        </div>
      `;
    }).join('');
  }

  document.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  els.openSheetBtn.addEventListener('click', () => setSheet(true));
  els.closeSheetBtn.addEventListener('click', () => setSheet(false));
  els.sheetBackdrop.addEventListener('click', (e) => {
    if (e.target === els.sheetBackdrop) setSheet(false);
  });

  document.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      statusFilter = btn.dataset.status;
      render();
    });
  });

  els.categoryPills.addEventListener('click', (e) => {
    const chip = e.target.closest('.cat-chip');
    if (!chip) return;
    categoryFilter = chip.dataset.cat;
    render();
  });

  els.saveBudgetBtn.addEventListener('click', () => {
    const val = Math.max(0, Number(els.budgetLimitInput.value) || 0);
    localStorage.setItem(BUDGET_KEY, String(val));
    render();
    showToast('Target budget disimpan');
  });

  els.itemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = els.itemName.value.trim();
    if (!name) return;

    const items = ShoppingStorage.load();
    items.push({
      id: Date.now(),
      name,
      category: els.itemCategory.value,
      priority: els.itemPriority.value,
      qty: Math.max(1, parseInt(els.itemQty.value, 10) || 1),
      price: Math.max(0, Number(els.itemPrice.value) || 0),
      note: els.itemNote.value.trim(),
      done: false
    });
    ShoppingStorage.save(items);

    els.itemForm.reset();
    els.itemQty.value = '1';
    setSheet(false);
    switchTab('list');
    showToast('Ditambahkan ke list');
  });

  els.shoppingList.addEventListener('click', (e) => {
    const check = e.target.closest('.check-btn');
    if (check) {
      const id = Number(check.dataset.id);
      ShoppingStorage.save(ShoppingStorage.load().map((it) => (it.id === id ? { ...it, done: !it.done } : it)));
      render();
      return;
    }

    const del = e.target.closest('.del-link');
    if (del) {
      const id = Number(del.dataset.del);
      ShoppingStorage.save(ShoppingStorage.load().filter((it) => it.id !== id));
      render();
      showToast('Item dihapus');
    }
  });

  els.clearDoneBtn.addEventListener('click', () => {
    ShoppingStorage.save(ShoppingStorage.load().filter((it) => !it.done));
    render();
    showToast('Item selesai dibersihkan');
  });

  els.exportCsvBtn.addEventListener('click', () => {
    const items = ShoppingStorage.load();
    const header = ['Status', 'Nama Barang', 'Kategori', 'Prioritas', 'Jumlah', 'Harga', 'Subtotal', 'Catatan'];
    const lines = items.map((it) => {
      const qty = Number(it.qty) || 1;
      const price = Number(it.price) || 0;
      return [it.done ? 'Selesai' : 'Belum', it.name, it.category, it.priority, qty, price, qty * price, it.note]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',');
    });
    const blob = new Blob(['\uFEFF' + [header.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'list_belanja.csv';
    a.click();
    showToast('CSV diunduh');
  });

  els.backupJsonBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(ShoppingStorage.load(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'backup_list_belanja.json';
    a.click();
    showToast('Backup JSON diunduh');
  });

  els.importJsonBtn.addEventListener('click', () => els.importFileInput.click());

  els.importFileInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed)) throw new Error();
      ShoppingStorage.save(parsed);
      render();
      showToast('Backup berhasil di-import');
    } catch {
      showToast('File JSON tidak valid');
    } finally {
      e.target.value = '';
    }
  });

  render();
})();
