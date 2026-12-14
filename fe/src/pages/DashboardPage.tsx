import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Layers, Truck, AlertTriangle } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Layout } from '../components/Layout';
import { apiFetch, formatDateId, formatNumber } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { DashboardResponse } from '../types';

const CHART_COLORS = ['#001F34', '#15803D', '#B45309', '#42636B', '#6D28D9'];

export function DashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<DashboardResponse>('/dashboard')
      .then(setData)
      .catch(err => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const s = data?.summary;

  return (
    <Layout title="Dashboard">
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <article className="bg-surface-card border border-surface-border rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink-muted">Total Jenis Barang</h2>
            <span className="w-9 h-9 rounded-lg bg-surface-muted text-primary inline-flex items-center justify-center">
              <Package className="w-4 h-4" />
            </span>
          </header>
          <div>
            <p className="font-headline text-2xl font-bold tabular-nums">{s ? formatNumber(s.total_items) : '-'}</p>
            <p className="text-xs text-ink-muted mt-1">
              {s ? `Dalam ${formatNumber(s.total_categories)} kategori` : 'Memuat...'}
            </p>
          </div>
        </article>

        <article className="bg-surface-card border border-surface-border rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink-muted">Total Unit Stok</h2>
            <span className="w-9 h-9 rounded-lg bg-surface-muted text-primary inline-flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </span>
          </header>
          <div>
            <p className="font-headline text-2xl font-bold tabular-nums">{s ? formatNumber(s.total_stock_units) : '-'}</p>
            <p className="text-xs text-ink-muted mt-1">Total unit tersedia di gudang</p>
          </div>
        </article>

        <article className="bg-surface-card border border-surface-border rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink-muted">Total Pemasok</h2>
            <span className="w-9 h-9 rounded-lg bg-surface-muted text-primary inline-flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </span>
          </header>
          <div>
            <p className="font-headline text-2xl font-bold tabular-nums">{s ? formatNumber(s.total_suppliers) : '-'}</p>
            <p className="text-xs text-ink-muted mt-1">Mitra pemasok aktif</p>
          </div>
        </article>

        <article className="bg-amber-50 border border-amber-400 rounded-xl p-5 flex flex-col justify-between gap-3">
          <header className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-amber-900">Barang Stok Menipis</h2>
            <span className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 inline-flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </span>
          </header>
          <div>
            <p className="font-headline text-2xl font-bold text-red-700 tabular-nums">{s ? formatNumber(s.low_stock_count) : '-'}</p>
            <p className="text-xs text-amber-900 mt-1">Stok di bawah batas minimum</p>
          </div>
        </article>
      </section>

      {/* Grafik Tren & Komposisi Kategori */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-surface-card border border-surface-border rounded-xl p-5 flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-base font-bold text-ink">Tren Mutasi Stok (7 Hari Terakhir)</h2>
            <p className="text-xs text-ink-muted">Perbandingan jumlah unit barang masuk dan barang keluar harian.</p>
          </div>
          <div className="h-64 w-full">
            {loading ? (
              <div className="h-full rounded-lg bg-surface-muted animate-pulse" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.daily_mutations || []} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#42474D' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#42474D' }} allowDecimals={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="stock_in" name="Barang Masuk" fill="#15803D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="stock_out" name="Barang Keluar" fill="#BA1A1A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-surface-card border border-surface-border rounded-xl p-5 flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-base font-bold text-ink">Stok per Kategori</h2>
            <p className="text-xs text-ink-muted">Distribusi total unit stok berdasarkan kategori.</p>
          </div>
          <div className="h-64 w-full">
            {loading ? (
              <div className="h-full rounded-lg bg-surface-muted animate-pulse" />
            ) : !data?.stock_by_category.length ? (
              <div className="h-full flex items-center justify-center text-xs text-ink-muted">Belum ada data kategori.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.stock_by_category}
                    dataKey="total_stock"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {data.stock_by_category.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${formatNumber(Number(value ?? 0))} unit`} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-lg font-bold text-ink">Peringatan Stok Minimum</h2>
            <p className="text-xs text-ink-muted">Daftar barang yang perlu segera dilakukan pengadaan ulang.</p>
          </div>
          <Link to="/barang-masuk" className="text-sm font-semibold text-primary hover:underline shrink-0">
            Catat Stok Masuk
          </Link>
        </div>

        <div className="bg-surface-card border border-surface-border rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-muted border-b border-surface-border text-xs font-semibold text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Nama Barang</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3 text-right">Stok Saat Ini</th>
                  <th className="px-4 py-3 text-right">Batas Minimum</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border text-sm">
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-ink-muted">Memuat data...</td></tr>
                ) : !data || data.low_stock_items.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-ink-muted">Semua stok barang dalam kondisi aman.</td></tr>
                ) : (
                  data.low_stock_items.map(item => (
                    <tr key={item.id} className="hover:bg-surface-muted/50">
                      <td className="px-4 py-3.5 font-mono text-xs">{item.code}</td>
                      <td className="px-4 py-3.5 font-medium">{item.name}</td>
                      <td className="px-4 py-3.5 text-ink-muted">{item.category?.name || '-'}</td>
                      <td className="px-4 py-3.5 text-right font-semibold text-red-700 tabular-nums">
                        {formatNumber(item.current_stock)} {item.unit}
                      </td>
                      <td className="px-4 py-3.5 text-right text-ink-muted tabular-nums">
                        {formatNumber(item.minimum_stock)} {item.unit}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-600" />
                          Stok Menipis
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-headline text-lg font-bold text-ink">Riwayat Transaksi Terbaru</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="bg-surface-card border border-surface-border rounded-xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-surface-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                <h3 className="font-headline text-sm font-bold">5 Barang Masuk Terakhir</h3>
              </div>
              <Link to="/barang-masuk" className="text-xs font-semibold text-primary hover:underline">Lihat semua</Link>
            </div>
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-surface-muted border-b border-surface-border text-xs font-semibold text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5">Tanggal</th>
                  <th className="px-4 py-2.5">Barang</th>
                  <th className="px-4 py-2.5 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {data?.recent_stock_ins.length ? (
                  data.recent_stock_ins.map(row => (
                    <tr key={row.id}>
                      <td className="px-4 py-3 text-xs text-ink-muted tabular-nums">{formatDateId(row.transaction_date)}</td>
                      <td className="px-4 py-3">{row.item?.name || '-'}</td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-700 tabular-nums">+{formatNumber(row.quantity)}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={3} className="px-4 py-5 text-center text-xs text-ink-muted">Belum ada transaksi masuk.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="bg-surface-card border border-surface-border rounded-xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-surface-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
                <h3 className="font-headline text-sm font-bold">5 Barang Keluar Terakhir</h3>
              </div>
              <Link to="/barang-keluar" className="text-xs font-semibold text-primary hover:underline">Lihat semua</Link>
            </div>
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-surface-muted border-b border-surface-border text-xs font-semibold text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5">Tanggal</th>
                  <th className="px-4 py-2.5">Barang</th>
                  <th className="px-4 py-2.5 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {data?.recent_stock_outs.length ? (
                  data.recent_stock_outs.map(row => (
                    <tr key={row.id}>
                      <td className="px-4 py-3 text-xs text-ink-muted tabular-nums">{formatDateId(row.transaction_date)}</td>
                      <td className="px-4 py-3">{row.item?.name || '-'}</td>
                      <td className="px-4 py-3 text-right font-semibold text-red-700 tabular-nums">-{formatNumber(row.quantity)}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={3} className="px-4 py-5 text-center text-xs text-ink-muted">Belum ada transaksi keluar.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </Layout>
  );
}
