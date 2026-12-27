import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import SideQuestsPage from '../pages/side-quests';
import { apiClient } from '../helpers/auth';
import { recommendQuests } from '../helpers/side-quests';
import { SideQuestsSnapshot, SideQuest } from '../interfaces/SideQuests';
import { PAGE_ACTIVATED_EVENT } from '../helpers/page-refresh';

jest.mock('../helpers/auth', () => ({
  apiClient: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
const api = apiClient as jest.Mocked<typeof apiClient>;
const quests: SideQuest[] = [
  {
    id: 'comfort-corner',
    title: 'A soft landing',
    description: 'Make room for rest.',
    category: 'recovery',
    capacity: 'rest',
    adaptation: 'Just rest.',
    collection: 'soft-landings',
  },
  {
    id: 'colour-collector',
    title: 'Collect a colour',
    description: 'Notice one colour.',
    category: 'discovery',
    capacity: 'low',
    adaptation: 'Look nearby.',
  },
  {
    id: 'useful-destination',
    title: 'A useful errand',
    description: 'One useful destination.',
    category: 'practical',
    capacity: 'steady',
    outdoor: true,
    adaptation: 'Ask for help.',
  },
  {
    id: 'physio-practice',
    title: 'My physio practice',
    description: 'Follow your agreed plan.',
    category: 'joint',
    capacity: 'low',
    adaptation: 'Choose recovery.',
  },
];
const blank = (): SideQuestsSnapshot => ({
  catalog: {
    quests,
    collections: [
      { id: 'soft-landings', title: 'Soft landings', icon: 'moon', description: 'Rest counts.' },
    ],
    achievements: [
      {
        id: 'soft-landing',
        title: 'A soft landing',
        description: 'Record recovery.',
        icon: 'moon',
      },
    ],
  },
  profile: { interests: '', physioPlan: '', physioAgreed: false, achievements: [] },
  stats: { total: 0, adapted: 0, reflections: 0, categories: {}, perQuest: {} },
  customQuests: [],
  entries: [],
  hasMore: false,
});
beforeEach(() => {
  jest.clearAllMocks();
  api.get.mockResolvedValue({ data: blank() });
  api.post.mockResolvedValue({ data: {} });
  api.put.mockResolvedValue({ data: {} });
});

test('capacity and symptom recommendations make space for rest and restrict joint practice', () => {
  expect(recommendQuests(quests, 'rest', [], true).map((q) => q.id)).toEqual(['comfort-corner']);
  expect(recommendQuests(quests, 'steady', ['instability'], true).map((q) => q.id)).toEqual([
    'comfort-corner',
    'colour-collector',
  ]);
  expect(recommendQuests(quests, null, ['sensory'], false).map((q) => q.id)).toEqual([
    'comfort-corner',
    'colour-collector',
  ]);
  expect(recommendQuests(quests, 'low', [], true).map((q) => q.id)).toContain('physio-practice');
  const outdoorQuest: SideQuest = {
    ...quests[1],
    id: 'custom-outdoor',
    custom: true,
    outdoor: true,
  };
  expect(recommendQuests([outdoorQuest], 'low', ['sensory'], false)).toEqual([]);
});

test('records a stopped recovery quest with no note and reveals its permanent achievement', async () => {
  const saved = blank();
  saved.profile.achievements = ['soft-landing'];
  saved.stats = {
    total: 1,
    adapted: 1,
    reflections: 0,
    categories: { recovery: 1 },
    perQuest: { 'comfort-corner': 1 },
  };
  render(<SideQuestsPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Open quest: A soft landing' }));
  const dialog = screen.getByRole('dialog');
  fireEvent.click(within(dialog).getByLabelText('I stopped or chose to rest'));
  api.get.mockResolvedValue({ data: saved });
  api.post.mockResolvedValue({ data: { stats: saved.stats, profile: saved.profile } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Save this moment' }));
  await waitFor(() =>
    expect(api.post).toHaveBeenCalledWith(
      '/api/side-quests/entries',
      expect.objectContaining({
        questId: 'comfort-corner',
        outcome: 'stopped',
        note: '',
        capacity: null,
      })
    )
  );
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Achievements' }));
  expect(screen.getByText('1 of 1 discovered. No deadlines. No achievements expire.')).toBeTruthy();
  expect(screen.getByLabelText('Unlocked')).toBeTruthy();
});

test('failed saves keep the reflection and reuse the same idempotency ID on retry', async () => {
  api.post.mockRejectedValueOnce(new Error('Offline'));
  render(<SideQuestsPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Open quest: A soft landing' }));
  fireEvent.change(screen.getByLabelText(/Anything you would like to remember/), {
    target: { value: 'A cushion helped.' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save this moment' }));
  await screen.findByRole('alert');
  expect(
    (screen.getByLabelText(/Anything you would like to remember/) as HTMLTextAreaElement).value
  ).toBe('A cushion helped.');
  fireEvent.click(screen.getByRole('button', { name: 'Save this moment' }));
  await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2));
  expect(api.post.mock.calls[0][1]).toEqual(api.post.mock.calls[1][1]);
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('a saved preference still reports a failed refresh after closing its dialog', async () => {
  render(<SideQuestsPage />);
  await screen.findByRole('button', { name: 'Create a quest' });
  fireEvent.click(screen.getByRole('button', { name: 'Make it yours' }));
  fireEvent.change(screen.getByLabelText(/Your interests/), { target: { value: 'Books' } });
  const saved = blank();
  saved.profile.interests = 'Books';
  api.put.mockResolvedValueOnce({ data: { profile: saved.profile } });
  api.get.mockRejectedValueOnce(new Error('Offline'));
  fireEvent.click(screen.getByRole('button', { name: 'Save preferences' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(screen.getByRole('alert').textContent).toContain('could not be refreshed');
  expect(screen.getByText('Your preferences are saved.')).toBeTruthy();
  expect(screen.getByText('Make a little space for Books.')).toBeTruthy();
});

test('creates a custom special-interest quest and keeps its smaller version', async () => {
  render(<SideQuestsPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Create a quest' }));
  fireEvent.change(screen.getByLabelText('Quest name'), {
    target: { value: 'Notice a garden bird' },
  });
  fireEvent.change(screen.getByLabelText(/A smaller or supported version/), {
    target: { value: 'Listen from bed.' },
  });
  fireEvent.click(screen.getByLabelText('This quest involves going outdoors.'));
  fireEvent.click(screen.getByRole('button', { name: 'Create my quest' }));
  await waitFor(() =>
    expect(api.post).toHaveBeenCalledWith(
      '/api/side-quests/quests',
      expect.objectContaining({
        title: 'Notice a garden bird',
        adaptation: 'Listen from bed.',
        category: 'discovery',
        outdoor: true,
      })
    )
  );
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

test('a return after a long break retains achievements and clears the temporary capacity check-in', async () => {
  const saved = blank();
  saved.profile.achievements = ['soft-landing'];
  api.get.mockResolvedValue({ data: saved });
  const now = jest.spyOn(Date, 'now').mockReturnValue(1000);
  render(<SideQuestsPage />);
  fireEvent.click(await screen.findByRole('button', { name: /Rest and recover/ }));
  expect(
    screen.getByRole('button', { name: /Rest and recover/ }).getAttribute('aria-pressed')
  ).toBe('true');
  now.mockReturnValue(1000 + 180 * 24 * 60 * 60 * 1000);
  await act(async () => {
    window.dispatchEvent(new CustomEvent(PAGE_ACTIVATED_EVENT, { detail: 'side-quests' }));
  });
  expect(
    screen.getByRole('button', { name: /Rest and recover/ }).getAttribute('aria-pressed')
  ).toBe('false');
  fireEvent.click(screen.getByRole('button', { name: 'Achievements' }));
  expect(screen.getByLabelText('Unlocked')).toBeTruthy();
  now.mockRestore();
});
