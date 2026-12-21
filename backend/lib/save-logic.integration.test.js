const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const BudgetPayment = require('../models/budget-payment');
const Habit = require('../models/habit');
const Todo = require('../models/Todo');
const TodoOrder = require('../models/todo-order');

test('concurrent paid dates, habit check-ins and task ordering persist without MongoDB transactions', {
  skip: !process.env.SAVE_LOGIC_TEST_MONGODB_URI
}, async t => {
  // Explicitly opt in and isolate all writes from application data.
  const connection = await mongoose.createConnection(process.env.SAVE_LOGIC_TEST_MONGODB_URI, {
    dbName: `save_logic_test_${randomUUID().replaceAll('-', '')}`
  }).asPromise();
  t.after(async () => {
    await connection.dropDatabase();
    await connection.close();
  });
  const models = [BudgetPayment, Habit, Todo, TodoOrder].map(model => connection.model(model.modelName, model.schema));
  const [Payments, Habits, Tasks, Orders] = models;
  await Promise.all(models.map(model => model.init()));
  for (const [original, isolated, methods] of [
    [BudgetPayment, Payments, ['findOne', 'findOneAndUpdate']],
    [Habit, Habits, ['findOneAndUpdate']],
    [Todo, Tasks, ['find']],
    [TodoOrder, Orders, ['findById', 'findOneAndUpdate']]
  ]) {
    for (const method of methods) t.mock.method(original, method, isolated[method].bind(isolated));
  }
  t.mock.method(mongoose.connection, 'transaction', () => assert.fail('no replica set should be required'));
  const handler = (module, path, method) => require(`../routes/${module}`).stack
    .find(layer => layer.route?.path === path && layer.route.methods[method]).route.stack[0].handle;
  async function request(handle, body, params = {}) {
    const res = { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
    await handle({ user: { googleId: 'owner' }, params, body }, res);
    assert.equal(res.code, 200, JSON.stringify(res.body));
    return res.body;
  }

  const payment = await Payments.create({ userId: 'owner', title: 'Bill', kind: 'recurring', type: 'expense', amount: 10, startDate: '2026-01-01' });
  const paidHandler = handler('budget', '/payments/:id/paid', 'patch');
  const dates = ['2026-03-01', '2026-04-01', '2026-05-01'];
  await Promise.all([...dates, ...dates].map(date => request(paidHandler, { date, paid: true }, { id: String(payment._id) })));
  assert.deepEqual((await Payments.findById(payment._id)).paidDates.sort(), dates);

  const habit = await Habits.create({ userId: 'owner', name: 'Walk' });
  const habitHandler = handler('habits', '/:id/days/:dayIndex', 'patch');
  await Promise.all([0, 1, 2, 0].map(dayIndex => request(habitHandler, {
    dateKey: `2026-12-${21 + dayIndex}`, completed: true
  }, { id: String(habit._id), dayIndex: String(dayIndex) })));
  let savedHabit = await Habits.findById(habit._id);
  assert.deepEqual(savedHabit.checkInDates.sort(), ['2026-12-21', '2026-12-22', '2026-12-23']);
  assert.deepEqual(savedHabit.days, [true, true, true, false, false, false, false]);
  await request(habitHandler, { dateKey: '2026-12-22', completed: false }, { id: String(habit._id), dayIndex: '1' });
  savedHabit = await Habits.findById(habit._id);
  assert.deepEqual(savedHabit.checkInDates.sort(), ['2026-12-21', '2026-12-23']);
  assert.deepEqual(savedHabit.days, [true, false, true, false, false, false, false]);

  const tasks = await Tasks.create(['First', 'Second', 'Third'].map(title => ({ userId: 'owner', title })));
  const ids = tasks.map(task => String(task._id));
  const reorderHandler = handler('todos', '/reorder', 'patch');
  const orders = [ids, [...ids].reverse()];
  await Promise.all(orders.map(todoIds => request(reorderHandler, { todoIds })));
  const savedOrder = (await Orders.findById('owner')).todoIds;
  assert.ok(orders.some(order => JSON.stringify(order) === JSON.stringify(savedOrder)));
  assert.equal(await Orders.countDocuments(), 1);
  const response = await request(handler('todos', '/', 'get'), {});
  assert.deepEqual(response.todos.map(todo => String(todo._id)), savedOrder);
});
