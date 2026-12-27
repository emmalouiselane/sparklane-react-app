const test = require('node:test');
const assert = require('node:assert/strict');
const BudgetPayment = require('../models/budget-payment');
const Habit = require('../models/habit');
const Todo = require('../models/Todo');
const TodoOrder = require('../models/todo-order');

function route(module, path, method) {
  return require(`../routes/${module}`).stack.find(layer => layer.route?.path === path && layer.route.methods[method]).route.stack[0].handle;
}
async function request(handle, body = {}, params = {}) {
  const res = {
    code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; }
  };
  await handle({ user: { googleId: 'owner' }, params: { id: '507f1f77bcf86cd799439011', ...params }, body: { userId: 'victim', ...body } }, res);
  return res;
}

test('paid status applies independent atomic date changes without replacing earlier saves', async t => {
  const handle = route('budget', '/payments/:id/paid', 'patch');
  const payment = { kind: 'recurring', startDate: '2026-01-01', paidDates: ['2026-02-01'], __v: 0 };
  t.mock.method(BudgetPayment, 'findOne', async filter => {
    assert.equal(filter.userId, 'owner');
    return structuredClone(payment);
  });
  t.mock.method(BudgetPayment.prototype, 'save', () => assert.fail('must not replace a stale paid-date array'));
  t.mock.method(BudgetPayment, 'findOneAndUpdate', async (filter, update) => {
    assert.deepEqual(filter, { _id: '507f1f77bcf86cd799439011', userId: 'owner', kind: 'recurring', startDate: '2026-01-01', endDate: null });
    if (update.$addToSet) payment.paidDates = [...new Set([...payment.paidDates, update.$addToSet.paidDates])];
    if (update.$pull) payment.paidDates = payment.paidDates.filter(date => date !== update.$pull.paidDates);
    payment.__v += update.$inc.__v;
    return structuredClone(payment);
  });
  const responses = await Promise.all(['2026-03-01', '2026-04-01', '2026-03-01'].map(date => request(handle, { date, paid: true })));
  assert.ok(responses.every(res => res.code === 200));
  assert.deepEqual(payment.paidDates.sort(), ['2026-02-01', '2026-03-01', '2026-04-01']);
  assert.equal((await request(handle, { date: '2026-03-01', paid: false })).code, 200);
  assert.deepEqual(payment.paidDates.sort(), ['2026-02-01', '2026-04-01']);
  assert.equal(payment.__v, 4);
});

test('paid updates reject nonexistent occurrences and report changes made between reading and writing', async t => {
  const handle = route('budget', '/payments/:id/paid', 'patch');
  let payment = { kind: 'recurring', startDate: '2026-01-31', endDate: '2026-06-30' };
  let writes = 0;
  t.mock.method(BudgetPayment, 'findOne', async () => payment);
  t.mock.method(BudgetPayment, 'findOneAndUpdate', async () => { writes += 1; return null; });
  for (const date of ['2026-02-31', '2026-07-31', '2025-12-31']) {
    assert.equal((await request(handle, { date, paid: true })).code, 400);
  }
  assert.equal(writes, 0);
  assert.equal((await request(handle, { date: '2026-02-28', paid: true })).code, 409);
  payment = { kind: 'single', date: '2026-03-01' };
  assert.equal((await request(handle, { date: '2026-04-01', paid: true })).code, 400);
  payment = null;
  assert.equal((await request(handle, { date: '2026-03-01', paid: true })).code, 404);
});

