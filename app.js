const form = document.getElementById('tx-form');
const descInput = document.getElementById('desc');
const amountInput = document.getElementById('amount');
const typeInput = document.getElementById('type');
const categoryInput = document.getElementById('category');
const txList = document.getElementById('tx-list');

const totalIncomeEl = document.getElementById('total-income');
const totalExpenseEl = document.getElementById('total-expense');
const balanceEl = document.getElementById('balance');

const themeColorInput = document.getElementById('theme-color');
const goalInput = document.getElementById('goal-input');
const saveGoalBtn = document.getElementById('save-goal-btn');
const goalFill = document.getElementById('goal-fill');
const goalStatus = document.getElementById('goal-status');
const categoryBreakdown = document.getElementById('category-breakdown');

const searchInput = document.getElementById('search-input');
const filterType = document.getElementById('filter-type');
const filterCategory = document.getElementById('filter-category');
const exportCsvBtn = document.getElementById('export-csv-btn');

let transactions = JSON.parse(localStorage.getItem('cepasistan_tx')) || [];
let savingsGoal = parseFloat(localStorage.getItem('cepasistan_goal')) || 0;
let savedColor = localStorage.getItem('cepasistan_theme') || '#2563eb';

function applyTheme(color) {
  document.documentElement.style.setProperty('--primary', color);
  document.documentElement.style.setProperty('--primary-dark', color);
  themeColorInput.value = color;
}

themeColorInput.addEventListener('input', (e) => {
  const newColor = e.target.value;
  applyTheme(newColor);
  localStorage.setItem('cepasistan_theme', newColor);
});

function formatCurrency(num) {
  return '₺' + num.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function saveAndRender() {
  localStorage.setItem('cepasistan_tx', JSON.stringify(transactions));
  renderTransactions();
  updateSummaryAndGoal();
  renderCategoryBreakdown();
}

function updateSummaryAndGoal() {
  const income = transactions
    .filter(tx => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const expense = transactions
    .filter(tx => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const balance = income - expense;

  totalIncomeEl.textContent = formatCurrency(income);
  totalExpenseEl.textContent = formatCurrency(expense);
  balanceEl.textContent = formatCurrency(balance);

  if (savingsGoal > 0) {
    goalInput.value = savingsGoal;
    const rawPercent = (balance / savingsGoal) * 100;
    const clampedPercent = Math.max(0, Math.min(100, rawPercent));
    goalFill.style.width = clampedPercent.toFixed(1) + '%';

    if (balance >= savingsGoal) {
      goalStatus.textContent = `Tebrikler! ${formatCurrency(savingsGoal)} hedefini %100 tamamladın.`;
    } else if (balance > 0) {
      goalStatus.textContent = `Hedef: ${formatCurrency(savingsGoal)} — Tamamlanan: %${clampedPercent.toFixed(1)} (Kalan: ${formatCurrency(savingsGoal - balance)})`;
    } else {
      goalStatus.textContent = `Hedef: ${formatCurrency(savingsGoal)} — Şu an artı bakiyen bulunmuyor (%0).`;
    }
  } else {
    goalFill.style.width = '0%';
    goalStatus.textContent = 'Henüz birikim hedefi belirlenmedi.';
  }
}

function renderCategoryBreakdown() {
  const expenses = transactions.filter(tx => tx.type === 'expense');
  const totalExpense = expenses.reduce((sum, tx) => sum + tx.amount, 0);

  if (expenses.length === 0) {
    categoryBreakdown.innerHTML = '<small>Harcama ekledikçe en çok nereye para harcadığın burada görünecek.</small>';
    return;
  }

  const totalsByCat = {};
  expenses.forEach(tx => {
    totalsByCat[tx.category] = (totalsByCat[tx.category] || 0) + tx.amount;
  });

  const sortedCategories = Object.entries(totalsByCat).sort((a, b) => b[1] - a[1]);

  categoryBreakdown.innerHTML = sortedCategories.map(([cat, amount]) => {
    const percent = ((amount / totalExpense) * 100).toFixed(1);
    return `
      <div>
        <div class="cat-row-top">
          <strong>${cat}</strong>
          <span>${formatCurrency(amount)} (%${percent})</span>
        </div>
        <div class="cat-bar-bg">
          <div class="cat-bar-fill" style="width: ${percent}%;"></div>
        </div>
      </div>
    `;
  }).join('');
}

function renderTransactions() {
  txList.innerHTML = '';

  const query = searchInput.value.trim().toLowerCase();
  const selectedType = filterType.value;
  const selectedCat = filterCategory.value;

  const filtered = transactions.filter(tx => {
    const matchesSearch = tx.desc.toLowerCase().includes(query);
    const matchesType = selectedType === 'all' || tx.type === selectedType;
    const matchesCat = selectedCat === 'all' || tx.category === selectedCat;
    return matchesSearch && matchesType && matchesCat;
  });

  if (filtered.length === 0) {
    txList.innerHTML = '<li class="tx-item"><small>Eşleşen kayıt bulunamadı.</small></li>';
    return;
  }

  filtered.forEach(tx => {
    const li = document.createElement('li');
    li.className = 'tx-item';

    const sign = tx.type === 'income' ? '+' : '-';
    const amountClass = tx.type === 'income' ? 'amount-income' : 'amount-expense';

    li.innerHTML = `
      <div class="tx-info">
        <strong>${tx.desc}</strong>
        <small>${tx.category} • ${tx.date}</small>
      </div>
      <div class="tx-right">
        <span class="${amountClass}">${sign}${formatCurrency(tx.amount)}</span>
        <button class="delete-btn" onclick="deleteTransaction(${tx.id})">Sil</button>
      </div>
    `;

    txList.appendChild(li);
  });
}

function deleteTransaction(id) {
  transactions = transactions.filter(tx => tx.id !== id);
  saveAndRender();
}

exportCsvBtn.addEventListener('click', () => {
  if (transactions.length === 0) {
    alert('İndirilecek kayıt bulunmuyor.');
    return;
  }

  const headers = ['Tarih', 'Açıklama', 'Tür', 'Kategori', 'Tutar (TL)'];
  const rows = transactions.map(tx => [
    tx.date,
    `"${tx.desc.replace(/"/g, '""')}"`,
    tx.type === 'income' ? 'Gelir' : 'Gider',
    tx.category,
    tx.amount.toFixed(2)
  ]);

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `cepasistan_butce_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
});

searchInput.addEventListener('input', renderTransactions);
filterType.addEventListener('change', renderTransactions);
filterCategory.addEventListener('change', renderTransactions);

saveGoalBtn.addEventListener('click', () => {
  const val = parseFloat(goalInput.value);
  if (!isNaN(val) && val >= 0) {
    savingsGoal = val;
    localStorage.setItem('cepasistan_goal', savingsGoal);
    updateSummaryAndGoal();
  }
});

form.addEventListener('submit', function (e) {
  e.preventDefault();

  const newTx = {
    id: Date.now(),
    desc: descInput.value.trim(),
    amount: parseFloat(amountInput.value),
    type: typeInput.value,
    category: categoryInput.value,
    date: new Date().toLocaleDateString('tr-TR')
  };

  transactions.unshift(newTx);
  saveAndRender();

  descInput.value = '';
  amountInput.value = '';
});

applyTheme(savedColor);
saveAndRender();