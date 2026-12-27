const express = require('express');
const mongoose = require('mongoose');
const { Profile, Quest, Entry } = require('../models/side-quests');
const catalog = require('../lib/side-quests-catalog');
const {
  validateProfile,
  validateQuest,
  validateEntry,
  isSideQuestId,
} = require('../lib/side-quests-validation');
const {
  getOrCreateProfile,
  getProgressWithAchievements,
  getJournalPage,
  matchesRequest,
  insertOnce,
} = require('../lib/side-quests-store');
const { getAppUserId, requireAuth, requireTrustedOrigin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireTrustedOrigin);

const handleRequest = (callback) => async (req, res) => {
  try {
    await callback(req, res, getAppUserId(req.user));
  } catch (error) {
    // Avoid logging personal journal or physiotherapy content from database errors.
    console.error('Side Quests request failed:', {
      method: req.method,
      path: req.route?.path,
      name: error?.name,
      code: error?.code,
    });
    res.status(500).json({
      error: 'Side Quests could not save or load. Please try again; your saved progress is kept.',
    });
  }
};

router.get(
  '/',
  handleRequest(async (req, res, userId) => {
    const [progress, customQuests, journal] = await Promise.all([
      getProgressWithAchievements(userId),
      Quest.find({ userId, archived: false }).sort({ createdAt: -1, _id: -1 }).lean(),
      getJournalPage({ userId }),
    ]);
    res.json({
      catalog: {
        quests: catalog.quests,
        collections: catalog.collections,
        achievements: catalog.achievements,
      },
      ...progress,
      customQuests,
      ...journal,
    });
  })
);

router.put(
  '/profile',
  handleRequest(async (req, res, userId) => {
    const error = validateProfile(req.body);
    if (error) return res.status(400).json({ error });
    const { interests, physioPlan, physioAgreed } = req.body;
    await getOrCreateProfile(userId);
    const profile = await Profile.findOneAndUpdate(
      { userId },
      { $set: { interests: interests.trim(), physioPlan: physioPlan.trim(), physioAgreed } },
      { returnDocument: 'after', runValidators: true }
    );
    res.json({ profile });
  })
);

router.post(
  '/quests',
  handleRequest(async (req, res, userId) => {
    const error = validateQuest(req.body);
    if (error) return res.status(400).json({ error });
    const { id, title, description, adaptation, category, capacity, outdoor = false } = req.body;
    if (catalog.quests.some((quest) => quest.id === id))
      return res.status(400).json({ error: 'Choose a new quest ID.' });
    const request = {
      title: title.trim(),
      description: description.trim(),
      adaptation: adaptation.trim(),
      category,
      capacity,
      outdoor,
    };
    const filter = { userId, id };
    const existing = await Quest.findOne(filter);
    if (existing) {
      if (!matchesRequest(existing, request))
        return res.status(409).json({
          error:
            'This quest was already saved with different details. Your current draft has not replaced it.',
        });
      return res.json(await getProgressWithAchievements(userId));
    }
    const profile = await getOrCreateProfile(userId);
    if (category === 'joint' && !profile.physioAgreed)
      return res
        .status(400)
        .json({ error: 'Add your physiotherapist-agreed plan in Side Quests preferences first.' });
    const saved = await insertOnce(Quest, filter, { ...filter, ...request }, request);
    if (!saved)
      return res.status(409).json({
        error:
          'This quest was already saved with different details. Your current draft has not replaced it.',
      });
    res.json(await getProgressWithAchievements(userId));
  })
);

router.delete(
  '/quests/:id',
  handleRequest(async (req, res, userId) => {
    if (!isSideQuestId(req.params.id)) return res.status(400).json({ error: 'Invalid quest ID.' });
    const quest = await Quest.findOneAndUpdate(
      { userId, id: req.params.id },
      { $set: { archived: true } }
    );
    if (!quest) return res.status(404).json({ error: 'Quest not found.' });
    res.json({ archived: true });
  })
);

router.post(
  '/entries',
  handleRequest(async (req, res, userId) => {
    const error = validateEntry(req.body);
    if (error) return res.status(400).json({ error });
    const { id, kind, questId, outcome, capacity, note, feeling, symptoms } = req.body;
    const filter = { userId, id };
    const request = {
      kind,
      capacity,
      note: note.trim(),
      feeling,
      symptoms: [...new Set(symptoms)].sort(),
      ...(kind === 'quest' ? { questId, outcome } : {}),
    };
    // Retrying a saved entry still works after a quest is archived, without counting it twice.
    const existing = await Entry.findOne(filter);
    if (existing) {
      if (!matchesRequest(existing, request))
        return res.status(409).json({
          error:
            'This moment was already saved with different details. Add a new reflection to record any changes.',
        });
      return res.json(await getProgressWithAchievements(userId));
    }
    let quest;
    if (kind === 'quest') {
      quest =
        catalog.quests.find((item) => item.id === questId) ||
        (await Quest.findOne({ userId, id: questId, archived: false }));
      if (!quest) return res.status(404).json({ error: 'Quest not found.' });
      if (
        quest.category === 'joint' &&
        outcome === 'as-planned' &&
        !(await getOrCreateProfile(userId)).physioAgreed
      )
        return res.status(400).json({
          error: 'Confirm your physiotherapist-agreed plan, or record an adapted or stopped quest.',
        });
    }
    const values = {
      ...filter,
      ...request,
      ...(quest ? { title: quest.title, category: quest.category } : {}),
    };
    const saved = await insertOnce(Entry, filter, values, request);
    if (!saved)
      return res.status(409).json({
        error:
          'This moment was already saved with different details. Add a new reflection to record any changes.',
      });
    res.json(await getProgressWithAchievements(userId));
  })
);

router.get(
  '/entries',
  handleRequest(async (req, res, userId) => {
    const { before } = req.query;
    if (before !== undefined && (typeof before !== 'string' || !/^[a-f0-9]{24}$/i.test(before)))
      return res.status(400).json({ error: 'Invalid journal cursor.' });
    const filter = {
      userId,
      ...(before ? { _id: { $lt: new mongoose.Types.ObjectId(before) } } : {}),
    };
    res.json(await getJournalPage(filter));
  })
);

router.delete(
  '/entries/:id/reflection',
  handleRequest(async (req, res, userId) => {
    if (!isSideQuestId(req.params.id)) return res.status(400).json({ error: 'Invalid entry ID.' });
    const entry = await Entry.findOneAndUpdate(
      { userId, id: req.params.id },
      { $set: { note: '', feeling: '', symptoms: [], capacity: null } }
    );
    if (!entry) return res.status(404).json({ error: 'Entry not found.' });
    res.json({ removed: true });
  })
);

router.get(
  '/export',
  handleRequest(async (req, res, userId) => {
    const [profile, customQuests, entries] = await Promise.all([
      Profile.findOne({ userId }).lean(),
      Quest.find({ userId }).lean(),
      Entry.find({ userId }).sort({ _id: 1 }).lean(),
    ]);
    res.json({ version: 1, exportedAt: new Date().toISOString(), profile, customQuests, entries });
  })
);

module.exports = router;
