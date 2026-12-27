const { isValidDate } = require('./date-validation');

const MAX_TITLE_LENGTH = 200;

function validateTimeLog(body) {
  if (
    !body ||
    typeof body.title !== 'string' ||
    !body.title.trim() ||
    body.title.trim().length > MAX_TITLE_LENGTH
  ) {
    return `Enter an activity of up to ${MAX_TITLE_LENGTH} characters.`;
  }
  if (!Number.isFinite(body.durationHours) || body.durationHours < 0.01) {
    return 'Duration must be a number of at least 0.01 hours.';
  }
  if (!isValidDate(body.date)) {
    return 'Enter a valid date in YYYY-MM-DD format.';
  }
  return null;
}

module.exports = { MAX_TITLE_LENGTH, validateTimeLog };
