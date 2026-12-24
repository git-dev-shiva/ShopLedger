const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderFixture() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function customerFixture() {
  return {
    customers: [{ id: 7, name: 'Meera', openingBalance: 0, totalBilled: 2432.01, totalSettled: 1200, balance: 1232.01 }],
    settlements: [],
    nextSettlementId: 501
  };
}

function orderIds(filters) {
  return orders.list(orderFixture(), filters).map(order => order.id);
}

test('CURRENT BEHAVIOUR: orders sort newest first by date', () => {
  assert.deepEqual(orderIds(), [1, 2, 3]);
});

test('CURRENT BEHAVIOUR: from date filters chronologically', () => {
  assert.deepEqual(orderIds({ from: '2022-02-01' }), [1]);
});

test('CURRENT BEHAVIOUR: to date filters chronologically', () => {
  assert.deepEqual(orderIds({ to: '2022-01-31' }), [2, 3]);
});

test('CURRENT BEHAVIOUR: combined date range filters chronologically', () => {
  assert.deepEqual(orderIds({ from: '2022-02-01', to: '2022-03-31' }), [1]);
});

test('CURRENT BEHAVIOUR: normalizeDateKey returns day-first strings', () => {
  assert.equal(dates.normalizeDateKey(' 2022-03-15 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 30/01/2022 '), '30/01/2022');
  assert.equal(dates.normalizeDateKey(null), '');
  assert.equal(dates.normalizeDateKey('2022-3-1'), '1/3/2022');
});

test('CURRENT BEHAVIOUR: numeric settlement reduces balance', () => {
  const db = customerFixture();
  const result = ledger.recordSettlement(db, 7, 500);
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
  assert.equal(db.nextSettlementId, 502);
});

test('CURRENT BEHAVIOUR: string settlement updates the numeric total', () => {
  const db = customerFixture();
  const result = ledger.recordSettlement(db, 7, '500');
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

for (const amount of [0, -500]) {
  test(`CURRENT BEHAVIOUR: settlement ${amount} is rejected`, () => {
    const db = customerFixture();
    const before = structuredClone(db);
    assert.equal(ledger.recordSettlement(db, 7, amount).ok, false);
    assert.deepEqual(db, before);
  });
}

test('CURRENT BEHAVIOUR: non-numeric settlement is rejected', () => {
  const db = customerFixture();
  const before = structuredClone(db);
  const result = ledger.recordSettlement(db, 7, 'abc');
  assert.equal(result.ok, false);
  assert.deepEqual(db, before);
});

test('orders sort and filter by chronological date', () => {
  assert.deepEqual(orderIds(), [1, 2, 3]);
  assert.deepEqual(orderIds({ from: '2022-01-30', to: '2022-03-15' }), [1, 2]);
  assert.deepEqual(orderIds({ to: '2022-01-31' }), [2, 3]);
});

test('string settlement updates Meera with a numeric amount', () => {
  const db = customerFixture();
  const result = ledger.recordSettlement(db, 7, '500');
  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(db.settlements[0].amount, 500);
});

test('invalid settlements leave the ledger unchanged', () => {
  for (const amount of [0, -500, 'abc', Infinity, ' ', true]) {
    const db = customerFixture();
    const before = structuredClone(db);
    assert.equal(ledger.recordSettlement(db, 7, amount).ok, false);
    assert.deepEqual(db, before);
  }
});
