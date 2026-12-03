import type {
  AccountCategory,
  AccountCode,
  FinancialReportSummary,
  FinancialTransaction,
  JournalEntry,
  JournalLine,
  LedgerStore,
  Product,
  StockMovement,
} from '../types.ts';

export const ACCOUNT_META: Record<AccountCode, { name: string; category: AccountCategory }> = {
  '1101': { name: 'Kas & Bank', category: 'ASSET' },
  '1102': { name: 'Piutang Usaha', category: 'ASSET' },
  '1201': { name: 'Persediaan Barang Dagang', category: 'ASSET' },
  '2101': { name: 'Hutang Usaha', category: 'LIABILITY' },
  '3101': { name: 'Modal Pemilik', category: 'EQUITY' },
  '4101': { name: 'Pendapatan Penjualan', category: 'REVENUE' },
  '5101': { name: 'Harga Pokok Penjualan (HPP)', category: 'EXPENSE' },
  '5201': { name: 'Beban Operasional', category: 'EXPENSE' },
  '5202': { name: 'Beban Selisih & Penyusutan Stok', category: 'EXPENSE' },
};

function makeLine(code: AccountCode, debit: number, credit: number): JournalLine {
  const meta = ACCOUNT_META[code];
  return {
    accountCode: code,
    accountName: meta.name,
    category: meta.category,
    debit: Math.round(debit),
    credit: Math.round(credit),
  };
}

export function movementToJournalEntry(m: StockMovement): JournalEntry {
  const lines: JournalLine[] = [];
  let description = '';

  switch (m.type) {
    case 'IN_PURCHASE': {
      description = `Pembelian ${m.quantity} ${m.unit} ${m.productName} (${m.counterparty || 'Supplier'})`;
      lines.push(makeLine('1201', m.totalAmount, 0));
      if (m.paymentMethod === 'CREDIT') {
        lines.push(makeLine('2101', 0, m.totalAmount));
      } else {
        lines.push(makeLine('1101', 0, m.totalAmount));
      }
      break;
    }
    case 'IN_CAPITAL': {
      description = `Modal Awal Barang: ${m.quantity} ${m.unit} ${m.productName}`;
      lines.push(makeLine('1201', m.totalAmount, 0));
      lines.push(makeLine('3101', 0, m.totalAmount));
      break;
    }
    case 'IN_RETURN': {
      description = `Retur Penjualan: ${m.quantity} ${m.unit} ${m.productName} (${m.counterparty || 'Pelanggan'})`;
      lines.push(makeLine('4101', m.totalAmount, 0));
      if (m.paymentMethod === 'CREDIT') {
        lines.push(makeLine('1102', 0, m.totalAmount));
      } else {
        lines.push(makeLine('1101', 0, m.totalAmount));
      }
      if (m.cogsAmount > 0) {
        lines.push(makeLine('1201', m.cogsAmount, 0));
        lines.push(makeLine('5101', 0, m.cogsAmount));
      }
      break;
    }
    case 'OUT_SALE': {
      description = `Penjualan ${m.quantity} ${m.unit} ${m.productName} (${m.counterparty || 'Pelanggan'})`;
      if (m.paymentMethod === 'CREDIT') {
        lines.push(makeLine('1102', m.totalAmount, 0));
      } else {
        lines.push(makeLine('1101', m.totalAmount, 0));
      }
      lines.push(makeLine('4101', 0, m.totalAmount));
      if (m.cogsAmount > 0) {
        lines.push(makeLine('5101', m.cogsAmount, 0));
        lines.push(makeLine('1201', 0, m.cogsAmount));
      }
      break;
    }
    case 'OUT_USAGE': {
      description = `Pemakaian / Barang Rusak: ${m.quantity} ${m.unit} ${m.productName}`;
      lines.push(makeLine('5202', m.cogsAmount, 0));
      lines.push(makeLine('1201', 0, m.cogsAmount));
      break;
    }
    case 'ADJUSTMENT': {
      if (m.direction === 'IN') {
        description = `Penyesuaian Stok (+): ${m.quantity} ${m.unit} ${m.productName}`;
        lines.push(makeLine('1201', m.cogsAmount, 0));
        lines.push(makeLine('5202', 0, m.cogsAmount));
      } else {
        description = `Penyesuaian Stok (-): ${m.quantity} ${m.unit} ${m.productName}`;
        lines.push(makeLine('5202', m.cogsAmount, 0));
        lines.push(makeLine('1201', 0, m.cogsAmount));
      }
      break;
    }
  }

  return {
    id: `JRN-${m.id}`,
    date: m.date,
    referenceNo: m.referenceNo,
    sourceType: 'STOCK',
    sourceId: m.id,
    description,
    lines,
  };
}

