import { act, renderHook, waitFor } from '@testing-library/react';
import { useSideQuests } from '../hooks/use-side-quests';
import { apiClient } from '../helpers/auth';
import { PAGE_ACTIVATED_EVENT } from '../helpers/page-refresh';
import { SideQuestEntry, SideQuestsSnapshot } from '../interfaces/SideQuests';

jest.mock('../helpers/auth', () => ({ apiClient: { get: jest.fn(), delete: jest.fn() } }));
const api = apiClient as jest.Mocked<typeof apiClient>;
const entry = (number: number): SideQuestEntry => ({
  _id: number.toString(16).padStart(24, '0'),
  id: `entry-${number}`,
  kind: 'reflection',
  capacity: null,
  note: `Note ${number}`,
  feeling: '',
  symptoms: [],
  createdAt: '2026-12-27T12:00:00Z',
});
const snapshot = (entries: SideQuestEntry[] = [], hasMore = false): SideQuestsSnapshot => ({
  catalog: { quests: [], achievements: [], collections: [] },
  profile: { interests: '', physioPlan: '', physioAgreed: false, achievements: [] },
  stats: { total: 0, adapted: 0, reflections: 0, categories: {}, perQuest: {} },
  customQuests: [],
  entries,
  hasMore,
});

beforeEach(() => {
  jest.clearAllMocks();
  api.get.mockResolvedValue({ data: snapshot() });
});

test('background refresh retains opened journal pages without duplicating entries', async () => {
  api.get.mockResolvedValueOnce({ data: snapshot([entry(3), entry(2)], true) });
  const { result } = renderHook(() => useSideQuests());
  await waitFor(() => expect(result.current.loading).toBe(false));
  api.get.mockResolvedValueOnce({ data: { entries: [entry(1)], hasMore: false } });
  await act(async () => {
    await result.current.loadMore();
  });
  expect(result.current.data?.entries).toHaveLength(3);
  api.get.mockResolvedValueOnce({ data: snapshot([entry(4), entry(3)], true) });
  await act(async () => {
    window.dispatchEvent(new CustomEvent(PAGE_ACTIVATED_EVENT, { detail: 'side-quests' }));
  });
  expect(result.current.data?.entries.map((item) => item.id)).toEqual([
    'entry-4',
    'entry-3',
    'entry-2',
    'entry-1',
  ]);
  expect(result.current.data?.hasMore).toBe(false);
});

test('refresh starts a new page if the cached history no longer overlaps', async () => {
  api.get.mockResolvedValueOnce({ data: snapshot([entry(3), entry(2)], true) });
  const { result } = renderHook(() => useSideQuests());
  await waitFor(() => expect(result.current.loading).toBe(false));
  api.get.mockResolvedValueOnce({ data: { entries: [entry(1)], hasMore: false } });
  await act(async () => {
    await result.current.loadMore();
  });
  api.get.mockResolvedValueOnce({ data: snapshot([entry(10), entry(9)], true) });
  await act(async () => {
    await result.current.load();
  });
  expect(result.current.data?.entries.map((item) => item.id)).toEqual(['entry-10', 'entry-9']);
  expect(result.current.data?.hasMore).toBe(true);
});

test('removing a reflection from an older page stays removed after refresh', async () => {
  api.get.mockResolvedValueOnce({ data: snapshot([entry(3), entry(2)], true) });
  const { result } = renderHook(() => useSideQuests());
  await waitFor(() => expect(result.current.loading).toBe(false));
  api.get.mockResolvedValueOnce({ data: { entries: [entry(1)], hasMore: false } });
  await act(async () => {
    await result.current.loadMore();
  });
  api.delete.mockResolvedValueOnce({ data: {} });
  api.get.mockResolvedValueOnce({ data: snapshot([entry(3), entry(2)], true) });
  await act(async () => {
    await result.current.removeReflection('entry-1');
  });
  expect(result.current.data?.entries.find((item) => item.id === 'entry-1')?.note).toBe('');
});

test('an older response cannot replace a newer snapshot', async () => {
  let finishInitial!: (value: { data: SideQuestsSnapshot }) => void;
  api.get.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishInitial = resolve;
      })
  );
  const { result } = renderHook(() => useSideQuests());
  const latest = snapshot();
  latest.profile.interests = 'Books';
  api.get.mockResolvedValueOnce({ data: latest });
  await act(async () => {
    await result.current.load();
  });
  await act(async () => {
    finishInitial({ data: snapshot() });
  });
  expect(result.current.data?.profile.interests).toBe('Books');
});

test('success messages expire and repeated saves get a fresh display duration', async () => {
  const { result, unmount } = renderHook(() => useSideQuests());
  await waitFor(() => expect(result.current.loading).toBe(false));
  jest.useFakeTimers();
  try {
    await act(async () => {
      await result.current.mutate(async () => ({ data: {} }), 'Saved.');
    });
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    await act(async () => {
      await result.current.mutate(async () => ({ data: {} }), 'Saved.');
    });
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(result.current.status).toBe('Saved.');
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    expect(result.current.status).toBe('');
    unmount();
    expect(jest.getTimerCount()).toBe(0);
  } finally {
    jest.useRealTimers();
  }
});
