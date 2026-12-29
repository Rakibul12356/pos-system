import { uid } from '@/lib/utils';

const BRANCH = 'main';

/** @returns {object} Fresh in-memory database with BD grocery sample data */
export function createSeedDb() {
  const now = new Date().toISOString();
  const daysAgo = (n, hour = 12) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    d.setHours(hour, 15, 0, 0);
    return d.toISOString();
  };

  const users = [
    {
      id: 'usr_admin',
      name: 'Rakib Admin',
      email: 'admin@dokaan.local',
      password: 'admin123',
      role: 'admin',
      active: true,
      branch_id: BRANCH,
      created_at: daysAgo(60),
      created_by: 'system',
    },
    {
      id: 'usr_cashier',
      name: 'Karim Cashier',
      email: 'cashier@dokaan.local',
      password: 'cashier123',
      role: 'cashier',
      active: true,
      branch_id: BRANCH,
      created_at: daysAgo(30),
      created_by: 'usr_admin',
    },
  ];

  const dhakaDate = (iso) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(iso));

  const monthsAgoDate = (mAgo, dayOfMonth = 10, hour = 12) => {
    const d = new Date();
    d.setMonth(d.getMonth() - mAgo, Math.min(dayOfMonth, 28));
    d.setHours(hour, 15, 0, 0);
    return d.toISOString();
  };

  const categories = [
    { id: 'cat_rice', name: 'Rice & Lentils', parent_id: null, sort: 1 },
    { id: 'cat_oil', name: 'Oil & Spices', parent_id: null, sort: 2 },
    { id: 'cat_dairy', name: 'Dairy & Eggs', parent_id: null, sort: 3 },
    { id: 'cat_snacks', name: 'Snacks', parent_id: null, sort: 4 },
    { id: 'cat_drinks', name: 'Drinks', parent_id: null, sort: 5 },
    { id: 'cat_personal', name: 'Personal Care', parent_id: null, sort: 6 },
    { id: 'cat_home', name: 'Household', parent_id: null, sort: 7 },
    { id: 'cat_fresh', name: 'Fresh Produce', parent_id: null, sort: 8 },
    { id: 'sub_miniket', name: 'Miniket & Nazirshail', parent_id: 'cat_rice', sort: 9 },
    { id: 'sub_lentils', name: 'Lentils & Pulses', parent_id: 'cat_rice', sort: 10 },
    { id: 'sub_cooking_oil', name: 'Cooking Oil', parent_id: 'cat_oil', sort: 11 },
    { id: 'sub_spices', name: 'Spices & Masala', parent_id: 'cat_oil', sort: 12 },
    { id: 'sub_biscuits', name: 'Biscuits', parent_id: 'cat_snacks', sort: 13 },
    { id: 'sub_chips', name: 'Chips & Chanachur', parent_id: 'cat_snacks', sort: 14 },
    { id: 'sub_soft', name: 'Soft Drinks', parent_id: 'cat_drinks', sort: 15 },
    { id: 'sub_water', name: 'Water & Tea', parent_id: 'cat_drinks', sort: 16 },
  ];

  const products = [
    mk('Miniket Rice 1kg', 'cat_rice', 'Pran', 'kg', 7800, 9000, ['8901001000011'], 120, 20),
    mk('Nazirshail Rice 5kg', 'cat_rice', 'Akij', 'bag', 42000, 48000, ['8901001000028'], 40, 10),
    mk('Masoor Dal 1kg', 'cat_rice', 'Pran', 'kg', 11000, 13000, ['8901001000035'], 55, 15),
    mk('Soybean Oil 2L', 'cat_oil', 'Rupchanda', 'bottle', 32000, 36000, ['8901002000018', '8901002000019'], 70, 15),
    mk('Mustard Oil 500ml', 'cat_oil', 'Teutulia', 'bottle', 14000, 16500, ['8901002000025'], 35, 10),
    mk('Turmeric Powder 200g', 'cat_oil', 'Pran', 'pack', 4500, 6000, ['8901002000032'], 80, 20),
    mk('Chili Powder 200g', 'cat_oil', 'Pran', 'pack', 5000, 7000, ['8901002000049'], 8, 15),
    mk('Fresh Milk 1L', 'cat_dairy', 'Milk Vita', 'pack', 7000, 8500, ['8901003000015'], 48, 20),
    mk('Eggs (12 pcs)', 'cat_dairy', 'Local', 'dozen', 14000, 17000, ['8901003000022'], 25, 10),
    mk('Yogurt 500g', 'cat_dairy', 'Milk Vita', 'cup', 5500, 7000, ['8901003000039'], 30, 12),
    mk('Chanachur 150g', 'cat_snacks', 'Bombay Sweets', 'pack', 2500, 3500, ['8901004000012'], 90, 25),
    mk('Golden Harvest Biscuits', 'cat_snacks', 'Pran', 'pack', 3000, 4500, ['8901004000029'], 60, 20),
    mk('Chips 40g', 'cat_snacks', 'Lay\'s', 'pack', 1200, 2000, ['8901004000036'], 100, 30),
    mk('Mineral Water 500ml', 'cat_drinks', 'Mum', 'bottle', 1000, 1500, ['8901005000019'], 200, 50),
    mk('Soft Drink 250ml', 'cat_drinks', 'Coca-Cola', 'can', 2500, 4000, ['8901005000026'], 75, 20),
    mk('Tea Leaves 200g', 'cat_drinks', 'Ispahani', 'pack', 9000, 12000, ['8901005000033'], 45, 15),
    mk('Soap 100g', 'cat_personal', 'Lifebuoy', 'pc', 2800, 4000, ['8901006000016'], 65, 20),
    mk('Shampoo 180ml', 'cat_personal', 'Sunsilk', 'bottle', 16000, 21000, ['8901006000023'], 28, 10),
    mk('Toothpaste 100g', 'cat_personal', 'Closeup', 'tube', 7000, 9500, ['8901006000030'], 40, 12),
    mk('Detergent Powder 1kg', 'cat_home', 'Surf Excel', 'pack', 14000, 18000, ['8901007000013'], 50, 15),
    mk('Phenol 500ml', 'cat_home', 'Harpic', 'bottle', 9000, 12500, ['8901007000020'], 5, 10),
    mk('Tissue Roll', 'cat_home', 'Bashundhara', 'roll', 3500, 5000, ['8901007000037'], 70, 20),
    mk('Potato 1kg', 'cat_fresh', 'Local', 'kg', 2500, 4000, ['8901008000010'], 80, 25),
    mk('Onion 1kg', 'cat_fresh', 'Local', 'kg', 6000, 8500, ['8901008000027'], 6, 20),
    mk('Tomato 1kg', 'cat_fresh', 'Local', 'kg', 5000, 7000, ['8901008000034'], 35, 15),
  ];

  const customers = [
    {
      id: 'cus_1',
      code: 'CS-1001',
      name: 'Abdul Karim',
      mobile: '01711112222',
      address: 'Mirpur-10, Dhaka',
      due_balance: 150000,
      branch_id: BRANCH,
      created_at: daysAgo(40),
      created_by: 'usr_admin',
    },
    {
      id: 'cus_2',
      code: 'CS-1002',
      name: 'Fatema Begum',
      mobile: '01822223333',
      address: 'Uttara Sector 7',
      due_balance: 45000,
      branch_id: BRANCH,
      created_at: daysAgo(20),
      created_by: 'usr_admin',
    },
    {
      id: 'cus_3',
      code: 'CS-1003',
      name: 'Rafiqul Islam',
      mobile: '01933334444',
      address: 'Mohammadpur',
      due_balance: 0,
      branch_id: BRANCH,
      created_at: daysAgo(10),
      created_by: 'usr_cashier',
    },
    {
      id: 'cus_4',
      code: 'CS-1004',
      name: 'Nazma Akter',
      mobile: '01644445555',
      address: 'Banani',
      due_balance: 82000,
      branch_id: BRANCH,
      created_at: daysAgo(5),
      created_by: 'usr_admin',
    },
  ];

  const suppliers = [
    {
      id: 'sup_1',
      code: 'SUP-1001',
      name: 'Dhaka Wholesale Traders',
      mobile: '01710001111',
      address: 'Kawran Bazar',
      payable_balance: 250000,
      branch_id: BRANCH,
      created_at: daysAgo(50),
      created_by: 'usr_admin',
    },
    {
      id: 'sup_2',
      code: 'SUP-1002',
      name: 'Pran Distribution',
      mobile: '01820002222',
      address: 'Tejgaon',
      payable_balance: 120000,
      branch_id: BRANCH,
      created_at: daysAgo(35),
      created_by: 'usr_admin',
    },
    {
      id: 'sup_3',
      code: 'SUP-1003',
      name: 'Fresh Food Supply',
      mobile: '01930003333',
      address: 'Jatrabari',
      payable_balance: 0,
      branch_id: BRANCH,
      created_at: daysAgo(15),
      created_by: 'usr_admin',
    },
  ];

  const settings = {
    shop_name: 'Dokaan Mart',
    address: 'House 12, Road 5, Mirpur-10, Dhaka',
    phone: '01700001111',
    vat_percent: 5,
    receipt_footer: 'Thank you — visit Dokaan Mart again',
    bengali_digits: false,
    daily_target: 250000,
    weekly_target: 2100000,
    branch_id: BRANCH,
  };

  const sales = [];
  const stockMovements = [];
  const payments = [];
  const expenses = [];
  const purchases = [];
  const returns = [];
  const cashbook = [];
  const cashiers = ['usr_cashier', 'usr_admin'];

  const addDummySale = (created_at, seedA, seedB, { adjustStock = false } = {}) => {
    const p1 = products[seedA % products.length];
    const p2 = products[(seedA + seedB + 3) % products.length];
    const qty1 = 1 + (seedB % 3);
    const qty2 = 1 + ((seedB + 1) % 2);
    const line1 = {
      product_id: p1.id,
      name: p1.name,
      qty: qty1,
      unit_price: p1.sale_price,
      cost_price: p1.cost_price,
      discount: 0,
      line_total: p1.sale_price * qty1,
    };
    const line2 = {
      product_id: p2.id,
      name: p2.name,
      qty: qty2,
      unit_price: p2.sale_price,
      cost_price: p2.cost_price,
      discount: 0,
      line_total: p2.sale_price * qty2,
    };
    const subtotal = line1.line_total + line2.line_total;
    const vat = Math.round(subtotal * 0.05);
    const total = subtotal + vat;
    const cashier = cashiers[(seedA + seedB) % cashiers.length];
    const saleId = uid('sale');
    const customer = seedB % 4 === 0 ? customers[seedA % customers.length] : null;
    const method = customer && seedB % 4 === 0 ? 'due' : seedB % 3 === 0 ? 'bkash' : 'cash';

    sales.push({
      id: saleId,
      invoice_no: `INV-${1000 + sales.length + 1}`,
      items: [line1, line2],
      subtotal,
      discount: 0,
      vat,
      vat_enabled: true,
      total,
      payments: [{ method, amount: method === 'due' ? 0 : total }],
      paid_amount: method === 'due' ? 0 : total,
      due_amount: method === 'due' ? total : 0,
      customer_id: customer?.id || null,
      customer_name: customer?.name || null,
      status: 'completed',
      branch_id: BRANCH,
      created_by: cashier,
      created_at,
    });

    if (adjustStock) {
      [line1, line2].forEach((line) => {
        const prod = products.find((p) => p.id === line.product_id);
        if (prod) prod.stock = Math.max(0, prod.stock - line.qty);
        stockMovements.push({
          id: uid('mov'),
          product_id: line.product_id,
          type: 'sale',
          qty: -line.qty,
          ref_id: saleId,
          note: 'Sale',
          branch_id: BRANCH,
          created_by: cashier,
          created_at,
        });
      });
    }

    if (method !== 'due') {
      cashbook.push({
        id: uid('cb'),
        type: 'in',
        category: 'sale',
        amount: total,
        method,
        ref_id: saleId,
        note: `Sale ${saleId}`,
        branch_id: BRANCH,
        created_by: cashier,
        created_at,
      });
    }
  };

  // Daily sales across the past 30 days (adjusting stock only for the most recent 7 days)
  for (let day = 29; day >= 0; day -= 1) {
    const salesCount = day <= 6 ? 3 + ((6 - day) % 3) : 2 + (day % 4);
    for (let s = 0; s < salesCount; s += 1) {
      addDummySale(daysAgo(day, 10 + s), day + s, s, { adjustStock: day <= 6 });
    }
  }

  // Monthly historical sales for months 1..11 ago (for 3m / 6m / 12m charts)
  for (let mAgo = 1; mAgo <= 11; mAgo += 1) {
    const count = 8 + (mAgo % 5);
    for (let s = 0; s < count; s += 1) {
      const dayOfMonth = 2 + ((s * 3 + mAgo) % 25);
      addDummySale(monthsAgoDate(mAgo, dayOfMonth, 11 + (s % 6)), mAgo * 3 + s, s);
    }
  }

  const addDummyExpense = (
    category,
    amount,
    note,
    created_at,
    method = 'cash',
    created_by = 'usr_admin',
    ref = '',
    extra = {},
  ) => {
    const expense_date = dhakaDate(created_at);
    const exp = {
      id: uid('exp'),
      category,
      amount,
      method,
      expense_date,
      reference: ref,
      note,
      branch_id: BRANCH,
      created_by,
      created_at,
      ...extra,
    };
    expenses.push(exp);
    cashbook.push({
      id: uid('cb'),
      type: 'out',
      category: 'expense',
      amount: exp.amount,
      method: exp.method,
      ref_id: exp.id,
      note: exp.note || exp.category,
      branch_id: BRANCH,
      created_by: exp.created_by,
      created_at: exp.created_at,
    });
  };

  // Recent 30 days expenses
  addDummyExpense('Rent', 1800000, 'Shop monthly rent', daysAgo(2, 9), 'bank', 'usr_admin', 'EXP-101');
  addDummyExpense('Electricity', 450000, 'DESCO utility bill', daysAgo(1, 11), 'bkash', 'usr_admin', 'EXP-102');
  addDummyExpense('Transport', 80000, 'Goods delivery van', daysAgo(0, 8), 'cash', 'usr_cashier', 'EXP-103');
  addDummyExpense('Supplies', 125000, 'Shopping bags & thermal rolls', daysAgo(4, 14), 'cash', 'usr_admin', 'EXP-104');
  addDummyExpense('Salary', 1200000, 'Staff salary', daysAgo(6, 10), 'bank', 'usr_admin', 'EXP-105');
  addDummyExpense('Maintenance', 95000, 'Freezer servicing', daysAgo(9, 15), 'nagad', 'usr_admin', 'EXP-106');
  addDummyExpense('Utilities', 150000, 'Internet & water bill', daysAgo(12, 11), 'bkash', 'usr_admin', 'EXP-107');
  addDummyExpense('Transport', 110000, 'Wholesale market pickup', daysAgo(16, 9), 'cash', 'usr_cashier', 'EXP-108');
  addDummyExpense('Marketing', 200000, 'Shop banner & leaflets', daysAgo(21, 16), 'bkash', 'usr_admin', 'EXP-109');
  addDummyExpense('Packaging', 75000, 'Packing tape & boxes', daysAgo(26, 13), 'cash', 'usr_cashier', 'EXP-110');

  // Monthly historical expenses for months 1..11 ago
  for (let mAgo = 1; mAgo <= 11; mAgo += 1) {
    const rentAt = monthsAgoDate(mAgo, 3, 10);
    const salaryAt = monthsAgoDate(mAgo, 5, 11);
    const elecAt = monthsAgoDate(mAgo, 12, 12);
    addDummyExpense('Rent', 1800000, 'Shop monthly rent', rentAt, 'bank', 'usr_admin', `EXP-M${mAgo}1`, {
      monthly_expense_id: 'mexp_rent',
      billing_month: dhakaDate(rentAt).slice(0, 7),
    });
    addDummyExpense('Salary', 1200000, 'Staff salary', salaryAt, 'bank', 'usr_admin', `EXP-M${mAgo}2`, {
      monthly_expense_id: 'mexp_salary',
      billing_month: dhakaDate(salaryAt).slice(0, 7),
    });
    addDummyExpense('Electricity', 380000 + (mAgo % 3) * 40000, 'Utility bill', elecAt, 'bkash', 'usr_admin', `EXP-M${mAgo}3`, {
      monthly_expense_id: 'mexp_electricity',
      billing_month: dhakaDate(elecAt).slice(0, 7),
    });
    addDummyExpense('Transport', 90000 + (mAgo % 4) * 20000, 'Goods transport', monthsAgoDate(mAgo, 19, 14), 'cash', 'usr_cashier', `EXP-M${mAgo}4`);
  }

  const monthlyExpenses = createDefaultMonthlyExpenses();

  // Opening due purchase records for seeded suppliers so Total Purchased matches Total Due
  suppliers.forEach((sup) => {
    if ((sup.payable_balance || 0) > 0) {
      purchases.push({
        id: uid('pur'),
        supplier_id: sup.id,
        items: [
          {
            product_id: products[0].id,
            name: 'Opening Stock Purchase',
            qty: 1,
            cost_price: sup.payable_balance,
          },
        ],
        total: sup.payable_balance,
        paid: 0,
        due: sup.payable_balance,
        status: 'due',
        method: 'cash',
        note: 'Opening supplier balance',
        branch_id: BRANCH,
        created_by: 'usr_admin',
        created_at: sup.created_at,
      });
    }
  });

  // Seed notifications: stock alerts + latest sales
  const notifications = [];
  products
    .filter((p) => p.active && p.stock <= p.min_stock)
    .forEach((p) => {
      const out = p.stock <= 0;
      notifications.push({
        id: uid('ntf'),
        type: 'stock',
        severity: out ? 'danger' : 'warning',
        title: out ? 'Out of Stock Alert' : 'Low Stock Alert',
        message: out
          ? `${p.name} is out of stock (0 ${p.unit} remaining)`
          : `${p.name} is running low (${p.stock} ${p.unit} left, min ${p.min_stock})`,
        ref_id: p.id,
        link: '/inventory',
        read: false,
        branch_id: BRANCH,
        created_at: now,
      });
    });

  [...sales]
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, 4)
    .forEach((s, idx) => {
      notifications.push({
        id: uid('ntf'),
        type: 'sale',
        severity: 'success',
        title: 'New Sale Completed',
        message: `${s.invoice_no} — ৳${(s.total / 100).toLocaleString('en-BD', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}${s.customer_name ? ` · ${s.customer_name}` : ''}`,
        ref_id: s.id,
        link: '/sales',
        read: idx >= 2,
        branch_id: BRANCH,
        created_by: s.created_by,
        created_at: s.created_at,
      });
    });

  const stockBatches = products
    .filter((p) => (p.stock || 0) > 0)
    .map((p) => ({
      id: uid('bat'),
      product_id: p.id,
      purchase_id: null,
      initial_qty: p.stock,
      remaining_qty: p.stock,
      cost_price: p.cost_price,
      sale_price: p.sale_price,
      created_at: p.created_at,
    }));

  return {
    seedVersion: 9,
    users,
    categories,
    products,
    customers,
    suppliers,
    settings,
    sales,
    stockMovements,
    stockBatches,
    payments,
    expenses,
    monthlyExpenses,
    purchases,
    returns,
    cashbook,
    notifications,
    heldBills: [],
    sessions: {},
  };

  function mk(name, category_id, brand, unit, cost, price, barcodes, stock, min_stock) {
    return {
      id: uid('prd'),
      name,
      category_id,
      brand,
      unit,
      cost_price: cost,
      sale_price: price,
      barcodes,
      image: null,
      stock,
      min_stock,
      active: true,
      branch_id: BRANCH,
      created_at: now,
      created_by: 'usr_admin',
      updated_at: now,
    };
  }
}

