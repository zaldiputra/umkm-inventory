import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { Modal } from '../components/Modal';
import { ConfirmModal } from '../components/ConfirmModal';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { User } from '../types';

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'owner' | 'admin'>('admin');
  const [password, setPassword] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ data: User[] }>('/users');
      setUsers(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser?.role === 'owner') {
      loadUsers().catch(err => showToast(err.message, 'error'));
    }
  }, [currentUser?.role, loadUsers, showToast]);

  if (currentUser?.role !== 'owner') {
    return <Navigate to="/dashboard" replace />;
  }

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setEmail('');
    setRole('admin');
    setPassword('');
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditingId(u.id);
    setName(u.name);
    setEmail(u.email);
    setRole(u.role);
    setPassword('');
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, string> = {
        name: name.trim(),
        email: email.trim(),
        role,
      };
      if (password) payload.password = password;

      await apiFetch(editingId ? `/users/${editingId}` : '/users', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      setModalOpen(false);
      showToast(editingId ? 'Pengguna diperbarui.' : 'Pengguna ditambahkan.');
      await loadUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/users/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      showToast('Pengguna dihapus.');
      await loadUsers();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Layout title="Manajemen Pengguna">
      <section className="bg-surface-card border border-surface-border rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">Kelola akun Owner dan Admin yang berhak mengakses sistem persediaan.</p>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pengguna</span>
        </button>
      </section>

      <section className="bg-surface-card border border-surface-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-surface-muted border-b border-surface-border text-xs font-semibold text-ink-muted">
              <tr>
                <th className="px-4 py-3">Nama Lengkap</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Hak Akses (Role)</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border text-sm">
              {loading ? (
                <tr><td colSpan={4} className="px-4 py-6 text-center text-ink-muted">Memuat data pengguna...</td></tr>
              ) : (
                users.map(u => (
                  <tr key={u.id} className="hover:bg-surface-muted/50">
                    <td className="px-4 py-3.5 font-semibold">{u.name}</td>
                    <td className="px-4 py-3.5 text-ink-muted">{u.email}</td>
                    <td className="px-4 py-3.5">
                      {u.role === 'owner' ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">Owner</span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-muted text-ink-muted text-xs font-semibold">Admin</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => openEdit(u)} className="p-1.5 rounded-lg text-ink-muted hover:bg-surface-muted hover:text-primary" aria-label="Edit">
                          <Pencil className="w-4 h-4" />
                        </button>
                        {u.id !== currentUser?.id && (
                          <button type="button" onClick={() => setDeleteTarget(u)} className="p-1.5 rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-700" aria-label="Hapus">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <Modal open={modalOpen} title={editingId ? 'Edit Pengguna' : 'Tambah Pengguna'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Nama Lengkap</span>
            <input type="text" required value={name} onChange={e => setName(e.target.value)} placeholder="Nama pengelola..." className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Email</span>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@umkm.test" className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">Hak Akses (Role)</span>
            <select value={role} onChange={e => setRole(e.target.value as 'owner' | 'admin')} className="rounded-lg border border-surface-border px-3 py-2 text-sm">
              <option value="admin">Admin Gudang</option>
              <option value="owner">Owner (Pemilik Usaha)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold">
              {editingId ? 'Password Baru (kosongkan jika tidak diubah)' : 'Password'}
            </span>
            <input
              type="password"
              minLength={6}
              required={!editingId}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="rounded-lg border border-surface-border px-3 py-2 text-sm"
            />
          </label>
          <footer className="flex justify-end gap-2.5 pt-2 border-t border-surface-border">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-surface-border text-sm font-semibold">Batal</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold">Simpan</button>
          </footer>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        message={`Hapus akun "${deleteTarget?.name || ''}" (${deleteTarget?.email || ''})?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </Layout>
  );
}
