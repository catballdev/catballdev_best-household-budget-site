/**
 * HomeLedger — Household Budget Studio
 * Vanilla JS SPA with hash routing, localStorage persistence, canvas charts
 */

// --- Constants & Configuration ---
const CATEGORIES = [
  { id: 'housing', name: 'Housing', color: '#0d7377', icon: '🏠' },
  { id: 'food', name: 'Food & Groceries', color: '#148a8e', icon: '🍎' },
  { id: 'transport', name: 'Transport', color: '#1aa5a8', icon: '🚌' },
  { id: 'utilities', name: 'Utilities', color: '#2dc9c7', icon: '💡' },
  { id: 'healthcare', name: 'Healthcare', color: '#5fd4d2', icon: '🏥' },
  { id: 'entertainment', name: 'Entertainment', color: '#d48b0e', icon: '🎮' },
  { id: 'shopping', name: 'Shopping', color: '#b8770c', icon: '🛍️' },
  { id: 'personal', name: 'Personal Care', color: '#9c630a', icon: '🧴' },
  { id: 'education', name: 'Education', color: '#c42e2e', icon: '📚' },
  { id: 'other', name: 'Other', color: '#6b6966', icon: '📦' },
];

const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
const EXPENSE_CATEGORIES = CATEGORIES.filter(c => c.id !== 'income');
const INCOME_CATEGORIES = [{ id: 'salary', name: 'Salary', color: '#2d8a3e' }, { id: 'freelance', name: 'Freelance', color: '#3db84f' }, { id: 'investments', name: 'Investments', color: '#4de65d' }, { id: 'other-income', name: 'Other Income', color: '#6b6966' }];

const STORAGE_KEYS = {
  transactions: 'homeledger_transactions',
  budgets: 'homeledger_budgets',
  savingsGoal: 'homeledger_savings_goal',
  history: 'homeledger_history',
};

// --- State ---
let state = {
  transactions: [],
  budgets: {},
  savingsGoal: { name: 'Emergency Fund', target: 10000, current: 3500 },
  history: [],
  currentMonth: new Date().toISOString().slice(0, 7), // YYYY-MM
};

// --- Utility Functions ---
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(amount);
}

function formatMonthKey(key) {
  const [y, m] = key.split('-');
  return new Date(Number(y), Number(m) - 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });
}

function getMonthKey(date = new Date()) {
  return date.toISOString().slice(0, 7);
}

function addMonths(key, months) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + months);
  return d.toISOString().slice(0, 7);
}

function getMonthRange(key) {
  const [y, m] = key.split('-').map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0, 23, 59, 59, 999);
  return { start, end };
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

// --- Storage ---
function loadState() {
  try {
    const t = localStorage.getItem(STORAGE_KEYS.transactions);
    const b = localStorage.getItem(STORAGE_KEYS.budgets);
    const s = localStorage.getItem(STORAGE_KEYS.savingsGoal);
    const h = localStorage.getItem(STORAGE_KEYS.history);

    if (t) state.transactions = JSON.parse(t);
    if (b) state.budgets = JSON.parse(b);
    if (s) state.savingsGoal = JSON.parse(s);
    if (h) state.history = JSON.parse(h);

    if (!state.transactions.length) initSampleData();
    if (!state.history.length) initSampleHistory();
  } catch (e) {
    console.error('Failed to load state:', e);
    initSampleData();
    initSampleHistory();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(state.transactions));
  localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(state.budgets));
  localStorage.setItem(STORAGE_KEYS.savingsGoal, JSON.stringify(state.savingsGoal));
  localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(state.history));
}

