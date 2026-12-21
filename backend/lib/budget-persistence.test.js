const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const BudgetPayment = require('../models/budget-payment');
const router = require('../routes/budget');

const handler = router.stack.find(layer => layer.route?.path === '/payments/:id' && layer.route.methods.patch).route.stack[0].handle;
const trimHandler = router.stack.find(layer => layer.route?.path === '/payments/:id/recurring-end').route.stack[0].handle;
const paymentId = '507f1f77bcf86cd799439011';
const datedAmounts = entries => entries.map(({ date, amount }) => ({ date, amount }));

function fixture(t, fields = {}) {
  let stored = new BudgetPayment({
    _id: paymentId, userId: 'owner', title: 'Bill', amount: 10,
    type: 'expense', kind: 'recurring', startDate: '2026-01-01',
    ...fields
  }).toObject();
  let writes = 0;
  let failure;

  t.mock.method(BudgetPayment, 'findOne', async query => {
    assert.deepEqual(query, { _id: paymentId, userId: 'owner' });
    return stored ? new BudgetPayment(stored) : null;
  });
  t.mock.method(BudgetPayment.prototype, 'save', async function(options) {
    assert.equal(options, undefined, 'updates must not require a database session');
    assert.equal(String(this._id), paymentId, 'updates must keep the original document');
    await this.validate();
    writes += 1;
    if (failure) throw failure;
    stored = this.toObject();
    return this;
  });
  t.mock.method(BudgetPayment, 'findOneAndDelete', async query => {
    assert.deepEqual(query, { _id: paymentId, userId: 'owner' });
    writes += 1;
    const previous = stored;
    stored = null;
    return previous;
  });
  t.mock.method(mongoose.connection, 'transaction', () => {
    assert.fail('standalone MongoDB must not require a transaction');
  });

  return {
    get stored() { return stored; },
    get writes() { return writes; },
    failSave(error = new Error('Write failed')) { failure = error; },
    removePayment() { stored = null; },
    async update(body, handle = handler) {
      const req = {
        user: { googleId: 'owner' }, params: { id: paymentId },
        body: { amount: 20, scope: 'this-and-future', date: '2026-03-01', userId: 'victim', ...body }
      };
      const res = {
        code: 200,
        status(code) { this.code = code; return this; },
        json(body) { this.body = body; }
      };
      await handle(req, res);
      return res;
    }
  };
}

test('this and future uses one save, retaining history, dates, paid status and other individual edits', async t => {
  const state = fixture(t, {
    endDate: '2026-12-01', paidDates: ['2026-02-01', '2026-04-01'],
    amountChanges: [{ date: '2026-02-01', amount: 15 }, { date: '2026-07-01', amount: 80 }],
    amountOverrides: [
      { date: '2026-02-01', amount: 12 },
      { date: '2026-03-01', amount: 13 },
      { date: '2026-04-01', amount: 14 }
    ]
  });
  const res = await state.update();
  assert.equal(res.code, 200);
  assert.equal(state.writes, 1);
  assert.equal(res.body.createdPayment, undefined);
  assert.equal(state.stored.userId, 'owner');
  assert.equal(state.stored.amount, 10);
  assert.equal(state.stored.startDate, '2026-01-01');
  assert.equal(state.stored.endDate, '2026-12-01');
  assert.deepEqual(state.stored.paidDates, ['2026-02-01', '2026-04-01']);
  assert.deepEqual(datedAmounts(state.stored.amountChanges), [
    { date: '2026-02-01', amount: 15 }, { date: '2026-03-01', amount: 20 }
  ]);
  assert.deepEqual(datedAmounts(state.stored.amountOverrides), [
    { date: '2026-02-01', amount: 12 }, { date: '2026-04-01', amount: 14 }
  ]);
});

test('removing future occurrences trims obsolete amounts and paid dates together', async t => {
  const state = fixture(t, {
    startDate: '2026-01-31', paidDates: ['2026-02-28', '2026-03-31'],
    amountChanges: [{ date: '2026-02-28', amount: 15 }, { date: '2026-03-31', amount: 20 }],
    amountOverrides: [{ date: '2026-01-31', amount: 12 }, { date: '2026-04-30', amount: 25 }]
  });
  const res = await state.update({ fromDate: '2026-03-31' }, trimHandler);
  assert.equal(res.code, 200);
  assert.equal(res.body.deleted, false);
  assert.equal(state.writes, 1);
  assert.equal(state.stored.endDate, '2026-02-28');
  assert.deepEqual(state.stored.paidDates, ['2026-02-28']);
  assert.deepEqual(datedAmounts(state.stored.amountChanges), [{ date: '2026-02-28', amount: 15 }]);
  assert.deepEqual(datedAmounts(state.stored.amountOverrides), [{ date: '2026-01-31', amount: 12 }]);
});

