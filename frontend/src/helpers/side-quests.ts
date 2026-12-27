import { Capacity, SideQuest, Symptom } from '../interfaces/SideQuests';

export const CAPACITIES: { id: Capacity; label: string; description: string; icon: string }[] = [
  {
    id: 'rest',
    label: 'Rest and recover',
    description: 'Make room for rest and support.',
    icon: 'moon',
  },
  {
    id: 'low',
    label: 'Low capacity',
    description: 'Something small, with room to adapt.',
    icon: 'sprout',
  },
  {
    id: 'steady',
    label: 'Steady',
    description: 'A little more choice. The same gentle pace.',
    icon: 'sun',
  },
];
export const CATEGORIES = {
  practical: 'Practical missions',
  discovery: 'Discovery',
  recovery: 'Recovery',
  joint: 'Joint support',
};
export const SYMPTOMS: { id: Symptom; label: string }[] = [
  { id: 'pain', label: 'Pain or flare-up' },
  { id: 'fatigue', label: 'Fatigue' },
  { id: 'instability', label: 'Joint instability' },
  { id: 'sensory', label: 'Sensory overload' },
];
export const FEELINGS = {
  comfortable: 'Comfortable',
  mixed: 'Mixed',
  harder: 'Harder afterwards',
  unsure: 'Not sure yet',
};
export function recommendQuests(
  quests: SideQuest[],
  capacity: Capacity | null,
  symptoms: Symptom[],
  physioAgreed: boolean
): SideQuest[] {
  const levels = { rest: 0, low: 1, steady: 2 };
  return quests.filter((quest) => {
    if (
      quest.category === 'joint' &&
      (!physioAgreed ||
        symptoms.some((s) => ['pain', 'instability', 'fatigue'].includes(s)) ||
        capacity === 'rest')
    )
      return false;
    if (capacity && levels[quest.capacity] > levels[capacity]) return false;
    if (
      symptoms.some((s) => ['pain', 'instability', 'fatigue'].includes(s)) &&
      quest.capacity === 'steady'
    )
      return false;
    if (symptoms.includes('sensory') && quest.outdoor) return false;
    return true;
  });
}
export function newSideQuestId() {
  return (
    window.crypto?.randomUUID?.() ||
    `quest-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
  );
}
