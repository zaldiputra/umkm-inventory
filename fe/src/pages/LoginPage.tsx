import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Package, Mail, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { token, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('owner@umkm.test');
  const [password, setPassword] = useState('password123');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (token) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-surface-muted">
      <div className="w-full max-w-md flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center shadow-sm">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-headline text-2xl font-bold text-ink">StokUsaha UMKM</h1>
            <p className="text-sm text-ink-muted mt-1">Sistem Informasi Manajemen Persediaan Barang</p>
          </div>
        </div>

        <section className="bg-surface-card border border-surface-border rounded-xl p-6 sm:p-8 flex flex-col gap-5 shadow-sm">
          <header>
            <h2 className="font-headline text-lg font-bold text-ink">Masuk ke Akun Anda</h2>
            <p className="text-xs text-ink-muted mt-1">Masukkan email dan password untuk mengelola stok usaha.</p>
          </header>

          {error && (
            <div role="alert" className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 text-red-900 border border-red-200 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-ink">Email</span>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="nama@umkm.test"
                  className="w-full rounded-lg border border-surface-border bg-white pl-10 pr-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-ink">Password</span>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3 pointer-events-none" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full rounded-lg border border-surface-border bg-white pl-10 pr-10 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 text-ink-muted hover:text-ink"
                  aria-label="Tampilkan password"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full py-2.5 rounded-lg bg-primary text-white hover:bg-primary-hover disabled:opacity-60 font-semibold text-sm transition-colors"
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>
        </section>

        <p className="text-center text-xs text-ink-muted">
          Demo: <span className="font-mono">owner@umkm.test</span> / <span className="font-mono">password123</span>
        </p>
      </div>
    </main>
  );
}
