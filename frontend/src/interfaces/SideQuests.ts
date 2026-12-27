export type Capacity = 'rest' | 'low' | 'steady';
export type QuestCategory = 'practical' | 'discovery' | 'recovery' | 'joint';
export type Symptom = 'pain' | 'fatigue' | 'instability' | 'sensory';
export type Outcome = 'as-planned' | 'adapted' | 'stopped';
export type Feeling = '' | 'comfortable' | 'mixed' | 'harder' | 'unsure';
export type SideQuestsSection = 'overview' | 'quests' | 'collections' | 'achievements' | 'journal';
export interface SideQuest {
  id: string;
  title: string;
  description: string;
  category: QuestCategory;
  capacity: Capacity;
  adaptation: string;
  icon?: string;
  hint?: string;
  steps?: string[];
  collection?: string;
  outdoor?: boolean;
  requiresPhysio?: boolean;
  custom?: boolean;
}
export interface SideQuestEntry {
  _id: string;
  id: string;
  kind: 'quest' | 'reflection';
  questId?: string;
  title?: string;
  category?: QuestCategory;
  outcome?: Outcome;
  capacity: Capacity | null;
  note: string;
  feeling: Feeling;
  symptoms: Symptom[];
  createdAt: string;
}
export interface SideQuestsProfile {
  interests: string;
  physioPlan: string;
  physioAgreed: boolean;
  achievements: string[];
}
export interface SideQuestsStats {
  total: number;
  adapted: number;
  reflections: number;
  categories: Partial<Record<QuestCategory, number>>;
  perQuest: Record<string, number>;
}
export interface SideQuestCollection {
  id: string;
  title: string;
  description: string;
  icon: string;
}
export interface SideQuestAchievement {
  id: string;
  title: string;
  description: string;
  icon: string;
}
export type SideQuestsDialog =
  | { type: 'quest'; quest: SideQuest }
  | { type: 'custom' | 'preferences' | 'reflection' };
export type SideQuestsUpdate = Partial<Pick<SideQuestsSnapshot, 'profile' | 'stats'>>;
export type SideQuestsMutation = (
  request: () => Promise<{ data: SideQuestsUpdate }>,
  success: string
) => Promise<boolean>;
export interface SideQuestsJournalPage {
  entries: SideQuestEntry[];
  hasMore: boolean;
}
export interface SideQuestsSnapshot {
  catalog: {
    quests: SideQuest[];
    collections: SideQuestCollection[];
    achievements: SideQuestAchievement[];
  };
  profile: SideQuestsProfile;
  stats: SideQuestsStats;
  customQuests: SideQuest[];
  entries: SideQuestEntry[];
  hasMore: boolean;
}
