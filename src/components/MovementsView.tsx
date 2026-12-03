import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  RefreshCw,
  BookOpen,
  ChevronDown,
} from 'lucide-react';
import type { StockMovement, StockMovementType } from '../types';
import {
  formatIDR,
  formatNumber,
  getMovementTypeLabel,
  movementToJournalEntry,
} from '../utils/accounting';

interface MovementsViewProps {
  movements: StockMovement[];
  onOpenMovement: (mode: 'IN' | 'OUT' | 'ADJUST') => void;
}

export const MovementsView: React.FC<MovementsViewProps> = ({
  movements,
  onOpenMovement,
}) => {
  const [search, setSearch] = useState('');
  const [dirFilter, setDirFilter] = useState<'ALL' | 'IN' | 'OUT'>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | StockMovementType>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements.filter((m) => {
      if (dirFilter !== 'ALL' && m.direction !== dirFilter) return false;
      if (typeFilter !== 'ALL' && m.type !== typeFilter) return false;
      if (startDate && m.date < startDate) return false;
      if (endDate && m.date > endDate) return false;
      if (!q) return true;
      return (
        m.productName.toLowerCase().includes(q) ||
        m.productSku.toLowerCase().includes(q) ||
        m.referenceNo.toLowerCase().includes(q) ||
        m.counterparty.toLowerCase().includes(q) ||
        m.notes.toLowerCase().includes(q)
      );
    });
  }, [movements, search, dirFilter, typeFilter, startDate, endDate]);

  const summary = useMemo(() => {
    return filtered.reduce(
      (acc, m) => {
        if (m.direction === 'IN') {
          acc.inUnits += m.quantity;
          acc.inVal += m.totalAmount;
        } else {
          acc.outUnits += m.quantity;
          acc.outVal += m.totalAmount;
        }
        return acc;
      },
      { inUnits: 0, inVal: 0, outUnits: 0, outVal: 0 }
    );
  }, [filtered]);

  const handleExportCSV = () => {
    const headers = [
      'Tanggal',
      'No Referensi',
      'Arah',
      'Jenis Transaksi',
      'SKU',
      'Nama Barang',
      'Qty',
      'Satuan',
      'Harga Satuan',
      'Total Nilai',
      'HPP',
      'Pembayaran',
      'Mitra',
      'Catatan',
    ];
    const rows = filtered.map((m) => [
      m.date,
      m.referenceNo,
      m.direction === 'IN' ? 'MASUK' : 'KELUAR',
      getMovementTypeLabel(m.type),
      m.productSku,
      `"${m.productName.replace(/"/g, '""')}"`,
      m.quantity,
      m.unit,
      Math.round(m.unitPrice),
      Math.round(m.totalAmount),
      Math.round(m.cogsAmount),
      m.paymentMethod,
      `"${m.counterparty.replace(/"/g, '""')}"`,
      `"${m.notes.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `riwayat-barang-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Compact Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="px-5 py-4">
          <span className="text-xs text-slate-500 block">Total Barang Masuk (Filter)</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold font-mono tabular-nums text-emerald-700">
              +{formatNumber(summary.inUnits)} unit
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {formatIDR(summary.inVal)}
            </span>
          </div>
        </div>
        <div className="px-5 py-4">
          <span className="text-xs text-slate-500 block">Total Barang Keluar (Filter)</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold font-mono tabular-nums text-rose-700">
              -{formatNumber(summary.outUnits)} unit
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {formatIDR(summary.outVal)}
            </span>
          </div>
        </div>
        <div className="px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs text-slate-500 block">Penyesuaian Stok</span>
            <span className="text-xs text-slate-700 font-medium mt-0.5 block">
              {formatNumber(filtered.length)} transaksi · Klik baris untuk jurnal
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenMovement('ADJUST')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Stok Opname</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari ref, SKU, barang, atau mitra..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                { id: 'ALL', label: 'Semua' },
                { id: 'IN', label: 'Barang Masuk' },
                { id: 'OUT', label: 'Barang Keluar' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDirFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  dirFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | StockMovementType)}
            aria-label="Filter jenis transaksi"
            className="h-9 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md focus:outline-none focus:border-slate-900"
          >
            <option value="ALL">Semua Jenis</option>
            <option value="IN_PURCHASE">Pembelian Stok</option>
            <option value="OUT_SALE">Penjualan Barang</option>
            <option value="IN_RETURN">Retur Penjualan</option>
            <option value="OUT_USAGE">Pemakaian / Rusak</option>
            <option value="IN_CAPITAL">Modal Awal Barang</option>
            <option value="ADJUSTMENT">Penyesuaian Stok</option>
          </select>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Tanggal mulai"
              className="h-9 px-2 text-xs font-mono bg-white border border-slate-200 rounded-md focus:outline-none focus:border-slate-900"
            />
            <span className="text-xs text-slate-400">–</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="Tanggal akhir"
              className="h-9 px-2 text-xs font-mono bg-white border border-slate-200 rounded-md focus:outline-none focus:border-slate-900"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Ekspor CSV</span>
        </button>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-900">
              Belum ada transaksi pemasukan atau pengeluaran yang sesuai filter
            </p>
            <p className="text-xs text-slate-500">
              Catat barang masuk atau barang keluar melalui tombol aksi di kanan atas.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="py-3 px-5 whitespace-nowrap">Tanggal &amp; Ref</th>
                  <th className="py-3 px-4 whitespace-nowrap">Jenis</th>
                  <th className="py-3 px-4">Barang &amp; Mitra</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Jumlah</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Harga / Unit</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total Nilai</th>
                  <th className="py-3 px-4 whitespace-nowrap">Metode</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Jurnal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((m) => {
                  const isOpen = expandedId === m.id;
                  const jrn = isOpen ? movementToJournalEntry(m) : null;
                  return (
                    <React.Fragment key={m.id}>
                      <tr
                        onClick={() => setExpandedId(isOpen ? null : m.id)}
                        className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-5 whitespace-nowrap">
                          <div className="font-mono tabular-nums text-xs text-slate-900">
                            {m.date}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            {m.referenceNo}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-medium ${
                              m.direction === 'IN' ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {m.direction === 'IN' ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                            <span>{getMovementTypeLabel(m.type)}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 min-w-[220px]">
                          <div className="font-medium text-slate-900">{m.productName}</div>
                          <div className="text-xs text-slate-500">
                            {m.productSku} · {m.counterparty || 'Internal'}
                            {m.notes ? ` · ${m.notes}` : ''}
                          </div>
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            m.direction === 'IN' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {m.direction === 'IN' ? '+' : '-'}
                          {formatNumber(m.quantity)} {m.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {formatIDR(m.unitPrice)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                          <div>{formatIDR(m.totalAmount)}</div>
                          {m.cogsAmount > 0 && (
                            <div className="text-[11px] text-slate-500">
                              HPP {formatIDR(m.cogsAmount)}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span
                            className={
                              m.paymentMethod === 'CREDIT'
                                ? 'font-medium text-amber-700'
                                : 'text-slate-600'
                            }
                          >
                            {m.paymentMethod === 'CASH'
                              ? 'Tunai / Kas'
                              : m.paymentMethod === 'CREDIT'
                              ? m.type === 'IN_PURCHASE'
                                ? 'Kredit (Hutang)'
                                : 'Tempo (Piutang)'
                              : 'Internal'}
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700">
                            <BookOpen className="w-3.5 h-3.5" />
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </span>
                        </td>
                      </tr>
                      {isOpen && jrn && (
                        <tr className="bg-slate-50">
                          <td colSpan={8} className="px-5 py-3.5 border-t border-slate-200/70">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
                              <span className="font-semibold text-slate-900">
                                Entri Jurnal Otomatis ({jrn.referenceNo})
                              </span>
                              <span className="text-slate-500">{jrn.description}</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                              {jrn.lines.map((line, idx) => (
                                <div
                                  key={`${jrn.id}-${idx}`}
                                  className="bg-white border border-slate-200 rounded-md px-3 py-2"
                                >
                                  <div className="text-[11px] font-mono text-slate-400">
                                    {line.accountCode}
                                  </div>
                                  <div className="font-medium text-slate-800 truncate">
                                    {line.accountName}
                                  </div>
                                  <div
                                    className={`font-mono tabular-nums font-semibold mt-1 ${
                                      line.debit > 0
                                        ? 'text-slate-900'
                                        : 'text-emerald-700'
                                    }`}
                                  >
                                    {line.debit > 0
                                      ? `Debit ${formatIDR(line.debit)}`
                                      : `Kredit ${formatIDR(line.credit)}`}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
