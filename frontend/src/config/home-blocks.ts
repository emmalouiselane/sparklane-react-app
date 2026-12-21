export const HOME_BLOCKS = ['tasks', 'wellness', 'meals', 'habits'] as const;
export type HomeBlockId = typeof HOME_BLOCKS[number];

export const HOME_BLOCK_LABELS: Record<HomeBlockId, string> = {
  tasks: 'Tasks', wellness: 'Wellness', meals: 'Meals', habits: 'Habits',
};

export function normalizeHomeBlockOrder(value: unknown): HomeBlockId[] {
  const stored = Array.isArray(value)
    ? value.filter((id): id is HomeBlockId => HOME_BLOCKS.includes(id))
    : [];
  return Array.from(new Set([...stored, ...HOME_BLOCKS]));
}
