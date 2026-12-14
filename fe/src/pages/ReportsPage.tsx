import { useCallback, useEffect, useState } from 'react';
import { Printer, Download, RotateCcw } from 'lucide-react';
import { Layout } from '../components/Layout';
import { apiFetch, formatDateId, formatNumber } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { InventoryReportRow } from '../types';

export function ReportsPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<InventoryReportRow[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set('start_date', startDate);
      if (endDate) params.set('end_date', endDate);
      const res = await apiFetch<{ data: InventoryReportRow[] }>(`/reports/inventory?${params.toString()}`);
      setRows(res.data);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadReport().catch(err => showToast(err.message, 'error'));
  }, [loadReport, showToast]);

  const handleExportCsv = () => {
    if (!rows.length) {
      showToast('Tidak ada data untuk diekspor.', 'error');
      return;
    }

    const headers = ['Kode', 'Nama Barang', 'Kategori', 'Satuan', 'Total Masuk', 'Total Keluar', 'Stok Akhir', 'Stok Minimum', 'Status'];
    const csvRows = rows.map(r => [
      r.code,
      `"${(r.name || '').replace(/"/g, '""')}"`,
      `"${(r.category || '-').replace(/"/g, '""')}"`,
      r.unit,
      r.total_in,
      r.total_out,
      r.current_stock,
      r.minimum_stock,
      r.is_low_stock ? 'Menipis' : 'Aman',
    ].join(','));

    const csvContent = '\uFEFF' + [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-persediaan-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Laporan CSV berhasil diunduh.');
  };

  const sumIn = rows.reduce((acc, r) => acc + r.total_in, 0);
  const sumOut = rows.reduce((acc, r) => acc + r.total_out, 0);
  const sumStock = rows.reduce((acc, r) => acc + r.current_stock, 0);

  return (
    <Layout title="Laporan Persediaan">
      <div className="hidden print:block border-b-2 border-ink pb-3 mb-2">
        <h1 className="font-headline text-xl font-bold">Laporan Mutasi &amp; Stok Persediaan Barang UMKM</h1>
        <p className="text-xs text-ink-muted mt-1">
          {startDate || endDate
            ? `Periode: ${startDate ? formatDateId(startDate) : 'Awal'} s.d. ${endDate ? formatDateId(endDate) : 'Sekarang'}`
            : 'Periode: Semua Transaksi'}
        </p>
      </div>

      <section className="no-print bg-surface-card border border-surface-border rounded-xl p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-muted">Tanggal Mulai</span>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-ink-muted">Tanggal Akhir</span>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="rounded-lg border border-surface-border px-3 py-2 text-sm" />
          </label>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => { setStartDate(''); setEndDate(''); }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-surface-border text-xs font-semibold text-ink-muted hover:bg-surface-muted"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-surface-border bg-surface-card hover:bg-surface-muted text-sm font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>Unduh CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover text-sm font-semibold"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-card border border-surface-border rounded-xl p-4">
          <p className="text-xs font-semibold text-ink-muted">Total Barang Masuk (Periode)</p>
          <p className="font-headline text-2xl font-bold text-emerald-700 tabular-nums mt-1">+{formatNumber(sumIn)}</p>
        </div>
        <div className="bg-surface-card border border-surface-border rounded-xl p-4">
          <p className="text-xs font-semibold text-ink-muted">Total Barang Keluar (Periode)</p>
          <p className="font-headline text-2xl font-bold text-red-700 tabular-nums mt-1">-{formatNumber(sumOut)}</p>
        </div>
        <div className="bg-surface-card border border-surface-border rounded-xl p-4">
          <p className="text-xs font-semibold text-ink-muted">Total Stok Akhir Saat Ini</p>
          <p className="font-headline text-2xl font-bold text-ink tabular-nums mt-1">{formatNumber(sumStock)}</p>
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
                <th className="px-4 py-3 text-right">Total Masuk</th>
                <th className="px-4 py-3 text-right">Total Keluar</th>
                <th className="px-4 py-3 text-right">Stok Akhir</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border text-sm">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-6 text-center text-ink-muted">Memuat laporan...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-6 text-center text-ink-muted">Tidak ada data barang.</td></tr>
              ) : (
                rows.map(r => (
                  <tr key={r.id} className="hover:bg-surface-muted/50">
                    <td className="px-4 py-3.5 font-mono text-xs">{r.code}</td>
                    <td className="px-4 py-3.5 font-medium">{r.name}</td>
                    <td className="px-4 py-3.5 text-ink-muted">{r.category || '-'}</td>
                    <td className="px-4 py-3.5 text-ink-muted">{r.unit}</td>
                    <td className="px-4 py-3.5 text-right font-semibold text-emerald-700 tabular-nums">+{formatNumber(r.total_in)}</td>
                    <td className="px-4 py-3.5 text-right font-semibold text-red-700 tabular-nums">-{formatNumber(r.total_out)}</td>
                    <td className="px-4 py-3.5 text-right font-bold tabular-nums">{formatNumber(r.current_stock)}</td>
                    <td className="px-4 py-3.5">
                      {r.is_low_stock ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-xs font-semibold">Menipis</span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">Aman</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </Layout>
  );
}
