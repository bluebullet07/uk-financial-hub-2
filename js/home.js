// Live calculator tiles on the homepage.
// Tax rates come from js/common.js, the same ones the full calculators use.
document.addEventListener('DOMContentLoaded', () => {
  const byId = id => document.getElementById(id);
  const pounds = value => '£' + Math.round(value).toLocaleString('en-GB');

  // Examples used by the tiles, stated on the page
  const MORTGAGE = { rate: 4.5, years: 25 };
  const SAVINGS = { rate: 5, years: 20 };

  const sumBands = (total, bands) => bands.reduce((sum, band) =>
    total > band.min ? sum + (Math.min(total, band.max) - band.min) * band.rate : sum, 0);

  const incomeTax = income => sumBands(income, getIncomeTaxBands(income, 'england'));

  const savedAfter = (monthly, years) => {
    const rate = SAVINGS.rate / 1200;
    return monthly * ((1 + rate) ** (years * 12) - 1) / rate;
  };

  const tiles = {
    tileSalary(salary) {
      const tax = incomeTax(salary);
      const ni = sumBands(salary, NI_BANDS.class1.primary);
      const parts = { Keep: salary - tax - ni, Tax: tax, Ni: ni };
      Object.entries(parts).forEach(([name, value]) => {
        byId('tileSalary' + name).textContent = pounds(value);
        byId('tileSalaryBar' + name).style.flex = value + ' 0 0';
      });
      return parts.Keep / 12;
    },
    tileMortgage(amount) {
      const rate = MORTGAGE.rate / 1200;
      return amount * rate / (1 - (1 + rate) ** (-MORTGAGE.years * 12));
    },
    tileStampDuty(price) {
      return sumBands(price, SDLT_BANDS.standard);
    },
    tileSelfEmployed(profit) {
      return profit - incomeTax(profit) - sumBands(profit, NI_BANDS.class4);
    },
    tileSavings(monthly) {
      const total = savedAfter(monthly, SAVINGS.years);
      const tallest = savedAfter(byId('tileSavingsSlider').max, SAVINGS.years);
      // Square root scale, so small amounts still show a visible curve
      byId('tileSavingsChart').innerHTML = Array.from({ length: SAVINGS.years }, (_, year) => {
        const share = savedAfter(monthly, year + 1) / total;
        return `<i style="height: ${share * Math.sqrt(total / tallest) * 100}%"></i>`;
      }).join('');
      return total;
    }
  };

  Object.entries(tiles).forEach(([id, calculate]) => {
    const slider = byId(id + 'Slider');
    const update = () => {
      const value = parseFloat(slider.value);
      byId(id + 'Value').textContent = pounds(value);
      byId(id + 'Answer').textContent = pounds(calculate(value));
      slider.setAttribute('aria-valuetext', pounds(value));
    };
    slider.addEventListener('input', update);
    update();
  });
});
