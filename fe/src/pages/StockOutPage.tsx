import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, AlertCircle, RotateCcw } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { ConfirmModal } from '../components/ConfirmModal';
import { apiFetch, formatDateId, formatNumber } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Item, StockOut } from '../types';

export function StockOutPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<StockOut[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [itemId, setItemId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [destination, setDestination] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<StockOut | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set('start_date', startDate);
      if (endDate) params.set('end_date', endDate);
      const res = await apiFetch<{ data: StockOut[] }>(`/stock-outs?${params.toString()}`);
      setRows(res.data);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadRows().catch(err => showToast(err.message, 'error'));
  }, [loadRows, showToast]);

  const selectedItem = items.find(i => String(i.id) === itemId);
  const clientOverStock = selectedItem ? quantity > selectedItem.current_stock : false;

  const openModal = async () => {
    try {
      const itemsRes = await apiFetch<{ data: Item[] }>('/items');
      setItems(itemsRes.data);
      setTxDate(new Date().toISOString().slice(0, 10));
      setItemId(itemsRes.data[0] ? String(itemsRes.data[0].id) : '');
      setQuantity(1);
      setDestination('');
      setNotes('');
      setFormError('');
      setModalOpen(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat barang.', 'error');
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (clientOverStock && selectedItem) {
      setFormError(`Stok ${selectedItem.name} saat ini hanya tersisa ${formatNumber(selectedItem.current_stock)} ${selectedItem.unit}.`);
      return;
    }

    try {
      await apiFetch('/stock-outs', {
        method: 'POST',
        body: JSON.stringify({
          transaction_date: txDate,
          item_id: Number(itemId),
          quantity: Number(quantity),
          destination: destination.trim() || null,
          notes: notes.trim() || null,
        }),
      });
      setModalOpen(false);
      showToast('Barang keluar dicatat dan stok berkurang.');
      await loadRows();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/stock-outs/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      showToast('Transaksi dihapus dan stok dikembalikan.');
      await loadRows();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Layout title="Transaksi Barang Keluar">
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
          <span>Catat Barang Keluar</span>
        </button>
      </section>

      <section className="bg-surface-card border border-surface-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-muted border-b border-surface-border text-xs font-semibold text-ink-muted">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Kode &amp; Nama Barang</th>
                <th className="px-4 py-3 text-right">Jumlah Keluar</th>
                <th className="px-4 py-3">Tujuan / Keterangan</th>
                <th className="px-4 py-3">Dicatat Oleh</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border text-sm">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-ink-muted">Memuat data transaksi...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-ink-muted">Belum ada transaksi barang keluar.</td></tr>
              ) : (
                rows.map(r => (
                  <tr key={r.id} className="hover:bg-surface-muted/50">
                    <td className="px-4 py-3.5 text-ink-muted tabular-nums">{formatDateId(r.transaction_date)}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs text-ink-muted mr-1.5">{r.item?.code}</span>
                      <span className="font-medium">{r.item?.name || '-'}</span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-red-700 tabular-nums">-{formatNumber(r.quantity)} {r.item?.unit}</td>
                    <td className="px-4 py-3.5 text-ink-muted">{r.destination || r.notes || '-'}</td>
                    <td className="px-4 py-3.5">{r.user?.name || '-'}</td>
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

      <Modal open={modalOpen} title="Catat Barang Keluar" onClose={() => setModalOpen(false)}>
        {(clientOverStock || formError) && (
          <div role="alert" className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 text-red-900 border border-red-200 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <div>
              <p className="font-semibold">Jumlah keluar melebihi stok tersedia</p>
              <p className="mt-0.5">
                {formError || (selectedItem ? `Stok ${selectedItem.name} saat ini hanya tersisa ${formatNumber(selectedItem.current_stock)} ${selectedItem.unit}.` : '')}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Tanggal</span>
            <input type="date" required value={txDate} onChange={e => setTxDate(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Barang (Sisa Stok Tersedia)</span>
            <select required value={itemId} onChange={e => setItemId(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              {items.map(i => (
                <option key={i.id} value={i.id}>{i.code} — {i.name} (Sisa: {formatNumber(i.current_stock)} {i.unit})</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Jumlah Keluar</span>
            <input type="number" min={1} required value={quantity} onChange={e => setQuantity(Number(e.target.value))} className="rounded-lg border border-surface-border px-3 py-2 text-sm tabular-nums" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Tujuan</span>
            <input type="text" value={destination} onChange={e => setDestination(e.target.value)} placeholder="Contoh: Penjualan Harian / Produksi" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Catatan</span>
            <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Keterangan tambahan (opsional)..." className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <footer className="flex justify-end gap-2.5 pt-2 border-t border-surface-border">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-surface-border text-sm font-semibold">Batal</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold">Simpan Transaksi</button>
          </footer>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        message={`Hapus transaksi keluar "${deleteTarget?.item?.name || ''}" (-${deleteTarget?.quantity || 0})? Stok barang akan dikembalikan.`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </Layout>
  );
}
