const test = require('node:test');
const assert = require('node:assert/strict');
const { validateTimeLog } = require('./time-log-validation');
const TimeLog = require('../models/time-log');
const router = require('../routes/time-logs');

const valid = { title: 'Reading', durationHours: 0.5, date: '2024-02-29' };

test('time logs require a nonblank activity, finite positive duration and real calendar date', () => {
  assert.equal(validateTimeLog(valid), null);
  for (const patch of [
    { title: ' ' },
    { title: 'x'.repeat(201) },
    { title: 3 },
    { durationHours: Infinity },
    { durationHours: NaN },
    { durationHours: -1 },
    { durationHours: 0 },
    { durationHours: '1' },
    { date: '2025-02-29' },
    { date: '2026-04-31' },
    { date: '2026-1-01' },
    { date: '' },
    { date: null },
  ]) {
    assert.equal(typeof validateTimeLog({ ...valid, ...patch }), 'string');
  }
  assert.equal(typeof validateTimeLog(null), 'string');
});

test('invalid time logs return 400 before any database write', async () => {
  const handler = router.stack.find((layer) => layer.route?.methods.post).route.stack[0].handle;
  let status;
  const res = {
    status(value) {
      status = value;
      return this;
    },
    json() {},
  };
  await handler({ body: { ...valid, date: '2026-02-30' } }, res);
  assert.equal(status, 400);
});

test('time log deletion validates IDs and atomically scopes deletion to the owner', async () => {
  const handler = router.stack.find((layer) => layer.route?.methods.delete).route.stack[0].handle;
  const original = TimeLog.findOneAndDelete;
  let query;
  let status;
  TimeLog.findOneAndDelete = async (filter) => {
    query = filter;
    return { _id: filter._id };
  };
  const res = {
    status(value) {
      status = value;
      return this;
    },
    json() {},
  };
  const req = { user: { id: 'account', googleId: 'owner' }, params: { id: 'invalid' } };
  try {
    await handler(req, res);
    assert.equal(status, 400);
    assert.equal(query, undefined);
    req.params.id = '507f1f77bcf86cd799439011';
    await handler(req, res);
    assert.deepEqual(query, { _id: req.params.id, userId: 'owner' });
    TimeLog.findOneAndDelete = async () => null;
    await handler(req, res);
    assert.equal(status, 404);
  } finally {
    TimeLog.findOneAndDelete = original;
  }
});

test('the time log model also rejects invalid dates and infinite durations', async () => {
  await assert.rejects(new TimeLog({ ...valid, userId: 'owner', date: '2026-02-30' }).validate());
  await assert.rejects(
    new TimeLog({ ...valid, userId: 'owner', durationHours: Infinity }).validate()
  );
  await new TimeLog({ ...valid, userId: 'owner' }).validate();
});
