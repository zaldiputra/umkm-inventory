import { ReactNode, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Truck,
  PackagePlus,
  PackageMinus,
  FileBarChart2,
  Users,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LayoutProps {
  title: string;
  children: ReactNode;
}

export function Layout({ title, children }: LayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/barang', label: 'Data Barang', icon: Package },
    { to: '/pemasok', label: 'Data Pemasok', icon: Truck },
    { to: '/barang-masuk', label: 'Barang Masuk', icon: PackagePlus },
    { to: '/barang-keluar', label: 'Barang Keluar', icon: PackageMinus },
    { to: '/laporan', label: 'Laporan Persediaan', icon: FileBarChart2 },
    ...(user?.role === 'owner'
      ? [{ to: '/pengguna', label: 'Manajemen Pengguna', icon: Users }]
      : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div>
        <div className="h-16 px-5 flex items-center justify-between border-b border-primary-hover">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-hover text-primary-light flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <p className="font-headline text-base font-bold text-white leading-tight">StokUsaha</p>
              <p className="text-xs text-primary-light/80 leading-tight">Inventori UMKM</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-white/80 hover:text-white"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="px-3 py-4 flex flex-col gap-1" aria-label="Navigasi Utama">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 flex items-center gap-3 text-sm transition-colors ${
                    isActive
                      ? 'bg-primary-hover text-white font-semibold'
                      : 'text-white/75 hover:bg-primary-hover/60 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="px-5 py-4 border-t border-primary-hover">
        <p className="text-xs text-primary-light/75">Sistem Persediaan UMKM</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex w-64 shrink-0 bg-primary text-white flex-col border-r border-primary-hover">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 bg-primary text-white flex flex-col h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print h-16 bg-surface-card border-b border-surface-border px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-surface-border text-ink hover:bg-surface-muted"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-headline text-lg font-bold text-ink">{title}</h1>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-sm font-semibold text-ink">{user?.name}</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
                {user?.role === 'owner' ? 'Owner' : 'Admin'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-surface-border bg-surface-card text-ink hover:bg-surface-muted text-xs font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
