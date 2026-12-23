let investmentChart = null;

const lumpSum = document.getElementById('lumpSum');
const monthlyInv = document.getElementById('monthlyInv');
const returnRate = document.getElementById('returnRate');
const period = document.getElementById('period');

[lumpSum, monthlyInv, returnRate, period].forEach(el => el.addEventListener('input', calculateInvestment));

// Value at the end of each year, with monthly payments made at the end of each month
function projectGrowth(initial, monthly, rate, years) {
  let balance = initial;
  const yearlyData = [{ year: 0, balance, invested: initial }];
  
  for (let year = 1; year <= years; year++) {
    for (let month = 0; month < 12; month++) {
      balance = balance * (1 + rate / 12) + monthly;
    }
    yearlyData.push({ year, balance, invested: initial + monthly * 12 * year });
  }
  return yearlyData;
}

function calculateInvestment() {
  const initial = parseFloat(lumpSum.value) || 0;
  const monthly = parseFloat(monthlyInv.value) || 0;
  const rate = (parseFloat(returnRate.value) || 0) / 100;
  const years = parseInt(period.value) || 10;
  
  const yearlyData = projectGrowth(initial, monthly, rate, years);
  const balance = yearlyData[years].balance;
  const totalInvested = initial + (monthly * 12 * years);
  const totalReturns = balance - totalInvested;
  
  document.getElementById('finalValue').textContent = formatCurrency(balance);
  document.getElementById('totalInvested').textContent = formatCurrency(totalInvested);
  document.getElementById('totalReturns').textContent = formatCurrency(totalReturns);
  
  document.getElementById('breakdownLump').textContent = formatCurrency(initial);
  document.getElementById('monthCount').textContent = years * 12;
  document.getElementById('breakdownMonthly').textContent = formatCurrency(monthly * 12 * years);
  document.getElementById('breakdownGrowth').textContent = formatCurrency(totalReturns);
  
  updateScenarioTable(initial, monthly, rate, years);
  updateYearlyTable(yearlyData);
  updateChart(yearlyData);
}

// The chosen return next to one 2 points lower and one 2 points higher
function updateScenarioTable(initial, monthly, rate, years) {
  const tbody = document.getElementById('scenarioTableBody');
  tbody.innerHTML = '';
  [rate - 0.02, rate, rate + 0.02].forEach(scenarioRate => {
    const { balance, invested } = projectGrowth(initial, monthly, scenarioRate, years)[years];
    const label = `${parseFloat((scenarioRate * 100).toFixed(2))}%`;
    tbody.insertRow().innerHTML = `
      <td>${scenarioRate === rate ? `<strong>${label} (your choice)</strong>` : label}</td>
      <td><strong>${formatCurrency(balance, 0)}</strong></td>
      <td>${formatCurrency(balance - invested, 0)}</td>
    `;
  });
}

function updateYearlyTable(data) {
  const tbody = document.getElementById('yearlyTableBody');
  tbody.innerHTML = '';
  data.slice(1).forEach(d => {
    tbody.insertRow().innerHTML = `
      <td>${d.year}</td>
      <td>${formatCurrency(d.invested, 0)}</td>
      <td>${formatCurrency(d.balance - d.invested, 0)}</td>
      <td><strong>${formatCurrency(d.balance, 0)}</strong></td>
    `;
  });
}

function updateChart(data) {
  const ctx = document.getElementById('investmentChart');
  if (investmentChart) investmentChart.destroy();
  
  investmentChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.map(d => `Year ${d.year}`),
      datasets: [{
        label: 'Investment Value',
        data: data.map(d => d.balance),
        borderColor: '#4fc08d',
        backgroundColor: 'rgba(79, 192, 141, 0.2)',
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: '#454b57' }, grid: { color: '#d9dce3' } },
        y: {
          grid: { color: '#d9dce3' },
          ticks: {
            color: '#454b57',
            callback: function(value) {
              return '£' + (value / 1000).toFixed(0) + 'k';
            }
          }
        }
      }
    }
  });
}

function resetInvestmentCalc() {
  lumpSum.value = 10000;
  monthlyInv.value = 500;
  returnRate.value = 7;
  period.value = 10;
  calculateInvestment();
}

document.addEventListener('DOMContentLoaded', calculateInvestment);
