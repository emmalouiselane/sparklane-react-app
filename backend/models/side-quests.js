const mongoose = require('mongoose');
const { Schema } = mongoose;
const {
  CATEGORIES,
  CAPACITIES,
  SYMPTOMS,
  FEELINGS,
  OUTCOMES,
  LIMITS,
} = require('../lib/side-quests-config');

const profileSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true },
    interests: { type: String, maxlength: LIMITS.interests, default: '' },
    physioPlan: { type: String, maxlength: LIMITS.physioPlan, default: '' },
    physioAgreed: { type: Boolean, default: false },
    achievements: { type: [String], default: [] },
  },
  { timestamps: true }
);

const questSchema = new Schema(
  {
    userId: { type: String, required: true },
    id: { type: String, required: true },
    title: { type: String, required: true, maxlength: LIMITS.title },
    description: { type: String, maxlength: LIMITS.description, default: '' },
    adaptation: { type: String, maxlength: LIMITS.adaptation, default: '' },
    category: { type: String, enum: CATEGORIES, required: true },
    capacity: { type: String, enum: CAPACITIES, required: true },
    outdoor: { type: Boolean, default: false },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true }
);
questSchema.index({ userId: 1, id: 1 }, { unique: true });
questSchema.index({ userId: 1, archived: 1, createdAt: -1, _id: -1 });

const entrySchema = new Schema(
  {
    userId: { type: String, required: true },
    id: { type: String, required: true },
    kind: { type: String, enum: ['quest', 'reflection'], required: true },
    questId: String,
    title: { type: String, maxlength: LIMITS.title },
    category: { type: String, enum: CATEGORIES },
    capacity: { type: String, enum: [...CAPACITIES, null], default: null },
    outcome: { type: String, enum: [...OUTCOMES, null], default: null },
    note: { type: String, maxlength: LIMITS.note, default: '' },
    feeling: { type: String, enum: FEELINGS, default: '' },
    symptoms: { type: [{ type: String, enum: SYMPTOMS }], default: [] },
  },
  { timestamps: true }
);
entrySchema.index({ userId: 1, id: 1 }, { unique: true });
entrySchema.index({ userId: 1, _id: -1 });

module.exports = {
  Profile: mongoose.model('SideQuestsProfile', profileSchema),
  Quest: mongoose.model('SideQuest', questSchema),
  Entry: mongoose.model('SideQuestEntry', entrySchema),
};
