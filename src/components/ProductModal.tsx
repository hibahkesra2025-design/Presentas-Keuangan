import React, { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import type { Product } from '../types';

interface ProductModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  onClose: () => void;
  onSave: (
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
  ) => Promise<void>;
}

const CATEGORIES = [
  'Elektronik & Jaringan',
  'Kemasan & Logistik',
  'Perlengkapan Toko',
  'Bahan Baku',
  'Produk Jadi',
  'Umum',
];

const UNITS = ['pcs', 'unit', 'box', 'roll', 'kg', 'liter', 'pack'];

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  editingProduct,
  onClose,
  onSave,
}) => {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [unit, setUnit] = useState('pcs');
  const [initialStock, setInitialStock] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [avgCost, setAvgCost] = useState('0');
  const [sellPrice, setSellPrice] = useState('0');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingProduct) {
      setSku(editingProduct.sku);
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setUnit(editingProduct.unit);
      setInitialStock(String(editingProduct.stock));
      setMinStock(String(editingProduct.minStock));
      setAvgCost(String(Math.round(editingProduct.avgCost)));
      setSellPrice(String(Math.round(editingProduct.sellPrice)));
    } else {
      setSku('');
      setName('');
      setCategory(CATEGORIES[0]);
      setUnit('pcs');
      setInitialStock('0');
      setMinStock('5');
      setAvgCost('0');
      setSellPrice('0');
    }
  }, [isOpen, editingProduct]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !name.trim()) {
      setError('Kode SKU dan nama barang wajib diisi.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSave(
        {
          sku: sku.trim().toUpperCase(),
          name: name.trim(),
          category,
          unit,
          initialStock: editingProduct ? undefined : Math.max(0, Number(initialStock) || 0),
          minStock: Math.max(0, Number(minStock) || 0),
          avgCost: editingProduct ? undefined : Math.max(0, Number(avgCost) || 0),
          sellPrice: Math.max(0, Number(sellPrice) || 0),
        },
        editingProduct?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data barang.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="product-modal-title" className="text-base font-semibold text-slate-900">
            {editingProduct ? 'Edit Data Barang' : 'Tambah Barang Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-md"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kode SKU
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="BRG-001"
                required
                className="w-full h-10 px-3 text-sm font-mono uppercase bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Barang
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Router Dual Band"
                required
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Satuan
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {!editingProduct && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Stok Awal
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={initialStock}
                  onChange={(e) => setInitialStock(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                />
              </div>
            )}
            <div className={editingProduct ? 'col-span-2' : ''}>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Batas Stok Minimum (Peringatan)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {!editingProduct && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  HPP / Harga Beli Awal (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={avgCost}
                  onChange={(e) => setAvgCost(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                />
              </div>
            )}
            <div className={editingProduct ? 'col-span-2' : ''}>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Harga Jual Standar (Rp)
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          {editingProduct && (
            <p className="text-xs text-slate-500">
              Catatan: Perubahan jumlah stok &amp; HPP dilakukan melalui pencatatan Pemasukan, Pengeluaran, atau Penyesuaian Stok agar laporan keuangan tetap sinkron.
            </p>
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
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {submitting ? 'Menyimpan...' : editingProduct ? 'Simpan Perubahan' : 'Tambah Barang'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