export function financeToJournalEntry(f: FinancialTransaction): JournalEntry {
  const lines: JournalLine[] = [];
  let description = f.description || f.category;

  switch (f.type) {
    case 'EXPENSE':
      description = `${f.category}: ${f.description || f.counterparty || 'Operasional'}`;
      lines.push(makeLine('5201', f.amount, 0));
      lines.push(makeLine('1101', 0, f.amount));
      break;
    case 'PAY_DEBT':
      description = `Pembayaran Hutang Usaha (${f.counterparty || 'Supplier'})`;
      lines.push(makeLine('2101', f.amount, 0));
      lines.push(makeLine('1101', 0, f.amount));
      break;
    case 'RECEIVE_RECEIVABLE':
      description = `Penerimaan Piutang Usaha (${f.counterparty || 'Pelanggan'})`;
      lines.push(makeLine('1101', f.amount, 0));
      lines.push(makeLine('1102', 0, f.amount));
      break;
    case 'CAPITAL_IN':
      description = `Setoran Modal Kas (${f.description || 'Pemilik'})`;
      lines.push(makeLine('1101', f.amount, 0));
      lines.push(makeLine('3101', 0, f.amount));
      break;
    case 'OWNER_DRAW':
      description = `Prive / Penarikan Modal (${f.description || 'Pemilik'})`;
      lines.push(makeLine('3101', f.amount, 0));
      lines.push(makeLine('1101', 0, f.amount));
      break;
  }

  return {
    id: `JRN-${f.id}`,
    date: f.date,
    referenceNo: f.referenceNo,
    sourceType: 'FINANCE',
    sourceId: f.id,
    description,
    lines,
  };
}

export function buildAllJournalEntries(store: LedgerStore): JournalEntry[] {
  const stockEntries = store.movements.map(movementToJournalEntry);
  const financeEntries = store.finances.map(financeToJournalEntry);
  return [...stockEntries, ...financeEntries].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.referenceNo.localeCompare(a.referenceNo);
  });
}