export function createDefaultMonthlyExpenses() {
  const now = new Date().toISOString();
  return [
    {
      id: 'mexp_rent',
      title: 'Shop Monthly Rent',
      category: 'Rent',
      amount: 1800000,
      method: 'bank',
      due_day: 5,
      reference: '',
      note: 'Shop monthly rent',
      active: true,
      branch_id: 'main',
      created_by: 'usr_admin',
      created_at: now,
    },
    {
      id: 'mexp_salary',
      title: 'Staff Salary',
      category: 'Salary',
      amount: 1200000,
      method: 'bank',
      due_day: 5,
      reference: '',
      note: 'Monthly staff salary',
      active: true,
      branch_id: 'main',
      created_by: 'usr_admin',
      created_at: now,
    },
    {
      id: 'mexp_electricity',
      title: 'Electricity Bill (DESCO)',
      category: 'Electricity',
      amount: 450000,
      method: 'bkash',
      due_day: 10,
      reference: '',
      note: 'DESCO monthly electricity bill',
      active: true,
      branch_id: 'main',
      created_by: 'usr_admin',
      created_at: now,
    },
    {
      id: 'mexp_utilities',
      title: 'Internet & Water Bill',
      category: 'Utilities',
      amount: 150000,
      method: 'bkash',
      due_day: 15,
      reference: '',
      note: 'Monthly internet & water bill',
      active: true,
      branch_id: 'main',
      created_by: 'usr_admin',
      created_at: now,
    },
  ];
}
