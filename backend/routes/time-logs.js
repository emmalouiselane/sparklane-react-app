const express = require('express');
const TimeLog = require('../models/time-log');
const { isObjectIdOrHexString } = require('mongoose');
const { validateTimeLog } = require('../lib/time-log-validation');
const { getAppUserId, requireAuth, requireTrustedOrigin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.use(requireTrustedOrigin);

router.get('/', async (req, res) => {
  try {
    const userId = getAppUserId(req.user);
    const timeLogs = await TimeLog.find({ userId }).sort({ date: -1, createdAt: -1 });
    res.json({ timeLogs });
  } catch (error) {
    console.error('Error fetching time logs:', error);
    res.status(500).json({ error: 'Failed to fetch time logs' });
  }
});

router.post('/', async (req, res) => {
  try {
    const validationError = validateTimeLog(req.body);
    if (validationError) return res.status(400).json({ error: validationError });
    const { title, durationHours, date } = req.body;

    const timeLog = new TimeLog({
      userId: getAppUserId(req.user),
      title: title.trim(),
      durationHours,
      date,
    });

    const savedTimeLog = await timeLog.save();

    res.status(201).json({
      message: 'Time log created successfully',
      timeLog: savedTimeLog,
    });
  } catch (error) {
    console.error('Error creating time log:', error);
    res.status(500).json({ error: 'Failed to create time log' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({ error: 'Invalid time log ID' });
    }
    const userId = getAppUserId(req.user);
    const timeLog = await TimeLog.findOneAndDelete({ _id: req.params.id, userId });

    if (!timeLog) {
      return res.status(404).json({ error: 'Time log not found' });
    }

    res.json({ message: 'Time log deleted successfully' });
  } catch (error) {
    console.error('Error deleting time log:', error);
    res.status(500).json({ error: 'Failed to delete time log' });
  }
});

module.exports = router;
