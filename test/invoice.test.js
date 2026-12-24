const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

// Checkout order lines carry HSN codes; gstRate is absent in these fixtures.
const cases = [
  {
    id: 1001,
    items: [
      { id: 1, name: 'Rice', hsn: '1006', price: 100, qty: 10 },
      { id: 2, name: 'Ghee', hsn: '0405', price: 250, qty: 2 }
    ],
    coupon: '',
    invoice: { subtotal: 1500, discount: 0, tax: 110, cgst: 55, sgst: 55, total: 1610, rates: [5, 12], lineTax: [50, 60] },
    checkout: { subtotal: 1500, discount: 0, tax: 110, total: 1610 }
  },
  {
    id: 1002,
    items: [{ id: 1, name: 'Rice', hsn: '1006', price: 100, qty: 10 }],
    coupon: 'SAVE10',
    invoice: { subtotal: 1000, discount: 100, tax: 45, cgst: 22.5, sgst: 22.5, total: 945, rates: [5], lineTax: [45] },
    checkout: { subtotal: 1000, discount: 100, tax: 45, total: 945 }
  },
  {
    id: 1004,
    items: [{ id: 2, name: 'Ghee', hsn: '0405', price: 280, qty: 8 }],
    coupon: 'SAVE10',
    invoice: { subtotal: 2240, discount: 150, tax: 250.8, cgst: 125.4, sgst: 125.4, total: 2340.8, rates: [12], lineTax: [250.8] },
    checkout: { subtotal: 2240, discount: 150, tax: 250.8, total: 2340.8 }
  },
  {
    id: 1008,
    items: [{ id: 3, name: 'Tea', hsn: '0902', price: 200, qty: 5 }],
    coupon: '',
    invoice: { subtotal: 1000, discount: 0, tax: 180, cgst: 90, sgst: 90, total: 1180, rates: [18], lineTax: [180] },
    checkout: { subtotal: 1000, discount: 0, tax: 180, total: 1180 }
  }
];

for (const fixture of cases) {
  test(`CURRENT BEHAVIOUR: invoice #${fixture.id}`, () => {
    const order = { id: fixture.id, items: fixture.items, coupon: fixture.coupon };
    const figures = invoice.computeInvoiceFigures(order);
    const checkout = pricing.computeTotals(order.items, order.coupon);
    const { rows, ...summary } = figures;
    assert.deepEqual({
      ...summary,
      rates: rows.map(row => row.gstPercent),
      lineTax: rows.map(row => row.lineTax)
    }, fixture.invoice);
    const { subtotal, discount, tax, total } = checkout;
    assert.deepEqual({ subtotal, discount, tax, total }, fixture.checkout);
  });
}

test('invoice matches checkout GST and capped discount on #1004', () => {
  const fixture = cases.find(item => item.id === 1004);
  const figures = invoice.computeInvoiceFigures(fixture);
  const checkout = pricing.computeTotals(fixture.items, fixture.coupon);
  assert.deepEqual({
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    rates: figures.rows.map(row => row.gstPercent),
    lineTax: figures.rows.map(row => row.lineTax)
  }, {
    subtotal: 2240, discount: 150, tax: 250.8, cgst: 125.4, sgst: 125.4,
    total: 2340.8, rates: [12], lineTax: [250.8]
  });
  assert.equal(figures.total, checkout.total);
});
