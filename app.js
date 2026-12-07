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

  if (transactions.length === 0) {
    txList.innerHTML = '<li class="tx-item"><small>Henüz kayıt yok. Yukarıdan gelir veya gider ekleyebilirsin.</small></li>';
    return;
  }

  transactions.forEach(tx => {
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