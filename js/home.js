// Quick calculator at the top of the homepage.
// Rates come from js/common.js, the same ones the full calculators use.
document.addEventListener('DOMContentLoaded', () => {
  const byId = id => document.getElementById(id);
  const amount = id => Math.max(0, parseFloat(byId(id).value) || 0);
  const pounds = value => '£' + Math.round(value).toLocaleString('en-GB');
  const COLOURS = { keep: '#8ed0c4', tax: '#ff6f52', ni: '#ffc9b8', costs: '#c9d3d3' };
  let mode = 'salary';

  const sumBands = (total, bands) => bands.reduce((sum, band) =>
    total > band.min ? sum + (Math.min(total, band.max) - band.min) * band.rate : sum, 0);

  const incomeTax = (income, region) => sumBands(income, getIncomeTaxBands(income, region));

  const modes = {
    salary() {
      const salary = amount('quickSalary');
      const tax = incomeTax(salary, byId('quickRegion').value);
      const ni = sumBands(salary, NI_BANDS.class1.primary);
      const net = salary - tax - ni;
      return {
        label: 'You take home each month',
        answer: net / 12,
        parts: [['You keep', net, COLOURS.keep], ['Income tax', tax, COLOURS.tax], ['National Insurance', ni, COLOURS.ni]],
        link: ['Add pension or student loan', 'income-tax-calculator.html']
      };
    },
    selfEmployed() {
      const turnover = amount('quickTurnover');
      const costs = Math.min(turnover, amount('quickExpenses'));
      const profit = turnover - costs;
      const tax = incomeTax(profit, 'england');
      const ni = sumBands(profit, NI_BANDS.class4);
      const net = profit - tax - ni;
      return {
        label: 'You keep each year, after expenses and tax',
        answer: net,
        parts: [['You keep', net, COLOURS.keep], ['Income tax', tax, COLOURS.tax], ['National Insurance', ni, COLOURS.ni], ['Expenses', costs, COLOURS.costs]],
        link: ['Add pension or student loan', 'self-employed-tax-calculator.html']
      };
    },
    home() {
      const price = amount('quickPrice');
      const buyer = byId('quickBuyer').value;
      let bands = SDLT_BANDS.standard;
      if (buyer === 'firstTime' && price <= FIRST_TIME_BUYER_MAX_PRICE) bands = SDLT_BANDS.firstTimeBuyer;
      if (buyer === 'additional' && price >= ADDITIONAL_PROPERTY_MIN_PRICE) bands = SDLT_BANDS.additional;
      const duty = sumBands(price, bands);
      return {
        label: 'Stamp duty to pay (England and Northern Ireland)',
        answer: duty,
        parts: [['Property price', price, COLOURS.keep], ['Stamp duty', duty, COLOURS.tax]],
        link: ['See the full breakdown', 'stamp-duty-calculator.html']
      };
    }
  };

  function update() {
    const result = modes[mode]();
    byId('quickLabel').textContent = result.label;
    byId('quickAnswer').textContent = pounds(result.answer);
    byId('quickLink').textContent = result.link[0];
    byId('quickLink').href = result.link[1];
    byId('quickStrip').innerHTML = result.parts
      .map(([, value, colour]) => `<div style="flex: ${Math.max(0, value)} 0 0; background: ${colour}"></div>`).join('');
    byId('quickKey').innerHTML = result.parts
      .map(([name, value, colour]) => `<span><i style="background: ${colour}"></i>${name} <b>${pounds(value)}</b></span>`).join('');
  }

  document.querySelectorAll('.quick-tabs button').forEach(button => {
    button.addEventListener('click', () => {
      mode = button.dataset.mode;
      document.querySelectorAll('.quick-tabs button').forEach(other =>
        other.setAttribute('aria-pressed', other === button));
      document.querySelectorAll('.quick-fields').forEach(fields => {
        fields.hidden = fields.dataset.mode !== mode;
      });
      update();
    });
  });

  document.querySelectorAll('.quick-fields input, .quick-fields select').forEach(field =>
    field.addEventListener('input', update));

  update();
});
