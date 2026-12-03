import React, { useEffect, useMemo, useState } from 'react';
import { X, ArrowDownLeft, ArrowUpRight, RefreshCw, AlertCircle } from 'lucide-react';
import type { PaymentMethod, Product, StockMovementType } from '../types';
import { formatIDR, formatNumber } from '../utils/accounting';

interface MovementModalProps {
  isOpen: boolean;
  initialMode: 'IN' | 'OUT' | 'ADJUST';
  initialProductId?: string;
  products: Product[];
  onClose: () => void;
  onSubmit: (payload: {
    date: string;
    type: StockMovementType;
    direction: 'IN' | 'OUT';
    productId: string;
    quantity: number;
    unitPrice: number;
    paymentMethod: PaymentMethod;
    counterparty: string;
    notes: string;
  }) => Promise<void>;
}

export const MovementModal: React.FC<MovementModalProps> = ({
  isOpen,
  initialMode,
  initialProductId,
  products,
  onClose,
  onSubmit,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [mode, setMode] = useState<'IN' | 'OUT' | 'ADJUST'>(initialMode);
  const [type, setType] = useState<StockMovementType>('OUT_SALE');
  const [adjDirection, setAdjDirection] = useState<'IN' | 'OUT'>('IN');
  const [productId, setProductId] = useState<string>('');
  const [date, setDate] = useState<string>(today);
  const [quantity, setQuantity] = useState<string>('1');
  const [unitPrice, setUnitPrice] = useState<string>('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [counterparty, setCounterparty] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setMode(initialMode);
    setDate(new Date().toISOString().slice(0, 10));
    setQuantity('1');
    setCounterparty('');
    setNotes('');

    const defaultProd =
      products.find((p) => p.id === initialProductId) || products[0];
    if (defaultProd) {
      setProductId(defaultProd.id);
      if (initialMode === 'IN') {
        setType('IN_PURCHASE');
        setUnitPrice(String(Math.round(defaultProd.avgCost)));
        setPaymentMethod('CASH');
      } else if (initialMode === 'OUT') {
        setType('OUT_SALE');
        setUnitPrice(String(Math.round(defaultProd.sellPrice)));
        setPaymentMethod('CASH');
      } else {
        setType('ADJUSTMENT');
        setAdjDirection('OUT');
        setUnitPrice(String(Math.round(defaultProd.avgCost)));
        setPaymentMethod('INTERNAL');
      }
    }
  }, [isOpen, initialMode, initialProductId, products]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === productId),
    [products, productId]
  );

  const handleModeChange = (nextMode: 'IN' | 'OUT' | 'ADJUST') => {
    setMode(nextMode);
    setError(null);
    if (nextMode === 'IN') {
      setType('IN_PURCHASE');
      setPaymentMethod('CASH');
      if (selectedProduct) setUnitPrice(String(Math.round(selectedProduct.avgCost)));
    } else if (nextMode === 'OUT') {
      setType('OUT_SALE');
      setPaymentMethod('CASH');
      if (selectedProduct) setUnitPrice(String(Math.round(selectedProduct.sellPrice)));
    } else {
      setType('ADJUSTMENT');
      setPaymentMethod('INTERNAL');
      if (selectedProduct) setUnitPrice(String(Math.round(selectedProduct.avgCost)));
    }
  };

  const handleTypeChange = (nextType: StockMovementType) => {
    setType(nextType);
    setError(null);
    if (!selectedProduct) return;
    if (nextType === 'IN_PURCHASE' || nextType === 'IN_CAPITAL') {
      setUnitPrice(String(Math.round(selectedProduct.avgCost)));
      setPaymentMethod(nextType === 'IN_CAPITAL' ? 'INTERNAL' : 'CASH');
    } else if (nextType === 'OUT_SALE' || nextType === 'IN_RETURN') {
      setUnitPrice(String(Math.round(selectedProduct.sellPrice)));
      setPaymentMethod('CASH');
    } else {
      setUnitPrice(String(Math.round(selectedProduct.avgCost)));
      setPaymentMethod('INTERNAL');
    }
  };

  const handleProductChange = (nextId: string) => {
    setProductId(nextId);
    const prod = products.find((p) => p.id === nextId);
    if (!prod) return;
    if (type === 'IN_PURCHASE' || type === 'IN_CAPITAL') {
      setUnitPrice(String(Math.round(prod.avgCost)));
    } else if (type === 'OUT_SALE' || type === 'IN_RETURN') {
      setUnitPrice(String(Math.round(prod.sellPrice)));
    } else {
      setUnitPrice(String(Math.round(prod.avgCost)));
    }
  };

  const qtyNum = Math.max(0, Number(quantity) || 0);
  const priceNum = Math.max(0, Number(unitPrice) || 0);
  const direction: 'IN' | 'OUT' =
    type === 'OUT_SALE' || type === 'OUT_USAGE'
      ? 'OUT'
      : type === 'ADJUSTMENT'
      ? adjDirection
      : 'IN';

  const previewImpact = useMemo(() => {
    if (!selectedProduct || qtyNum <= 0) return null;
    const nextStock =
      direction === 'IN'
        ? selectedProduct.stock + qtyNum
        : selectedProduct.stock - qtyNum;
    const totalValue = Math.round(qtyNum * priceNum);
    const cogsValue = Math.round(qtyNum * selectedProduct.avgCost);
    const estGrossProfit =
      type === 'OUT_SALE' ? totalValue - cogsValue : null;

    return {
      nextStock,
      totalValue,
      cogsValue,
      estGrossProfit,
      insufficient: direction === 'OUT' && qtyNum > selectedProduct.stock,
    };
  }, [selectedProduct, qtyNum, priceNum, direction, type]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) {
      setError('Silakan pilih barang terlebih dahulu.');
      return;
    }
    if (qtyNum <= 0) {
      setError('Jumlah barang harus lebih dari 0.');
      return;
    }
    if (direction === 'OUT' && qtyNum > selectedProduct.stock) {
      setError(
        `Stok tidak mencukupi. Tersedia ${selectedProduct.stock} ${selectedProduct.unit}.`
      );
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        date,
        type,
        direction,
        productId: selectedProduct.id,
        quantity: qtyNum,
        unitPrice: priceNum,
        paymentMethod,
        counterparty,
        notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="movement-modal-title"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="movement-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              Catat Pergerakan Barang
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Otomatis memperbarui stok dan jurnal laporan keuangan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-md focus-visible:outline-2 focus-visible:outline-slate-900"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Segmented Mode Selector */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => handleModeChange('IN')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'IN'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>Barang Masuk</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('OUT')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'OUT'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Barang Keluar</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('ADJUST')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mode === 'ADJUST'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Opname / Sesuai</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jenis Transaksi
              </label>
              {mode === 'IN' && (
                <select
                  value={type}
                  onChange={(e) => handleTypeChange(e.target.value as StockMovementType)}
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                >
                  <option value="IN_PURCHASE">Pembelian Stok (Restock)</option>
                  <option value="IN_RETURN">Retur Penjualan Pelanggan</option>
                  <option value="IN_CAPITAL">Modal Awal Barang</option>
                </select>
              )}
              {mode === 'OUT' && (
                <select
                  value={type}
                  onChange={(e) => handleTypeChange(e.target.value as StockMovementType)}
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                >
                  <option value="OUT_SALE">Penjualan Barang</option>
                  <option value="OUT_USAGE">Pemakaian Internal / Rusak</option>
                </select>
              )}
              {mode === 'ADJUST' && (
                <select
                  value={adjDirection}
                  onChange={(e) => setAdjDirection(e.target.value as 'IN' | 'OUT')}
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                >
                  <option value="IN">Penambahan Selisih Opname (+)</option>
                  <option value="OUT">Pengurangan Selisih Opname (-)</option>
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tanggal Transaksi
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Pilih Barang (SKU)
            </label>
            <select
              value={productId}
              onChange={(e) => handleProductChange(e.target.value)}
              required
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku} — {p.name} (Stok: {p.stock} {p.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jumlah ({selectedProduct?.unit || 'unit'})
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {type === 'OUT_SALE' || type === 'IN_RETURN'
                  ? 'Harga Jual / Unit (Rp)'
                  : type === 'IN_PURCHASE' || type === 'IN_CAPITAL'
                  ? 'Harga Beli / Unit (Rp)'
                  : 'HPP / Unit (Rp)'}
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                disabled={type === 'OUT_USAGE' || type === 'ADJUSTMENT'}
                required
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900 disabled:bg-slate-50 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Metode Pembayaran
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                disabled={
                  type === 'IN_CAPITAL' ||
                  type === 'OUT_USAGE' ||
                  type === 'ADJUSTMENT'
                }
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900 disabled:bg-slate-50 disabled:text-slate-500"
              >
                {type === 'IN_CAPITAL' ||
                type === 'OUT_USAGE' ||
                type === 'ADJUSTMENT' ? (
                  <option value="INTERNAL">Internal (Non-Kas)</option>
                ) : (
                  <>
                    <option value="CASH">Tunai / Transfer Kas</option>
                    <option value="CREDIT">
                      {type === 'IN_PURCHASE' ? 'Kredit (Hutang)' : 'Tempo (Piutang)'}
                    </option>
                  </>
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {type === 'IN_PURCHASE'
                  ? 'Supplier / Pemasok'
                  : type === 'OUT_SALE' || type === 'IN_RETURN'
                  ? 'Pelanggan / Pembeli'
                  : 'Penanggung Jawab / Divisi'}
              </label>
              <input
                type="text"
                value={counterparty}
                onChange={(e) => setCounterparty(e.target.value)}
                placeholder={
                  type === 'IN_PURCHASE'
                    ? 'Contoh: PT Sumber Makmur'
                    : type === 'OUT_SALE'
                    ? 'Contoh: Toko Jaya Abadi'
                    : 'Contoh: Tim Gudang'
                }
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Catatan / No. Faktur
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Opsional"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {/* Live Automated Accounting Preview */}
          {previewImpact && selectedProduct && (
            <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>Simulasi Dampak Stok &amp; Keuangan</span>
                <span className="font-mono tabular-nums text-slate-600">
                  Stok: {formatNumber(selectedProduct.stock)} →{' '}
                  <strong
                    className={
                      previewImpact.insufficient
                        ? 'text-rose-600'
                        : 'text-slate-900'
                    }
                  >
                    {formatNumber(previewImpact.nextStock)} {selectedProduct.unit}
                  </strong>
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 block">Nilai Transaksi</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatIDR(previewImpact.totalValue)}
                  </span>
                </div>
                {type === 'OUT_SALE' && (
                  <>
                    <div>
                      <span className="text-slate-500 block">HPP (Otomatis)</span>
                      <span className="font-mono tabular-nums font-medium text-slate-700">
                        {formatIDR(previewImpact.cogsValue)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Laba Kotor</span>
                      <span
                        className={`font-mono tabular-nums font-semibold ${
                          (previewImpact.estGrossProfit ?? 0) >= 0
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {formatIDR(previewImpact.estGrossProfit ?? 0)}
                      </span>
                    </div>
                  </>
                )}
                {type === 'IN_PURCHASE' && (
                  <div>
                    <span className="text-slate-500 block">Akun Lawan</span>
                    <span className="font-medium text-slate-900">
                      {paymentMethod === 'CREDIT' ? 'Hutang Usaha (+)' : 'Kas & Bank (-)'}
                    </span>
                  </div>
                )}
                {(type === 'OUT_USAGE' || type === 'ADJUSTMENT') && (
                  <div>
                    <span className="text-slate-500 block">Dampak Laba Rugi</span>
                    <span className="font-medium text-slate-900">
                      {direction === 'OUT'
                        ? 'Beban Penyusutan Stok (+)'
                        : 'Koreksi Persediaan (+)'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || Boolean(previewImpact?.insufficient)}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {submitting ? 'Menyimpan...' : 'Simpan & Catat Jurnal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
