import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type {
  FinancialTransaction,
  FinancialTransactionType,
  LedgerStore,
  PaymentMethod,
  Product,
  StockMovement,
  StockMovementType,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'ledger.json');

function buildInitialSeed(): LedgerStore {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const prevDate = (day: number) => `${y}-${m}-${String(Math.min(day, 28)).padStart(2, '0')}`;

  const products: Product[] = [
    {
      id: 'prd-1',
      sku: 'ELK-001',
      name: 'Router Wi-Fi 6 Dual Band AX3000',
      category: 'Elektronik & Jaringan',
      unit: 'unit',
      stock: 22,
      minStock: 8,
      avgCost: 620000,
      sellPrice: 890000,
      updatedAt: now.toISOString(),
    },
    {
      id: 'prd-2',
      sku: 'ELK-002',
      name: 'Kabel LAN Cat6 UTP 305m',
      category: 'Elektronik & Jaringan',
      unit: 'box',
      stock: 6,
      minStock: 8,
      avgCost: 780000,
      sellPrice: 1050000,
      updatedAt: now.toISOString(),
    },
    {
      id: 'prd-3',
      sku: 'KMS-001',
      name: 'Kardus Packing Double Wall 40x30x25',
      category: 'Kemasan & Logistik',
      unit: 'pcs',
      stock: 180,
      minStock: 50,
      avgCost: 8500,
      sellPrice: 14000,
      updatedAt: now.toISOString(),
    },
    {
      id: 'prd-4',
      sku: 'ATK-001',
      name: 'Kertas Thermal Resi 100x150mm (500 lbr)',
      category: 'Perlengkapan Toko',
      unit: 'roll',
      stock: 45,
      minStock: 15,
      avgCost: 32000,
      sellPrice: 52000,
      updatedAt: now.toISOString(),
    },
    {
      id: 'prd-5',
      sku: 'ELK-003',
      name: 'Switch Gigabit 8-Port Metal',
      category: 'Elektronik & Jaringan',
      unit: 'unit',
      stock: 0,
      minStock: 5,
      avgCost: 340000,
      sellPrice: 495000,
      updatedAt: now.toISOString(),
    },
    {
      id: 'prd-6',
      sku: 'AKS-001',
      name: 'Barcode Scanner Wireless 2D',
      category: 'Perlengkapan Toko',
      unit: 'unit',
      stock: 14,
      minStock: 5,
      avgCost: 410000,
      sellPrice: 645000,
      updatedAt: now.toISOString(),
    },
  ];

  // Note: Seed movements match exact ending stock & balanced accounting!
  // Let's make initial stock come from IN_CAPITAL & IN_PURCHASE minus OUT_SALE & OUT_USAGE
  const movements: StockMovement[] = [
    {
      id: 'mov-1',
      referenceNo: `TRX-${y}${m}-001`,
      date: prevDate(1),
      type: 'IN_CAPITAL',
      direction: 'IN',
      productId: 'prd-1',
      productSku: 'ELK-001',
      productName: 'Router Wi-Fi 6 Dual Band AX3000',
      unit: 'unit',
      quantity: 20,
      unitPrice: 600000,
      costPerUnit: 600000,
      totalAmount: 12000000,
      cogsAmount: 0,
      paymentMethod: 'INTERNAL',
      counterparty: 'Gudang Pusat',
      notes: 'Saldo awal persediaan bulan berjalan',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-2',
      referenceNo: `TRX-${y}${m}-002`,
      date: prevDate(1),
      type: 'IN_CAPITAL',
      direction: 'IN',
      productId: 'prd-2',
      productSku: 'ELK-002',
      productName: 'Kabel LAN Cat6 UTP 305m',
      unit: 'box',
      quantity: 12,
      unitPrice: 780000,
      costPerUnit: 780000,
      totalAmount: 9360000,
      cogsAmount: 0,
      paymentMethod: 'INTERNAL',
      counterparty: 'Gudang Pusat',
      notes: 'Saldo awal persediaan bulan berjalan',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-3',
      referenceNo: `TRX-${y}${m}-003`,
      date: prevDate(1),
      type: 'IN_CAPITAL',
      direction: 'IN',
      productId: 'prd-3',
      productSku: 'KMS-001',
      productName: 'Kardus Packing Double Wall 40x30x25',
      unit: 'pcs',
      quantity: 200,
      unitPrice: 8500,
      costPerUnit: 8500,
      totalAmount: 1700000,
      cogsAmount: 0,
      paymentMethod: 'INTERNAL',
      counterparty: 'Gudang Pusat',
      notes: 'Saldo awal persediaan bulan berjalan',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-4',
      referenceNo: `TRX-${y}${m}-004`,
      date: prevDate(1),
      type: 'IN_CAPITAL',
      direction: 'IN',
      productId: 'prd-4',
      productSku: 'ATK-001',
      productName: 'Kertas Thermal Resi 100x150mm (500 lbr)',
      unit: 'roll',
      quantity: 60,
      unitPrice: 32000,
      costPerUnit: 32000,
      totalAmount: 1920000,
      cogsAmount: 0,
      paymentMethod: 'INTERNAL',
      counterparty: 'Gudang Pusat',
      notes: 'Saldo awal persediaan bulan berjalan',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-5',
      referenceNo: `TRX-${y}${m}-005`,
      date: prevDate(1),
      type: 'IN_CAPITAL',
      direction: 'IN',
      productId: 'prd-5',
      productSku: 'ELK-003',
      productName: 'Switch Gigabit 8-Port Metal',
      unit: 'unit',
      quantity: 8,
      unitPrice: 340000,
      costPerUnit: 340000,
      totalAmount: 2720000,
      cogsAmount: 0,
      paymentMethod: 'INTERNAL',
      counterparty: 'Gudang Pusat',
      notes: 'Saldo awal persediaan bulan berjalan',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-6',
      referenceNo: `TRX-${y}${m}-006`,
      date: prevDate(1),
      type: 'IN_CAPITAL',
      direction: 'IN',
      productId: 'prd-6',
      productSku: 'AKS-001',
      productName: 'Barcode Scanner Wireless 2D',
      unit: 'unit',
      quantity: 18,
      unitPrice: 410000,
      costPerUnit: 410000,
      totalAmount: 7380000,
      cogsAmount: 0,
      paymentMethod: 'INTERNAL',
      counterparty: 'Gudang Pusat',
      notes: 'Saldo awal persediaan bulan berjalan',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-7',
      referenceNo: `TRX-${y}${m}-007`,
      date: prevDate(2),
      type: 'IN_PURCHASE',
      direction: 'IN',
      productId: 'prd-1',
      productSku: 'ELK-001',
      productName: 'Router Wi-Fi 6 Dual Band AX3000',
      unit: 'unit',
      quantity: 10,
      unitPrice: 660000,
      costPerUnit: 620000,
      totalAmount: 6600000,
      cogsAmount: 0,
      paymentMethod: 'CREDIT',
      counterparty: 'PT Nusantara Distribusi',
      notes: 'Restock batch #2 tempo 14 hari',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-8',
      referenceNo: `TRX-${y}${m}-008`,
      date: prevDate(3),
      type: 'OUT_SALE',
      direction: 'OUT',
      productId: 'prd-1',
      productSku: 'ELK-001',
      productName: 'Router Wi-Fi 6 Dual Band AX3000',
      unit: 'unit',
      quantity: 8,
      unitPrice: 890000,
      costPerUnit: 620000,
      totalAmount: 7120000,
      cogsAmount: 4960000,
      paymentMethod: 'CASH',
      counterparty: 'CV Maju Bersama',
      notes: 'Pengiriman proyek jaringan kantor',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-9',
      referenceNo: `TRX-${y}${m}-009`,
      date: prevDate(4),
      type: 'OUT_SALE',
      direction: 'OUT',
      productId: 'prd-2',
      productSku: 'ELK-002',
      productName: 'Kabel LAN Cat6 UTP 305m',
      unit: 'box',
      quantity: 6,
      unitPrice: 1050000,
      costPerUnit: 780000,
      totalAmount: 6300000,
      cogsAmount: 4680000,
      paymentMethod: 'CREDIT',
      counterparty: 'PT Karya Informatika',
      notes: 'Invoice tempo 7 hari',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-10',
      referenceNo: `TRX-${y}${m}-010`,
      date: prevDate(5),
      type: 'OUT_USAGE',
      direction: 'OUT',
      productId: 'prd-3',
      productSku: 'KMS-001',
      productName: 'Kardus Packing Double Wall 40x30x25',
      unit: 'pcs',
      quantity: 20,
      unitPrice: 8500,
      costPerUnit: 8500,
      totalAmount: 170000,
      cogsAmount: 170000,
      paymentMethod: 'INTERNAL',
      counterparty: 'Divisi Pengiriman',
      notes: 'Pemakaian kemasan pengiriman mingguan',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-11',
      referenceNo: `TRX-${y}${m}-011`,
      date: prevDate(6),
      type: 'OUT_SALE',
      direction: 'OUT',
      productId: 'prd-4',
      productSku: 'ATK-001',
      productName: 'Kertas Thermal Resi 100x150mm (500 lbr)',
      unit: 'roll',
      quantity: 15,
      unitPrice: 52000,
      costPerUnit: 32000,
      totalAmount: 780000,
      cogsAmount: 480000,
      paymentMethod: 'CASH',
      counterparty: 'Toko Berkah Express',
      notes: 'Penjualan tunai langsung',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-12',
      referenceNo: `TRX-${y}${m}-012`,
      date: prevDate(7),
      type: 'OUT_SALE',
      direction: 'OUT',
      productId: 'prd-5',
      productSku: 'ELK-003',
      productName: 'Switch Gigabit 8-Port Metal',
      unit: 'unit',
      quantity: 8,
      unitPrice: 495000,
      costPerUnit: 340000,
      totalAmount: 3960000,
      cogsAmount: 2720000,
      paymentMethod: 'CASH',
      counterparty: 'PT Sinar Mandiri',
      notes: 'Stok habis terjual untuk instalasi gedung',
      createdAt: now.toISOString(),
    },
    {
      id: 'mov-13',
      referenceNo: `TRX-${y}${m}-013`,
      date: prevDate(8),
      type: 'OUT_SALE',
      direction: 'OUT',
      productId: 'prd-6',
      productSku: 'AKS-001',
      productName: 'Barcode Scanner Wireless 2D',
      unit: 'unit',
      quantity: 4,
      unitPrice: 645000,
      costPerUnit: 410000,
      totalAmount: 2580000,
      cogsAmount: 1640000,
      paymentMethod: 'CASH',
      counterparty: 'Minimarket Sentosa',
      notes: 'Paket kasir cabang baru',
      createdAt: now.toISOString(),
    },
  ];

  const finances: FinancialTransaction[] = [
    {
      id: 'fin-1',
      referenceNo: `FIN-${y}${m}-001`,
      date: prevDate(1),
      type: 'CAPITAL_IN',
      category: 'Setoran Modal',
      amount: 35000000,
      description: 'Saldo kas awal operasional gudang & toko',
      counterparty: 'Pemilik Usaha',
      createdAt: now.toISOString(),
    },
    {
      id: 'fin-2',
      referenceNo: `FIN-${y}${m}-002`,
      date: prevDate(5),
      type: 'EXPENSE',
      category: 'Beban Sewa & Utilitas',
      amount: 2450000,
      description: 'Listrik gudang, internet, dan pemeliharaan AC',
      counterparty: 'PLN & ISP',
      createdAt: now.toISOString(),
    },
    {
      id: 'fin-3',
      referenceNo: `FIN-${y}${m}-003`,
      date: prevDate(6),
      type: 'EXPENSE',
      category: 'Biaya Pengiriman',
      amount: 640000,
      description: 'Ongkos kirim ekspedisi ke pelanggan luar kota',
      counterparty: 'JNE Cargo',
      createdAt: now.toISOString(),
    },
    {
      id: 'fin-4',
      referenceNo: `FIN-${y}${m}-004`,
      date: prevDate(7),
      type: 'PAY_DEBT',
      category: 'Pelunasan Hutang',
      amount: 3000000,
      description: 'Cicilan pertama pembelian Router AX3000',
      counterparty: 'PT Nusantara Distribusi',
      createdAt: now.toISOString(),
    },
    {
      id: 'fin-5',
      referenceNo: `FIN-${y}${m}-005`,
      date: prevDate(8),
      type: 'RECEIVE_RECEIVABLE',
      category: 'Penerimaan Piutang',
      amount: 3150000,
      description: 'Pembayaran termin 1 invoice Kabel LAN Cat6',
      counterparty: 'PT Karya Informatika',
      createdAt: now.toISOString(),
    },
  ];

  return {
    companyName: 'CV Niaga Mandiri Sejahtera',
    products,
    movements,
    finances,
  };
}

