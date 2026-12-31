(() => {
  const CATEGORIES = ['Semua', 'Skincare & Beauty', 'Cafe & Snacks', 'Home & Room', 'Outfit', 'Essentials'];
  let statusFilter = 'all';
  let categoryFilter = 'Semua';

  const els = {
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
    exportCsvBtn: document.getElementById('exportCsvBtn'),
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

    els.totalEstimate.textContent = rp(est);
    els.totalBought.textContent = rp(bought);
    els.progressText.textContent = `${doneCount} dari ${items.length} item selesai`;
    els.progressPct.textContent = `${pct}%`;
    els.progressFill.style.width = `${pct}%`;

    const visible = items
      .filter((it) => statusFilter === 'all' || (statusFilter === 'done' ? it.done : !it.done))
      .filter((it) => categoryFilter === 'Semua' || it.category === categoryFilter)
      .sort((a, b) => Number(a.done) - Number(b.done) || (b.priority === 'urgent') - (a.priority === 'urgent') || b.id - a.id);

    if (!visible.length) {
      els.shoppingList.innerHTML = '<div class="empty-state">Belum ada item di filter ini. Tap + Tambah.</div>';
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
    render();
    showToast('Ditambahkan ke list');
  });

  els.shoppingList.addEventListener('click', (e) => {
    const check = e.target.closest('.check-btn');
    if (check) {
      const id = Number(check.dataset.id);
      const items = ShoppingStorage.load().map((it) => (it.id === id ? { ...it, done: !it.done } : it));
      ShoppingStorage.save(items);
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
    const remaining = ShoppingStorage.load().filter((it) => !it.done);
    ShoppingStorage.save(remaining);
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

  render();
})();
