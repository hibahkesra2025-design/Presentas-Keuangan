import React, { useEffect, useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import type { FinancialTransactionType } from '../types';
import { formatIDR } from '../utils/accounting';

interface FinanceModalProps {
  isOpen: boolean;
  payablesBalance: number;
  receivablesBalance: number;
  onClose: () => void;
  onSubmit: (payload: {
    date: string;
    type: FinancialTransactionType;
    category: string;
    amount: number;
    description: string;
    counterparty: string;
  }) => Promise<void>;
}

const EXPENSE_CATEGORIES = [
  'Beban Sewa & Utilitas',
  'Beban Gaji & Upah',
  'Biaya Pengiriman',
  'Biaya Pemasaran',
  'Perlengkapan Kantor',
  'Beban Operasional Lainnya',
];

export const FinanceModal: React.FC<FinanceModalProps> = ({
  isOpen,
  payablesBalance,
  receivablesBalance,
  onClose,
  onSubmit,
}) => {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [type, setType] = useState<FinancialTransactionType>('EXPENSE');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [counterparty, setCounterparty] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setDate(new Date().toISOString().slice(0, 10));
    setType('EXPENSE');
    setCategory(EXPENSE_CATEGORIES[0]);
    setAmount('');
    setCounterparty('');
    setDescription('');
  }, [isOpen]);

  const handleTypeChange = (next: FinancialTransactionType) => {
    setType(next);
    if (next === 'EXPENSE') setCategory(EXPENSE_CATEGORIES[0]);
    else if (next === 'PAY_DEBT') setCategory('Pelunasan Hutang');
    else if (next === 'RECEIVE_RECEIVABLE') setCategory('Penerimaan Piutang');
    else if (next === 'CAPITAL_IN') setCategory('Setoran Modal');
    else setCategory('Prive Pemilik');
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(amount) || 0);
    if (amt <= 0) {
      setError('Nominal transaksi harus lebih dari Rp 0.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        date,
        type,
        category,
        amount: amt,
        description,
        counterparty,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi keuangan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="finance-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="finance-modal-title" className="text-base font-semibold text-slate-900">
              Catat Transaksi Keuangan &amp; Beban
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Terintegrasi langsung ke Laporan Laba Rugi, Arus Kas, dan Neraca
            </p>
          </div>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jenis Transaksi
              </label>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as FinancialTransactionType)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              >
                <option value="EXPENSE">Beban Operasional</option>
                <option value="PAY_DEBT">Pelunasan Hutang Usaha</option>
                <option value="RECEIVE_RECEIVABLE">Penerimaan Piutang Usaha</option>
                <option value="CAPITAL_IN">Setoran Modal Kas</option>
                <option value="OWNER_DRAW">Prive / Penarikan Modal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tanggal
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

          {type === 'EXPENSE' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Kategori Beban
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          )}

          {(type === 'PAY_DEBT' || type === 'RECEIVE_RECEIVABLE') && (
            <div className="bg-slate-50 border border-slate-200 rounded-md px-3.5 py-2.5 text-xs flex items-center justify-between">
              <span className="text-slate-600">
                {type === 'PAY_DEBT'
                  ? 'Total Saldo Hutang Usaha Saat Ini'
                  : 'Total Saldo Piutang Usaha Saat Ini'}
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatIDR(type === 'PAY_DEBT' ? payablesBalance : receivablesBalance)}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nominal (Rp)
              </label>
              <input
                type="number"
                min="1"
                step="100"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500000"
                required
                className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Pihak Terkait / Penerima
              </label>
              <input
                type="text"
                value={counterparty}
                onChange={(e) => setCounterparty(e.target.value)}
                placeholder="Contoh: PLN / PT Nusantara"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Keterangan
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Pembayaran listrik & internet gudang"
              required
              className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
            />
          </div>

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
              {submitting ? 'Menyimpan...' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
