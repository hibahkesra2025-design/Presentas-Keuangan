export type StockMovementType =
  | 'IN_PURCHASE'
  | 'IN_RETURN'
  | 'IN_CAPITAL'
  | 'OUT_SALE'
  | 'OUT_USAGE'
  | 'ADJUSTMENT';

export type PaymentMethod = 'CASH' | 'CREDIT' | 'INTERNAL';

export type FinancialTransactionType =
  | 'EXPENSE'
  | 'PAY_DEBT'
  | 'RECEIVE_RECEIVABLE'
  | 'CAPITAL_IN'
  | 'OWNER_DRAW';

export type AccountCategory = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';

export type AccountCode =
  | '1101' // Kas & Bank
  | '1102' // Piutang Usaha
  | '1201' // Persediaan Barang Dagang
  | '2101' // Hutang Usaha
  | '3101' // Modal Pemilik
  | '4101' // Pendapatan Penjualan
  | '5101' // Harga Pokok Penjualan (HPP)
  | '5201' // Beban Operasional
  | '5202'; // Beban Selisih & Penyusutan Stok

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  stock: number;
  minStock: number;
  avgCost: number;
  sellPrice: number;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  referenceNo: string;
  date: string; // YYYY-MM-DD
  type: StockMovementType;
  direction: 'IN' | 'OUT';
  productId: string;
  productSku: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  costPerUnit: number;
  totalAmount: number;
  cogsAmount: number;
  paymentMethod: PaymentMethod;
  counterparty: string;
  notes: string;
  createdAt: string;
}

export interface FinancialTransaction {
  id: string;
  referenceNo: string;
  date: string; // YYYY-MM-DD
  type: FinancialTransactionType;
  category: string;
  amount: number;
  description: string;
  counterparty: string;
  createdAt: string;
}

export interface JournalLine {
  accountCode: AccountCode;
  accountName: string;
  category: AccountCategory;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  referenceNo: string;
  sourceType: 'STOCK' | 'FINANCE';
  sourceId: string;
  description: string;
  lines: JournalLine[];
}

export interface LedgerStore {
  companyName: string;
  products: Product[];
  movements: StockMovement[];
  finances: FinancialTransaction[];
}

export interface FinancialReportSummary {
  periodStart: string | null;
  periodEnd: string | null;
  // Laba Rugi (Income Statement for selected period)
  grossSales: number;
  salesReturns: number;
  netSales: number;
  cogs: number;
  grossProfit: number;
  grossMarginPct: number;
  operatingExpenses: number;
  stockLossExpenses: number;
  totalExpenses: number;
  netProfit: number;
  netMarginPct: number;
  expenseByCategory: Array<{ category: string; amount: number }>;
  // Arus Kas (Cash Flow for selected period)
  cashInSales: number;
  cashInReceivables: number;
  cashInCapital: number;
  totalCashIn: number;
  cashOutPurchases: number;
  cashOutPayables: number;
  cashOutExpenses: number;
  cashOutOwnerDraw: number;
  totalCashOut: number;
  netCashFlow: number;
  // Neraca (Balance Sheet cumulative up to periodEnd)
  cashBalance: number;
  receivablesBalance: number;
  inventoryLedgerBalance: number;
  inventoryPhysicalValuation: number;
  totalAssets: number;
  payablesBalance: number;
  capitalBalance: number;
  cumulativeNetProfit: number;
  totalLiabilitiesAndEquity: number;
  isBalanced: boolean;
  // Journal Entries
  journalEntries: JournalEntry[];
}