function ensureStore(): LedgerStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const seed = buildInitialSeed();
    fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return JSON.parse(raw) as LedgerStore;
}

function saveStore(store: LedgerStore): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
}

function makeRef(prefix: string, count: number): string {
  const now = new Date();
  const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  return `${prefix}-${ym}-${String(count + 1).padStart(3, '0')}`;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/store', (_req, res) => {
    const store = ensureStore();
    res.json(store);
  });

  app.patch('/api/settings', (req, res) => {
    const store = ensureStore();
    const { companyName } = req.body as { companyName?: string };
    if (companyName && companyName.trim()) {
      store.companyName = companyName.trim();
      saveStore(store);
    }
    res.json(store);
  });

  app.post('/api/reset-demo', (_req, res) => {
    const seed = buildInitialSeed();
    saveStore(seed);
    res.json(seed);
  });

  app.post('/api/products', (req, res) => {
    const store = ensureStore();
    const body = req.body as {
      sku?: string;
      name?: string;
      category?: string;
      unit?: string;
      initialStock?: number;
      minStock?: number;
      avgCost?: number;
      sellPrice?: number;
    };

    const sku = (body.sku || '').trim().toUpperCase();
    const name = (body.name || '').trim();
    const category = (body.category || 'Umum').trim();
    const unit = (body.unit || 'pcs').trim();
    const initialStock = Math.max(0, Number(body.initialStock ?? 0));
    const minStock = Math.max(0, Number(body.minStock ?? 5));
    const avgCost = Math.max(0, Number(body.avgCost ?? 0));
    const sellPrice = Math.max(0, Number(body.sellPrice ?? 0));

    if (!sku || !name) {
      res.status(400).json({ error: 'SKU dan nama barang wajib diisi.' });
      return;
    }
    if (store.products.some((p) => p.sku.toLowerCase() === sku.toLowerCase())) {
      res.status(400).json({ error: `Kode SKU "${sku}" sudah terdaftar.` });
      return;
    }

    const nowIso = new Date().toISOString();
    const newProduct: Product = {
      id: `prd-${Date.now()}`,
      sku,
      name,
      category,
      unit,
      stock: initialStock,
      minStock,
      avgCost,
      sellPrice,
      updatedAt: nowIso,
    };

    store.products.push(newProduct);

    if (initialStock > 0 && avgCost > 0) {
      const today = nowIso.slice(0, 10);
      const mov: StockMovement = {
        id: `mov-${Date.now()}`,
        referenceNo: makeRef('TRX', store.movements.length),
        date: today,
        type: 'IN_CAPITAL',
        direction: 'IN',
        productId: newProduct.id,
        productSku: newProduct.sku,
        productName: newProduct.name,
        unit: newProduct.unit,
        quantity: initialStock,
        unitPrice: avgCost,
        costPerUnit: avgCost,
        totalAmount: Math.round(initialStock * avgCost),
        cogsAmount: 0,
        paymentMethod: 'INTERNAL',
        counterparty: 'Modal Awal Gudang',
        notes: 'Pencatatan stok awal barang baru',
        createdAt: nowIso,
      };
      store.movements.unshift(mov);
    }

    saveStore(store);
    res.status(201).json(store);
  });

  app.put('/api/products/:id', (req, res) => {
    const store = ensureStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Barang tidak ditemukan.' });
      return;
    }
    const body = req.body as Partial<Product>;
    const existing = store.products[idx];
    const nextSku = (body.sku ?? existing.sku).trim().toUpperCase();
    if (
      store.products.some(
        (p) => p.id !== existing.id && p.sku.toLowerCase() === nextSku.toLowerCase()
      )
    ) {
      res.status(400).json({ error: `Kode SKU "${nextSku}" sudah digunakan barang lain.` });
      return;
    }

    store.products[idx] = {
      ...existing,
      sku: nextSku,
      name: (body.name ?? existing.name).trim(),
      category: (body.category ?? existing.category).trim(),
      unit: (body.unit ?? existing.unit).trim(),
      minStock: Math.max(0, Number(body.minStock ?? existing.minStock)),
      sellPrice: Math.max(0, Number(body.sellPrice ?? existing.sellPrice)),
      updatedAt: new Date().toISOString(),
    };

    saveStore(store);
    res.json(store);
  });

  app.post('/api/movements', (req, res) => {
    const store = ensureStore();
    const body = req.body as {
      date?: string;
      type?: StockMovementType;
      direction?: 'IN' | 'OUT';
      productId?: string;
      quantity?: number;
      unitPrice?: number;
      paymentMethod?: PaymentMethod;
      counterparty?: string;
      notes?: string;
    };

    const product = store.products.find((p) => p.id === body.productId);
    if (!product) {
      res.status(404).json({ error: 'Barang tidak ditemukan.' });
      return;
    }

    const type = body.type;
    if (!type) {
      res.status(400).json({ error: 'Jenis transaksi barang wajib dipilih.' });
      return;
    }

    const quantity = Number(body.quantity ?? 0);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      res.status(400).json({ error: 'Jumlah barang harus lebih dari 0.' });
      return;
    }

    let direction: 'IN' | 'OUT' = 'IN';
    if (type === 'OUT_SALE' || type === 'OUT_USAGE') {
      direction = 'OUT';
    } else if (type === 'ADJUSTMENT') {
      direction = body.direction === 'OUT' ? 'OUT' : 'IN';
    } else {
      direction = 'IN';
    }

    if (direction === 'OUT' && quantity > product.stock) {
      res.status(400).json({
        error: `Stok ${product.name} tidak mencukupi (tersedia ${product.stock} ${product.unit}).`,
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const date = (body.date || nowIso.slice(0, 10)).slice(0, 10);
    let unitPrice = Math.max(0, Number(body.unitPrice ?? 0));
    let costPerUnit = product.avgCost;
    let totalAmount = 0;
    let cogsAmount = 0;
    let paymentMethod: PaymentMethod = body.paymentMethod || 'CASH';

    if (type === 'IN_PURCHASE' || type === 'IN_CAPITAL') {
      const prevVal = product.stock * product.avgCost;
      const incomingVal = quantity * unitPrice;
      const nextStock = product.stock + quantity;
      const nextAvgCost = nextStock > 0 ? (prevVal + incomingVal) / nextStock : unitPrice;
      product.stock = nextStock;
      product.avgCost = nextAvgCost;
      costPerUnit = Math.round(nextAvgCost);
      totalAmount = Math.round(incomingVal);
      if (type === 'IN_CAPITAL') paymentMethod = 'INTERNAL';
    } else if (type === 'OUT_SALE') {
      if (unitPrice <= 0) unitPrice = product.sellPrice;
      totalAmount = Math.round(quantity * unitPrice);
      cogsAmount = Math.round(quantity * product.avgCost);
      product.stock -= quantity;
    } else if (type === 'IN_RETURN') {
      if (unitPrice <= 0) unitPrice = product.sellPrice;
      totalAmount = Math.round(quantity * unitPrice);
      cogsAmount = Math.round(quantity * product.avgCost);
      product.stock += quantity;
    } else if (type === 'OUT_USAGE') {
      unitPrice = product.avgCost;
      totalAmount = Math.round(quantity * product.avgCost);
      cogsAmount = totalAmount;
      product.stock -= quantity;
      paymentMethod = 'INTERNAL';
    } else if (type === 'ADJUSTMENT') {
      unitPrice = product.avgCost;
      totalAmount = Math.round(quantity * product.avgCost);
      cogsAmount = totalAmount;
      if (direction === 'IN') {
        product.stock += quantity;
      } else {
        product.stock -= quantity;
      }
      paymentMethod = 'INTERNAL';
    }

    product.updatedAt = nowIso;

    const movement: StockMovement = {
      id: `mov-${Date.now()}`,
      referenceNo: makeRef('TRX', store.movements.length),
      date,
      type,
      direction,
      productId: product.id,
      productSku: product.sku,
      productName: product.name,
      unit: product.unit,
      quantity,
      unitPrice,
      costPerUnit,
      totalAmount,
      cogsAmount,
      paymentMethod,
      counterparty: (body.counterparty || '').trim(),
      notes: (body.notes || '').trim(),
      createdAt: nowIso,
    };

    store.movements.unshift(movement);
    saveStore(store);
    res.status(201).json(store);
  });

  app.post('/api/finances', (req, res) => {
    const store = ensureStore();
    const body = req.body as {
      date?: string;
      type?: FinancialTransactionType;
      category?: string;
      amount?: number;
      description?: string;
      counterparty?: string;
    };

    const type = body.type;
    const amount = Math.round(Number(body.amount ?? 0));
    if (!type || !Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Jenis dan nominal transaksi keuangan wajib valid (> 0).' });
      return;
    }

    const nowIso = new Date().toISOString();
    const date = (body.date || nowIso.slice(0, 10)).slice(0, 10);
    const fin: FinancialTransaction = {
      id: `fin-${Date.now()}`,
      referenceNo: makeRef('FIN', store.finances.length),
      date,
      type,
      category: (body.category || 'Lainnya').trim(),
      amount,
      description: (body.description || '').trim(),
      counterparty: (body.counterparty || '').trim(),
      createdAt: nowIso,
    };

    store.finances.unshift(fin);
    saveStore(store);
    res.status(201).json(store);
  });

  // Vite middleware in dev, static serving in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NeracaStok server listening on http://localhost:${PORT}`);
  });
}

startServer();
