let simpleChart = null;

const principal = document.getElementById('principal');
const rate = document.getElementById('rate');
const time = document.getElementById('time');

[principal, rate, time].forEach(el => el.addEventListener('input', calculateSimple));

function calculateSimple() {
  const P = parseFloat(principal.value) || 0;
  const R = (parseFloat(rate.value) || 0) / 100;
  const T = parseInt(time.value) || 5;
  
  const interest = P * R * T;
  const final = P + interest;
  
  document.getElementById('interest').textContent = formatCurrency(interest);
  document.getElementById('showPrincipal').textContent = formatCurrency(P);
  document.getElementById('finalAmount').textContent = formatCurrency(final);
  
  document.getElementById('interestYearly').textContent = formatCurrency(P * R);
  document.getElementById('interestMonthly').textContent = formatCurrency(P * R / 12);
  document.getElementById('interestDaily').textContent = formatCurrency(P * R / 365);
  
  updateYearlyTable(P, R, T);
  updateChart(P, interest);
}

function updateYearlyTable(P, R, T) {
  const tbody = document.getElementById('yearlyTableBody');
  tbody.innerHTML = '';
  for (let year = 1; year <= T; year++) {
    const interest = P * R * year;
    tbody.insertRow().innerHTML = `
      <td>${year}</td>
      <td>${formatCurrency(interest, 0)}</td>
      <td><strong>${formatCurrency(P + interest, 0)}</strong></td>
      <td>${formatCurrency(P * Math.pow(1 + R, year), 0)}</td>
    `;
  }
}

function updateChart(principal, interest) {
  const ctx = document.getElementById('simpleChart');
  if (simpleChart) simpleChart.destroy();
  
  simpleChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Principal', 'Interest'],
      datasets: [{
        data: [principal, interest],
        backgroundColor: ['#ff6a3d', '#4fc08d'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#454b57' } },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.label + ': ' + formatCurrency(context.parsed);
            }
          }
        }
      }
    }
  });
}

function resetSimpleCalc() {
  principal.value = 10000;
  rate.value = 5;
  time.value = 5;
  calculateSimple();
}

document.addEventListener('DOMContentLoaded', calculateSimple);
