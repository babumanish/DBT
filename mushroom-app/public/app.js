// Lightweight SPA router and views

function $qs(sel, root=document) { return root.querySelector(sel); }
function $qsa(sel, root=document) { return Array.from(root.querySelectorAll(sel)); }

async function apiGet(path){ const r=await fetch(path); return r.json(); }
async function apiPost(path, body){ const r=await fetch(path, {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body)}); return r.json(); }

function navTo(route){ location.hash = '#'+route; }

function setActiveNav(){
  $qsa('.nav-item').forEach(a=>a.classList.remove('active'));
  const route = location.hash.replace('#','') || '/';
  const el = document.querySelector(`a[data-route='${route}']`);
  if (el) el.classList.add('active');
}

async function renderDashboard(){
  const view = document.getElementById('view');
  view.innerHTML = document.querySelector('#dashboardTemplate').innerHTML;

  // load today's rate
  const todayRes = await apiGet('/api/market-rate/today');
  const rateInput = $qs('#today_rate');
  if (todayRes && todayRes.rate) {
    rateInput.value = todayRes.rate;
    $qs('#rate-desc').textContent = `Today's market rate (${todayRes.date})`;
  }

  $qs('#setRate').addEventListener('click', async ()=>{
    const v = Number(rateInput.value) || 0;
    const date = new Date().toISOString().split('T')[0];
    if (v <= 0) return alert('Enter a rate > 0');
    await apiPost('/api/market-rate', { date, rate: v });
    $qs('#rate-desc').textContent = `Today's market rate (${date}) set to ${v}`;
    loadDashboardMetrics();
  });

  loadDashboardMetrics();
}

async function loadDashboardMetrics(){
  const d = await apiGet('/api/analytics');
  $qs('#today_sales').textContent = '₹' + (d.today.revenue || 0).toFixed(2);
  $qs('#today_qty').textContent = ((d.today.revenue && d.today.revenue>0) ? '' : '0 kg sold');
  $qs('#monthly_revenue').textContent = '₹' + ((d.monthly && d.monthly.length) ? d.monthly[d.monthly.length-1].revenue.toFixed(2) : (d.summary.totalSales||0).toFixed(2));
  $qs('#net_profit').textContent = '₹' + (d.summary.netProfit || 0).toFixed(2);

  // chart
  const labels = d.daily.map(x=>x.date);
  const revenue = d.daily.map(x=>x.revenue);
  const profit = d.daily.map(x=>x.profit);
  const ctx = $qs('#chart').getContext('2d');
  if (window._chart) window._chart.destroy();
  window._chart = new Chart(ctx, {
    type:'bar',
    data:{ labels, datasets:[ {label:'Revenue', data:revenue, backgroundColor:'rgba(40,167,69,0.7)'}, {label:'Profit', data:profit, backgroundColor:'rgba(0,123,255,0.7)'} ] },
    options:{ responsive:true, maintainAspectRatio:false }
  });
}

async function renderSales(){
  const view = document.getElementById('view');
  view.innerHTML = document.querySelector('#salesTemplate').innerHTML;

  const list = $qs('#sales_list');
  const form = $qs('#sales_form');

  async function loadList(){
    const rows = await apiGet('/api/sales?limit=200');
    if (!rows || rows.length===0) { list.innerHTML = '<p class="muted">No sales yet</p>'; return; }
    list.innerHTML = rows.map(r => `<div class="sale-row"><div><strong>${r.customer_name||'-'}</strong> ${r.quantity}${r.unit} @ ${r.rate_per_kg} — ₹${r.sale_amount.toFixed(2)}</div><div class="muted">${r.date}</div></div>`).join('');
  }

  form.addEventListener('submit', async e=>{
    e.preventDefault();
    const data = {
      date: $qs('#s_date').value,
      customer_name: $qs('#s_customer').value,
      phone: $qs('#s_phone').value,
      village: $qs('#s_village').value,
      quantity: $qs('#s_quantity').value,
      unit: $qs('#s_unit').value,
      rate_per_kg: $qs('#s_rate').value,
      cost_per_kg: $qs('#s_cost').value,
      notes: $qs('#s_notes').value
    };
    await apiPost('/api/sales', data);
    form.reset();
    loadList();
    loadDashboardMetrics();
  });

  loadList();
}