export function generateFinancialReport(
  store: LedgerStore,
  periodStart: string | null,
  periodEnd: string | null
): FinancialReportSummary {
  const inPeriod = (date: string) => {
    if (periodStart && date < periodStart) return false;
    if (periodEnd && date > periodEnd) return false;
    return true;
  };

  const upToEnd = (date: string) => {
    if (periodEnd && date > periodEnd) return false;
    return true;
  };

  // Period-filtered movements & finances for Income Statement & Cash Flow
  const periodMovements = store.movements.filter((m) => inPeriod(m.date));
  const periodFinances = store.finances.filter((f) => inPeriod(f.date));

  let grossSales = 0;
  let salesReturns = 0;
  let cogs = 0;
  let stockLossExpenses = 0;
  let cashInSales = 0;
  let cashOutPurchases = 0;

  for (const m of periodMovements) {
    if (m.type === 'OUT_SALE') {
      grossSales += m.totalAmount;
      cogs += m.cogsAmount;
      if (m.paymentMethod === 'CASH') {
        cashInSales += m.totalAmount;
      }
    } else if (m.type === 'IN_RETURN') {
      salesReturns += m.totalAmount;
      cogs -= m.cogsAmount;
      if (m.paymentMethod === 'CASH') {
        cashInSales -= m.totalAmount;
      }
    } else if (m.type === 'IN_PURCHASE') {
      if (m.paymentMethod === 'CASH') {
        cashOutPurchases += m.totalAmount;
      }
    } else if (m.type === 'OUT_USAGE') {
      stockLossExpenses += m.cogsAmount;
    } else if (m.type === 'ADJUSTMENT') {
      if (m.direction === 'OUT') {
        stockLossExpenses += m.cogsAmount;
      } else {
        stockLossExpenses -= m.cogsAmount;
      }
    }
  }

  let operatingExpenses = 0;
  let cashInReceivables = 0;
  let cashInCapital = 0;
  let cashOutPayables = 0;
  let cashOutExpenses = 0;
  let cashOutOwnerDraw = 0;
  const expenseMap = new Map<string, number>();

  for (const f of periodFinances) {
    if (f.type === 'EXPENSE') {
      operatingExpenses += f.amount;
      cashOutExpenses += f.amount;
      expenseMap.set(f.category, (expenseMap.get(f.category) ?? 0) + f.amount);
    } else if (f.type === 'PAY_DEBT') {
      cashOutPayables += f.amount;
    } else if (f.type === 'RECEIVE_RECEIVABLE') {
      cashInReceivables += f.amount;
    } else if (f.type === 'CAPITAL_IN') {
      cashInCapital += f.amount;
    } else if (f.type === 'OWNER_DRAW') {
      cashOutOwnerDraw += f.amount;
    }
  }

  const netSales = grossSales - salesReturns;
  const grossProfit = netSales - cogs;
  const grossMarginPct = netSales > 0 ? (grossProfit / netSales) * 100 : 0;
  const totalExpenses = operatingExpenses + stockLossExpenses;
  const netProfit = grossProfit - totalExpenses;
  const netMarginPct = netSales > 0 ? (netProfit / netSales) * 100 : 0;

  const totalCashIn = cashInSales + cashInReceivables + cashInCapital;
  const totalCashOut = cashOutPurchases + cashOutPayables + cashOutExpenses + cashOutOwnerDraw;
  const netCashFlow = totalCashIn - totalCashOut;

  const expenseByCategory = Array.from(expenseMap.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  // Cumulative Balance Sheet up to periodEnd using all Journal Entries
  const allEntries = buildAllJournalEntries(store).filter((e) => upToEnd(e.date));
  const balances: Record<AccountCode, number> = {
    '1101': 0,
    '1102': 0,
    '1201': 0,
    '2101': 0,
    '3101': 0,
    '4101': 0,
    '5101': 0,
    '5201': 0,
    '5202': 0,
  };

  for (const entry of allEntries) {
    for (const line of entry.lines) {
      const cat = line.category;
      if (cat === 'ASSET' || cat === 'EXPENSE') {
        balances[line.accountCode] += line.debit - line.credit;
      } else {
        balances[line.accountCode] += line.credit - line.debit;
      }
    }
  }

  const cashBalance = balances['1101'];
  const receivablesBalance = balances['1102'];
  const inventoryLedgerBalance = balances['1201'];
  const inventoryPhysicalValuation = Math.round(
    store.products.reduce((sum, p) => sum + p.stock * p.avgCost, 0)
  );
  const totalAssets = cashBalance + receivablesBalance + inventoryLedgerBalance;

  const payablesBalance = balances['2101'];
  const capitalBalance = balances['3101'];
  const cumulativeNetProfit =
    balances['4101'] - balances['5101'] - balances['5201'] - balances['5202'];
  const totalLiabilitiesAndEquity = payablesBalance + capitalBalance + cumulativeNetProfit;

  const journalEntries = allEntries.filter((e) => inPeriod(e.date));

  return {
    periodStart,
    periodEnd,
    grossSales,
    salesReturns,
    netSales,
    cogs,
    grossProfit,
    grossMarginPct,
    operatingExpenses,
    stockLossExpenses,
    totalExpenses,
    netProfit,
    netMarginPct,
    expenseByCategory,
    cashInSales,
    cashInReceivables,
    cashInCapital,
    totalCashIn,
    cashOutPurchases,
    cashOutPayables,
    cashOutExpenses,
    cashOutOwnerDraw,
    totalCashOut,
    netCashFlow,
    cashBalance,
    receivablesBalance,
    inventoryLedgerBalance,
    inventoryPhysicalValuation,
    totalAssets,
    payablesBalance,
    capitalBalance,
    cumulativeNetProfit,
    totalLiabilitiesAndEquity,
    isBalanced: Math.abs(totalAssets - totalLiabilitiesAndEquity) <= 5,
    journalEntries,
  };
}

export function formatIDR(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = new Intl.NumberFormat('id-ID').format(abs);
  return amount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('id-ID').format(num);
}

export function getMovementTypeLabel(type: StockMovement['type']): string {
  switch (type) {
    case 'IN_PURCHASE':
      return 'Pembelian Stok';
    case 'IN_RETURN':
      return 'Retur Penjualan';
    case 'IN_CAPITAL':
      return 'Modal Awal Barang';
    case 'OUT_SALE':
      return 'Penjualan Barang';
    case 'OUT_USAGE':
      return 'Pemakaian / Rusak';
    case 'ADJUSTMENT':
      return 'Penyesuaian Stok';
  }
}

export function getFinanceTypeLabel(type: FinancialTransaction['type']): string {
  switch (type) {
    case 'EXPENSE':
      return 'Beban Operasional';
    case 'PAY_DEBT':
      return 'Pelunasan Hutang';
    case 'RECEIVE_RECEIVABLE':
      return 'Penerimaan Piutang';
    case 'CAPITAL_IN':
      return 'Setoran Modal';
    case 'OWNER_DRAW':
      return 'Prive Pemilik';
  }
}

export function getProductStatus(p: Product): 'HABIS' | 'MENIPIS' | 'AMAN' {
  if (p.stock <= 0) return 'HABIS';
  if (p.stock <= p.minStock) return 'MENIPIS';
  return 'AMAN';
}