function initSampleData() {
  const month = state.currentMonth;
  const { start, end } = getMonthRange(month);
  const samples = [
    { date: addDays(start, 2), description: 'Monthly Salary', category: 'salary', amount: 5200, type: 'income' },
    { date: addDays(start, 3), description: 'Freelance Project', category: 'freelance', amount: 1200, type: 'income' },
    { date: addDays(start, 5), description: 'Rent Payment', category: 'housing', amount: 1800, type: 'expense' },
    { date: addDays(start, 7), description: 'Grocery Shopping', category: 'food', amount: 340, type: 'expense' },
    { date: addDays(start, 8), description: 'Gas Fill-up', category: 'transport', amount: 65, type: 'expense' },
    { date: addDays(start, 10), description: 'Electric Bill', category: 'utilities', amount: 120, type: 'expense' },
    { date: addDays(start, 12), description: 'Dinner Out', category: 'food', amount: 85, type: 'expense' },
    { date: addDays(start, 14), description: 'Internet Bill', category: 'utilities', amount: 75, type: 'expense' },
    { date: addDays(start, 16), description: 'Pharmacy', category: 'healthcare', amount: 45, type: 'expense' },
    { date: addDays(start, 18), description: 'Streaming Services', category: 'entertainment', amount: 35, type: 'expense' },
    { date: addDays(start, 20), description: 'New Shoes', category: 'shopping', amount: 120, type: 'expense' },
    { date: addDays(start, 22), description: 'Haircut', category: 'personal', amount: 50, type: 'expense' },
    { date: addDays(start, 25), description: 'Online Course', category: 'education', amount: 200, type: 'expense' },
    { date: addDays(start, 28), description: 'Grocery Shopping', category: 'food', amount: 280, type: 'expense' },
  ];

  state.transactions = samples.map(t => ({
    id: generateId(),
    date: t.date.toISOString().slice(0, 10),
    description: t.description,
    category: t.category,
    amount: t.amount,
    type: t.type,
  }));
  saveState();
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function initSampleHistory() {
  const current = getMonthKey();
  const history = [];
  for (let i = 5; i >= 0; i--) {
    const key = addMonths(current, -i);
    const { start } = getMonthRange(key);
    const baseIncome = 5200 + Math.random() * 800;
    const baseExpense = 3000 + Math.random() * 1000;
    history.push({
      month: key,
      income: Math.round(baseIncome),
      spending: Math.round(baseExpense),
    });
  }
  state.history = history;
  saveState();
}

// --- Computed Data ---
function getFilteredTransactions(month = state.currentMonth, categoryFilter = '') {
  const { start, end } = getMonthRange(month);
  return state.transactions.filter(t => {
    const d = new Date(t.date);
    if (d < start || d > end) return false;
    if (categoryFilter && t.category !== categoryFilter) return false;
    return true;
  }).sort((a, b) => new Date(b.date) - new Date(a.date));
}

function getMonthlyTotals(month = state.currentMonth) {
  const txns = getFilteredTransactions(month);
  const income = txns.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const spending = txns.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { income, spending, balance: income - spending };
}

function getSpendingByCategory(month = state.currentMonth) {
  const txns = getFilteredTransactions(month).filter(t => t.type === 'expense');
  const byCat = {};
  for (const t of txns) {
    byCat[t.category] = (byCat[t.category] || 0) + t.amount;
  }
  return Object.entries(byCat)
    .map(([cat, amount]) => ({ category: cat, amount }))
    .sort((a, b) => b.amount - a.amount);
}

function getBudgetProgress(month = state.currentMonth) {
  const spending = getSpendingByCategory(month);
  const budgets = state.budgets[month] || {};
  return spending.map(s => {
    const limit = budgets[s.category] || 0;
    const percent = limit > 0 ? (s.amount / limit) * 100 : 0;
    return { ...s, limit, percent };
  });
}

function getHistoryData() {
  return state.history.map(h => ({
    month: h.month,
    label: formatMonthKey(h.month).split(' ')[0],
    income: h.income,
    spending: h.spending,
    balance: h.income - h.spending,
  }));
}

// --- Chart Rendering ---
function drawBarChart(canvas, data, colors) {
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  const width = rect.width;
  const height = rect.height;

  const padding = { top: 20, right: 20, bottom: 40, left: 50 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  ctx.clearRect(0, 0, width, height);

  if (!data.length) return;

  const maxValue = Math.max(...data.map(d => d.amount));
  const barWidth = Math.min(50, chartWidth / data.length - 8);
  const gap = (chartWidth - barWidth * data.length) / (data.length + 1);

  // Y-axis lines and labels
  ctx.strokeStyle = '#e8e6e1';
  ctx.font = '11px system-ui';
  ctx.fillStyle = '#6b6966';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  const steps = 5;
  for (let i = 0; i <= steps; i++) {
    const y = padding.top + (chartHeight / steps) * i;
    const value = maxValue * (1 - i / steps);
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
    ctx.fillText(formatCurrency(value).replace(/\.00$/, ''), padding.left - 8, y);
  }

  // Bars
  data.forEach((d, i) => {
    const x = padding.left + gap + i * (barWidth + gap);
    const barHeight = (d.amount / maxValue) * chartHeight;
    const y = padding.top + chartHeight - barHeight;

    const color = colors[i % colors.length] || '#0d7377';
    const gradient = ctx.createLinearGradient(0, y, 0, y + barHeight);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color + '80');

    ctx.fillStyle = gradient;
    roundRect(ctx, x, y, barWidth, barHeight, 4);
    ctx.fill();

    // Category label
    ctx.fillStyle = '#1d1c1a';
    ctx.textAlign = 'center';
    ctx.font = '500 11px system-ui';
    const cat = CATEGORY_MAP[d.category];
    const label = cat ? cat.name : d.category;
    ctx.fillText(label, x + barWidth / 2, height - padding.bottom + 14);

    // Value on bar
    if (barHeight > 20) {
      ctx.fillStyle = '#fff';
      ctx.font = '600 11px system-ui';
      ctx.fillText(formatCurrency(d.amount).replace(/\.00$/, ''), x + barWidth / 2, y + barHeight - 6);
    }
  });
}

function drawLineChart(canvas, data) {
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);
  const width = rect.width;
  const height = rect.height;

  const padding = { top: 20, right: 20, bottom: 40, left: 60 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  ctx.clearRect(0, 0, width, height);

  if (!data.length) return;

  const values = data.map(d => d.balance);
  const maxValue = Math.max(...values, 0);
  const minValue = Math.min(...values, 0);
  const range = maxValue - minValue || 1;

  // Y-axis
  ctx.strokeStyle = '#e8e6e1';
  ctx.font = '11px system-ui';
  ctx.fillStyle = '#6b6966';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  const steps = 5;
  for (let i = 0; i <= steps; i++) {
    const y = padding.top + (chartHeight / steps) * i;
    const value = maxValue - (range / steps) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
    ctx.fillText(formatCurrency(value).replace(/\.00$/, ''), padding.left - 8, y);
  }

  // X-axis labels
  ctx.fillStyle = '#1d1c1a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  data.forEach((d, i) => {
    const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
    ctx.fillText(d.label, x, height - padding.bottom + 8);
  });

  // Line
  ctx.beginPath();
  ctx.strokeStyle = '#0d7377';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  data.forEach((d, i) => {
    const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
    const y = padding.top + (1 - (d.balance - minValue) / range) * chartHeight;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Points
  data.forEach((d, i) => {
    const x = padding.left + (i / (data.length - 1 || 1)) * chartWidth;
    const y = padding.top + (1 - (d.balance - minValue) / range) * chartHeight;
    ctx.fillStyle = '#0d7377';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSavingsRing(canvas, percent) {
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const size = canvas.width / dpr;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  ctx.scale(dpr, dpr);

  const center = size / 2;
  const radius = (size - 16) / 2;
  const thickness = 10;

  ctx.clearRect(0, 0, size, size);

  // Background ring
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#e8e6e1';
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Progress ring
  const progress = Math.max(0, Math.min(1, percent / 100));
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2 * progress);
  const gradient = ctx.createLinearGradient(0, 0, size, 0);
  gradient.addColorStop(0, '#0d7377');
  gradient.addColorStop(1, '#2dc9c7');
  ctx.strokeStyle = gradient;
  ctx.lineWidth = thickness;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// --- View Rendering ---
function renderDashboard() {
  const totals = getMonthlyTotals();
  const savingsRate = totals.income > 0 ? Math.round((totals.balance / totals.income) * 100) : 0;

  // Summary cards
  $('#summary-income').textContent = formatCurrency(totals.income);
  $('#summary-spending').textContent = formatCurrency(totals.spending);
  $('#summary-balance').textContent = formatCurrency(totals.balance);
  $('#summary-balance').classList.toggle('negative', totals.balance < 0);
  $('#summary-savings-rate').textContent = `${savingsRate}%`;

  // Spending bar chart
  const spendingData = getSpendingByCategory();
  const barCanvas = $('#spending-bar-chart');
  const barEmpty = $('#spending-chart-empty');
  const legend = $('#spending-legend');

  if (spendingData.length) {
    barEmpty.hidden = true;
    barCanvas.hidden = false;
    const colors = spendingData.map(d => CATEGORY_MAP[d.category]?.color || '#6b6966');
    drawBarChart(barCanvas, spendingData, colors);

    legend.innerHTML = spendingData.map(d => {
      const cat = CATEGORY_MAP[d.category];
      return `<span class="legend-item"><span class="legend-color" style="background:${cat?.color || '#6b6966'}"></span><span class="legend-label">${cat?.name || d.category}</span><span class="legend-value">${formatCurrency(d.amount)}</span></span>`;
    }).join('');
  } else {
    barEmpty.hidden = false;
    barCanvas.hidden = true;
    legend.innerHTML = '';
  }

  // Balance line chart
  const historyData = getHistoryData();
  const lineCanvas = $('#balance-line-chart');
  const lineEmpty = $('#balance-chart-empty');

  if (historyData.length) {
    lineEmpty.hidden = true;
    lineCanvas.hidden = false;
    drawLineChart(lineCanvas, historyData);
  } else {
    lineEmpty.hidden = false;
    lineCanvas.hidden = true;
  }

  // Budget bars
  const budgetData = getBudgetProgress();
  const budgetBars = $('#budget-bars');
  const budgetEmpty = $('#budget-empty');

  if (budgetData.length) {
    budgetEmpty.hidden = true;
    budgetBars.innerHTML = budgetData.map(d => {
      const cat = CATEGORY_MAP[d.category];
      const isOver = d.percent > 100;
      const isWarning = d.percent > 80 && d.percent <= 100;
      const fillClass = isOver ? 'over' : isWarning ? 'warning' : 'normal';
      const percentClass = isOver ? 'over' : isWarning ? 'warning' : '';
      return `
        <div class="budget-bar-item">
          <div class="budget-bar-header">
            <div class="budget-bar-category">
              <span class="budget-bar-color" style="background:${cat?.color || '#6b6966'}"></span>
              <span class="budget-bar-name">${cat?.name || d.category}</span>
            </div>
            <div class="budget-bar-values">
              <span class="budget-bar-spent">${formatCurrency(d.amount)}</span>
              <span class="budget-bar-separator">/</span>
              <span class="budget-bar-limit">${formatCurrency(d.limit)}</span>
              <span class="budget-bar-percent ${percentClass}">${Math.round(d.percent)}%</span>
            </div>
          </div>
          <div class="budget-bar-track">
            <div class="budget-bar-fill ${fillClass}" style="width:${Math.min(d.percent, 100)}%"></div>
          </div>
        </div>
      `;
    }).join('');
  } else {
    budgetEmpty.hidden = false;
    budgetBars.innerHTML = '';
  }

  // Savings goal
  const goal = state.savingsGoal;
  const goalPercent = goal.target > 0 ? Math.round((goal.current / goal.target) * 100) : 0;
  $('#savings-percentage').textContent = `${goalPercent}%`;
  $('#savings-amount').textContent = `${formatCurrency(goal.current)} / ${formatCurrency(goal.target)}`;
  $('#savings-progress-ring').parentElement.setAttribute('aria-valuenow', goalPercent);
  drawSavingsRing($('#savings-progress-ring'), goalPercent);
}

function renderTransactions() {
  const categoryFilter = $('#category-filter').value;
  const txns = getFilteredTransactions(state.currentMonth, categoryFilter);
  const tbody = $('#transactions-body');
  const empty = $('#transactions-empty');

  // Monthly summary for transactions view
  const totals = getMonthlyTotals();
  $('#transactions-income').textContent = `+${formatCurrency(totals.income)}`;
  $('#transactions-spending').textContent = `-${formatCurrency(totals.spending)}`;
  const netClass = totals.balance >= 0 ? '' : 'negative';
  $('#transactions-net').textContent = `${totals.balance >= 0 ? '+' : ''}${formatCurrency(totals.balance)}`;
  $('#transactions-net').classList.toggle('negative', totals.balance < 0);

  // Populate category filter
  const categories = [...new Set(state.transactions.map(t => t.category))];
  const filterSelect = $('#category-filter');
  const currentFilter = filterSelect.value;
  filterSelect.innerHTML = '<option value="">All Categories</option>' +
    categories.map(c => {
      const cat = CATEGORY_MAP[c] || INCOME_CATEGORIES.find(i => i.id === c);
      return `<option value="${c}">${cat?.name || c}</option>`;
    }).join('');
  filterSelect.value = currentFilter;

  if (txns.length) {
    empty.hidden = true;
    tbody.innerHTML = txns.map(t => {
      const cat = CATEGORY_MAP[t.category] || INCOME_CATEGORIES.find(i => i.id === t.category);
      const catColor = cat?.color || '#6b6966';
      const catName = cat?.name || t.category;
      return `
        <tr data-id="${t.id}">
          <td>${formatDate(t.date)}</td>
          <td>${escapeHtml(t.description)}</td>
          <td><span class="category-badge" style="background:${catColor}20; color:${catColor}; border:1px solid ${catColor}40;">${catName}</span></td>
          <td><span class="txn-type ${t.type}">${t.type}</span></td>
          <td class="txn-amount ${t.type}">${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}</td>
          <td><button class="btn-icon" aria-label="Delete transaction" data-delete="${t.id}">🗑</button></td>
        </tr>
      `;
    }).join('');
  } else {
    empty.hidden = false;
    tbody.innerHTML = '';
  }
}

function renderPlanner() {
  // Budget inputs
  const budgets = state.budgets[state.currentMonth] || {};
  const container = $('#budget-inputs');
  container.innerHTML = EXPENSE_CATEGORIES.map(cat => {
    const limit = budgets[cat.id] || '';
    return `
      <div class="budget-input-item">
        <label>
          ${cat.icon} ${cat.name}
          <span class="budget-input-color" style="background:${cat.color}"></span>
        </label>
        <input type="number" name="${cat.id}" min="0" step="10" value="${limit}" placeholder="0" aria-label="${cat.name} budget limit">
      </div>
    `;
  }).join('');

  // Yearly overview
  const historyData = getHistoryData();
  const tbody = $('#yearly-body');
  tbody.innerHTML = historyData.map(d => `
    <tr>
      <td>${formatMonthKey(d.month)}</td>
      <td class="amount">+${formatCurrency(d.income)}</td>
      <td class="amount">-${formatCurrency(d.spending)}</td>
      <td class="net ${d.balance >= 0 ? 'positive' : 'negative'}">${d.balance >= 0 ? '+' : ''}${formatCurrency(d.balance)}</td>
    </tr>
  `).join('');
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, c => ({ '&': '&', '<': '<', '>': '>', '"': '"', "'": ''' }[c]));
}

// --- Event Handlers ---
function handleTransactionSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const data = new FormData(form);

  const txn = {
    id: generateId(),
    date: data.get('date'),
    description: data.get('description').trim(),
    category: data.get('category'),
    amount: Number(data.get('amount')),
    type: data.get('type'),
  };

  if (!txn.date || !txn.description || !txn.category || !txn.amount) return;

  state.transactions.unshift(txn);
  saveState();

  form.reset();
  $('#txn-date').valueAsDate = new Date();
  renderTransactions();
  renderDashboard();
}

function handleTransactionDelete(e) {
  if (!e.target.matches('[data-delete]')) return;
  const id = e.target.dataset.delete;
  state.transactions = state.transactions.filter(t => t.id !== id);
  saveState();
  renderTransactions();
  renderDashboard();
}

function handleCategoryFilter() {
  renderTransactions();
}

function handleResetSample() {
  if (!confirm('Reset all transactions to sample data? This cannot be undone.')) return;
  localStorage.removeItem(STORAGE_KEYS.transactions);
  state.transactions = [];
  initSampleData();
  renderTransactions();
  renderDashboard();
}

function handleBudgetSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const data = new FormData(form);

  const budgets = {};
  for (const [key, value] of data.entries()) {
    const num = Number(value);
    if (num > 0) budgets[key] = num;
  }

  state.budgets[state.currentMonth] = budgets;
  saveState();
  renderDashboard();
}

function handleMonthChange(e) {
  state.currentMonth = e.target.value;
  $('#planner-month-select').value = state.currentMonth;
  renderDashboard();
  renderTransactions();
  renderPlanner();
}

function handlePlannerMonthChange(e) {
  state.currentMonth = e.target.value;
  $('#month-select').value = state.currentMonth;
  renderDashboard();
  renderTransactions();
  renderPlanner();
}

function handleSavingsGoalChange(e) {
  const target = e.target;
  if (target.id === 'savings-goal-name') {
    state.savingsGoal.name = target.value;
  } else if (target.id === 'savings-goal-target') {
    state.savingsGoal.target = Number(target.value) || 0;
  } else if (target.id === 'savings-goal-current') {
    state.savingsGoal.current = Number(target.value) || 0;
  }
  saveState();
  renderDashboard();
}

function initSavingsGoalInputs() {
  $('#savings-goal-name').value = state.savingsGoal.name;
  $('#savings-goal-target').value = state.savingsGoal.target;
  $('#savings-goal-current').value = state.savingsGoal.current;
}

// --- Routing ---
function showView(view) {
  $$('.view').forEach(v => v.hidden = true);
  $$('.nav-link').forEach(l => l.removeAttribute('aria-current'));
  $(`#view-${view}`).hidden = false;
  $(`.nav-link[data-view="${view}"]`).setAttribute('aria-current', 'page');
  window.scrollTo(0, 0);
}

function handleHashChange() {
  const hash = location.hash.slice(1) || '/';
  if (hash === '/' || hash === '') {
    showView('dashboard');
    renderDashboard();
  } else if (hash === '/transactions') {
    showView('transactions');
    renderTransactions();
  } else if (hash === '/planner') {
    showView('planner');
    renderPlanner();
  }
}

// --- Initialization ---
function initMonthSelects() {
  const current = getMonthKey();
  const options = [];
  for (let i = 5; i >= 0; i--) {
    const key = addMonths(current, -i);
    options.push(`<option value="${key}">${formatMonthKey(key)}</option>`);
  }
  const html = options.join('');
  $('#month-select').innerHTML = html;
  $('#month-select').value = state.currentMonth;
  $('#planner-month-select').innerHTML = html;
  $('#planner-month-select').value = state.currentMonth;
}

function initCategorySelects() {
  const expenseHtml = EXPENSE_CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('');
  const incomeHtml = INCOME_CATEGORIES.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  $('#txn-category').innerHTML = `<optgroup label="Expenses">${expenseHtml}</optgroup><optgroup label="Income">${incomeHtml}</optgroup>`;
}

function init() {
  loadState();
  initMonthSelects();
  initCategorySelects();
  initSavingsGoalInputs();
  $('#txn-date').valueAsDate = new Date();

  // Event listeners
  $('#transaction-form').addEventListener('submit', handleTransactionSubmit);
  $('#transactions-body').addEventListener('click', handleTransactionDelete);
  $('#category-filter').addEventListener('change', handleCategoryFilter);
  $('#reset-sample-btn').addEventListener('click', handleResetSample);
  $('#budget-form').addEventListener('submit', handleBudgetSubmit);
  $('#month-select').addEventListener('change', handleMonthChange);
  $('#planner-month-select').addEventListener('change', handlePlannerMonthChange);
  $('#savings-goal-name').addEventListener('input', handleSavingsGoalChange);
  $('#savings-goal-target').addEventListener('input', handleSavingsGoalChange);
  $('#savings-goal-current').addEventListener('input', handleSavingsGoalChange);

  // Hash routing
  window.addEventListener('hashchange', handleHashChange);
  handleHashChange();

  // Resize handler for charts
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      const hash = location.hash.slice(1) || '/';
      if (hash === '/' || hash === '') renderDashboard();
      else if (hash === '/planner') renderPlanner();
    }, 150);
  });
}

document.addEventListener('DOMContentLoaded', init);