async function renderExpenses(){
  const view = document.getElementById('view');
  view.innerHTML = document.querySelector('#expensesTemplate').innerHTML;
  const list = $qs('#expenses_list');
  const form = $qs('#expenses_form');

  async function loadList(){
    const rows = await apiGet('/api/expenses');
    if (!rows || rows.length===0) { list.innerHTML = '<p class="muted">No expenses yet</p>'; return; }
    list.innerHTML = rows.map(r => `<div class="sale-row"><div><strong>₹${r.amount.toFixed(2)}</strong> — ${r.description}</div><div class="muted">${r.date}</div></div>`).join('');
  }

  form.addEventListener('submit', async e=>{
    e.preventDefault();
    const data = { date: $qs('#e_date').value, description: $qs('#e_desc').value, amount: $qs('#e_amount').value, notes: $qs('#e_notes').value };
    await apiPost('/api/expenses', data);
    form.reset();
    loadList();
    loadDashboardMetrics();
  });
  loadList();
}

async function renderCustomers(){
  const view = document.getElementById('view');
  view.innerHTML = document.querySelector('#customersTemplate').innerHTML;
  const list = $qs('#customers_list');
  const form = $qs('#customers_form');

  async function loadList(){
    const rows = await apiGet('/api/customers');
    if (!rows || rows.length===0) { list.innerHTML = '<p class="muted">No customers yet</p>'; return; }
    list.innerHTML = rows.map(r => `<div class="sale-row"><div><strong>${r.name}</strong> ${r.phone}</div><div class="muted">${r.email}</div></div>`).join('');
  }

  form.addEventListener('submit', async e=>{
    e.preventDefault();
    const data = { name: $qs('#c_name').value, email: $qs('#c_email').value, phone: $qs('#c_phone').value, village: $qs('#c_village').value };
    await apiPost('/api/customers', data);
    form.reset();
    loadList();
  });
  loadList();
}

function router(){
  setActiveNav();
  const route = location.hash.replace('#','') || '/';
  if (route === '/' ) return renderDashboard();
  if (route === '/sales') return renderSales();
  if (route === '/expenses') return renderExpenses();
  if (route === '/customers') return renderCustomers();
  // default
  renderDashboard();
}

window.addEventListener('hashchange', router);
window.addEventListener('load', ()=>{
  // templates appended to body so we can render
  const t = `
  <template id="dashboardTemplate">
    <div id="dashboardContent">
      <div class="grid">
        <div class="card rate-card">
          <h3>Today's Market Rate</h3>
          <div id="rate-desc" class="muted">Rate not set yet. Enter today's price:</div>
          <div class="rate-input-row">
            <input type="number" id="today_rate" step="any" min="0" placeholder="0.00">
            <button id="setRate">Set</button>
          </div>
        </div>
        <div class="card small"><h4>Today's Sales</h4><div class="big" id="today_sales">₹0</div><div class="muted" id="today_qty">0 kg sold</div></div>
        <div class="card small"><h4>Monthly Revenue</h4><div class="big" id="monthly_revenue">₹0</div><div class="muted">This month</div></div>
        <div class="card small"><h4>Net Profit</h4><div class="big" id="net_profit">₹0</div><div class="muted">After expenses</div></div>
      </div>
      <div class="card"><canvas id="chart" height="120"></canvas></div>
    </div>
  </template>

  <template id="salesTemplate">
    <div class="card">
      <h3>Sales Record</h3>
      <form id="sales_form">
        <div class="row"><input id="s_date" type="date"> <input id="s_customer" placeholder="Customer"></div>
        <div class="row"><input id="s_phone" placeholder="Phone"> <input id="s_village" placeholder="Village"></div>
        <div class="row"><input id="s_quantity" type="number" step="any" placeholder="Qty"> <select id="s_unit"><option>kg</option><option>g</option></select></div>
        <div class="row"><input id="s_rate" type="number" step="any" placeholder="Rate per kg"> <input id="s_cost" type="number" step="any" placeholder="Cost per kg"></div>
        <textarea id="s_notes" placeholder="Notes"></textarea>
        <button type="submit">Add Sale</button>
      </form>
      <div id="sales_list" style="margin-top:12px"></div>
    </div>
  </template>

  <template id="expensesTemplate">
    <div class="card"><h3>Expenses</h3>
      <form id="expenses_form">
        <div class="row"><input id="e_date" type="date"> <input id="e_amount" type="number" step="any" placeholder="Amount"></div>
        <input id="e_desc" placeholder="Description">
        <textarea id="e_notes" placeholder="Notes"></textarea>
        <button type="submit">Add Expense</button>
      </form>
      <div id="expenses_list" style="margin-top:12px"></div>
    </div>
  </template>

  <template id="customersTemplate">
    <div class="card"><h3>Customers</h3>
      <form id="customers_form">
        <div class="row"><input id="c_name" placeholder="Name"> <input id="c_phone" placeholder="Phone"></div>
        <div class="row"><input id="c_email" placeholder="Email"> <input id="c_village" placeholder="Village"></div>
        <button type="submit">Add Customer</button>
      </form>
      <div id="customers_list" style="margin-top:12px"></div>
    </div>
  </template>
`;
  document.body.insertAdjacentHTML('beforeend', t);

  router();
});