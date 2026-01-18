const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const file = path.join(dataDir, 'store.json');

function defaultStore() {
  return {
    lastSaleId: 0,
    sales: [],
    lastCustomerId: 0,
    customers: [],
    lastExpenseId: 0,
    expenses: [],
    rates: {} // date -> rate
  };
}

function load() {
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify(defaultStore(), null, 2));
  }
  const raw = fs.readFileSync(file, 'utf8') || '{}';
  try {
    const d = JSON.parse(raw);
    // migrate old format (sales.json) if needed
    if (d.lastId !== undefined && Array.isArray(d.sales)) {
      return Object.assign(defaultStore(), {
        lastSaleId: d.lastId || 0,
        sales: d.sales || []
      });
    }
    return Object.assign(defaultStore(), d);
  } catch (e) {
    return defaultStore();
  }
}

function save(data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// Sales
function addSale(sale) {
  const data = load();
  const id = data.lastSaleId + 1;
  const now = new Date().toISOString();
  const record = {
    id,
    timestamp: now,
    date: sale.date || now.split('T')[0],
    customer_name: sale.customer_name || '',
    email: sale.email || '',
    phone: sale.phone || '',
    village: sale.village || '',
    quantity: Number(sale.quantity) || 0,
    unit: sale.unit || 'kg',
    quantity_kg: Number(sale.quantity_kg) || 0,
    rate_per_kg: Number(sale.rate_per_kg) || 0,
    cost_per_kg: Number(sale.cost_per_kg) || 0,
    sale_amount: Number(sale.sale_amount) || 0,
    cost_amount: Number(sale.cost_amount) || 0,
    profit: Number(sale.profit) || 0,
    notes: sale.notes || ''
  };
  data.sales.push(record);
  data.lastSaleId = id;
  save(data);
  return record;
}

function getRecent(limit = 100) {
  const data = load();
  return data.sales.slice(-limit).reverse();
}

function getAllSales() {
  const data = load();
  return data.sales;
}

// Rates
function setRate(date, rate) {
  const data = load();
  data.rates = data.rates || {};
  data.rates[date] = Number(rate);
  save(data);
  return { date, rate: Number(rate) };
}
function getRate(date) {
  const data = load();
  return (data.rates && data.rates[date]) ? Number(data.rates[date]) : null;
}

// Customers
function addCustomer(cust) {
  const data = load();
  const id = data.lastCustomerId + 1;
  const record = {
    id,
    name: cust.name || '',
    email: cust.email || '',
    phone: cust.phone || '',
    village: cust.village || ''
  };
  data.customers.push(record);
  data.lastCustomerId = id;
  save(data);
  return record;
}

function getCustomers() {
  const data = load();
  return data.customers || [];
}

// Expenses
function addExpense(exp) {
  const data = load();
  const id = data.lastExpenseId + 1;
  const now = new Date().toISOString();
  const record = {
    id,
    timestamp: now,
    date: exp.date || now.split('T')[0],
    description: exp.description || '',
    amount: Number(exp.amount) || 0,
    notes: exp.notes || ''
  };
  data.expenses.push(record);
  data.lastExpenseId = id;
  save(data);
  return record;
}

function getExpenses() {
  const data = load();
  return data.expenses || [];
}

// Analytics
function getAnalytics() {
  const data = load();

  const byDate = {};
  let totalSales = 0, totalCost = 0, totalProfit = 0;

  data.sales.forEach(r => {
    const d = r.date || (r.timestamp || '').split('T')[0];
    if (!byDate[d]) byDate[d] = { revenue: 0, cost: 0, profit: 0 };
    byDate[d].revenue += Number(r.sale_amount) || 0;
    byDate[d].cost += Number(r.cost_amount) || 0;
    byDate[d].profit += Number(r.profit) || 0;
    totalSales += Number(r.sale_amount) || 0;
    totalCost += Number(r.cost_amount) || 0;
    totalProfit += Number(r.profit) || 0;
  });

  const daily = Object.keys(byDate).sort().map(d => ({ date: d, ...byDate[d] }));

  // today's metrics
  const today = new Date().toISOString().split('T')[0];
  const todayTotals = byDate[today] || { revenue: 0, cost: 0, profit: 0 };

  // monthly totals (by YYYY-MM)
  const byMonth = {};
  Object.keys(byDate).forEach(d => {
    const month = d.slice(0,7);
    if (!byMonth[month]) byMonth[month] = { revenue:0, cost:0, profit:0 };
    byMonth[month].revenue += byDate[d].revenue;
    byMonth[month].cost += byDate[d].cost;
    byMonth[month].profit += byDate[d].profit;
  });
  const monthly = Object.keys(byMonth).sort().map(m => ({ month: m, ...byMonth[m] }));

  // expenses totals
  const totalExpenses = (data.expenses || []).reduce((s, e) => s + (Number(e.amount)||0), 0);
  const netProfit = totalProfit - totalExpenses;

  return {
    daily,
    monthly,
    summary: { totalSales, totalCost, totalProfit, totalExpenses, netProfit },
    today: todayTotals
  };
}

module.exports = {
  addSale,
  getRecent,
  getAllSales,
  getAnalytics,
  setRate,
  getRate,
  addCustomer,
  getCustomers,
  addExpense,
  getExpenses
};