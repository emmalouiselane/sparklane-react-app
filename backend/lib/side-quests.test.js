const test = require('node:test');
const assert = require('node:assert/strict');
const { quests, collections, earnedAchievements } = require('./side-quests-catalog');
const { validateEntry, validateProfile, validateQuest } = require('./side-quests-validation');
const { Profile, Quest, Entry } = require('../models/side-quests');
const router = require('../routes/side-quests');
const { sanitizeUser } = require('../middleware/auth');
const AuthAccount = require('../models/auth-account');
const {
  getOrCreateProfile,
  getProgressWithAchievements,
  insertOnce,
} = require('./side-quests-store');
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
    { id: 'constructor' },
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

test('reading unchanged progress does not rewrite the profile', async (t) => {
  const profile = mockProgress(t);
  t.mock.method(Profile, 'findOneAndUpdate', async () =>
    assert.fail('unchanged progress should be read-only')
  );
  const result = await getProgressWithAchievements('owner');
  assert.equal(result.profile, profile);
  assert.equal(result.stats.total, 0);
});

test('concurrent first visits recover the same profile after a duplicate insert', async (t) => {
  let reads = 0;
  const profile = { userId: 'owner', achievements: [] };
  t.mock.method(Profile, 'findOne', async (filter) => {
    assert.deepEqual(filter, { userId: 'owner' });
    return ++reads === 1 ? null : profile;
  });
  t.mock.method(Profile, 'findOneAndUpdate', async () => {
    throw { code: 11000 };
  });
  assert.equal(await getOrCreateProfile('owner'), profile);
});

test('changed content under a previously saved entry ID returns a conflict', async (t) => {
  t.mock.method(Entry, 'findOne', async () => entry());
  t.mock.method(Entry, 'updateOne', async () =>
    assert.fail('saved entries must not be overwritten')
  );
  const res = response();
  await handler('/entries', 'post')(
    {
      user: { googleId: 'owner' },
      body: { ...entry(), note: 'Edited after the response was lost.' },
    },
    res
  );
  assert.equal(res.code, 409);
  assert.match(res.body.error, /already saved with different details/);
});

test('concurrent retries compare their payload after a matched update or duplicate insert', async () => {
  const filter = { userId: 'owner', id: 'moment-12345' };
  let duplicate = false;
  const model = {
    async updateOne(query, update, options) {
      assert.deepEqual(query, filter);
      assert.equal(options.upsert, true);
      if (duplicate) throw { code: 11000 };
      return { matchedCount: 1 };
    },
    async findOne(query) {
      assert.deepEqual(query, filter);
      return { note: 'Saved', symptoms: ['fatigue'] };
    },
  };
  for (const retry of [false, true]) {
    duplicate = retry;
    assert.equal(
      await insertOnce(model, filter, { note: 'Saved' }, { note: 'Saved', symptoms: ['fatigue'] }),
      true
    );
    assert.equal(
      await insertOnce(
        model,
        filter,
        { note: 'Different' },
        { note: 'Different', symptoms: ['fatigue'] }
      ),
      false
    );
  }
});

test('journal lookahead returns accurate page boundaries and always scopes the owner', async (t) => {
  let rows = [];
  t.mock.method(Entry, 'find', (filter) => {
    assert.deepEqual(filter, { userId: 'owner' });
    return {
      sort() {
        return this;
      },
      limit(value) {
        assert.equal(value, 31);
        return this;
      },
      async lean() {
        return rows;
      },
    };
  });
  for (const count of [0, 30, 31]) {
    rows = Array.from({ length: count }, (_, id) => ({ id }));
    const res = response();
    await handler('/entries', 'get')({ user: { googleId: 'owner' }, query: {} }, res);
    assert.equal(res.code, 200);
    assert.equal(res.body.entries.length, Math.min(count, 30));
    assert.equal(res.body.hasMore, count > 30);
  }
});

test('invalid journal cursors are rejected before querying the database', async (t) => {
  t.mock.method(Entry, 'find', () => assert.fail('invalid cursors must not reach the database'));
  for (const before of ['', 'not-an-id', { $ne: '' }]) {
    const res = response();
    await handler('/entries', 'get')({ user: { googleId: 'owner' }, query: { before } }, res);
    assert.equal(res.code, 400);
  }
});

test('custom quests persist the outdoor flag for sensory-led recommendations', async (t) => {
  mockProgress(t);
  t.mock.method(Quest, 'findOne', async () => null);
  t.mock.method(Quest, 'updateOne', async (filter, update) => {
    assert.deepEqual(filter, { userId: 'owner', id: 'my-garden-quest' });
    assert.equal(update.$setOnInsert.outdoor, true);
    return { matchedCount: 0 };
  });
  const res = response();
  await handler('/quests', 'post')(
    {
      user: { googleId: 'owner' },
      body: {
        id: 'my-garden-quest',
        title: 'Notice a garden bird',
        description: '',
        adaptation: '',
        category: 'discovery',
        capacity: 'low',
        outdoor: true,
      },
    },
    res
  );
  assert.equal(res.code, 200);
});
