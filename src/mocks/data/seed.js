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
      id: 'usr_manager',
      name: 'Sumaiya Manager',
      email: 'manager@dokaan.local',
      password: 'manager123',
      role: 'manager',
      active: true,
      branch_id: BRANCH,
      created_at: daysAgo(45),
      created_by: 'usr_admin',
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

  const categories = [
    { id: 'cat_rice', name: 'Rice & Lentils', sort: 1 },
    { id: 'cat_oil', name: 'Oil & Spices', sort: 2 },
    { id: 'cat_dairy', name: 'Dairy & Eggs', sort: 3 },
    { id: 'cat_snacks', name: 'Snacks', sort: 4 },
    { id: 'cat_drinks', name: 'Drinks', sort: 5 },
    { id: 'cat_personal', name: 'Personal Care', sort: 6 },
    { id: 'cat_home', name: 'Household', sort: 7 },
    { id: 'cat_fresh', name: 'Fresh Produce', sort: 8 },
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
      name: 'Fatema Begum',
      mobile: '01822223333',
      address: 'Uttara Sector 7',
      due_balance: 45000,
      branch_id: BRANCH,
      created_at: daysAgo(20),
      created_by: 'usr_manager',
    },
    {
      id: 'cus_3',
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
      name: 'Pran Distribution',
      mobile: '01820002222',
      address: 'Tejgaon',
      payable_balance: 120000,
      branch_id: BRANCH,
      created_at: daysAgo(35),
      created_by: 'usr_manager',
    },
    {
      id: 'sup_3',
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
    branch_id: BRANCH,
  };

  const sales = [];
  const stockMovements = [];
  const payments = [];
  const expenses = [];
  const purchases = [];
  const returns = [];
  const cashbook = [];
  const cashiers = ['usr_cashier', 'usr_manager', 'usr_admin'];

  for (let day = 6; day >= 0; day--) {
    const salesCount = 3 + ((6 - day) % 3);
    for (let s = 0; s < salesCount; s++) {
      const p1 = products[(day + s) % products.length];
      const p2 = products[(day + s + 3) % products.length];
      const qty1 = 1 + (s % 3);
      const qty2 = 1 + ((s + 1) % 2);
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
      const cashier = cashiers[(day + s) % cashiers.length];
      const saleId = uid('sale');
      const created_at = daysAgo(day, 10 + s);
      const customer = s % 4 === 0 ? customers[0] : null;
      const method = customer && s % 4 === 0 ? 'due' : s % 3 === 0 ? 'bkash' : 'cash';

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
    }
  }

  expenses.push(
    {
      id: uid('exp'),
      category: 'Rent',
      amount: 2500000,
      note: 'Shop rent',
      branch_id: BRANCH,
      created_by: 'usr_admin',
      created_at: daysAgo(2, 9),
    },
    {
      id: uid('exp'),
      category: 'Electricity',
      amount: 450000,
      note: 'Utility bill',
      branch_id: BRANCH,
      created_by: 'usr_manager',
      created_at: daysAgo(1, 11),
    },
    {
      id: uid('exp'),
      category: 'Transport',
      amount: 80000,
      note: 'Goods delivery',
      branch_id: BRANCH,
      created_by: 'usr_cashier',
      created_at: daysAgo(0, 8),
    },
  );

  expenses.forEach((e) => {
    cashbook.push({
      id: uid('cb'),
      type: 'out',
      category: 'expense',
      amount: e.amount,
      method: 'cash',
      ref_id: e.id,
      note: e.note,
      branch_id: BRANCH,
      created_by: e.created_by,
      created_at: e.created_at,
    });
  });

  return {
    users,
    categories,
    products,
    customers,
    suppliers,
    settings,
    sales,
    stockMovements,
    payments,
    expenses,
    purchases,
    returns,
    cashbook,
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
