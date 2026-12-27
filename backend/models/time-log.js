const mongoose = require('mongoose');
const { isValidDate } = require('../lib/date-validation');
const { MAX_TITLE_LENGTH } = require('../lib/time-log-validation');

const timeLogSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      ref: 'User',
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: MAX_TITLE_LENGTH,
    },
    durationHours: {
      type: Number,
      required: true,
      min: 0.01,
      validate: Number.isFinite,
    },
    date: {
      type: String,
      required: true,
      trim: true,
      validate: isValidDate,
    },
  },
  {
    timestamps: true,
  }
);

timeLogSchema.index({ userId: 1, date: -1, createdAt: -1 });

module.exports = mongoose.model('TimeLog', timeLogSchema);