test('habit check-ins are scoped, validated and update dates and weekly flags in one pipeline', async t => {
  const handle = route('habits', '/:id/days/:dayIndex', 'patch');
  const operations = [];
  t.mock.method(Habit, 'findOne', () => assert.fail('must not read a stale check-in array'));
  t.mock.method(Habit.prototype, 'save', () => assert.fail('must not save a stale check-in array'));
  t.mock.method(Habit, 'findOneAndUpdate', async (filter, update, options) => {
    assert.equal(filter.userId, 'owner');
    assert.equal(options.returnDocument, 'after');
    assert.equal(options.new, undefined);
    assert.equal(options.updatePipeline, true);
    operations.push(update);
    return { _id: filter._id, name: 'Walk', days: [true, false, false, false, false, false, false], checkInDates: ['2026-12-21'] };
  });
  assert.equal((await request(handle, { dateKey: '2026-12-21', completed: true }, { dayIndex: '0' })).code, 200);
  assert.equal((await request(handle, { dateKey: '2026-12-21', completed: false }, { dayIndex: '0' })).code, 200);
  assert.deepEqual(operations[0][0].$set.checkInDates, { $setUnion: [{ $ifNull: ['$checkInDates', []] }, ['2026-12-21']] });
  assert.deepEqual(operations[1][0].$set.checkInDates, { $setDifference: [{ $ifNull: ['$checkInDates', []] }, ['2026-12-21']] });
  assert.deepEqual(operations[0][1].$set.days.$map.input, ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']);
  assert.deepEqual(operations[0][1].$set.days.$map.in, { $in: ['$$day', '$checkInDates'] });
  for (const body of [{ dateKey: '2026-12-22', completed: true }, { dateKey: '2026-02-30', completed: true }, { dateKey: '2026-12-21', completed: 'true' }]) {
    assert.equal((await request(handle, body, { dayIndex: '0' })).code, 400);
  }
  assert.equal(operations.length, 2);
  t.mock.method(Habit, 'findOneAndUpdate', async () => null);
  assert.equal((await request(handle, { dateKey: '2026-12-21', completed: true }, { dayIndex: '0' })).code, 404);
});

function todoFixture(t) {
  let ids = ['one', 'two', 'three'];
  let stored = null;
  let fail = false;
  let duplicate = false;
  t.mock.method(Todo, 'find', filter => {
    assert.deepEqual(filter, { userId: 'owner' });
    const documents = ids.map((id, sortOrder) => new Todo({ _id: `507f1f77bcf86cd79943901${sortOrder}`, userId: 'owner', title: id, sortOrder: 2 - sortOrder }));
    return {
      select: async () => ids.map(_id => ({ _id })),
      sort: async () => documents
    };
  });
  t.mock.method(Todo, 'bulkWrite', () => assert.fail('task order must not need multiple writes'));
  t.mock.method(TodoOrder, 'findOneAndUpdate', async (filter, update) => {
    assert.deepEqual(filter, { _id: 'owner' });
    if (fail) throw new Error('Write failed');
    if (duplicate) { duplicate = false; throw Object.assign(new Error('Duplicate'), { code: 11000 }); }
    stored = { todoIds: [...update.$set.todoIds] };
    return stored;
  });
  t.mock.method(TodoOrder, 'findById', async id => { assert.equal(id, 'owner'); return stored; });
  return {
    get stored() { return stored; },
    failSave() { fail = true; },
    duplicateOnce() { duplicate = true; },
    setOrder(todoIds) { stored = { todoIds }; }
  };
}

test('task reordering saves a complete owner order and failed saves keep the previous order', async t => {
  const state = todoFixture(t);
  const handle = route('todos', '/reorder', 'patch');
  assert.equal((await request(handle, { todoIds: ['three', 'one', 'two'] })).code, 200);
  assert.deepEqual(state.stored.todoIds, ['three', 'one', 'two']);
  for (const todoIds of [['one', 'one', 'two'], ['one', 'two'], ['one', 'two', 'foreign']]) {
    assert.equal((await request(handle, { todoIds })).code, 400);
    assert.deepEqual(state.stored.todoIds, ['three', 'one', 'two']);
  }
  state.failSave();
  t.mock.method(console, 'error', () => {});
  assert.equal((await request(handle, { todoIds: ['one', 'two', 'three'] })).code, 500);
  assert.deepEqual(state.stored.todoIds, ['three', 'one', 'two']);
});

test('concurrent first task orders handle duplicate creation; empty task lists can be ordered', async t => {
  const state = todoFixture(t);
  const handle = route('todos', '/reorder', 'patch');
  state.duplicateOnce();
  assert.equal((await request(handle, { todoIds: ['two', 'three', 'one'] })).code, 200);
  assert.deepEqual(state.stored.todoIds, ['two', 'three', 'one']);
  t.mock.method(Todo, 'find', () => ({ select: async () => [] }));
  assert.equal((await request(handle, { todoIds: [] })).code, 200);
  assert.deepEqual(state.stored.todoIds, []);
});

test('task reads preserve legacy positions and overlay saved order without resurrecting deleted tasks', async t => {
  const state = todoFixture(t);
  const handle = route('todos', '/', 'get');
  const legacy = await request(handle);
  assert.deepEqual(legacy.body.todos.map(todo => todo.sortOrder), [2, 1, 0]);
  state.setOrder(['507f1f77bcf86cd799439012', 'deleted', '507f1f77bcf86cd799439010']);
  const res = await request(handle);
  assert.deepEqual(res.body.todos.map(todo => todo.title), ['three', 'one', 'two']);
  assert.deepEqual(res.body.todos.map(todo => todo.sortOrder), [0, 2, null]);
});
