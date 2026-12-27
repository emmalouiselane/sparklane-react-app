const CATEGORIES = ['practical', 'discovery', 'recovery', 'joint'];
const CAPACITIES = ['rest', 'low', 'steady'];
const SYMPTOMS = ['pain', 'fatigue', 'instability', 'sensory'];
const FEELINGS = ['', 'comfortable', 'mixed', 'harder', 'unsure'];
const OUTCOMES = ['as-planned', 'adapted', 'stopped'];
const JOURNAL_PAGE_SIZE = 30;
const LIMITS = {
  interests: 300,
  physioPlan: 1000,
  title: 100,
  description: 1000,
  adaptation: 500,
  note: 1000,
};

module.exports = {
  CATEGORIES,
  CAPACITIES,
  SYMPTOMS,
  FEELINGS,
  OUTCOMES,
  JOURNAL_PAGE_SIZE,
  LIMITS,
};