test('removing from the first occurrence deletes the payment; invalid trim dates never write', async t => {
  const state = fixture(t, { endDate: '2026-06-01' });
  for (const fromDate of ['2026-02-31', '2026-07-01', '2025-12-01']) {
    assert.equal((await state.update({ fromDate }, trimHandler)).code, 400);
  }
  assert.equal(state.writes, 0);
  assert.equal((await state.update({ fromDate: '2026-01-01' }, trimHandler)).body.deleted, true);
  assert.equal(state.writes, 1);
  assert.equal(state.stored, null);
});

test('concurrent document changes return a conflict instead of a generic save failure', async t => {
  const state = fixture(t);
  state.failSave(Object.assign(new Error('Stale version'), { name: 'VersionError' }));
  for (const handle of [handler, trimHandler]) {
    const res = await state.update({ fromDate: '2026-03-01' }, handle);
    assert.equal(res.code, 409);
    assert.match(res.body.error, /changed while saving/);
  }
  assert.equal(state.stored.endDate, undefined);
  assert.deepEqual(state.stored.amountChanges, []);
});

test('repeated future updates replace later changes without moving the month-end anchor', async t => {
  const state = fixture(t, { startDate: '2026-01-31' });
  for (const body of [
    { date: '2026-02-28', amount: 20 },
    { date: '2026-04-30', amount: 30 },
    { date: '2026-03-31', amount: 25 },
    { date: '2026-03-31', amount: 27 }
  ]) {
    assert.equal((await state.update(body)).code, 200);
  }
  assert.equal(state.stored.startDate, '2026-01-31');
  assert.equal(state.stored.endDate, undefined);
  assert.deepEqual(datedAmounts(state.stored.amountChanges), [
    { date: '2026-02-28', amount: 20 }, { date: '2026-03-31', amount: 27 }
  ]);
});

test('updating from the first occurrence replaces its individual override', async t => {
  const state = fixture(t, { amountOverrides: [
    { date: '2026-01-01', amount: 99 }, { date: '2026-02-01', amount: 15 }
  ] });
  assert.equal((await state.update({ date: '2026-01-01' })).code, 200);
  assert.deepEqual(datedAmounts(state.stored.amountChanges), [{ date: '2026-01-01', amount: 20 }]);
  assert.deepEqual(datedAmounts(state.stored.amountOverrides), [{ date: '2026-02-01', amount: 15 }]);
});

test('only this edits remain independent of the recurring amount schedule', async t => {
  const state = fixture(t);
  await state.update();
  const res = await state.update({ scope: 'single-instance', amount: 35 });
  assert.equal(res.code, 200);
  assert.deepEqual(datedAmounts(state.stored.amountChanges), [{ date: '2026-03-01', amount: 20 }]);
  assert.deepEqual(datedAmounts(state.stored.amountOverrides), [{ date: '2026-03-01', amount: 35 }]);
});

test('all resets scheduled and individual amounts', async t => {
  const state = fixture(t, {
    amountChanges: [{ date: '2026-03-01', amount: 20 }],
    amountOverrides: [{ date: '2026-04-01', amount: 35 }]
  });
  assert.equal((await state.update({ scope: 'all', amount: 40 })).code, 200);
  assert.equal(state.stored.amount, 40);
  assert.deepEqual(state.stored.amountChanges, []);
  assert.deepEqual(state.stored.amountOverrides, []);
});

test('single payments still update normally', async t => {
  const state = fixture(t, { kind: 'single', date: '2026-01-01', startDate: undefined });
  assert.equal((await state.update({ scope: 'all', amount: 40 })).code, 200);
  assert.equal(state.stored.amount, 40);
  assert.equal(state.stored.date, '2026-01-01');
  assert.equal(state.writes, 1);
});

test('invalid scopes, dates and amounts never write; missing payments return 404', async t => {
  const state = fixture(t, { endDate: '2026-06-01' });
  for (const body of [
    { scope: 'invalid' }, { date: undefined }, { date: '2026-3-1' },
    { date: '2026-02-31' }, { date: '2025-12-01' }, { date: '2026-07-01' },
    { amount: 0 }, { amount: -1 }, { amount: '20' }
  ]) {
    assert.equal((await state.update(body)).code, 400);
  }
  assert.equal(state.writes, 0);
  state.removePayment();
  assert.equal((await state.update()).code, 404);
  assert.equal(state.writes, 0);
});

test('a failed save returns an error without truncating or changing stored payments', async t => {
  const state = fixture(t, { paidDates: ['2026-04-01'] });
  const before = structuredClone(state.stored);
  state.failSave();
  t.mock.method(console, 'error', () => {});
  const res = await state.update();
  assert.equal(res.code, 500);
  assert.equal(res.body.error, 'Failed to update payment');
  assert.equal(state.writes, 1);
  assert.deepEqual(structuredClone(state.stored), before);
});
