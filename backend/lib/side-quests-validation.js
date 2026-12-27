const {
  CATEGORIES,
  CAPACITIES,
  SYMPTOMS,
  FEELINGS,
  OUTCOMES,
  LIMITS,
} = require('./side-quests-config');

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value, max) => typeof value === 'string' && value.length <= max;
const isSideQuestId = (value) =>
  typeof value === 'string' &&
  /^[a-zA-Z0-9-]{8,80}$/.test(value) &&
  !Object.prototype.hasOwnProperty.call(Object.prototype, value);

function validateProfile(body) {
  if (
    !isObject(body) ||
    !isText(body.interests, LIMITS.interests) ||
    !isText(body.physioPlan, LIMITS.physioPlan) ||
    typeof body.physioAgreed !== 'boolean' ||
    (body.physioAgreed && !body.physioPlan.trim())
  ) {
    return 'Add your interests and, if enabled, your agreed physiotherapy plan.';
  }
  return null;
}

function validateQuest(body) {
  if (
    !isObject(body) ||
    !isSideQuestId(body.id) ||
    !isText(body.title, LIMITS.title) ||
    !body.title.trim() ||
    !isText(body.description, LIMITS.description) ||
    !isText(body.adaptation, LIMITS.adaptation) ||
    !CATEGORIES.includes(body.category) ||
    !CAPACITIES.includes(body.capacity) ||
    (body.outdoor !== undefined && typeof body.outdoor !== 'boolean')
  ) {
    return 'Choose a category and capacity, a title (up to 100 characters), and a valid quest description.';
  }
  return null;
}

function validateEntry(body) {
  if (
    !isObject(body) ||
    !isSideQuestId(body.id) ||
    !['quest', 'reflection'].includes(body.kind) ||
    !isText(body.note, LIMITS.note) ||
    !FEELINGS.includes(body.feeling) ||
    ![null, ...CAPACITIES].includes(body.capacity) ||
    !Array.isArray(body.symptoms) ||
    body.symptoms.length > SYMPTOMS.length ||
    body.symptoms.some((symptom) => !SYMPTOMS.includes(symptom))
  ) {
    return 'Check your optional reflection (up to 1,000 characters).';
  }
  if (body.kind === 'quest' && (!isSideQuestId(body.questId) || !OUTCOMES.includes(body.outcome))) {
    return 'Choose a quest and how you approached it.';
  }
  if (body.kind === 'reflection' && !body.note.trim() && !body.feeling && !body.symptoms.length) {
    return 'Add a note, feeling, or symptom to save your reflection.';
  }
  return null;
}

module.exports = { validateProfile, validateQuest, validateEntry, isSideQuestId };
