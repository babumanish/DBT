const path = require('path');
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// API: create sale
app.post('/api/sales', (req, res) => {
  try {
    const s = req.body;
    const q = parseFloat(s.quantity) || 0;
    const unit = (s.unit || 'kg').toLowerCase();
    const qkg = unit === 'g' ? q / 1000 : q;
    let rate = parseFloat(s.rate_per_kg) || 0;
    const cost = parseFloat(s.cost_per_kg) || 0;

    const now = new Date().toISOString();
    const date = s.date || now.split('T')[0];

    // If rate not provided, try today's market rate
    if (!rate || rate === 0) {
      const r = db.getRate(date);
      if (r) rate = r;
    }

    const sale_amount = qkg * rate;
    const cost_amount = qkg * cost;
    const profit = sale_amount - cost_amount;

    const record = db.addSale({
      date,
      customer_name: s.customer_name || '',
      email: s.email || '',
      phone: s.phone || '',
      village: s.village || '',
      quantity: q,
      unit,
      quantity_kg: qkg,
      rate_per_kg: rate,
      cost_per_kg: cost,
      sale_amount,
      cost_amount,
      profit,
      notes: s.notes || ''
    });

    res.json({ status: 'ok', id: record.id, sale_amount, profit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// MARKET RATES
app.get('/api/market-rate/today', (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const rate = db.getRate(today);
    res.json({ date: today, rate: rate });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.post('/api/market-rate', (req, res) => {
  try {
    const { date, rate } = req.body;
    if (!date || rate === undefined) return res.status(400).json({ status: 'error', message: 'date and rate are required' });
    const r = db.setRate(date, rate);
    res.json({ status: 'ok', rate: r });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// CUSTOMERS
app.get('/api/customers', (req, res) => {
  try {
    const rows = db.getCustomers();
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.post('/api/customers', (req, res) => {
  try {
    const c = db.addCustomer(req.body);
    res.json({ status: 'ok', customer: c });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// EXPENSES
app.get('/api/expenses', (req, res) => {
  try {
    const rows = db.getExpenses();
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

app.post('/api/expenses', (req, res) => {
  try {
    const e = db.addExpense(req.body);
    res.json({ status: 'ok', expense: e });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// API: fetch recent sales (optional filters)
app.get('/api/sales', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const q = db.getRecent(limit || 100);
    res.json(q);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// API: analytics (daily totals and summary)
app.get('/api/analytics', (req, res) => {
  try {
    const data = db.getAnalytics();
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// API: export CSV
app.get('/api/export', (req, res) => {
  try {
    const rows = db.getAll();
    const header = Object.keys(rows[0] || {});
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="sales.csv"');

    // simple CSV stringify
    const stringify = require('csv-stringify');
    stringify(rows, { header: true, columns: header }, (err, output) => {
      if (err) return res.status(500).send('Error generating CSV');
      res.send(output);
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});