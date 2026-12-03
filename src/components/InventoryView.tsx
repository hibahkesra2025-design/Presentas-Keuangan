import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Download,
  Pencil,
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { Product } from '../types';
import { formatIDR, formatNumber, getProductStatus } from '../utils/accounting';

interface InventoryViewProps {
  products: Product[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onQuickMovement: (mode: 'IN' | 'OUT' | 'ADJUST', productId: string) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  onAddProduct,
  onEditProduct,
  onQuickMovement,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AMAN' | 'MENIPIS' | 'HABIS'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category));
    return Array.from(set).sort();
  }, [products]);

  const counts = useMemo(() => {
    return products.reduce(
      (acc, p) => {
        const s = getProductStatus(p);
        acc[s] += 1;
        acc.totalVal += Math.round(p.stock * p.avgCost);
        return acc;
      },
      { AMAN: 0, MENIPIS: 0, HABIS: 0, totalVal: 0 }
    );
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      const status = getProductStatus(p);
      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, statusFilter, categoryFilter]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, p) => {
        acc.units += p.stock;
        acc.valuation += Math.round(p.stock * p.avgCost);
        return acc;
      },
      { units: 0, valuation: 0 }
    );
  }, [filtered]);

  const handleExportCSV = () => {
    const headers = [
      'SKU',
      'Nama Barang',
      'Kategori',
      'Satuan',
      'Stok Saat Ini',
      'Stok Minimum',
      'HPP Rata-rata',
      'Harga Jual',
      'Nilai Persediaan',
      'Status',
    ];
    const rows = filtered.map((p) => [
      p.sku,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.category.replace(/"/g, '""')}"`,
      p.unit,
      p.stock,
      p.minStock,
      Math.round(p.avgCost),
      Math.round(p.sellPrice),
      Math.round(p.stock * p.avgCost),
      getProductStatus(p),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `stok-barang-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Compact Inventory Health Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 divide-x divide-slate-200">
        <div className="px-5 py-3.5">
          <span className="text-xs text-slate-500 block">Total Valuasi Gudang</span>
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5 block">
            {formatIDR(counts.totalVal)}
          </span>
        </div>
        <div className="px-5 py-3.5">
          <span className="text-xs text-slate-500 block">Stok Aman</span>
          <span className="text-lg font-bold font-mono tabular-nums text-emerald-700 mt-0.5 block">
            {counts.AMAN} SKU
          </span>
        </div>
        <div className="px-5 py-3.5">
          <span className="text-xs text-slate-500 block">Perlu Restock (Menipis)</span>
          <span className="text-lg font-bold font-mono tabular-nums text-amber-600 mt-0.5 block">
            {counts.MENIPIS} SKU
          </span>
        </div>
        <div className="px-5 py-3.5">
          <span className="text-xs text-slate-500 block">Stok Kosong (Habis)</span>
          <span className="text-lg font-bold font-mono tabular-nums text-rose-600 mt-0.5 block">
            {counts.HABIS} SKU
          </span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-xs min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari SKU atau nama barang..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:border-slate-900"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter kategori"
            className="h-9 px-3 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:border-slate-900"
          >
            <option value="ALL">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                { id: 'ALL', label: 'Semua' },
                { id: 'AMAN', label: 'Aman' },
                { id: 'MENIPIS', label: 'Menipis' },
                { id: 'HABIS', label: 'Habis' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={onAddProduct}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Barang</span>
          </button>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              Tidak ada barang yang cocok dengan filter saat ini
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Tambahkan barang baru ke master stok atau ubah kata kunci pencarian Anda.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onAddProduct}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Barang Baru</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="py-3 px-5 whitespace-nowrap">SKU</th>
                  <th className="py-3 px-4">Nama Barang &amp; Kategori</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Stok &amp; Level</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">HPP Rata-rata</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Harga Jual</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Nilai Persediaan</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((p) => {
                  const status = getProductStatus(p);
                  const valuation = Math.round(p.stock * p.avgCost);
                  const maxRef = Math.max(p.minStock * 3, p.stock, 1);
                  const levelPct = Math.min(100, Math.round((p.stock / maxRef) * 100));
                  const barColor =
                    status === 'HABIS'
                      ? 'bg-rose-500'
                      : status === 'MENIPIS'
                      ? 'bg-amber-500'
                      : 'bg-emerald-600';

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                        {p.sku}
                      </td>
                      <td className="py-3 px-4 min-w-[220px]">
                        <div className="font-medium text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-500">
                          {p.category} · Min {formatNumber(p.minStock)} {p.unit}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="font-mono tabular-nums font-semibold text-slate-900">
                          {formatNumber(p.stock)} {p.unit}
                        </div>
                        <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden ml-auto mt-1">
                          <div
                            className={`h-full ${barColor}`}
                            style={{ width: `${levelPct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatIDR(p.avgCost)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {formatIDR(p.sellPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatIDR(valuation)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {status === 'AMAN' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Aman</span>
                          </span>
                        )}
                        {status === 'MENIPIS' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>Menipis</span>
                          </span>
                        )}
                        {status === 'HABIS' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Habis</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onQuickMovement('IN', p.id)}
                            title="Barang Masuk"
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded border border-slate-200 whitespace-nowrap shrink-0"
                          >
                            <ArrowDownLeft className="w-3 h-3" />
                            <span>Masuk</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickMovement('OUT', p.id)}
                            disabled={p.stock <= 0}
                            title="Barang Keluar"
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded border border-slate-200 disabled:opacity-40 whitespace-nowrap shrink-0"
                          >
                            <ArrowUpRight className="w-3 h-3" />
                            <span>Keluar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditProduct(p)}
                            title="Edit Barang"
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded border border-slate-200"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900">
                  <td colSpan={2} className="py-3 px-5">
                    Total ({formatNumber(filtered.length)} SKU ditampilkan)
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatNumber(totals.units)} unit
                  </td>
                  <td colSpan={2} />
                  <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatIDR(totals.valuation)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
