import React, { useMemo, useState } from 'react';
import {
  Printer,
  Download,
  Plus,
  CheckCircle2,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import type { FinancialReportSummary, FinancialTransaction } from '../types';
import { formatIDR, getFinanceTypeLabel } from '../utils/accounting';

interface FinancialReportViewProps {
  companyName: string;
  report: FinancialReportSummary;
  finances: FinancialTransaction[];
  periodMode: 'MONTH' | 'ALL' | 'CUSTOM';
  periodStart: string;
  periodEnd: string;
  onChangePeriodMode: (mode: 'MONTH' | 'ALL' | 'CUSTOM') => void;
  onChangePeriodStart: (val: string) => void;
  onChangePeriodEnd: (val: string) => void;
  onOpenFinanceModal: () => void;
}

type ReportTab = 'INCOME' | 'CASHFLOW' | 'BALANCE' | 'JOURNAL';

export const FinancialReportView: React.FC<FinancialReportViewProps> = ({
  companyName,
  report,
  finances,
  periodMode,
  periodStart,
  periodEnd,
  onChangePeriodMode,
  onChangePeriodStart,
  onChangePeriodEnd,
  onOpenFinanceModal,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('INCOME');

  const periodLabel = useMemo(() => {
    if (periodMode === 'ALL') return 'Semua Periode';
    return `${report.periodStart || 'Awal'} s/d ${report.periodEnd || 'Sekarang'}`;
  }, [periodMode, report.periodStart, report.periodEnd]);

  const cashToDebtRatio = useMemo(() => {
    if (report.payablesBalance <= 0) return 'Bebas Hutang';
    return `${(report.cashBalance / report.payablesBalance).toFixed(1)}x`;
  }, [report.cashBalance, report.payablesBalance]);

  const handleExportReportCSV = () => {
    const lines: string[] = [
      `Laporan Keuangan Otomatis,${companyName}`,
      `Periode,${periodLabel}`,
      '',
      'LAPORAN LABA RUGI,Nominal (IDR)',
      `Penjualan Kotor,${report.grossSales}`,
      `Retur Penjualan,-${report.salesReturns}`,
      `Penjualan Bersih,${report.netSales}`,
      `Harga Pokok Penjualan (HPP),-${report.cogs}`,
      `Laba Kotor,${report.grossProfit}`,
      `Beban Operasional,-${report.operatingExpenses}`,
      `Beban Selisih & Penyusutan Stok,-${report.stockLossExpenses}`,
      `Laba Bersih,${report.netProfit}`,
      '',
      'LAPORAN ARUS KAS,Nominal (IDR)',
      `Kas Masuk Penjualan Tunai,${report.cashInSales}`,
      `Penerimaan Piutang Usaha,${report.cashInReceivables}`,
      `Setoran Modal Kas,${report.cashInCapital}`,
      `Kas Keluar Pembelian Stok,-${report.cashOutPurchases}`,
      `Pembayaran Hutang Usaha,-${report.cashOutPayables}`,
      `Pembayaran Beban Operasional,-${report.cashOutExpenses}`,
      `Prive Pemilik,-${report.cashOutOwnerDraw}`,
      `Arus Kas Bersih,${report.netCashFlow}`,
      '',
      'NERACA RINGKAS,Nominal (IDR)',
      `Kas & Bank,${report.cashBalance}`,
      `Piutang Usaha,${report.receivablesBalance}`,
      `Persediaan Barang Dagang,${report.inventoryLedgerBalance}`,
      `Total Aset,${report.totalAssets}`,
      `Hutang Usaha,${report.payablesBalance}`,
      `Modal Pemilik,${report.capitalBalance}`,
      `Laba Periode Berjalan,${report.cumulativeNetProfit}`,
      `Total Kewajiban & Ekuitas,${report.totalLiabilitiesAndEquity}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-keuangan-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const cashFlowMax = Math.max(1, report.totalCashIn, report.totalCashOut);
  const assetsMax = Math.max(1, report.totalAssets, report.totalLiabilitiesAndEquity);

  return (
    <div className="space-y-5 print-full">
      {/* 3-Column Financial Health Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 no-print">
        <div className="px-5 py-4">
          <span className="text-xs text-slate-500 block">Margin Laba Kotor (Gross Margin)</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
              {report.grossMarginPct.toFixed(1)}%
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {formatIDR(report.grossProfit)}
            </span>
          </div>
        </div>
        <div className="px-5 py-4">
          <span className="text-xs text-slate-500 block">Margin Laba Bersih (Net Margin)</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span
              className={`text-xl font-bold font-mono tabular-nums ${
                report.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {report.netMarginPct.toFixed(1)}%
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              {formatIDR(report.netProfit)}
            </span>
          </div>
        </div>
        <div className="px-5 py-4">
          <span className="text-xs text-slate-500 block">Cakupan Kas terhadap Hutang</span>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
              {cashToDebtRatio}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-600">
              Hutang {formatIDR(report.payablesBalance)}
            </span>
          </div>
        </div>
      </div>

      {/* Period & Export Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(
              [
                { id: 'MONTH', label: 'Bulan Ini' },
                { id: 'ALL', label: 'Semua Periode' },
                { id: 'CUSTOM', label: 'Rentang Tanggal' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangePeriodMode(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  periodMode === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {periodMode === 'CUSTOM' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={periodStart}
                onChange={(e) => onChangePeriodStart(e.target.value)}
                aria-label="Tanggal mulai laporan"
                className="h-9 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
              <span className="text-xs text-slate-400">s/d</span>
              <input
                type="date"
                value={periodEnd}
                onChange={(e) => onChangePeriodEnd(e.target.value)}
                aria-label="Tanggal akhir laporan"
                className="h-9 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenFinanceModal}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Catat Beban / Kas</span>
          </button>
          <button
            type="button"
            onClick={handleExportReportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak</span>
          </button>
        </div>
      </div>

      {/* Report Sheet Header + Sub-tabs */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {companyName}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Laporan Keuangan Otomatis · Periode:{' '}
              <span className="font-mono">{periodLabel}</span>
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md no-print overflow-x-auto">
            {(
              [
                { id: 'INCOME', label: 'Laba Rugi' },
                { id: 'CASHFLOW', label: 'Arus Kas' },
                { id: 'BALANCE', label: 'Neraca & Persediaan' },
                { id: 'JOURNAL', label: 'Jurnal Otomatis' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === t.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. LABA RUGI */}
        {activeTab === 'INCOME' && (
          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Laporan Laba Rugi (Income Statement)
              </h3>
              <table className="w-full text-sm border-collapse">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 text-slate-700">Pendapatan Penjualan Kotor</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {formatIDR(report.grossSales)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-600 pl-4">(-) Retur Penjualan</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-rose-700">
                      {report.salesReturns > 0
                        ? `(${formatIDR(report.salesReturns)})`
                        : formatIDR(0)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50/70 font-semibold">
                    <td className="py-2.5 px-2 text-slate-900">Penjualan Bersih</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-900">
                      {formatIDR(report.netSales)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-slate-600 pl-4">
                      (-) Harga Pokok Penjualan / HPP (Otomatis dari Stok Keluar)
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-rose-700">
                      ({formatIDR(report.cogs)})
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-semibold border-t border-slate-200">
                    <td className="py-3 px-2 text-slate-900">
                      Laba Kotor (Gross Profit · {report.grossMarginPct.toFixed(1)}%)
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-900">
                      {formatIDR(report.grossProfit)}
                    </td>
                  </tr>

                  <tr>
                    <td
                      colSpan={2}
                      className="pt-4 pb-1.5 text-xs font-semibold text-slate-500"
                    >
                      Beban Operasional &amp; Penyesuaian Persediaan
                    </td>
                  </tr>
                  {report.expenseByCategory.length === 0 &&
                  report.stockLossExpenses === 0 ? (
                    <tr>
                      <td className="py-2 text-slate-400 pl-4 text-xs" colSpan={2}>
                        Tidak ada beban tercatat pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    <>
                      {report.expenseByCategory.map((exp) => (
                        <tr key={exp.category}>
                          <td className="py-2 text-slate-600 pl-4">{exp.category}</td>
                          <td className="py-2 text-right font-mono tabular-nums text-rose-700">
                            ({formatIDR(exp.amount)})
                          </td>
                        </tr>
                      ))}
                      {report.stockLossExpenses !== 0 && (
                        <tr>
                          <td className="py-2 text-slate-600 pl-4">
                            Beban Pemakaian / Selisih Opname Stok
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums text-rose-700">
                            {report.stockLossExpenses > 0
                              ? `(${formatIDR(report.stockLossExpenses)})`
                              : formatIDR(Math.abs(report.stockLossExpenses))}
                          </td>
                        </tr>
                      )}
                    </>
                  )}

                  <tr className="border-t-2 border-slate-900 font-bold text-base">
                    <td className="py-3.5 text-slate-900">
                      Laba / Rugi Bersih ({report.netMarginPct.toFixed(1)}%)
                    </td>
                    <td
                      className={`py-3.5 text-right font-mono tabular-nums ${
                        report.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {formatIDR(report.netProfit)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Right: Ratio Summary & Recent Finance Entries */}
            <div className="lg:col-span-4 space-y-5 border-t lg:border-t-0 lg:border-l border-slate-200 pt-6 lg:pt-0 lg:pl-6">
              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-3">
                  Komposisi Pendapatan &amp; Biaya
                </h4>
                {report.netSales > 0 ? (
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600">HPP (Modal Barang)</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {((report.cogs / report.netSales) * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-700"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(0, (report.cogs / report.netSales) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600">Beban Operasional &amp; Stok</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {((report.totalExpenses / report.netSales) * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-600"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(0, (report.totalExpenses / report.netSales) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600">Laba Bersih</span>
                        <span
                          className={`font-mono tabular-nums font-medium ${
                            report.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {report.netMarginPct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            report.netProfit >= 0 ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(0, report.netMarginPct))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Belum ada penjualan pada periode ini untuk menghitung rasio margin.
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200">
                <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
                  Transaksi Kas &amp; Beban Non-Barang
                </h4>
                {finances.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Belum ada transaksi kas non-barang.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {finances.slice(0, 5).map((f) => (
                      <div
                        key={f.id}
                        className="py-2 flex items-start justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 truncate">
                            {f.description || f.category}
                          </p>
                          <p className="text-slate-500">
                            {f.date} · {getFinanceTypeLabel(f.type)}
                          </p>
                        </div>
                        <span
                          className={`font-mono tabular-nums font-medium shrink-0 ${
                            f.type === 'RECEIVE_RECEIVABLE' || f.type === 'CAPITAL_IN'
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {f.type === 'RECEIVE_RECEIVABLE' || f.type === 'CAPITAL_IN'
                            ? '+'
                            : '-'}
                          {formatIDR(f.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. ARUS KAS */}
        {activeTab === 'CASHFLOW' && (
          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Laporan Arus Kas (Cash Flow Statement)
              </h3>
              <table className="w-full text-sm border-collapse">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td
                      colSpan={2}
                      className="pt-2 pb-1.5 text-xs font-semibold text-emerald-700"
                    >
                      Arus Kas Masuk (Cash Inflow)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pl-4 text-slate-700">
                      Penjualan Barang Tunai
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {formatIDR(report.cashInSales)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pl-4 text-slate-700">
                      Penerimaan Piutang Usaha
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {formatIDR(report.cashInReceivables)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pl-4 text-slate-700">Setoran Modal Tunai</td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {formatIDR(report.cashInCapital)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-semibold">
                    <td className="py-2.5 px-2 text-slate-900">Total Kas Masuk</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-700">
                      {formatIDR(report.totalCashIn)}
                    </td>
                  </tr>

                  <tr>
                    <td
                      colSpan={2}
                      className="pt-5 pb-1.5 text-xs font-semibold text-rose-700"
                    >
                      Arus Kas Keluar (Cash Outflow)
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pl-4 text-slate-700">
                      Pembelian Stok Barang Tunai
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-rose-700">
                      ({formatIDR(report.cashOutPurchases)})
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pl-4 text-slate-700">
                      Pelunasan Hutang Usaha ke Supplier
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-rose-700">
                      ({formatIDR(report.cashOutPayables)})
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pl-4 text-slate-700">
                      Pembayaran Beban Operasional
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-rose-700">
                      ({formatIDR(report.cashOutExpenses)})
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pl-4 text-slate-700">
                      Prive / Penarikan Modal
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-rose-700">
                      ({formatIDR(report.cashOutOwnerDraw)})
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-semibold">
                    <td className="py-2.5 px-2 text-slate-900">Total Kas Keluar</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-rose-700">
                      ({formatIDR(report.totalCashOut)})
                    </td>
                  </tr>

                  <tr className="border-t-2 border-slate-900 font-bold">
                    <td className="py-3.5 text-slate-900">
                      Arus Kas Bersih Periode Ini
                    </td>
                    <td
                      className={`py-3.5 text-right font-mono tabular-nums ${
                        report.netCashFlow >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {formatIDR(report.netCashFlow)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-semibold">
                    <td className="py-3 px-2 text-slate-900">
                      Posisi Saldo Kas &amp; Bank Akhir
                    </td>
                    <td className="py-3 px-2 text-right font-mono tabular-nums text-slate-900">
                      {formatIDR(report.cashBalance)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 pt-6 lg:pt-0 lg:pl-6 space-y-5">
              <h4 className="text-xs font-semibold text-slate-700">
                Perbandingan Arus Kas Periode
              </h4>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600">Total Kas Masuk</span>
                    <span className="font-mono tabular-nums font-semibold text-emerald-700">
                      {formatIDR(report.totalCashIn)}
                    </span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full"
                      style={{ width: `${(report.totalCashIn / cashFlowMax) * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600">Total Kas Keluar</span>
                    <span className="font-mono tabular-nums font-semibold text-rose-700">
                      {formatIDR(report.totalCashOut)}
                    </span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-rose-600 rounded-full"
                      style={{ width: `${(report.totalCashOut / cashFlowMax) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                <span className="text-slate-500 block">Saldo Kas Akhir Tersedia</span>
                <span className="text-lg font-bold font-mono tabular-nums text-slate-900 block">
                  {formatIDR(report.cashBalance)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 3. NERACA & PERSEDIAAN */}
        {activeTab === 'BALANCE' && (
          <div className="p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Neraca Posisi Keuangan &amp; Valuasi Persediaan (Balance Sheet)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Posisi kumulatif aset, kewajiban, dan ekuitas hingga tanggal akhir periode
                </p>
              </div>
              <div
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                  report.isBalanced ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {report.isBalanced ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                <span>
                  {report.isBalanced
                    ? 'Neraca Seimbang (Aset = Kewajiban + Ekuitas)'
                    : 'Selisih Pembulatan Terdeteksi'}
                </span>
              </div>
            </div>

            {/* Visual Balance Bar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">Komposisi Total Aset</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatIDR(report.totalAssets)}
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden flex">
                  <div
                    className="bg-slate-900"
                    style={{ width: `${Math.max(0, (report.cashBalance / assetsMax) * 100)}%` }}
                    title={`Kas: ${formatIDR(report.cashBalance)}`}
                  />
                  <div
                    className="bg-blue-600"
                    style={{
                      width: `${Math.max(0, (report.inventoryLedgerBalance / assetsMax) * 100)}%`,
                    }}
                    title={`Persediaan: ${formatIDR(report.inventoryLedgerBalance)}`}
                  />
                  <div
                    className="bg-amber-500"
                    style={{
                      width: `${Math.max(0, (report.receivablesBalance / assetsMax) * 100)}%`,
                    }}
                    title={`Piutang: ${formatIDR(report.receivablesBalance)}`}
                  />
                </div>
                <div className="flex flex-wrap gap-3 mt-2 text-[11px] text-slate-600">
                  <span>Kas</span>
                  <span>·</span>
                  <span className="text-blue-700">Persediaan</span>
                  <span>·</span>
                  <span className="text-amber-700">Piutang</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">
                    Komposisi Kewajiban &amp; Ekuitas
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatIDR(report.totalLiabilitiesAndEquity)}
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden flex">
                  <div
                    className="bg-rose-600"
                    style={{
                      width: `${Math.max(0, (report.payablesBalance / assetsMax) * 100)}%`,
                    }}
                    title={`Hutang: ${formatIDR(report.payablesBalance)}`}
                  />
                  <div
                    className="bg-slate-700"
                    style={{
                      width: `${Math.max(0, (report.capitalBalance / assetsMax) * 100)}%`,
                    }}
                    title={`Modal: ${formatIDR(report.capitalBalance)}`}
                  />
                  <div
                    className="bg-emerald-600"
                    style={{
                      width: `${Math.max(0, (report.cumulativeNetProfit / assetsMax) * 100)}%`,
                    }}
                    title={`Laba Berjalan: ${formatIDR(report.cumulativeNetProfit)}`}
                  />
                </div>
                <div className="flex flex-wrap gap-3 mt-2 text-[11px] text-slate-600">
                  <span className="text-rose-700">Hutang</span>
                  <span>·</span>
                  <span>Modal</span>
                  <span>·</span>
                  <span className="text-emerald-700">Laba Berjalan</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-2">
                  ASET (AKTIVA)
                </h4>
                <table className="w-full text-sm border-collapse">
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2.5 text-slate-700">1101 · Kas &amp; Bank</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatIDR(report.cashBalance)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 text-slate-700">1102 · Piutang Usaha</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatIDR(report.receivablesBalance)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 text-slate-700">
                        <div>1201 · Persediaan Barang Dagang</div>
                        <div className="text-[11px] text-slate-500">
                          Valuasi fisik stok saat ini:{' '}
                          {formatIDR(report.inventoryPhysicalValuation)}
                        </div>
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatIDR(report.inventoryLedgerBalance)}
                      </td>
                    </tr>
                    <tr className="border-t-2 border-slate-900 font-bold">
                      <td className="py-3 text-slate-900">Total Aset</td>
                      <td className="py-3 text-right font-mono tabular-nums text-slate-900">
                        {formatIDR(report.totalAssets)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-500 mb-2">
                  KEWAJIBAN &amp; EKUITAS (PASIVA)
                </h4>
                <table className="w-full text-sm border-collapse">
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2.5 text-slate-700">
                        2101 · Hutang Usaha (Kredit Pembelian)
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatIDR(report.payablesBalance)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 text-slate-700">
                        3101 · Modal Pemilik (Kas &amp; Barang)
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatIDR(report.capitalBalance)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 text-slate-700">
                        Laba / Rugi Kumulatif Berjalan
                      </td>
                      <td
                        className={`py-2.5 text-right font-mono tabular-nums ${
                          report.cumulativeNetProfit >= 0
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {formatIDR(report.cumulativeNetProfit)}
                      </td>
                    </tr>
                    <tr className="border-t-2 border-slate-900 font-bold">
                      <td className="py-3 text-slate-900">
                        Total Kewajiban &amp; Ekuitas
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-slate-900">
                        {formatIDR(report.totalLiabilitiesAndEquity)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 4. JURNAL OTOMATIS */}
        {activeTab === 'JOURNAL' && (
          <div>
            <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                <span>
                  Setiap pergerakan barang &amp; kas otomatis membentuk entri jurnal berpasangan (Debit = Kredit)
                </span>
              </div>
              <span className="font-mono tabular-nums">
                {report.journalEntries.length} entri jurnal
              </span>
            </div>

            {report.journalEntries.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                Belum ada entri jurnal pada periode yang dipilih.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[12px] font-medium text-slate-500">
                      <th className="py-2.5 px-6 whitespace-nowrap">
                        Tanggal &amp; Ref
                      </th>
                      <th className="py-2.5 px-4">Keterangan &amp; Akun</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">
                        Debit (Rp)
                      </th>
                      <th className="py-2.5 px-6 text-right whitespace-nowrap">
                        Kredit (Rp)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs">
                    {report.journalEntries.map((entry) => (
                      <tr key={entry.id} className="align-top hover:bg-slate-50/60">
                        <td className="py-3 px-6 font-mono tabular-nums whitespace-nowrap">
                          <div className="text-slate-900 font-medium">
                            {entry.date}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {entry.referenceNo}
                          </div>
                        </td>
                        <td className="py-3 px-4 min-w-[300px]">
                          <div className="font-medium text-slate-900 mb-1.5">
                            {entry.description}
                          </div>
                          <div className="space-y-1">
                            {entry.lines.map((line, i) => (
                              <div
                                key={`${entry.id}-${i}`}
                                className={`text-slate-600 ${
                                  line.credit > 0 ? 'pl-5' : ''
                                }`}
                              >
                                <span className="font-mono text-slate-400 mr-1.5">
                                  {line.accountCode}
                                </span>
                                <span>{line.accountName}</span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="mt-5 space-y-1">
                            {entry.lines.map((line, i) => (
                              <div
                                key={`${entry.id}-d-${i}`}
                                className="text-slate-900"
                              >
                                {line.debit > 0 ? formatIDR(line.debit) : '—'}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-6 text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="mt-5 space-y-1">
                            {entry.lines.map((line, i) => (
                              <div
                                key={`${entry.id}-c-${i}`}
                                className="text-slate-900"
                              >
                                {line.credit > 0 ? formatIDR(line.credit) : '—'}
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
