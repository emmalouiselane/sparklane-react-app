// Definitions have stable IDs: changing a title must never reset someone's collection.
const quests = [
  {
    id: 'comfort-corner',
    title: 'Make a softer landing',
    category: 'recovery',
    capacity: 'rest',
    icon: 'moon',
    hint: 'Wherever you are',
    description:
      'Settle somewhere supported. Adjust a cushion, dim a light, or ask for what would make resting easier.',
    steps: [
      'Notice one thing that could make you more comfortable.',
      'Make that adjustment, or ask someone to help.',
      'Rest for as long as you need. There is nothing else to finish.',
    ],
    adaptation: 'Simply deciding to rest counts. You do not need to change position.',
    collection: 'soft-landings',
  },
  {
    id: 'permission-to-pause',
    title: 'Take the scenic pause',
    category: 'recovery',
    capacity: 'rest',
    icon: 'cup',
    hint: 'A pause, your way',
    description: 'Leave something unfinished and take a break before your capacity runs out.',
    steps: [
      'Choose something you can pause, postpone, or delegate.',
      'Give yourself a comfortable break. No timer needed.',
    ],
    adaptation: 'A smaller version, a cancelled plan, or asking for help all count.',
    collection: 'soft-landings',
  },
  {
    id: 'window-world',
    title: 'A little world through the window',
    category: 'discovery',
    capacity: 'rest',
    icon: 'sun',
    hint: 'No need to go out',
    description:
      'From a comfortable spot, notice a cloud, a bird, a changing shadow, or a tiny detail you have not noticed before.',
    steps: [
      'Look towards a window, a houseplant, or a photograph.',
      'Notice one detail. You can keep it in mind or add an observation.',
    ],
    adaptation: 'Explore a familiar image or listen for a sound from where you are.',
    collection: 'little-wonders',
  },
  {
    id: 'water-stop',
    title: 'The little water expedition',
    category: 'practical',
    capacity: 'low',
    icon: 'droplet',
    hint: 'Around your home',
    description:
      'Bring a drink to a comfortable place. A useful destination, with a rest at the end.',
    steps: [
      'Choose a drink and an easy route.',
      'Use your usual supports and carry only what feels manageable.',
      'Settle in. The useful thing is done.',
    ],
    adaptation: 'Ask someone to bring a drink, or use one already within reach.',
    collection: 'everyday-expeditions',
  },
  {
    id: 'one-thing-home',
    title: 'Give one thing a home',
    category: 'practical',
    capacity: 'low',
    icon: 'house',
    hint: 'Just one useful thing',
    description:
      'Return one light item to its place, or move it a little closer. This is a quest, not a tidying session.',
    steps: [
      'Choose one light, easy-to-reach item.',
      'Put it away, move it closer, or ask for help.',
      'Stop there if you like. One is enough.',
    ],
    adaptation: 'Choose where it belongs without moving it yet.',
    collection: 'everyday-expeditions',
  },
  {
    id: 'colour-collector',
    title: 'Collect a colour',
    category: 'discovery',
    capacity: 'low',
    icon: 'flower',
    hint: 'Indoors or outdoors',
    description:
      'Pick a colour that catches your attention. Find it in a familiar room, on a gentle outing, or among your favourite things.',
    steps: [
      'Choose a colour you like.',
      'Find one example, at whatever distance feels comfortable.',
      'Notice its shade or texture. An observation is a discovery.',
    ],
    adaptation: 'Look at something already beside you. You can stay seated.',
    collection: 'little-wonders',
  },
  {
    id: 'interest-detour',
    title: 'Follow a small curiosity',
    category: 'discovery',
    capacity: 'steady',
    icon: 'compass',
    hint: 'Follow your interests',
    outdoor: true,
    description:
      'Visit a nearby place connected to something you love: a bookshop, a tree, a mural, or a favourite building.',
    steps: [
      'Choose a familiar, accessible destination and a comfortable way to get there.',
      'Plan somewhere to pause and a way to return early.',
      'Notice one thing connected to your interest. Turn back whenever you want.',
    ],
    adaptation: 'Explore a book, map, or virtual visit from home instead.',
    collection: 'little-wonders',
  },
  {
    id: 'useful-destination',
    title: 'An errand with a purpose',
    category: 'practical',
    capacity: 'steady',
    icon: 'bag',
    hint: 'A meaningful destination',
    outdoor: true,
    description:
      'Post a letter, collect one essential, or return a library book. Let the useful outcome set the destination.',
    steps: [
      'Pick one errand and an accessible route, using transport or mobility aids if helpful.',
      'Check your capacity, sensory needs, and a place to rest.',
      'Adapt, delegate, or return early if your needs change.',
    ],
    adaptation: 'Prepare the item at home, arrange collection, or ask someone to go for you.',
    collection: 'everyday-expeditions',
  },
  {
    id: 'supportive-setup',
    title: 'A little support goes a long way',
    category: 'recovery',
    capacity: 'rest',
    icon: 'shield',
    hint: 'Protect your joints',
    description:
      'Put a useful support within reach, or choose an easier way to do something you already do.',
    steps: [
      'Notice one task or position that could use more support.',
      'Use your usual aids, change your setup, or ask for help. Avoid forcing joints into their end range.',
    ],
    adaptation: 'Planning a change for later is a valid way to protect your joints.',
    collection: 'soft-landings',
  },
  {
    id: 'physio-practice',
    title: 'A little strength, with support',
    category: 'joint',
    capacity: 'low',
    icon: 'sprout',
    hint: 'Your agreed physio plan',
    description:
      'Choose one gentle strengthening activity from your own physiotherapist-agreed plan. Your prescribed range and amount are the guide.',
    steps: [
      'Use only an exercise your physiotherapist has agreed is suitable for you.',
      'Follow your own plan for setup, support, range, and repetitions. There is no extra target here.',
      'Pause or stop if pain, dizziness, fatigue, or instability increases. Record an adapted or stopped quest if helpful.',
    ],
    adaptation:
      'Prepare your support, review your plan, or choose a recovery quest instead. No repetitions are required to earn recognition.',
    collection: 'supported-roots',
    requiresPhysio: true,
  },
];

