import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  ChevronRight,
  ChevronDown,
  Plus,
  BookOpen,
} from 'lucide-react';
import type { FinancialReportSummary, LedgerStore, Product } from '../types';
import {
  formatIDR,
  formatNumber,
  getMovementTypeLabel,
  getProductStatus,
  movementToJournalEntry,
} from '../utils/accounting';

interface DashboardViewProps {
  store: LedgerStore;
  report: FinancialReportSummary;
  onOpenMovement: (mode: 'IN' | 'OUT', productId?: string) => void;
  onOpenFinance: () => void;
  onNavigate: (tab: 'inventory' | 'movements' | 'reports') => void;
}

function formatCompactIDR(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)}Jt`;
  if (abs >= 1_000) return `${sign}Rp ${Math.round(abs / 1_000)}Rb`;
  return `${sign}Rp ${abs}`;
}

const MiniSparkline: React.FC<{ points: number[]; color: string }> = ({
  points,
  color,
}) => {
  const safe = points.length >= 2 ? points : [0, ...points, 0];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const range = max - min || 1;
  const width = 96;
  const height = 28;
  const coords = safe.map((v, i) => {
    const x = (i / (safe.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 6) - 3;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(' ')}
      />
    </svg>
  );
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  store,
  report,
  onOpenMovement,
  onOpenFinance,
  onNavigate,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [expandedMovId, setExpandedMovId] = useState<string | null>(null);

  const lowStockProducts = useMemo(() => {
    return store.products
      .filter((p) => getProductStatus(p) !== 'AMAN')
      .sort((a, b) => a.stock - b.stock);
  }, [store.products]);

  const totalUnits = useMemo(
    () => store.products.reduce((acc, p) => acc + p.stock, 0),
    [store.products]
  );

  // Category inventory valuation breakdown
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    for (const p of store.products) {
      const val = Math.round(p.stock * p.avgCost);
      total += val;
      map.set(p.category, (map.get(p.category) ?? 0) + val);
    }
    const palette = ['#0F172A', '#1D4ED8', '#059669', '#D97706', '#64748B'];
    return Array.from(map.entries())
      .map(([category, value], idx) => ({
        category,
        value,
        pct: total > 0 ? (value / total) * 100 : 0,
        color: palette[idx % palette.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [store.products]);

  // Daily series for interactive SVG chart
  const dailySeries = useMemo(() => {
    const map = new Map<
      string,
      { date: string; inflowVal: number; outflowSales: number; grossProfit: number }
    >();

    for (const m of store.movements) {
      if (m.type === 'IN_CAPITAL') continue;
      const entry = map.get(m.date) || {
        date: m.date,
        inflowVal: 0,
        outflowSales: 0,
        grossProfit: 0,
      };
      if (m.type === 'IN_PURCHASE') {
        entry.inflowVal += m.totalAmount;
      } else if (m.type === 'OUT_SALE') {
        entry.outflowSales += m.totalAmount;
        entry.grossProfit += m.totalAmount - m.cogsAmount;
      }
      map.set(m.date, entry);
    }

    const sorted = Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-8);

    const maxVal = Math.max(
      100000,
      ...sorted.flatMap((d) => [d.inflowVal, d.outflowSales])
    );

    return { items: sorted, maxVal };
  }, [store.movements]);

  // Sparkline series from movements
  const salesSpark = useMemo(() => {
    const pts = dailySeries.items.map((d) => d.outflowSales);
    return pts.length >= 2 ? pts : [0, report.netSales];
  }, [dailySeries.items, report.netSales]);

  const stockSpark = useMemo(() => {
    const sorted = [...store.movements]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);
    let running = report.inventoryPhysicalValuation;
    const pts: number[] = [];
    for (let i = sorted.length - 1; i >= 0; i--) {
      pts.unshift(Math.max(0, running));
      const m = sorted[i];
      if (m.direction === 'IN') running -= m.totalAmount;
      else running += m.cogsAmount || m.totalAmount;
    }
    return pts.length >= 2 ? pts : [report.inventoryPhysicalValuation, report.inventoryPhysicalValuation];
  }, [store.movements, report.inventoryPhysicalValuation]);

  const cashSpark = useMemo(() => {
    const pts = dailySeries.items.map((d) => d.outflowSales - d.inflowVal);
    return pts.length >= 2 ? pts : [0, report.cashBalance];
  }, [dailySeries.items, report.cashBalance]);

  const recentMovements = useMemo(
    () => store.movements.slice(0, 6),
    [store.movements]
  );

  const cashFlowTotal = report.totalCashIn + report.totalCashOut;
  const cashInPct = cashFlowTotal > 0 ? (report.totalCashIn / cashFlowTotal) * 100 : 50;

  return (
    <div className="space-y-6">
      {/* Executive Focal Split: Dominant Net Profit Card + 3 Sparkline KPI Cards */}
      <section
        aria-label="Ringkasan Eksekutif"
        className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch"
      >
        {/* Focal Anchor Card (Dark Obsidian Slate) */}
        <div className="xl:col-span-5 bg-slate-900 text-white rounded-xl p-6 border border-slate-800 flex flex-col justify-between relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.07] pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at 85% 15%, #38bdf8 0%, transparent 55%)',
            }}
          />
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                Laba Bersih Otomatis (Periode Aktif)
              </span>
              <span className="text-xs font-mono tabular-nums text-emerald-400 font-medium">
                Margin {report.netMarginPct.toFixed(1)}%
              </span>
            </div>
            <p
              className={`text-3xl font-bold font-mono tabular-nums tracking-tight mt-2 ${
                report.netProfit >= 0 ? 'text-white' : 'text-rose-400'
              }`}
            >
              {formatIDR(report.netProfit)}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              Laba Kotor {formatIDR(report.grossProfit)} · Total Beban{' '}
              {formatIDR(report.totalExpenses)}
            </p>
          </div>

          <div className="relative mt-6 pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Rasio Arus Kas Periode</span>
              <span className="font-mono tabular-nums text-slate-200">
                Masuk {formatCompactIDR(report.totalCashIn)} / Keluar{' '}
                {formatCompactIDR(report.totalCashOut)}
              </span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden flex">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${cashInPct}%` }}
              />
              <div
                className="h-full bg-rose-500 transition-all duration-300"
                style={{ width: `${100 - cashInPct}%` }}
              />
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onOpenMovement('OUT')}
                className="px-3 py-1.5 text-xs font-medium text-slate-900 bg-white hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                + Catat Penjualan
              </button>
              <button
                type="button"
                onClick={onOpenFinance}
                className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                + Catat Beban
              </button>
            </div>
          </div>
        </div>

        {/* 3 Secondary Metric Cards with SVG Sparklines */}
        <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                Nilai Persediaan
              </span>
              <MiniSparkline points={stockSpark} color="#1D4ED8" />
            </div>
            <div className="mt-4">
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900">
                {formatIDR(report.inventoryPhysicalValuation)}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">
                {formatNumber(store.products.length)} SKU ·{' '}
                {formatNumber(totalUnits)} unit fisik
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="mt-4 pt-3 border-t border-slate-100 text-xs font-medium text-slate-700 hover:text-blue-700 flex items-center justify-between w-full"
            >
              <span>Kelola Stok</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                Penjualan Bersih
              </span>
              <MiniSparkline points={salesSpark} color="#16A34A" />
            </div>
            <div className="mt-4">
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900">
                {formatIDR(report.netSales)}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">
                HPP {formatCompactIDR(report.cogs)} · Margin{' '}
                <span className="font-mono tabular-nums text-emerald-700 font-medium">
                  {report.grossMarginPct.toFixed(1)}%
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('movements')}
              className="mt-4 pt-3 border-t border-slate-100 text-xs font-medium text-slate-700 hover:text-blue-700 flex items-center justify-between w-full"
            >
              <span>Riwayat Barang</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                Saldo Kas &amp; Bank
              </span>
              <MiniSparkline points={cashSpark} color="#0F172A" />
            </div>
            <div className="mt-4">
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900">
                {formatIDR(report.cashBalance)}
              </p>
              <p className="text-xs text-slate-500 mt-1.5">
                Piutang {formatCompactIDR(report.receivablesBalance)} · Hutang{' '}
                {formatCompactIDR(report.payablesBalance)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="mt-4 pt-3 border-t border-slate-100 text-xs font-medium text-slate-700 hover:text-blue-700 flex items-center justify-between w-full"
            >
              <span>Laporan Arus Kas</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Main Analytics Split: Interactive SVG Chart (8 cols) + Category & Low Stock (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive SVG Chart */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Arus Nilai Barang Masuk vs Penjualan Harian
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Arahkan kursor pada batang grafik untuk melihat detail pembelian, penjualan, dan margin kotor
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-slate-800 inline-block rounded-xs" />
                Pembelian Masuk
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-emerald-600 inline-block rounded-xs" />
                Penjualan Keluar
              </span>
            </div>
          </div>

          {dailySeries.items.length === 0 ? (
            <div className="py-20 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              Belum ada aktivitas pembelian atau penjualan barang untuk ditampilkan di grafik.
            </div>
          ) : (
            <div className="relative">
              {/* Hover Inspector Strip */}
              <div className="min-h-[36px] mb-2 px-3 py-1.5 bg-slate-50 border border-slate-200/80 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
                {hoveredIdx !== null && dailySeries.items[hoveredIdx] ? (
                  <>
                    <span className="font-mono font-semibold text-slate-900">
                      Tanggal {dailySeries.items[hoveredIdx].date}
                    </span>
                    <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                      <span className="text-slate-700">
                        Beli:{' '}
                        <strong>
                          {formatIDR(dailySeries.items[hoveredIdx].inflowVal)}
                        </strong>
                      </span>
                      <span className="text-emerald-700">
                        Jual:{' '}
                        <strong>
                          {formatIDR(dailySeries.items[hoveredIdx].outflowSales)}
                        </strong>
                      </span>
                      <span className="text-blue-700">
                        Laba Kotor:{' '}
                        <strong>
                          {formatIDR(dailySeries.items[hoveredIdx].grossProfit)}
                        </strong>
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="text-slate-500">
                      Total Penjualan Bersih:{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {formatIDR(report.netSales)}
                      </strong>
                    </span>
                    <span className="text-slate-500">
                      Laba Kotor:{' '}
                      <strong className="font-mono tabular-nums text-emerald-700">
                        {formatIDR(report.grossProfit)}
                      </strong>
                    </span>
                  </>
                )}
              </div>

              {/* SVG Chart */}
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 640 230"
                  className="w-full min-w-[460px] h-56 select-none"
                  role="img"
                  aria-label="Grafik perbandingan nilai pembelian dan penjualan barang"
                >
                  {/* Y-axis Gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = 190 - ratio * 165;
                    const labelVal = dailySeries.maxVal * ratio;
                    return (
                      <g key={ratio}>
                        <line
                          x1="58"
                          y1={y}
                          x2="628"
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray={ratio === 0 ? undefined : '3 3'}
                        />
                        <text
                          x="50"
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-mono"
                        >
                          {ratio === 0 ? '0' : formatCompactIDR(labelVal).replace('Rp ', '')}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars */}
                  {dailySeries.items.map((item, idx) => {
                    const slotW = 560 / dailySeries.items.length;
                    const centerX = 66 + idx * slotW + slotW / 2;
                    const barW = Math.min(20, slotW * 0.28);
                    const inH = Math.max(
                      item.inflowVal > 0 ? 4 : 0,
                      (item.inflowVal / dailySeries.maxVal) * 165
                    );
                    const outH = Math.max(
                      item.outflowSales > 0 ? 4 : 0,
                      (item.outflowSales / dailySeries.maxVal) * 165
                    );
                    const isHovered = hoveredIdx === idx;

                    return (
                      <g
                        key={item.date}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={centerX - slotW / 2}
                          y={16}
                          width={slotW}
                          height={180}
                          fill={isHovered ? '#F1F5F9' : 'transparent'}
                          rx="6"
                        />
                        {/* Purchase Bar */}
                        <rect
                          x={centerX - barW - 2}
                          y={190 - inH}
                          width={barW}
                          height={inH}
                          rx="3"
                          fill={isHovered ? '#0F172A' : '#334155'}
                        />
                        {/* Sale Bar */}
                        <rect
                          x={centerX + 2}
                          y={190 - outH}
                          width={barW}
                          height={outH}
                          rx="3"
                          fill={isHovered ? '#15803D' : '#16A34A'}
                        />
                        {/* X-Axis Label */}
                        <text
                          x={centerX}
                          y={212}
                          textAnchor="middle"
                          className={`text-[11px] font-mono ${
                            isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                          }`}
                        >
                          {item.date.slice(5)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-500">
              Neraca Saldo:{' '}
              <strong className="text-emerald-700 font-medium">
                {report.isBalanced ? 'Seimbang (Aset = Pasiva)' : 'Perlu Cek'}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              <span>Buka Laporan Keuangan Lengkap</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Right Panel: Category Breakdown + Low Stock Alerts */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Category Capital Breakdown */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Modal Persediaan per Kategori
              </h2>
              <span className="font-mono tabular-nums text-xs text-slate-500">
                {formatCompactIDR(report.inventoryPhysicalValuation)}
              </span>
            </div>

            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada stok tersedia.</p>
            ) : (
              <div className="space-y-3">
                {/* Stacked Ratio Strip */}
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                  {categoryBreakdown.map((c) => (
                    <div
                      key={c.category}
                      style={{ width: `${c.pct}%`, backgroundColor: c.color }}
                      title={`${c.category}: ${c.pct.toFixed(1)}%`}
                    />
                  ))}
                </div>
                <div className="space-y-2 pt-1">
                  {categoryBreakdown.slice(0, 4).map((c) => (
                    <div
                      key={c.category}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: c.color }}
                        />
                        <span className="text-slate-700 truncate">{c.category}</span>
                      </div>
                      <span className="font-mono tabular-nums text-slate-900 font-medium shrink-0">
                        {c.pct.toFixed(0)}% · {formatCompactIDR(c.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Low Stock Alerts */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Peringatan Stok Minimum
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('inventory')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                >
                  Semua SKU
                </button>
              </div>

              {lowStockProducts.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  Semua barang aman di atas stok minimum.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {lowStockProducts.slice(0, 4).map((p: Product) => {
                    const status = getProductStatus(p);
                    return (
                      <div
                        key={p.id}
                        className="py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {p.name}
                          </p>
                          <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
                            <AlertTriangle
                              className={`w-3 h-3 shrink-0 ${
                                status === 'HABIS' ? 'text-rose-600' : 'text-amber-600'
                              }`}
                            />
                            <span
                              className={`font-medium ${
                                status === 'HABIS' ? 'text-rose-700' : 'text-amber-700'
                              }`}
                            >
                              {status === 'HABIS' ? 'Habis' : 'Menipis'}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-mono tabular-nums text-slate-600">
                              {p.stock}/{p.minStock} {p.unit}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenMovement('IN', p.id)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0"
                        >
                          + Restock
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                Catat biaya listrik, sewa, atau gaji
              </span>
              <button
                type="button"
                onClick={onOpenFinance}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>Beban Kas</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Interactive Recent Movements with Expandable Auto-Journal */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Aktivitas Pemasukan &amp; Pengeluaran Barang Terbaru
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik baris transaksi untuk melihat jurnal akuntansi otomatis yang terbentuk
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('movements')}
            className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
          >
            Lihat Semua Riwayat
          </button>
        </div>

        {recentMovements.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Belum ada pergerakan barang yang tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                  <th className="py-2.5 px-6 whitespace-nowrap">Tanggal</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">No. Ref</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Jenis</th>
                  <th className="py-2.5 px-4">Barang</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Qty</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Nilai Transaksi</th>
                  <th className="py-2.5 px-6 text-right whitespace-nowrap">Jurnal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentMovements.map((m) => {
                  const isOpen = expandedMovId === m.id;
                  const jrn = isOpen ? movementToJournalEntry(m) : null;
                  return (
                    <React.Fragment key={m.id}>
                      <tr
                        onClick={() =>
                          setExpandedMovId(isOpen ? null : m.id)
                        }
                        className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-6 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {m.date}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500 whitespace-nowrap">
                          {m.referenceNo}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-medium ${
                              m.direction === 'IN'
                                ? 'text-emerald-700'
                                : 'text-rose-700'
                            }`}
                          >
                            {m.direction === 'IN' ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                            {getMovementTypeLabel(m.type)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">
                            {m.productName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {m.productSku} · {m.counterparty || 'Internal'}
                          </div>
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            m.direction === 'IN'
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {m.direction === 'IN' ? '+' : '-'}
                          {formatNumber(m.quantity)} {m.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                          {formatIDR(m.totalAmount)}
                        </td>
                        <td className="py-3 px-6 text-right whitespace-nowrap">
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
                        <tr className="bg-slate-50/90">
                          <td colSpan={7} className="px-6 py-3.5 border-t border-slate-200/70">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
                              <span className="font-semibold text-slate-800">
                                Jurnal Otomatis Terkait ({jrn.referenceNo})
                              </span>
                              <span className="text-slate-500">{jrn.description}</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                              {jrn.lines.map((line, idx) => (
                                <div
                                  key={`${jrn.id}-${idx}`}
                                  className="flex items-center justify-between bg-white border border-slate-200 rounded-md px-3 py-2"
                                >
                                  <div>
                                    <span className="font-mono text-slate-400 mr-1.5">
                                      {line.accountCode}
                                    </span>
                                    <span className="font-medium text-slate-800">
                                      {line.accountName}
                                    </span>
                                  </div>
                                  <span
                                    className={`font-mono tabular-nums font-semibold ${
                                      line.debit > 0
                                        ? 'text-slate-900'
                                        : 'text-emerald-700'
                                    }`}
                                  >
                                    {line.debit > 0
                                      ? `D ${formatIDR(line.debit)}`
                                      : `K ${formatIDR(line.credit)}`}
                                  </span>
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
      </section>
    </div>
  );
};
