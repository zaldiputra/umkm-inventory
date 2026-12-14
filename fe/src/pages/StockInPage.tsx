import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, RotateCcw } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { ConfirmModal } from '../components/ConfirmModal';
import { apiFetch, formatDateId, formatNumber } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Item, StockIn, Supplier } from '../types';

export function StockInPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<StockIn[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [itemId, setItemId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [quantity, setQuantity] = useState(10);
  const [notes, setNotes] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<StockIn | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set('start_date', startDate);
      if (endDate) params.set('end_date', endDate);
      const res = await apiFetch<{ data: StockIn[] }>(`/stock-ins?${params.toString()}`);
      setRows(res.data);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadRows().catch(err => showToast(err.message, 'error'));
  }, [loadRows, showToast]);

  const openModal = async () => {
    try {
      const [itemsRes, supRes] = await Promise.all([
        apiFetch<{ data: Item[] }>('/items'),
        apiFetch<{ data: Supplier[] }>('/suppliers'),
      ]);
      setItems(itemsRes.data);
      setSuppliers(supRes.data);
      setTxDate(new Date().toISOString().slice(0, 10));
      setItemId(itemsRes.data[0] ? String(itemsRes.data[0].id) : '');
      setSupplierId('');
      setQuantity(10);
      setNotes('');
      setModalOpen(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat opsi.', 'error');
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/stock-ins', {
        method: 'POST',
        body: JSON.stringify({
          transaction_date: txDate,
          item_id: Number(itemId),
          supplier_id: supplierId ? Number(supplierId) : null,
          quantity: Number(quantity),
          notes: notes.trim() || null,
        }),
      });
      setModalOpen(false);
      showToast('Barang masuk dicatat dan stok bertambah.');
      await loadRows();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/stock-ins/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      showToast('Transaksi dihapus.');
      await loadRows();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Layout title="Transaksi Barang Masuk">
      <section className="bg-surface-card border border-surface-border rounded-xl p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-muted">Dari Tanggal</span>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-muted">Sampai Tanggal</span>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => { setStartDate(''); setEndDate(''); }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-surface-border text-xs font-semibold text-ink-muted hover:bg-surface-muted"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Catat Barang Masuk</span>
        </button>
      </section>

      <section className="bg-surface-card border border-surface-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-muted border-b border-surface-border text-xs font-semibold text-ink-muted">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Kode &amp; Nama Barang</th>
                <th className="px-4 py-3">Pemasok</th>
                <th className="px-4 py-3 text-right">Jumlah Masuk</th>
                <th className="px-4 py-3">Dicatat Oleh</th>
                <th className="px-4 py-3">Catatan</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border text-sm">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-6 text-center text-ink-muted">Memuat data transaksi...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-6 text-center text-ink-muted">Belum ada transaksi barang masuk.</td></tr>
              ) : (
                rows.map(r => (
                  <tr key={r.id} className="hover:bg-surface-muted/50">
                    <td className="px-4 py-3.5 text-ink-muted tabular-nums">{formatDateId(r.transaction_date)}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs text-ink-muted mr-1.5">{r.item?.code}</span>
                      <span className="font-medium">{r.item?.name || '-'}</span>
                    </td>
                    <td className="px-4 py-3.5 text-ink-muted">{r.supplier?.name || '-'}</td>
                    <td className="px-4 py-3.5 text-right font-semibold text-emerald-700 tabular-nums">+{formatNumber(r.quantity)} {r.item?.unit}</td>
                    <td className="px-4 py-3.5">{r.user?.name || '-'}</td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted">{r.notes || '-'}</td>
                    <td className="px-4 py-3.5 text-right">
                      <button type="button" onClick={() => setDeleteTarget(r)} className="p-1.5 rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-700" aria-label="Hapus">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Modal open={modalOpen} title="Catat Barang Masuk" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Tanggal</span>
            <input type="date" required value={txDate} onChange={e => setTxDate(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Barang</span>
            <select required value={itemId} onChange={e => setItemId(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              {items.map(i => (
                <option key={i.id} value={i.id}>{i.code} — {i.name} (Stok: {formatNumber(i.current_stock)} {i.unit})</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Pemasok (Opsional)</span>
            <select value={supplierId} onChange={e => setSupplierId(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="">-- Tanpa Pemasok --</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Jumlah Masuk</span>
            <input type="number" min={1} required value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="rounded-lg border border-surface-border px-3 py-2 text-sm tabular-nums" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Catatan</span>
            <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Nomor faktur atau keterangan..." className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <footer className="flex justify-end gap-2.5 pt-2 border-t border-surface-border">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-surface-border text-sm font-semibold">Batal</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold">Simpan Transaksi</button>
          </footer>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        message={`Hapus transaksi masuk "${deleteTarget?.item?.name || ''}" (+${deleteTarget?.quantity || 0})? Stok barang akan dikurangi kembali.`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </Layout>
  );
}
