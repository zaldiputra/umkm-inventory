import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Search, Plus, Pencil, Trash2, RotateCcw } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { ConfirmModal } from '../components/ConfirmModal';
import { apiFetch } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Supplier } from '../types';

export function SuppliersPage() {
  const { showToast } = useToast();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
      const res = await apiFetch<{ data: Supplier[] }>(`/suppliers${q}`);
      setSuppliers(res.data);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadSuppliers().catch(err => showToast(err.message, 'error'));
  }, [loadSuppliers, showToast]);

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setModalOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setEditingId(s.id);
    setName(s.name);
    setPhone(s.phone || '');
    setEmail(s.email || '');
    setAddress(s.address || '');
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(editingId ? `/suppliers/${editingId}` : '/suppliers', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim() || null,
          email: email.trim() || null,
          address: address.trim() || null,
        }),
      });
      setModalOpen(false);
      showToast(editingId ? 'Pemasok diperbarui.' : 'Pemasok ditambahkan.');
      await loadSuppliers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/suppliers/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      showToast('Pemasok dihapus.');
      await loadSuppliers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Layout title="Data Pemasok">
      <section className="bg-surface-card border border-surface-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative flex items-center w-72">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari nama, telepon, atau alamat..."
              className="w-full rounded-lg border border-surface-border pl-9 pr-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-surface-border text-xs font-semibold text-ink-muted hover:bg-surface-muted"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pemasok</span>
        </button>
      </section>

      <section className="bg-surface-card border border-surface-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-muted border-b border-surface-border text-xs font-semibold text-ink-muted">
              <tr>
                <th className="px-4 py-3">Nama Pemasok</th>
                <th className="px-4 py-3">No. Telepon</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Alamat</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border text-sm">
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-ink-muted">Memuat data pemasok...</td></tr>
              ) : suppliers.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-ink-muted">Tidak ada data pemasok.</td></tr>
              ) : (
                suppliers.map(s => (
                  <tr key={s.id} className="hover:bg-surface-muted/50">
                    <td className="px-4 py-3.5 font-semibold">{s.name}</td>
                    <td className="px-4 py-3.5 tabular-nums">{s.phone || '-'}</td>
                    <td className="px-4 py-3.5 text-ink-muted">{s.email || '-'}</td>
                    <td className="px-4 py-3.5 text-ink-muted">{s.address || '-'}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => openEdit(s)} className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-muted hover:text-primary" aria-label="Edit">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(s)} className="p-1.5 rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-700" aria-label="Hapus">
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

      <Modal open={modalOpen} title={editingId ? 'Edit Pemasok' : 'Tambah Pemasok'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Nama Pemasok</span>
            <input type="text" required value={name} onChange={e => setName(e.target.value)} placeholder="Contoh: CV Sumber Makmur" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">No. Telepon</span>
              <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="0812-xxxx-xxxx" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold">Email</span>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="order@pemasok.id" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Alamat</span>
            <textarea rows={2} value={address} onChange={e => setAddress(e.target.value)} placeholder="Alamat lengkap..." className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <footer className="flex justify-end gap-2.5 pt-2 border-t border-surface-border">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-surface-border text-sm font-semibold">Batal</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold">Simpan Pemasok</button>
          </footer>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        message={`Hapus pemasok "${deleteTarget?.name || ''}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </Layout>
  );
}
