import { act, renderHook, waitFor } from '@testing-library/react';
import { useWellness } from '../hooks/use-wellness';
import { apiClient } from '../helpers/auth';
import { PAGE_ACTIVATED_EVENT } from '../helpers/page-refresh';
import { toInputDate } from '../helpers/helper';

jest.mock('../helpers/auth', () => ({
  apiClient: { get: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
const api = apiClient as jest.Mocked<typeof apiClient>;
const entry = {
  _id: 'check-in',
  mood: 'Okay',
  note: 'Saved note',
  dateKey: toInputDate(new Date()),
  savedAt: new Date().toISOString(),
};
const refresh = () =>
  window.dispatchEvent(new CustomEvent(PAGE_ACTIVATED_EVENT, { detail: 'wellness' }));

beforeEach(() => {
  jest.resetAllMocks();
  api.get.mockImplementation(async (url) => ({
    data: url.endsWith('/today') ? { entry } : { entries: [entry] },
  }));
});

test('background refresh updates history without overwriting an unsaved reflection', async () => {
  const { result } = renderHook(() => useWellness('owner'));
  await waitFor(() => expect(result.current.historyLoading).toBe(false));
  act(() => result.current.updateCheckIn({ note: 'Still writing' }));
  const remote = { ...entry, mood: 'Good', note: 'Changed elsewhere' };
  api.get.mockImplementation(async (url) => ({
    data: url.endsWith('/today') ? { entry: remote } : { entries: [remote] },
  }));
  await act(async () => {
    refresh();
  });
  expect(result.current.checkIn.note).toBe('Still writing');
  expect(result.current.entries[0].note).toBe('Changed elsewhere');
});

test('edits made while a save is running remain as an unsaved draft', async () => {
  let finish!: (value: any) => void;
  api.post.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      })
  );
  const { result } = renderHook(() => useWellness('owner'));
  await waitFor(() => expect(result.current.historyLoading).toBe(false));
  act(() => result.current.updateCheckIn({ note: 'First draft' }));
  let save!: Promise<void>;
  act(() => {
    save = result.current.saveCheckIn();
  });
  act(() => result.current.updateCheckIn({ note: 'A newer reflection' }));
  await act(async () => {
    refresh();
    finish({ data: { entry: { ...entry, note: 'First draft' } } });
    await save;
  });
  expect(result.current.checkIn.note).toBe('A newer reflection');
  expect(result.current.entries[0].note).toBe('First draft');
  expect(result.current.saveMessage).toMatch(/latest changes are not saved/);
  expect(api.get).toHaveBeenCalledTimes(2);
});

test('a late read cannot restore an older note after a successful save', async () => {
  const { result } = renderHook(() => useWellness('owner'));
  await waitFor(() => expect(result.current.historyLoading).toBe(false));
  const pending: ((value: any) => void)[] = [];
  api.get.mockImplementation(
    () =>
      new Promise((resolve) => {
        pending.push(resolve);
      })
  );
  act(() => {
    refresh();
  });
  act(() => result.current.updateCheckIn({ note: 'Saved later' }));
  api.post.mockResolvedValue({ data: { entry: { ...entry, note: 'Saved later' } } });
  await act(async () => result.current.saveCheckIn());
  await act(async () => {
    pending[0]({ data: { entries: [entry] } });
    pending[1]({ data: { entry } });
  });
  expect(result.current.checkIn.note).toBe('Saved later');
  expect(result.current.entries[0].note).toBe('Saved later');
});

test('a successful retry clears an earlier history error', async () => {
  api.get.mockRejectedValueOnce(new Error('Offline'));
  const { result } = renderHook(() => useWellness('owner'));
  await waitFor(() => expect(result.current.historyError).not.toBe(''));
  await act(async () => {
    refresh();
  });
  expect(result.current.historyError).toBe('');
  expect(result.current.entries).toHaveLength(1);
});

test('removing today’s saved check-in preserves a different unsaved draft', async () => {
  api.delete.mockResolvedValue({ data: {} });
  const { result } = renderHook(() => useWellness('owner'));
  await waitFor(() => expect(result.current.historyLoading).toBe(false));
  act(() => result.current.updateCheckIn({ note: 'Keep this draft' }));
  await act(async () => result.current.deleteCheckIn(entry as any));
  expect(result.current.entries).toHaveLength(0);
  expect(result.current.checkIn.note).toBe('Keep this draft');
});
