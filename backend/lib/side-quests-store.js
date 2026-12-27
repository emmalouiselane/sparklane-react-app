const { Profile, Quest, Entry } = require('../models/side-quests');
const { earnedAchievements } = require('./side-quests-catalog');
const { JOURNAL_PAGE_SIZE } = require('./side-quests-config');

async function getOrCreateProfile(userId) {
  const existing = await Profile.findOne({ userId });
  if (existing) return existing;
  try {
    return await Profile.findOneAndUpdate(
      { userId },
      { $setOnInsert: { userId } },
      { upsert: true, returnDocument: 'after' }
    );
  } catch (error) {
    // Concurrent first visits can race the unique account index.
    if (error.code === 11000) return Profile.findOne({ userId });
    throw error;
  }
}

async function getProgressStats(userId) {
  const groups = await Entry.aggregate([
    { $match: { userId } },
    {
      $group: {
        _id: { questId: '$questId', category: '$category', kind: '$kind' },
        count: { $sum: 1 },
        adapted: { $sum: { $cond: [{ $in: ['$outcome', ['adapted', 'stopped']] }, 1, 0] } },
        reflections: {
          $sum: {
            $cond: [
              {
                $or: [
                  { $ne: ['$note', ''] },
                  { $ne: ['$feeling', ''] },
                  { $gt: [{ $size: '$symptoms' }, 0] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);
  const stats = {
    total: 0,
    adapted: 0,
    reflections: 0,
    categories: {},
    perQuest: Object.create(null),
  };
  for (const row of groups) {
    if (row._id.kind === 'quest') {
      stats.total += row.count;
      stats.categories[row._id.category] = (stats.categories[row._id.category] || 0) + row.count;
      stats.perQuest[row._id.questId] = (stats.perQuest[row._id.questId] || 0) + row.count;
    }
    stats.adapted += row.adapted;
    stats.reflections += row.reflections;
  }
  return stats;
}

async function getProgressWithAchievements(userId) {
  const [profile, stats, hasCustomQuest] = await Promise.all([
    getOrCreateProfile(userId),
    getProgressStats(userId),
    Quest.exists({ userId }),
  ]);
  const newAchievements = earnedAchievements(stats, Boolean(hasCustomQuest)).filter(
    (id) => !profile.achievements.includes(id)
  );
  if (!newAchievements.length) return { stats, profile };
  const updatedProfile = await Profile.findOneAndUpdate(
    { userId },
    { $addToSet: { achievements: { $each: newAchievements } } },
    { returnDocument: 'after' }
  );
  return { stats, profile: updatedProfile };
}

async function getJournalPage(filter) {
  const entries = await Entry.find(filter)
    .sort({ _id: -1 })
    .limit(JOURNAL_PAGE_SIZE + 1)
    .lean();
  return {
    entries: entries.slice(0, JOURNAL_PAGE_SIZE),
    hasMore: entries.length > JOURNAL_PAGE_SIZE,
  };
}

function matchesRequest(saved, request) {
  return (
    Boolean(saved) &&
    Object.entries(request).every(([key, value]) => {
      const storedValue = saved[key];
      if (Array.isArray(value)) return JSON.stringify(storedValue) === JSON.stringify(value);
      return storedValue === value;
    })
  );
}

async function insertOnce(Model, filter, values, request) {
  try {
    const result = await Model.updateOne(
      filter,
      { $setOnInsert: values },
      { upsert: true, runValidators: true }
    );
    if (!result.matchedCount) return true;
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
  // A concurrent retry must not silently accept different content under the same request ID.
  return matchesRequest(await Model.findOne(filter), request);
}

module.exports = {
  getOrCreateProfile,
  getProgressStats,
  getProgressWithAchievements,
  getJournalPage,
  matchesRequest,
  insertOnce,
};
