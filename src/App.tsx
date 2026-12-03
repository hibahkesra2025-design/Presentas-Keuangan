import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ArrowLeftRight,
  FileSpreadsheet,
  ArrowDownLeft,
  ArrowUpRight,
  Menu,
  X,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type {
  FinancialTransactionType,
  LedgerStore,
  PaymentMethod,
  Product,
  StockMovementType,
} from './types';
import { formatIDR, generateFinancialReport } from './utils/accounting';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { MovementsView } from './components/MovementsView';
import { FinancialReportView } from './components/FinancialReportView';
import { MovementModal } from './components/MovementModal';
import { ProductModal } from './components/ProductModal';
import { FinanceModal } from './components/FinanceModal';

type NavTab = 'dashboard' | 'inventory' | 'movements' | 'reports';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  breadcrumb: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: 'Ringkasan',
    breadcrumb: 'Ringkasan Operasional',
    icon: LayoutDashboard,
  },
  {
    id: 'inventory',
    label: 'Stok Barang',
    breadcrumb: 'Manajemen Stok & SKU',
    icon: Package,
  },
  {
    id: 'movements',
    label: 'Keluar & Masuk',
    breadcrumb: 'Pemasukan & Pengeluaran Barang',
    icon: ArrowLeftRight,
  },
  {
    id: 'reports',
    label: 'Laporan Keuangan',
    breadcrumb: 'Laporan Keuangan Otomatis',
    icon: FileSpreadsheet,
  },
];

const MANAGER_AVATAR_URL =
  '/src/assets/images/avatar_manager_usaha_1796306863485.jpg';