const collections = [
  {
    id: 'little-wonders',
    title: 'Little wonders',
    icon: 'flower',
    description: 'A growing cabinet of everyday discoveries.',
  },
  {
    id: 'everyday-expeditions',
    title: 'Everyday expeditions',
    icon: 'compass',
    description: 'Small journeys that make life a little easier.',
  },
  {
    id: 'soft-landings',
    title: 'Soft landings',
    icon: 'moon',
    description: 'The quiet art of looking after yourself.',
  },
  {
    id: 'supported-roots',
    title: 'Supported roots',
    icon: 'sprout',
    description: 'Gentle practice, guided by your own physio.',
  },
];

const achievements = [
  {
    id: 'first-page',
    title: 'The first page',
    description: 'Record your first quest, including a rest or stopped quest.',
    icon: 'book',
  },
  {
    id: 'curious-eye',
    title: 'A curious eye',
    description: 'Record a discovery quest.',
    icon: 'flower',
  },
  {
    id: 'soft-landing',
    title: 'A soft landing',
    description: 'Record a recovery quest.',
    icon: 'moon',
  },
  {
    id: 'own-path',
    title: 'Your own path',
    description: 'Adapt a quest or stop to protect your capacity.',
    icon: 'shield',
  },
  {
    id: 'useful-magic',
    title: 'Everyday magic',
    description: 'Record a practical mission.',
    icon: 'bag',
  },
  {
    id: 'roots',
    title: 'Putting down roots',
    description: 'Record practice from your agreed physiotherapy plan.',
    icon: 'sprout',
  },
  {
    id: 'quest-maker',
    title: 'A world of your own',
    description: 'Create a quest around your life or interests.',
    icon: 'pencil',
  },
  {
    id: 'field-journal',
    title: 'Something to remember',
    description: 'Save an optional observation or reflection.',
    icon: 'book',
  },
  {
    id: 'ten-moments',
    title: 'A pocketful of moments',
    description: 'Record 10 quests, over any length of time.',
    icon: 'star',
  },
  ...collections.map((c) => ({
    id: `collection-${c.id}`,
    title: c.title,
    description: `Explore every quest in ${c.title.toLowerCase()}. Adapted and stopped quests count, too.`,
    icon: c.icon,
  })),
];

function earnedAchievements(stats, hasCustomQuest) {
  const earned = [];
  if (stats.total) earned.push('first-page');
  if (stats.categories.discovery) earned.push('curious-eye');
  if (stats.categories.recovery) earned.push('soft-landing');
  if (stats.categories.practical) earned.push('useful-magic');
  if (stats.categories.joint) earned.push('roots');
  if (stats.adapted) earned.push('own-path');
  if (stats.reflections) earned.push('field-journal');
  if (stats.total >= 10) earned.push('ten-moments');
  if (hasCustomQuest) earned.push('quest-maker');

  for (const collection of collections) {
    if (quests.filter((q) => q.collection === collection.id).every((q) => stats.perQuest[q.id] > 0))
      earned.push(`collection-${collection.id}`);
  }
  return earned;
}

module.exports = { quests, collections, achievements, earnedAchievements };
