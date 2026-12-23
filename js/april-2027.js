// ==========================================================================
// April 2027 changes for sole traders and landlords
// Tax figures live in TAX_YEARS in js/common.js
// ==========================================================================

const PROPERTY_ALLOWANCE = 1000;

// Making Tax Digital limits, on self-employment plus rent before expenses
const MTD_LIMITS = { april2026: 50000, april2027: 30000, april2028: 20000 };

// Normal prices for a year, excluding VAT, checked December 2026
const SOFTWARE_YEARLY = {
  sageSoleTrader: 84,
  xeroSimple: 84,
  xeroIgnite: 216,
  freeAgentSoleTrader: 228,
  freeAgentLandlord: 120
};

function chargeBands(amount, bands) {
  return bands.reduce((total, band) =>
    amount > band.min ? total + (Math.min(amount, band.max) - band.min) * band.rate : total, 0);
}

/**
 * Tax for one year, for one choice of how to deduct property costs
 */
function taxWithPropertyChoice(input, data, usePropertyAllowance) {
  const tradeDeduction = Math.max(input.expenses, data.tradingAllowance);
  const tradeProfit = Math.max(0, input.turnover - tradeDeduction);
  const propertyCosts = usePropertyAllowance ? PROPERTY_ALLOWANCE : input.rentCosts;
  const rentProfit = Math.max(0, input.rent - propertyCosts);
  const totalIncome = input.wages + tradeProfit + rentProfit;

  const incomeTaxBands = getIncomeTaxBands(totalIncome, input.region, data);
  const aboveAllowance = Math.max(0, totalIncome - getPersonalAllowance(totalIncome));

  // Rent is the top slice of income, and the personal allowance goes to other income first
  const extraOnRent = Math.min(rentProfit, aboveAllowance) * data.propertyUplift[input.region];

  // Relief for mortgage interest can't be claimed together with the property allowance
  const relievableInterest = usePropertyAllowance ? 0 : Math.min(input.interest, rentProfit, aboveAllowance);
  const interestRelief = relievableInterest * data.financeCostRelief;

  const incomeTax = chargeBands(totalIncome, incomeTaxBands) + extraOnRent;
  const nationalInsurance = chargeBands(tradeProfit, NI_BANDS.class4);

  return {
    tradeProfit,
    rentProfit,
    incomeTax,
    interestRelief,
    nationalInsurance,
    total: incomeTax - interestRelief + nationalInsurance,
    usedTradingAllowance: input.turnover > 0 && data.tradingAllowance > input.expenses,
    usedPropertyAllowance: usePropertyAllowance
  };
}

/**
 * Tax for one year, using whichever property deduction gives the lower bill
 */
function calculateYear(input, data) {
  const withCosts = taxWithPropertyChoice(input, data, false);
  const withAllowance = taxWithPropertyChoice(input, data, true);
  return withAllowance.total < withCosts.total ? withAllowance : withCosts;
}

function compareYears(input) {
  const before = calculateYear(input, TAX_YEARS['2026/27']);
  const after = calculateYear(input, TAX_YEARS['2027/28']);
  // Same as after, but with this year's trading allowance, to show what the bigger one saves
  const afterOldAllowance = calculateYear(input, {
    ...TAX_YEARS['2027/28'],
    tradingAllowance: TAX_YEARS['2026/27'].tradingAllowance
  });
  return {
    before,
    after,
    change: after.total - before.total,
    rentChange: afterOldAllowance.total - before.total,
    tradingAllowanceSaving: afterOldAllowance.total - after.total
  };
}

/**
 * When Making Tax Digital starts. Returns 2026, 2027, 2028 or null.
 */
function getMtdStart({ over50kIn2024, income2025, income2026 }) {
  if (over50kIn2024) return 2026;
  if (income2025 > MTD_LIMITS.april2027) return 2027;
  if (income2026 > MTD_LIMITS.april2028) return 2028;
  return null;
}

/**
 * Software that fits, cheapest first
 */
