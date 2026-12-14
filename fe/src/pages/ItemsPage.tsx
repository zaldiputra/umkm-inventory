import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Search, Plus, Tag, Pencil, Trash2, History, RotateCcw, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { ConfirmModal } from '../components/ConfirmModal';
import { apiFetch, formatDateId, formatNumber } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Category, Item, ItemMutation } from '../types';

export function ItemsPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [itemCatId, setItemCatId] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [currentStock, setCurrentStock] = useState(0);
  const [minimumStock, setMinimumStock] = useState(5);
  const [description, setDescription] = useState('');
  const [newCatName, setNewCatName] = useState('');

  // Stock Card Modal state
  const [stockCardOpen, setStockCardOpen] = useState(false);
  const [stockCardItem, setStockCardItem] = useState<Item | null>(null);
  const [mutations, setMutations] = useState<ItemMutation[]>([]);
  const [stockCardLoading, setStockCardLoading] = useState(false);

  // Confirm Delete state
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    message: string;
    onConfirm: () => Promise<void>;
  }>({ open: false, message: '', onConfirm: async () => {} });
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    const res = await apiFetch<{ data: Category[] }>('/categories');
    setCategories(res.data);
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (categoryId) params.set('category_id', categoryId);
      if (lowOnly) params.set('low_stock', '1');
      const res = await apiFetch<{ data: Item[] }>(`/items?${params.toString()}`);
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, lowOnly]);

  useEffect(() => {
    loadCategories().catch(err => showToast(err.message, 'error'));
  }, [loadCategories, showToast]);

  useEffect(() => {
    loadItems().catch(err => showToast(err.message, 'error'));
  }, [loadItems, showToast]);

  const openAddItem = () => {
    setEditingId(null);
    setCode('');
    setName('');
    setItemCatId('');
    setUnit('pcs');
    setCurrentStock(0);
    setMinimumStock(5);
    setDescription('');
    setItemModalOpen(true);
  };

  const openEditItem = (item: Item) => {
    setEditingId(item.id);
    setCode(item.code);
    setName(item.name);
    setItemCatId(item.category_id ? String(item.category_id) : '');
    setUnit(item.unit);
    setCurrentStock(item.current_stock);
    setMinimumStock(item.minimum_stock);
    setDescription(item.description || '');
    setItemModalOpen(true);
  };

  const openStockCard = async (item: Item) => {
    setStockCardItem(item);
    setMutations([]);
    setStockCardOpen(true);
    setStockCardLoading(true);
    try {
      const res = await apiFetch<{ data: Item; mutations: ItemMutation[] }>(`/items/${item.id}`);
      setStockCardItem(res.data);
      setMutations(res.mutations);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat riwayat mutasi.', 'error');
    } finally {
      setStockCardLoading(false);
    }
  };

  const handleSaveItem = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(editingId ? `/items/${editingId}` : '/items', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify({
          code: code.trim(),
          name: name.trim(),
          category_id: itemCatId ? Number(itemCatId) : null,
          unit: unit.trim(),
          current_stock: Number(currentStock),
          minimum_stock: Number(minimumStock),
          description: description.trim() || null,
        }),
      });
      setItemModalOpen(false);
      showToast(editingId ? 'Barang diperbarui.' : 'Barang ditambahkan.');
      await loadItems();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    }
  };

  const askDeleteItem = (item: Item) => {
    setConfirmState({
      open: true,
      message: `Hapus barang "${item.name}" (${item.code})? Riwayat mutasi terkait barang ini juga akan terhapus.`,
      onConfirm: async () => {
        await apiFetch(`/items/${item.id}`, { method: 'DELETE' });
        showToast('Barang dihapus.');
        await loadItems();
      },
    });
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await apiFetch('/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      setNewCatName('');
      showToast('Kategori ditambahkan.');
      await loadCategories();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menambah kategori.', 'error');
    }
  };

  const askDeleteCategory = (c: Category) => {
    setConfirmState({
      open: true,
      message: `Hapus kategori "${c.name}"? Barang di kategori ini akan tetap ada tanpa kategori.`,
      onConfirm: async () => {
        await apiFetch(`/categories/${c.id}`, { method: 'DELETE' });
        showToast('Kategori dihapus.');
        await Promise.all([loadCategories(), loadItems()]);
      },
    });
  };

  const runConfirm = async () => {
    setDeleting(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(prev => ({ ...prev, open: false }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters = Boolean(search || categoryId || lowOnly);

  return (
    <Layout title="Data Barang & Kategori">
      <section className="bg-surface-card border border-surface-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
          <div className="relative flex items-center w-64">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari kode atau nama barang..."
              className="w-full rounded-lg border border-surface-border pl-9 pr-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          <select
            value={categoryId}
            onChange={e => setCategoryId(e.target.value)}
            aria-label="Filter Kategori"
            className="rounded-lg border border-surface-border px-3 py-2 text-sm focus:border-primary focus:outline-none"
          >
            <option value="">Semua Kategori</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none px-2 py-1.5 rounded-lg hover:bg-surface-muted text-sm">
            <input
              type="checkbox"
              checked={lowOnly}
              onChange={e => setLowOnly(e.target.checked)}
              className="rounded border-surface-border text-primary focus:ring-primary"
            />
            <span>Stok Menipis Saja</span>
          </label>

          {hasFilters && (
            <button
              type="button"
              onClick={() => { setSearch(''); setCategoryId(''); setLowOnly(false); }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-surface-border text-xs font-semibold text-ink-muted hover:bg-surface-muted"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-surface-border bg-surface-card hover:bg-surface-muted text-sm font-semibold"
          >
            <Tag className="w-4 h-4" />
            <span>Kelola Kategori</span>
          </button>
          <button
            type="button"
            onClick={openAddItem}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Barang</span>
          </button>
        </div>
      </section>

      <section className="bg-surface-card border border-surface-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-muted border-b border-surface-border text-xs font-semibold text-ink-muted">
              <tr>
                <th className="px-4 py-3">Kode</th>
                <th className="px-4 py-3">Nama Barang</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Satuan</th>
                <th className="px-4 py-3 text-right">Stok Saat Ini</th>
                <th className="px-4 py-3 text-right">Stok Minimum</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border text-sm">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-6 text-center text-ink-muted">Memuat data barang...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-6 text-center text-ink-muted">Tidak ada data barang ditemukan.</td></tr>
              ) : (
                items.map(item => (
                  <tr key={item.id} className="hover:bg-surface-muted/50">
                    <td className="px-4 py-3.5 font-mono text-xs">{item.code}</td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => openStockCard(item)}
                        className="font-semibold text-primary hover:underline text-left"
                        title="Lihat Kartu Stok / Riwayat Mutasi"
                      >
                        {item.name}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted">{item.category?.name || '-'}</td>
                    <td className="px-4 py-3.5 text-ink-muted">{item.unit}</td>
                    <td className={`px-4 py-3.5 text-right font-semibold tabular-nums ${item.is_low_stock ? 'text-red-700' : ''}`}>
                      {formatNumber(item.current_stock)}
                    </td>
                    <td className="px-4 py-3.5 text-right text-ink-muted tabular-nums">
                      {formatNumber(item.minimum_stock)}
                    </td>
                    <td className="px-4 py-3.5">
                      {item.is_low_stock ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-xs font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                          Menipis
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                          Aman
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => openStockCard(item)} className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-muted hover:text-primary" title="Kartu Stok" aria-label="Kartu Stok">
                          <History className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => openEditItem(item)} className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-muted hover:text-primary" aria-label="Edit">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => askDeleteItem(item)} className="p-1.5 rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-700" aria-label="Hapus">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Kartu Stok / Riwayat Mutasi */}
      <Modal
        open={stockCardOpen}
        title={stockCardItem ? `Kartu Stok: ${stockCardItem.name}` : 'Kartu Stok'}
        onClose={() => setStockCardOpen(false)}
        maxWidth="max-w-2xl"
      >
        {stockCardItem && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-3 bg-surface-muted rounded-lg p-3 text-xs">
              <div>
                <p className="text-ink-muted">Kode / Kategori</p>
                <p className="font-semibold mt-0.5 font-mono">{stockCardItem.code} • {stockCardItem.category?.name || '-'}</p>
              </div>
              <div>
                <p className="text-ink-muted">Stok Saat Ini</p>
                <p className="font-bold text-sm mt-0.5 tabular-nums">{formatNumber(stockCardItem.current_stock)} {stockCardItem.unit}</p>
              </div>
              <div>
                <p className="text-ink-muted">Batas Minimum</p>
                <p className="font-semibold text-sm mt-0.5 tabular-nums">{formatNumber(stockCardItem.minimum_stock)} {stockCardItem.unit}</p>
              </div>
            </div>

            <div className="border border-surface-border rounded-lg overflow-hidden max-h-72 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-surface-muted border-b border-surface-border font-semibold text-ink-muted sticky top-0">
                  <tr>
                    <th className="px-3 py-2.5">Tanggal</th>
                    <th className="px-3 py-2.5">Jenis</th>
                    <th className="px-3 py-2.5 text-right">Jumlah</th>
                    <th className="px-3 py-2.5">Pemasok / Tujuan</th>
                    <th className="px-3 py-2.5">Dicatat Oleh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {stockCardLoading ? (
                    <tr><td colSpan={5} className="px-3 py-5 text-center text-ink-muted">Memuat riwayat...</td></tr>
                  ) : mutations.length === 0 ? (
                    <tr><td colSpan={5} className="px-3 py-5 text-center text-ink-muted">Belum ada riwayat keluar-masuk untuk barang ini.</td></tr>
                  ) : (
                    mutations.map(m => (
                      <tr key={m.id}>
                        <td className="px-3 py-2.5 tabular-nums text-ink-muted">{formatDateId(m.transaction_date)}</td>
                        <td className="px-3 py-2.5">
                          {m.type === 'in' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <ArrowDownLeft className="w-3.5 h-3.5" /> Masuk
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                              <ArrowUpRight className="w-3.5 h-3.5" /> Keluar
                            </span>
                          )}
                        </td>
                        <td className={`px-3 py-2.5 text-right font-semibold tabular-nums ${m.type === 'in' ? 'text-emerald-700' : 'text-red-700'}`}>
                          {m.type === 'in' ? '+' : '-'}{formatNumber(m.quantity)} {stockCardItem.unit}
                        </td>
                        <td className="px-3 py-2.5 text-ink-muted">{m.party}</td>
                        <td className="px-3 py-2.5">{m.user_name}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={itemModalOpen} title={editingId ? 'Edit Barang' : 'Tambah Barang'} onClose={() => setItemModalOpen(false)} maxWidth="max-w-lg">
        <form onSubmit={handleSaveItem} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">Kode Barang</span>
              <input type="text" required value={code} onChange={e => setCode(e.target.value)} placeholder="BRG-005" className="rounded-lg border border-surface-border px-3 py-2 font-mono text-sm" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">Kategori</span>
              <select value={itemCatId} onChange={e => setItemCatId(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
                <option value="">-- Pilih Kategori --</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Nama Barang</span>
            <input type="text" required value={name} onChange={e => setName(e.target.value)} placeholder="Contoh: Kopi Arabika 250g" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">Satuan</span>
              <input type="text" required value={unit} onChange={e => setUnit(e.target.value)} placeholder="pcs / kg" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">Stok Saat Ini</span>
              <input type="number" min={0} required value={currentStock} onChange={e => setCurrentStock(Number(e.target.value))} className="rounded-lg border border-surface-border px-3 py-2 text-sm tabular-nums" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">Stok Minimum</span>
              <input type="number" min={0} required value={minimumStock} onChange={e => setMinimumStock(Number(e.target.value))} className="rounded-lg border border-surface-border px-3 py-2 text-sm tabular-nums" />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Deskripsi</span>
            <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} placeholder="Catatan singkat..." className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <footer className="flex justify-end gap-2.5 pt-2 border-t border-surface-border">
            <button type="button" onClick={() => setItemModalOpen(false)} className="px-4 py-2 rounded-lg border border-surface-border text-sm font-semibold">Batal</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold">Simpan Barang</button>
          </footer>
        </form>
      </Modal>

      <Modal open={catModalOpen} title="Kelola Kategori" onClose={() => setCatModalOpen(false)}>
        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            required
            value={newCatName}
            onChange={e => setNewCatName(e.target.value)}
            placeholder="Nama kategori baru..."
            className="flex-1 rounded-lg border border-surface-border px-3 py-2 text-sm"
          />
          <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold shrink-0">Tambah</button>
        </form>
        <ul className="divide-y divide-surface-border border border-surface-border rounded-lg max-h-60 overflow-y-auto text-sm">
          {categories.length === 0 ? (
            <li className="px-3.5 py-4 text-center text-ink-muted">Belum ada kategori.</li>
          ) : (
            categories.map(c => (
              <li key={c.id} className="px-3.5 py-2.5 flex items-center justify-between">
                <span>{c.name} <span className="text-xs text-ink-muted">({c.items_count ?? 0} barang)</span></span>
                <button type="button" onClick={() => askDeleteCategory(c)} className="text-ink-muted hover:text-red-700" aria-label="Hapus kategori">
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))
          )}
        </ul>
      </Modal>

      <ConfirmModal
        open={confirmState.open}
        message={confirmState.message}
        onConfirm={runConfirm}
        onCancel={() => setConfirmState(prev => ({ ...prev, open: false }))}
        loading={deleting}
      />
    </Layout>
  );
}
