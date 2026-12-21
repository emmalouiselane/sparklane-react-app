const test = require('node:test');
const assert = require('node:assert/strict');
const { HOME_BLOCKS } = require('./home-layout');
const { sanitizeUser } = require('../middleware/auth');
const AuthAccount = require('../models/auth-account');
const router = require('../routes/auth');

const handler = router.stack.find(layer => layer.route?.path === '/preferences').route.stack.at(-1).handle;
const response = () => ({ code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });

test('old accounts get a complete default layout and stored layouts are returned on sign-in', () => {
  assert.deepEqual(sanitizeUser({}).homeBlockOrder, HOME_BLOCKS);
  const homeBlockOrder = ['habits', 'meals', 'wellness', 'tasks'];
  assert.deepEqual(sanitizeUser({ homeBlockOrder }).homeBlockOrder, homeBlockOrder);
  assert.deepEqual(sanitizeUser({ homeBlockOrder: ['meals', 'meals', 'obsolete'] }).homeBlockOrder, ['meals', 'tasks', 'wellness', 'habits']);
  const account = new AuthAccount({ googleId: 'owner', displayName: 'Owner', email: 'owner@example.com' });
  assert.deepEqual(Array.from(account.homeBlockOrder), HOME_BLOCKS);
});

test('saving a layout persists it on the current account and returns it in preferences', async () => {
  let stored;
  const user = new AuthAccount({ googleId: 'owner', displayName: 'Owner', email: 'owner@example.com', weeklyIntention: 'Slow down' });
  user.save = async function() { await this.validate(); stored = this.toObject(); };
  const homeBlockOrder = ['habits', 'tasks', 'meals', 'wellness'];
  const res = response();
  await handler({ user, body: { homeBlockOrder } }, res);
  assert.equal(res.code, 200);
  assert.deepEqual(stored.homeBlockOrder, homeBlockOrder);
  assert.deepEqual(res.body.user.homeBlockOrder, homeBlockOrder);
  assert.equal(stored.googleId, 'owner');
  assert.equal(stored.weeklyIntention, 'Slow down');
});

test('invalid or incomplete layouts are rejected before any preferences change', async () => {
  for (const homeBlockOrder of [null, 'tasks', [], ['tasks'], ['tasks', 'tasks', 'meals', 'habits'], ['tasks', 'wellness', 'meals', 'unknown']]) {
    let saves = 0;
    const user = { theme: 'dark', save: async () => { saves += 1; } };
    const res = response();
    await handler({ user, body: { theme: 'light', homeBlockOrder } }, res);
    assert.equal(res.code, 400);
    assert.equal(saves, 0);
    assert.equal(user.theme, 'dark');
  }
});
