const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const mongoose = require('mongoose');
const { Profile, Quest, Entry } = require('../models/side-quests');
const { getProgressWithAchievements } = require('./side-quests-store');
const router = require('../routes/side-quests');

test(
  'Side Quests retries and lifetime unlocks persist under concurrent MongoDB writes',
  {
    skip: !process.env.SAVE_LOGIC_TEST_MONGODB_URI,
  },
  async (t) => {
    const connection = await mongoose
      .createConnection(process.env.SAVE_LOGIC_TEST_MONGODB_URI, {
        dbName: `side_quests_test_${randomUUID().replaceAll('-', '')}`,
      })
      .asPromise();
    t.after(async () => {
      try {
        await connection.dropDatabase();
      } finally {
        await connection.close();
      }
    });
    const isolated = [Profile, Quest, Entry].map((model) =>
      connection.model(model.modelName, model.schema)
    );
    await Promise.all(isolated.map((model) => model.init()));
    const [Profiles, , Entries] = isolated;
    for (const [index, methods] of [
      [0, ['findOne', 'findOneAndUpdate']],
      [1, ['exists', 'findOne']],
      [2, ['findOne', 'updateOne', 'aggregate']],
    ]) {
      for (const method of methods)
        t.mock.method(
          [Profile, Quest, Entry][index],
          method,
          isolated[index][method].bind(isolated[index])
        );
    }
    const postEntry = router.stack.find(
      (layer) => layer.route?.path === '/entries' && layer.route.methods.post
    ).route.stack[0].handle;
    const base = {
      id: 'concurrent-moment',
      kind: 'quest',
      questId: 'comfort-corner',
      capacity: 'rest',
      outcome: 'stopped',
      note: 'A supported rest.',
      feeling: '',
      symptoms: [],
    };
    async function request(body) {
      const res = {
        code: 200,
        status(code) {
          this.code = code;
          return this;
        },
        json(body) {
          this.body = body;
          return this;
        },
      };
      await postEntry(
        { user: { googleId: 'owner' }, body: { ...body, userId: 'another-account' } },
        res
      );
      return res;
    }

    const retries = await Promise.all(Array.from({ length: 10 }, () => request(base)));
    assert.ok(retries.every((result) => result.code === 200));
    assert.equal(await Entries.countDocuments({ userId: 'owner' }), 1);
    assert.equal(await Profiles.countDocuments({ userId: 'owner' }), 1);

    const moments = Array.from({ length: 10 }, (_, index) => ({
      ...base,
      id: `another-moment-${index}`,
    }));
    const responses = await Promise.all(moments.map(request));
    assert.ok(responses.every((result) => result.code === 200));
    const progress = await getProgressWithAchievements('owner');
    assert.equal(progress.stats.total, 11);
    assert.ok(progress.profile.achievements.includes('ten-moments'));
    assert.ok(progress.profile.achievements.includes('own-path'));
    assert.equal(new Set(progress.profile.achievements).size, progress.profile.achievements.length);
    assert.equal(await Entries.countDocuments({ userId: 'another-account' }), 0);

    assert.equal(
      (await request({ ...base, note: 'Different content under the same ID.' })).code,
      409
    );
    assert.equal((await Entries.findOne({ userId: 'owner', id: base.id })).note, base.note);
  }
);
