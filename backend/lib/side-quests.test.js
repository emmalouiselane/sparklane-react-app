const test = require('node:test');
const assert = require('node:assert/strict');
const { quests, collections, earnedAchievements } = require('./side-quests-catalog');
const { validateEntry, validateProfile, validateQuest } = require('./side-quests-validation');
const { Profile, Quest, Entry } = require('../models/side-quests');
const router = require('../routes/side-quests');
const { sanitizeUser } = require('../middleware/auth');
const AuthAccount = require('../models/auth-account');
const handler = (path, method) =>
  router.stack.find((layer) => layer.route?.path === path && layer.route.methods[method]).route
    .stack[0].handle;
const entry = () => ({
  id: 'moment-12345',
  kind: 'quest',
  questId: 'comfort-corner',
  capacity: 'rest',
  outcome: 'stopped',
  note: '',
  feeling: '',
  symptoms: [],
});
const response = () => ({
  code: 200,
  status(code) {
    this.code = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('Side Quests models use their own collections', () => {
  assert.equal(Profile.modelName, 'SideQuestsProfile');
  assert.equal(Quest.modelName, 'SideQuest');
  assert.equal(Entry.modelName, 'SideQuestEntry');
  assert.equal(Profile.collection.name, 'sidequestsprofiles');
  assert.equal(Quest.collection.name, 'sidequests');
  assert.equal(Entry.collection.name, 'sidequestentries');
});

test('Side Quests module selections are deduplicated without enabling hidden modules', () => {
  for (const enabledModules of [
    ['side-quests', 'wellness'],
    ['wellness', 'side-quests'],
    ['side-quests', 'side-quests', 'wellness'],
  ]) {
    assert.deepEqual(sanitizeUser({ modulePreferencesVersion: 1, enabledModules }).enabledModules, [
      'home',
      'my-week',
      'side-quests',
      'wellness',
    ]);
  }
  assert.deepEqual(
    sanitizeUser({ modulePreferencesVersion: 1, enabledModules: ['wellness'] }).enabledModules,
    ['home', 'my-week', 'wellness']
  );
});

test('saving module preferences persists the Side Quests module ID', async () => {
  const preferences = require('../routes/auth')
    .stack.find((layer) => layer.route?.path === '/preferences')
    .route.stack.at(-1).handle;
  const user = new AuthAccount({
    googleId: 'owner',
    displayName: 'Owner',
    email: 'owner@example.com',
    enabledModules: ['side-quests', 'wellness'],
    modulePreferencesVersion: 1,
  });
  user.save = async function () {
    await this.validate();
  };
  const res = response();
  await preferences(
    { user, body: { enabledModules: ['wellness', 'side-quests', 'side-quests'] } },
    res
  );
  assert.equal(res.code, 200);
  assert.deepEqual(Array.from(user.enabledModules), ['home', 'my-week', 'side-quests', 'wellness']);
  assert.deepEqual(res.body.user.enabledModules, ['home', 'my-week', 'side-quests', 'wellness']);
});

test('rest, adaptation and collection milestones use lifetime totals without dates or expiry', () => {
  const stats = {
    total: 10,
    adapted: 3,
    reflections: 1,
    categories: { recovery: 10 },
    perQuest: {},
  };
  assert.ok(earnedAchievements(stats, false).includes('soft-landing'));
  assert.ok(earnedAchievements(stats, false).includes('own-path'));
  assert.ok(earnedAchievements(stats, false).includes('ten-moments'));
  assert.ok(!earnedAchievements(stats, false).includes('collection-soft-landings'));
  for (const quest of quests.filter((q) => q.collection === 'soft-landings'))
    stats.perQuest[quest.id] = 1;
  assert.ok(earnedAchievements(stats, false).includes('collection-soft-landings'));
  assert.ok(earnedAchievements(stats, true).includes('quest-maker'));
  for (const collection of collections)
    assert.ok(quests.some((q) => q.collection === collection.id));
});

test('validates untrusted side-quests input and requires a plan when enabling physio', () => {
  assert.equal(validateEntry(entry()), null);
  assert.equal(validateEntry({ ...entry(), capacity: null, outcome: 'adapted' }), null);
  for (const patch of [
    { id: { $ne: '' } },
    { outcome: 'push-harder' },
    { symptoms: ['unknown'] },
    { note: 'x'.repeat(1001) },
    { capacity: 'exhausted' },
    { feeling: {} },
  ])
    assert.equal(typeof validateEntry({ ...entry(), ...patch }), 'string');
  assert.equal(typeof validateEntry({ ...entry(), kind: 'reflection' }), 'string');
  assert.equal(validateEntry({ ...entry(), kind: 'reflection', symptoms: ['fatigue'] }), null);
  assert.equal(
    typeof validateProfile({ interests: '', physioPlan: '', physioAgreed: true }),
    'string'
  );
  assert.equal(
    validateProfile({
      interests: 'Birds',
      physioPlan: 'My agreed supported practice',
      physioAgreed: true,
    }),
    null
  );
  assert.equal(
    typeof validateQuest({
      id: 'my-quest-123',
      title: ' ',
      description: '',
      adaptation: '',
      category: 'discovery',
      capacity: 'low',
    }),
    'string'
  );
});

function mockProgress(t, groups = []) {
  const profile = {
    userId: 'owner',
    interests: '',
    physioPlan: '',
    physioAgreed: false,
    achievements: ['already-earned'],
  };
  t.mock.method(Profile, 'findOne', async (filter) => {
    assert.deepEqual(filter, { userId: 'owner' });
    return profile;
  });
  t.mock.method(Entry, 'findOne', async () => null);
  t.mock.method(Profile, 'findOneAndUpdate', async (filter, update) => {
    assert.deepEqual(filter, { userId: 'owner' });
    if (update.$addToSet)
      profile.achievements = [
        ...new Set([...profile.achievements, ...update.$addToSet.achievements.$each]),
      ];
    return profile;
  });
  t.mock.method(Entry, 'aggregate', async (pipeline) => {
    assert.deepEqual(pipeline[0], { $match: { userId: 'owner' } });
    return groups;
  });
  t.mock.method(Quest, 'exists', async (filter) => {
    assert.deepEqual(filter, { userId: 'owner' });
    return false;
  });
  return profile;
}

test('records a stopped recovery quest for the session owner and keeps previously earned achievements', async (t) => {
  const profile = mockProgress(t, [
    {
      _id: { questId: 'comfort-corner', category: 'recovery', kind: 'quest' },
      count: 1,
      adapted: 1,
      reflections: 0,
    },
  ]);
  t.mock.method(Entry, 'exists', async () => false);
  let writes = 0;
  t.mock.method(Entry, 'updateOne', async (filter, update, options) => {
    writes++;
    assert.deepEqual(filter, { userId: 'owner', id: 'moment-12345' });
    assert.equal(update.$setOnInsert.userId, 'owner');
    assert.equal(update.$setOnInsert.category, 'recovery');
    assert.equal(update.$setOnInsert.title, 'Make a softer landing');
    assert.equal(update.$setOnInsert.outcome, 'stopped');
    assert.equal(options.upsert, true);
    return { matchedCount: 0 };
  });
  const res = response();
  await handler('/entries', 'post')(
    {
      user: { googleId: 'owner' },
      body: { ...entry(), userId: 'victim', category: 'joint', title: 'Untrusted title' },
    },
    res
  );
  assert.equal(res.code, 200);
  assert.equal(writes, 1);
  assert.ok(profile.achievements.includes('already-earned'));
  assert.ok(profile.achievements.includes('soft-landing'));
  assert.ok(profile.achievements.includes('own-path'));
});

test('retrying the same moment does not write or count a second entry', async (t) => {
  mockProgress(t);
  t.mock.method(Entry, 'findOne', async (filter) => {
    assert.deepEqual(filter, { userId: 'owner', id: 'moment-12345' });
    return entry();
  });
  t.mock.method(Entry, 'updateOne', async () =>
    assert.fail('a completed request must not insert again')
  );
  const res = response();
  await handler('/entries', 'post')({ user: { googleId: 'owner' }, body: entry() }, res);
  assert.equal(res.code, 200);
});

test('another user cannot record a private custom quest or remove its reflection', async (t) => {
  t.mock.method(Entry, 'findOne', async () => null);
  t.mock.method(Quest, 'findOne', async (filter) => {
    assert.deepEqual(filter, { userId: 'owner', id: 'private-quest', archived: false });
    return null;
  });
  const res = response();
  await handler('/entries', 'post')(
    { user: { googleId: 'owner' }, body: { ...entry(), questId: 'private-quest' } },
    res
  );
  assert.equal(res.code, 404);
  t.mock.method(Entry, 'findOneAndUpdate', async (filter, update) => {
    assert.deepEqual(filter, { userId: 'owner', id: 'moment-12345' });
    assert.deepEqual(update, { $set: { note: '', feeling: '', symptoms: [], capacity: null } });
    return null;
  });
  await handler('/entries/:id/reflection', 'delete')(
    { user: { googleId: 'owner' }, params: { id: 'moment-12345' } },
    res
  );
  assert.equal(res.code, 404);
});

test('strengthening without an agreed plan can be adapted or stopped but not recorded as performed', async (t) => {
  mockProgress(t);
  t.mock.method(Entry, 'exists', async () => false);
  t.mock.method(Entry, 'updateOne', async () =>
    assert.fail('unapproved strengthening must not be recorded as performed')
  );
  const res = response();
  await handler('/entries', 'post')(
    {
      user: { googleId: 'owner' },
      body: { ...entry(), questId: 'physio-practice', outcome: 'as-planned' },
    },
    res
  );
  assert.equal(res.code, 400);
  assert.match(res.body.error, /physiotherapist/);
});