function getSoftwareOptions({ hasTrade, hasRent, vatRegistered, freeAgentBank }) {
  const both = hasTrade && hasRent;
  const options = [];

  if (!vatRegistered) {
    options.push(both
      ? { name: 'Sage Sole Trader', cost: SOFTWARE_YEARLY.sageSoleTrader, note: 'You need two accounts, one for the business and one for rent. This assumes one free and one paid.', url: 'https://www.sage.com/en-gb/products/sage-sole-trader/' }
      : { name: 'Sage Sole Trader Free', cost: 0, note: '25 auto-sorted transactions and 5 invoices a month. The unlimited plan is £84 a year.', url: 'https://www.sage.com/en-gb/products/sage-sole-trader/' });
    options.push({ name: 'Xero Simple', cost: SOFTWARE_YEARLY.xeroSimple, note: (both ? 'Business and rent on one plan. ' : '') + 'Ask Xero whether it can send your year-end tax return too.', url: 'https://www.xero.com/uk/pricing-plans/simple-business/' });
  } else {
    options.push({ name: 'Xero Ignite', cost: SOFTWARE_YEARLY.xeroIgnite, note: 'Includes VAT returns. Ask Xero whether it can send your year-end tax return too.', url: 'https://www.xero.com/uk/pricing-plans/simple-business/' });
  }

  const freeAgentCost = (hasTrade ? SOFTWARE_YEARLY.freeAgentSoleTrader : 0) + (hasRent ? SOFTWARE_YEARLY.freeAgentLandlord : 0);
  options.push({
    name: 'FreeAgent',
    cost: freeAgentBank ? 0 : freeAgentCost,
    note: (both ? 'You need two accounts, one for the business and one for rent. ' : '') +
      (freeAgentBank
        ? 'Free for one account per business bank account' + (both ? ', so a second account may cost extra.' : '. Check that yours qualifies.')
        : 'Includes VAT returns.'),
    url: 'https://www.freeagent.com/pricing/'
  });

  return options.sort((a, b) => a.cost - b.cost);
}

/**
 * Dated to-do list
 */
function getToDoList({ mtdStart, hasTrade, hasRent, change }) {
  const list = [];
  const add = (day, date, text) => list.push({ day, date, text });
  const separate = hasTrade && hasRent ? ' Send one for the business and one for rent.' : '';

  add('2027-01-31', 'By 31 Jan 2027', 'Send your 2025/26 tax return and pay what you owe.');
  if (change >= 1) {
    add('2027-04-07', 'From 6 Apr 2027', `Put aside about ${formatCurrency(change / 12, 0)} more a month for tax.`);
  }

  if (mtdStart === 2026) {
    add('2026-12-01', 'Now', 'You should already be using Making Tax Digital. If you haven\'t signed up, do it now on GOV.UK.');
    add('2027-02-07', 'By 7 Feb 2027', 'Send your update covering 6 April 2026 to 5 January 2027.' + separate);
    add('2027-05-07', 'By 7 May 2027', 'Send your last update for 2026/27.' + separate);
    add('2028-01-31', 'By 31 Jan 2028', 'Send your 2026/27 tax return through your software.');
  } else if (mtdStart === 2027) {
    add('2027-03-31', 'By March 2027', 'Choose your software and try it out.');
    add('2027-04-05', 'Before 6 Apr 2027', 'Sign up for Making Tax Digital on GOV.UK. HMRC may write to you, but signing up is still your job.');
    add('2027-04-06', '6 Apr 2027', 'Start keeping digital records of income and expenses.');
    add('2027-08-07', 'By 7 Aug 2027', 'Send your first quarterly update.' + separate);
    add('2027-11-07', 'By 7 Nov 2027', 'Send your second update.');
    add('2028-01-31', 'By 31 Jan 2028', 'Send your 2026/27 tax return the usual way.');
    add('2028-02-07', 'By 7 Feb 2028', 'Send your third update.');
    add('2028-05-07', 'By 7 May 2028', 'Send your fourth update.');
    add('2029-01-31', 'By 31 Jan 2029', 'Send your 2027/28 tax return through your software.');
  } else if (mtdStart === 2028) {
    add('2028-01-31', 'By 31 Jan 2028', 'Send your 2026/27 tax return. HMRC uses it to check whether you must join.');
    add('2028-04-05', 'Before 6 Apr 2028', 'Choose software and sign up for Making Tax Digital.');
    add('2028-08-07', 'By 7 Aug 2028', 'Send your first quarterly update.' + separate);
  } else {
    add('2028-01-31', 'By 31 Jan 2028', 'Send your 2026/27 tax return the usual way. If your self-employment and rent add up to more than £20,000 before expenses, you join Making Tax Digital in April 2028.');
  }

  return list.sort((a, b) => a.day.localeCompare(b.day));
}

