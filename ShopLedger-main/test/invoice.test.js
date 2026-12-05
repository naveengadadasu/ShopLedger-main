'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, price, qty, hsn, gstRate) {
  return { name, sku: name.toUpperCase().replace(/\s+/g, '-'), price, qty, hsn, gstRate };
}

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: #1001 mixed slabs without coupon',
    items: [item('Rice', 100, 10, '1006', 5), item('Ghee', 100, 5, '0405', 12)], coupon: '',
    invoice: { subtotal: 1500, discount: 0, tax: 110, total: 1610, rowTaxes: [50, 60] }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1002 SAVE10 discount is applied before tax',
    items: [item('Rice', 100, 8, '1006', 5)], coupon: 'SAVE10',
    invoice: { subtotal: 800, discount: 80, tax: 36, total: 756, rowTaxes: [36] }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1004 SAVE10 applies its ₹150 cap',
    items: [item('Rice', 100, 10, '1006', 5), item('Ghee', 100, 12, '0405', 12), item('Jaggery', 40, 1, '1701', 5)], coupon: 'SAVE10',
    invoice: { subtotal: 2240, discount: 150, tax: 182.88, total: 2272.88, rowTaxes: [46.65, 134.36, 1.87] }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008 18% items without coupon',
    items: [item('Tea', 100, 10, '0902', 18)], coupon: '',
    invoice: { subtotal: 1000, discount: 0, tax: 180, total: 1180, rowTaxes: [180] }
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const figures = invoice.computeInvoiceFigures({ items: scenario.items, coupon: scenario.coupon });
    const checkout = pricing.computeTotals(scenario.items, scenario.coupon);

    assert.equal(figures.subtotal, scenario.invoice.subtotal);
    assert.equal(figures.discount, scenario.invoice.discount);
    assert.equal(figures.tax, scenario.invoice.tax);
    assert.equal(figures.total, scenario.invoice.total);
    assert.deepEqual(figures.rows.map(row => row.lineTax), scenario.invoice.rowTaxes);

    assert.equal(checkout.subtotal, scenario.invoice.subtotal);
    assert.equal(checkout.discount, scenario.coupon ? (scenario.invoice.subtotal === 2240 ? 150 : 80) : 0);
    assert.equal(checkout.total, checkout.subtotal - checkout.discount + checkout.tax);
  });
}



const correctCases = [
  {
    name: '#1001 mixed HSN slabs without coupon',
    items: [item('Rice', 100, 10, '1006', 5), item('Ghee', 100, 5, '0405', 12)], coupon: '',
    expected: { subtotal: 1500, discount: 0, tax: 110, total: 1610, cgst: 55, sgst: 55, lineTaxes: [50, 60] }
  },
  {
    name: '#1002 SAVE10 before tax',
    items: [item('Rice', 100, 8, '1006', 5)], coupon: 'SAVE10',
    expected: { subtotal: 800, discount: 80, tax: 36, total: 756, cgst: 18, sgst: 18, lineTaxes: [36] }
  },
  {
    name: '#1004 SAVE10 capped at ₹150 on ₹2,240',
    items: [item('Rice', 100, 10, '1006', 5), item('Ghee', 100, 12, '0405', 12), item('Jaggery', 40, 1, '1701', 5)], coupon: 'SAVE10',
    expected: { subtotal: 2240, discount: 150, tax: 182.88, total: 2272.88, cgst: 91.44, sgst: 91.44, lineTaxes: [46.65, 134.36, 1.87] }
  },
  {
    name: '#1008 18% items without coupon',
    items: [item('Tea', 100, 10, '0902', 18)], coupon: '',
    expected: { subtotal: 1000, discount: 0, tax: 180, total: 1180, cgst: 90, sgst: 90, lineTaxes: [180] }
  }
];

for (const scenario of correctCases) {
  test('Correct behaviour: invoice matches checkout for ' + scenario.name, () => {
    const figures = invoice.computeInvoiceFigures({ items: scenario.items, coupon: scenario.coupon });
    const checkout = pricing.computeTotals(scenario.items, scenario.coupon);

    for (const key of ['subtotal', 'discount', 'tax', 'cgst', 'sgst', 'total']) {
      assert.equal(figures[key], scenario.expected[key], key);
      assert.equal(figures[key], checkout[key], key + ' matches checkout');
    }
    assert.deepEqual(figures.rows.map(row => row.lineTax), scenario.expected.lineTaxes);
    assert.deepEqual(figures.rows.map(row => row.lineTax), checkout.lines.map(line => line.tax));
  });
}

