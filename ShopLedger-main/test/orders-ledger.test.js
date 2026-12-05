'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function customerDb() {
  return {
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    nextSettlementId: 501,
    settlements: []
  };
}

test('Correct behaviour: orders.list sorts mixed DD/MM/YYYY dates by real date', function () {
  var listed = orders.list(orderDb());
  assert.deepEqual(listed.map(function (o) { return o.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('Correct behaviour: orders.list applies inclusive YYYY-MM-DD bounds to DD/MM/YYYY dates', function () {
  var db = orderDb();
  assert.deepEqual(orders.list(db, { from: '2022-03-01' }).map(function (o) { return o.date; }), [
    '15/03/2022'
  ]);
  assert.deepEqual(orders.list(db, { to: '2022-03-31' }).map(function (o) { return o.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
  assert.deepEqual(orders.list(db, { from: '2022-01-01', to: '2022-03-31' }).map(function (o) { return o.date; }), [
    '15/03/2022', '30/01/2022'
  ]);
});

test('Correct behaviour: dates.normalizeDateKey produces sortable ISO date keys', function () {
  assert.equal(dates.normalizeDateKey(' 2022-03-15 '), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('2022-3-5'), '2022-03-05');
  assert.equal(dates.normalizeDateKey('5/3/2022'), '2022-03-05');
  assert.equal(dates.normalizeDateKey('2022-03'), '2022-03');
  assert.equal(dates.normalizeDateKey(''), '');
  assert.equal(dates.normalizeDateKey(null), '');
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement subtracts a numeric settlement', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, 500, 'cash');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('Correct behaviour: ledger.recordSettlement treats a string settlement as a number', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 7, '500', 'cash');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('Correct behaviour: ledger.recordSettlement rejects zero, negative, and non-numeric amounts', function () {
  var zeroDb = customerDb();
  var negativeDb = customerDb();
  var invalidDb = customerDb();

  assert.deepEqual(ledger.recordSettlement(zeroDb, 7, 0), {
    ok: false, error: 'Settlement amount must be greater than zero'
  });
  assert.deepEqual(ledger.recordSettlement(negativeDb, 7, -5), {
    ok: false, error: 'Settlement amount must be greater than zero'
  });

  assert.deepEqual(ledger.recordSettlement(invalidDb, 7, 'not-a-number'), {
    ok: false, error: 'Settlement amount must be greater than zero'
  });
  assert.equal(invalidDb.customers[0].totalSettled, 1200);
});
