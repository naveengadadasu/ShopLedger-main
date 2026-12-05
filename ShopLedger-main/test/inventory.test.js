'use strict';

const test = require('node:test');
const assert = require('node:assert');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('Correct behaviour: check allows buying exactly the last sellable unit', function () {
  const products = [{ id: 1, name: 'Widget', stock: 1, reserved: 0 }];
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: check rejects more than sellable stock and accepts zero quantity', function () {
  const products = [{ id: 1, name: 'Widget', stock: 1, reserved: 0 }];
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Widget is out of stock (1 sellable available)'
  });
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('Correct behaviour: check allows all stock remaining after reservations', function () {
  const products = [{ id: 1, name: 'Widget', stock: 4, reserved: 3 }];
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
  assert.deepStrictEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Widget is out of stock (1 sellable available)'
  });
});

test('Correct behaviour: cancelling a pending order restores stock exactly once', function () {
  const product = { id: 1, sku: 'W-1', name: 'Widget', hsn: '1234', price: 12, stock: 5, reserved: 2 };
  const items = [{ id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 2 }];
  const db = {
    products: [product],
    orders: [],
    customers: [],
    nextOrderId: 1001
  };
  const before = { stock: product.stock, reserved: product.reserved };
  inventory.reserve(db.products, items);
  const afterReserve = { stock: product.stock, reserved: product.reserved };
  const order = orders.add(db, { status: 'pending', items: items, total: 24 });
  assert.strictEqual(order.status, 'pending');
  assert.strictEqual(orders.cancel(db, order.id).ok, true);
  const afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.deepStrictEqual({ before, afterReserve, afterCancel }, {
    before: { stock: 5, reserved: 2 },
    afterReserve: { stock: 3, reserved: 2 },
    afterCancel: { stock: 5, reserved: 2 }
  });
  assert.strictEqual(orders.cancel(db, order.id).ok, false);
  assert.deepStrictEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 2 });
});

test('Correct behaviour: exact sellable quantity is allowed and cancellation restores stock once', function () {
  const product = { id: 2, sku: 'W-2', name: 'Gadget', hsn: '5678', price: 8, stock: 1, reserved: 0 };
  const items = [{ id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 1 }];
  assert.deepStrictEqual(inventory.check([product], items), { ok: true });
  assert.deepStrictEqual(inventory.check([product], [
    { id: product.id, qty: 1 },
    { id: product.id, qty: 1 }
  ]), { ok: false, msg: 'Gadget is out of stock (1 sellable available)' });

  product.stock = 5;
  product.reserved = 1;
  const db = { products: [product], orders: [], customers: [], nextOrderId: 2001 };
  const orderItems = [{ id: product.id, sku: product.sku, name: product.name, hsn: product.hsn, price: product.price, qty: 2 }];
  inventory.reserve(db.products, orderItems);
  const order = orders.add(db, { status: 'pending', items: orderItems, total: 16 });
  const cancelled = orders.cancel(db, order.id);
  assert.strictEqual(cancelled.ok, true);
  assert.strictEqual(product.stock, 5);
  assert.strictEqual(product.reserved, 1);
  assert.strictEqual(orders.cancel(db, order.id).ok, false);
  assert.strictEqual(product.stock, 5);
});
