const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 100, stock, reserved };
}

function pendingOrder() {
  return {
    products: [product(6, 3)],
    orders: [{
      id: 1001,
      status: 'pending',
      paymentMode: 'cash',
      items: [{ id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 100, qty: 2 }]
    }]
  };
}

function stockSnapshot(p) {
  return { stock: p.stock, reserved: p.reserved };
}

for (const fixture of [
  { name: 'one in stock', product: product(1, 0) },
  { name: 'four in stock and three reserved', product: product(4, 3) }
]) {
  for (const [qty, expected] of [[1, true], [2, false], [0, true]]) {
    test(`CURRENT BEHAVIOUR: ${fixture.name}, quantity ${qty}`, () => {
      assert.equal(inventory.getSellableStock(fixture.product), 1);
      assert.equal(inventory.check([fixture.product], [{ id: 1, qty }]).ok, expected);
    });
  }
}

test('CURRENT BEHAVIOUR: cancelling a pending order restores deducted stock once', () => {
  const db = pendingOrder();
  const p = db.products[0];
  assert.deepEqual(stockSnapshot(p), { stock: 6, reserved: 3 });
  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual(stockSnapshot(p), { stock: 4, reserved: 3 });
  assert.equal(orders.cancel(db, 1001).ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.deepEqual(stockSnapshot(p), { stock: 6, reserved: 3 });
  assert.equal(orders.cancel(db, 1001).ok, false);
  assert.deepEqual(stockSnapshot(p), { stock: 6, reserved: 3 });
});

test('the last sellable unit can be purchased', () => {
  for (const p of [product(1, 0), product(4, 3)]) {
    assert.equal(inventory.check([p], [{ id: 1, qty: 1 }]).ok, true);
    assert.equal(inventory.check([p], [{ id: 1, qty: 2 }]).ok, false);
  }
});

test('combined lines cannot exceed sellable stock', () => {
  const p = product(6, 3);
  assert.equal(inventory.check([p], [{ id: 1, qty: 1 }, { id: 1, qty: 2 }]).ok, true);
  assert.equal(inventory.check([p], [{ id: 1, qty: 2 }, { id: 1, qty: 2 }]).ok, false);
});

test('cancelling restores physical stock exactly once', () => {
  const db = pendingOrder();
  const p = db.products[0];
  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual(stockSnapshot(p), { stock: 4, reserved: 3 });
  assert.equal(orders.cancel(db, 1001).ok, true);
  assert.deepEqual(stockSnapshot(p), { stock: 6, reserved: 3 });
  assert.equal(orders.cancel(db, 1001).ok, false);
  assert.deepEqual(stockSnapshot(p), { stock: 6, reserved: 3 });
});
