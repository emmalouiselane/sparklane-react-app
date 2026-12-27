import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import TimeLogsPage from '../pages/time-logs';
import { apiClient } from '../helpers/auth';
import { PAGE_ACTIVATED_EVENT } from '../helpers/page-refresh';
import { toInputDate } from '../helpers/helper';

jest.mock('../helpers/auth', () => ({ apiClient: { get: jest.fn(), post: jest.fn() } }));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
const api = apiClient as jest.Mocked<typeof apiClient>;

afterEach(() => jest.resetAllMocks());

test('a late read cannot remove a saved time log or clear a newer activity draft', async () => {
  api.get.mockResolvedValue({ data: { timeLogs: [] } });
  render(<TimeLogsPage />);
  await screen.findByText('No time logs for this date yet.');
  let finishRead!: (value: any) => void;
  api.get.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishRead = resolve;
      })
  );
  act(() => {
    window.dispatchEvent(new CustomEvent(PAGE_ACTIVATED_EVENT, { detail: 'time-logs' }));
  });
  const title = screen.getByRole('textbox', { name: 'Activity' }) as HTMLInputElement;
  fireEvent.change(title, { target: { value: 'Read a chapter' } });
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Hours' }), { target: { value: '0.5' } });
  let finishSave!: (value: any) => void;
  api.post.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishSave = resolve;
      })
  );
  fireEvent.click(screen.getByRole('button', { name: 'Add Log' }));
  fireEvent.change(title, { target: { value: 'Water the plants' } });
  const log = {
    _id: 'reading',
    title: 'Read a chapter',
    durationHours: 0.5,
    date: toInputDate(new Date()),
  };
  api.get.mockResolvedValue({ data: { timeLogs: [log] } });
  await act(async () => finishSave({ data: { timeLog: log } }));
  await act(async () => finishRead({ data: { timeLogs: [] } }));
  expect(screen.getByText('Read a chapter')).toBeTruthy();
  expect(title.value).toBe('Water the plants');
  await waitFor(() => expect(screen.queryByText('Loading time logs...')).toBeNull());
});

test('clearing the date selector keeps the day view on a valid date', async () => {
  api.get.mockResolvedValue({ data: { timeLogs: [] } });
  render(<TimeLogsPage />);
  await screen.findByText('No time logs for this date yet.');
  const date = screen.getByLabelText('Date') as HTMLInputElement;
  const previous = date.value;
  fireEvent.change(date, { target: { value: '' } });
  expect(date.value).toBe(previous);
  expect(screen.getByRole('heading', { name: 'Time logs' })).toBeTruthy();
});