/* ==========================================================================
   Page
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('aprilForm');
  if (!form) return;

  const byId = id => document.getElementById(id);
  const amount = id => Math.max(0, parseFloat(byId(id).value) || 0);
  const income2025 = byId('income2025');
  let income2025Edited = false;

  const pounds = value => (Math.round(value) < 0 ? '−' : '') + formatCurrency(Math.abs(Math.round(value)), 0);
  const signed = value => (Math.round(value) > 0 ? '+' : '') + pounds(value);

  function setRow(id, before, after) {
    const cells = byId(id).querySelectorAll('td');
    cells[1].textContent = pounds(before);
    cells[2].textContent = pounds(after);
    cells[3].textContent = signed(Math.round(after) - Math.round(before));
  }

  function showReasons(result) {
    const { before, after } = result;
    const reasons = [];
    if (result.rentChange >= 1) {
      reasons.push(`Higher tax on rent${after.interestRelief > 0 ? ', after more relief on your mortgage interest' : ''}: ${pounds(result.rentChange)} more`);
    }
    if (result.tradingAllowanceSaving >= 1) {
      reasons.push(`Bigger trading allowance (£3,000 instead of ${before.usedTradingAllowance ? '£1,000' : 'your expenses'}): ${pounds(result.tradingAllowanceSaving)} less`);
    }
    if (!reasons.length) {
      reasons.push('The April 2027 tax changes in this calculator don\'t alter your bill.');
    }
    if (after.usedPropertyAllowance) {
      reasons.push('We used the £1,000 property allowance instead of your costs, because it gives a lower bill.');
    }
    byId('reasons').replaceChildren(...reasons.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
  }

  const MTD_TEXT = {
    2026: ['You should have started in April 2026', 'Your income was over £50,000 in 2024/25.'],
    2027: ['You start on 6 April 2027', 'Your self-employment and rent were over £30,000 in 2025/26, before expenses.'],
    2028: ['You start on 6 April 2028', 'You\'re under the £30,000 limit for 2025/26, but over the £20,000 limit for 2026/27.'],
    none: ['You don\'t have to join yet', 'You\'re at or under £20,000 before expenses. Check again each year.']
  };

  function showSoftware(options, needed) {
    byId('softwareSection').hidden = !needed;
    byId('softwareBody').replaceChildren(...options.map(option => {
      const row = document.createElement('tr');
      const name = document.createElement('td');
      const link = document.createElement('a');
      link.href = option.url;
      link.textContent = option.name;
      name.append(link);
      const cost = document.createElement('td');
      cost.textContent = formatCurrency(option.cost, 0);
      const note = document.createElement('td');
      note.textContent = option.note;
      row.append(name, cost, note);
      return row;
    }));
  }

  function showToDo(list) {
    byId('toDoList').replaceChildren(...list.map(({ date, text }) => {
      const item = document.createElement('li');
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      const words = document.createElement('span');
      const when = document.createElement('strong');
      when.textContent = date;
      words.append(when, ' ' + text);
      label.append(box, words);
      item.append(label);
      return item;
    }));
  }

  function update() {
    const input = {
      region: byId('region').value,
      turnover: amount('turnover'),
      expenses: amount('expenses'),
      rent: amount('rent'),
      rentCosts: amount('rentCosts'),
      interest: amount('interest'),
      wages: amount('wages')
    };
    const income2026 = input.turnover + input.rent;
    if (!income2025Edited) income2025.value = income2026;

    const result = compareYears(input);
    const change = Math.round(result.after.total) - Math.round(result.before.total);

    byId('changeLabel').textContent = change > 0 ? 'You pay more in 2027/28' : change < 0 ? 'You pay less in 2027/28' : 'Your 2027/28 tax';
    byId('changeValue').textContent = change ? formatCurrency(Math.abs(change), 0) : 'No change';
    byId('changeNote').textContent = change ? `About ${formatCurrency(Math.abs(change) / 12, 0)} a month, if your income stays the same` : 'If your income stays the same';

    setRow('rowIncomeTax', result.before.incomeTax, result.after.incomeTax);
    setRow('rowRelief', -result.before.interestRelief, -result.after.interestRelief);
    byId('rowRelief').hidden = !(input.interest > 0 && input.rent > 0);
    setRow('rowNi', result.before.nationalInsurance, result.after.nationalInsurance);
    setRow('rowTotal', result.before.total, result.after.total);
    showReasons(result);
    byId('niNote').hidden = !(input.wages > 0 && input.wages + result.before.tradeProfit > 50270 && result.before.nationalInsurance > 0);

    const mtdStart = getMtdStart({ over50kIn2024: byId('over50k').checked, income2025: amount('income2025'), income2026 });
    const [title, why] = MTD_TEXT[mtdStart || 'none'];
    byId('mtdTitle').textContent = title;
    byId('mtdWhy').textContent = why;

    const sources = { hasTrade: input.turnover > 0, hasRent: input.rent > 0 };
    showSoftware(getSoftwareOptions({
      ...sources,
      vatRegistered: byId('vat').checked,
      freeAgentBank: byId('bank').checked
    }), mtdStart !== null && income2026 > 0);
    showToDo(getToDoList({ ...sources, mtdStart, change }));
  }

  income2025.addEventListener('input', () => { income2025Edited = income2025.value !== ''; });
  form.addEventListener('input', update);
  form.addEventListener('submit', event => event.preventDefault());

  document.querySelectorAll('[data-example]').forEach(button => {
    button.addEventListener('click', () => {
      const values = JSON.parse(button.dataset.example);
      ['turnover', 'expenses', 'rent', 'rentCosts', 'interest', 'wages'].forEach(id => { byId(id).value = values[id] || 0; });
      income2025Edited = false;
      byId('over50k').checked = false;
      update();
    });
  });

  byId('printList').addEventListener('click', () => window.print());
  update();
});