export default function App() {
  const [store, setStore] = useState<LedgerStore | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const now = new Date();
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const monthEnd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-31`;
  const [periodMode, setPeriodMode] = useState<'MONTH' | 'ALL' | 'CUSTOM'>('MONTH');
  const [periodStart, setPeriodStart] = useState(monthStart);
  const [periodEnd, setPeriodEnd] = useState(monthEnd);

  const [movementModal, setMovementModal] = useState<{
    open: boolean;
    mode: 'IN' | 'OUT' | 'ADJUST';
    productId?: string;
  }>({ open: false, mode: 'OUT' });
  const [productModal, setProductModal] = useState<{
    open: boolean;
    editing: Product | null;
  }>({ open: false, editing: null });
  const [financeModalOpen, setFinanceModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const fetchStore = useCallback(async () => {
    try {
      const res = await fetch('/api/store');
      if (!res.ok) throw new Error('Gagal memuat data aplikasi.');
      const data = (await res.json()) as LedgerStore;
      setStore(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStore();
  }, [fetchStore]);

  const effectiveStart =
    periodMode === 'ALL' ? null : periodMode === 'MONTH' ? monthStart : periodStart;
  const effectiveEnd =
    periodMode === 'ALL' ? null : periodMode === 'MONTH' ? monthEnd : periodEnd;

  const report = useMemo(() => {
    if (!store) return null;
    return generateFinancialReport(store, effectiveStart, effectiveEnd);
  }, [store, effectiveStart, effectiveEnd]);

  const handleCreateOrEditProduct = async (
    payload: {
      sku: string;
      name: string;
      category: string;
      unit: string;
      initialStock?: number;
      minStock: number;
      avgCost?: number;
      sellPrice: number;
    },
    editingId?: string
  ) => {
    const url = editingId ? `/api/products/${editingId}` : '/api/products';
    const method = editingId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal menyimpan data barang.');
    setStore(data as LedgerStore);
    showToast(editingId ? 'Data barang diperbarui.' : 'Barang baru ditambahkan ke stok.');
  };

  const handleRecordMovement = async (payload: {
    date: string;
    type: StockMovementType;
    direction: 'IN' | 'OUT';
    productId: string;
    quantity: number;
    unitPrice: number;
    paymentMethod: PaymentMethod;
    counterparty: string;
    notes: string;
  }) => {
    const res = await fetch('/api/movements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal mencatat pergerakan barang.');
    setStore(data as LedgerStore);
    showToast('Stok & jurnal laporan keuangan otomatis diperbarui.');
  };

  const handleRecordFinance = async (payload: {
    date: string;
    type: FinancialTransactionType;
    category: string;
    amount: number;
    description: string;
    counterparty: string;
  }) => {
    const res = await fetch('/api/finances', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal mencatat transaksi keuangan.');
    setStore(data as LedgerStore);
    showToast('Transaksi keuangan tercatat di laporan otomatis.');
  };

  const handleResetDemo = async () => {
    const res = await fetch('/api/reset-demo', { method: 'POST' });
    if (res.ok) {
      const data = (await res.json()) as LedgerStore;
      setStore(data);
      showToast('Data simulasi awal berhasil dipulihkan.');
    }
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#0B1120] text-slate-100 border-r border-slate-800/80 no-print relative overflow-hidden">
        <div
          className="absolute top-0 inset-x-0 h-44 opacity-20 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 20% 0%, #3b82f6 0%, transparent 70%)',
          }}
        />

        <div className="relative h-16 px-6 flex items-center border-b border-slate-800/80">
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            NeracaStok
          </span>
        </div>

        <nav className="relative flex-1 px-3 py-5 space-y-1" aria-label="Menu Utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white/10 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-blue-400' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {report && (
          <div className="relative px-4 py-4 border-t border-slate-800/80 space-y-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-lg p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Saldo Kas</span>
                <span className="font-mono tabular-nums font-semibold text-white">
                  {formatIDR(report.cashBalance)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Nilai Stok</span>
                <span className="font-mono tabular-nums font-medium text-slate-200">
                  {formatIDR(report.inventoryPhysicalValuation)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">Laba Bersih</span>
                <span
                  className={`font-mono tabular-nums font-semibold ${
                    report.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatIDR(report.netProfit)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 px-1">
              {!avatarError ? (
                <img
                  src={MANAGER_AVATAR_URL}
                  alt="Manajer Operasional"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-semibold text-slate-200 shrink-0">
                  NM
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-white truncate">
                  {store?.companyName || 'Manajer Gudang'}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  Operasional &amp; Keuangan
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetDemo}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/70 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Data Demo</span>
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#0B1120] text-slate-100 flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <span className="font-display text-lg font-bold text-white">
                NeracaStok
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-400 hover:text-white"
                aria-label="Tutup menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap ${
                      active
                        ? 'bg-white/10 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, max 2 primary actions on right */}
        <header className="h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">
                {store?.companyName || 'NeracaStok'}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 truncate">
                {currentNav.breadcrumb}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMovementModal({ open: true, mode: 'IN' })}
              disabled={!store || store.products.length === 0}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-700" />
              <span>Barang Masuk</span>
            </button>
            <button
              type="button"
              onClick={() => setMovementModal({ open: true, mode: 'OUT' })}
              disabled={!store || store.products.length === 0}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Barang Keluar</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1380px] w-full mx-auto">
          {loading && (
            <div className="space-y-6 animate-pulse">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-32 bg-white border border-slate-200 rounded-xl"
                  />
                ))}
              </div>
              <div className="h-72 bg-white border border-slate-200 rounded-xl" />
            </div>
          )}

          {!loading && error && (
            <div className="bg-white border border-rose-200 rounded-xl p-6 text-center space-y-3">
              <p className="text-sm font-medium text-rose-700">{error}</p>
              <button
                type="button"
                onClick={fetchStore}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md"
              >
                Muat Ulang Data
              </button>
            </div>
          )}

          {!loading && store && report && (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'dashboard' && (
                  <DashboardView
                    store={store}
                    report={report}
                    onOpenMovement={(mode, productId) =>
                      setMovementModal({ open: true, mode, productId })
                    }
                    onOpenFinance={() => setFinanceModalOpen(true)}
                    onNavigate={(tab) => setActiveTab(tab)}
                  />
                )}

                {activeTab === 'inventory' && (
                  <InventoryView
                    products={store.products}
                    onAddProduct={() =>
                      setProductModal({ open: true, editing: null })
                    }
                    onEditProduct={(product) =>
                      setProductModal({ open: true, editing: product })
                    }
                    onQuickMovement={(mode, productId) =>
                      setMovementModal({ open: true, mode, productId })
                    }
                  />
                )}

                {activeTab === 'movements' && (
                  <MovementsView
                    movements={store.movements}
                    onOpenMovement={(mode) =>
                      setMovementModal({ open: true, mode })
                    }
                  />
                )}

                {activeTab === 'reports' && (
                  <FinancialReportView
                    companyName={store.companyName}
                    report={report}
                    finances={store.finances}
                    periodMode={periodMode}
                    periodStart={periodStart}
                    periodEnd={periodEnd}
                    onChangePeriodMode={setPeriodMode}
                    onChangePeriodStart={setPeriodStart}
                    onChangePeriodEnd={setPeriodEnd}
                    onOpenFinanceModal={() => setFinanceModalOpen(true)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* Modals */}
      {store && (
        <>
          <MovementModal
            isOpen={movementModal.open}
            initialMode={movementModal.mode}
            initialProductId={movementModal.productId}
            products={store.products}
            onClose={() => setMovementModal((prev) => ({ ...prev, open: false }))}
            onSubmit={handleRecordMovement}
          />
          <ProductModal
            isOpen={productModal.open}
            editingProduct={productModal.editing}
            onClose={() => setProductModal({ open: false, editing: null })}
            onSave={handleCreateOrEditProduct}
          />
          {report && (
            <FinanceModal
              isOpen={financeModalOpen}
              payablesBalance={report.payablesBalance}
              receivablesBalance={report.receivablesBalance}
              onClose={() => setFinanceModalOpen(false)}
              onSubmit={handleRecordFinance}
            />
          )}
        </>
      )}

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-lg border border-slate-700 no-print"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
