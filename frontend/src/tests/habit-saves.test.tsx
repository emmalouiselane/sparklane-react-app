import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import RecurringRoutines from '../components/recurring-routines';
import { apiClient } from '../helpers/auth';
import toast from 'react-hot-toast';

jest.mock('../helpers/auth', () => ({ apiClient: { get: jest.fn(), patch: jest.fn() } }));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
const api = apiClient as jest.Mocked<typeof apiClient>;
const habit = { _id: 'walk', name: 'Walk', days: Array(7).fill(false), checkInDates: [] };

beforeEach(() => {
  jest.useFakeTimers('modern');
  jest.setSystemTime(new Date(2026, 11, 21, 12));
  api.get.mockResolvedValue({ data: { habits: [habit] } });
});
afterEach(() => {
  jest.useRealTimers();
  jest.resetAllMocks();
});

test('habit check-ins remain checked when responses for different days arrive in reverse order', async () => {
  let finishMonday!: (value: any) => void;
  let finishTuesday!: (value: any) => void;
  api.patch.mockImplementationOnce(() => new Promise(resolve => { finishMonday = resolve; }));
  api.patch.mockImplementationOnce(() => new Promise(resolve => { finishTuesday = resolve; }));
  render(<RecurringRoutines />);
  const monday = await screen.findByRole('button', { name: 'Walk, Monday: not done' });
  const tuesday = screen.getByRole('button', { name: 'Walk, Tuesday: not done' });
  fireEvent.click(monday);
  fireEvent.click(tuesday);
  expect(api.patch).toHaveBeenNthCalledWith(1, '/api/habits/walk/days/0', { dateKey: '2026-12-21', completed: true });
  expect(api.patch).toHaveBeenNthCalledWith(2, '/api/habits/walk/days/1', { dateKey: '2026-12-22', completed: true });
  await act(async () => {
    finishTuesday({ data: { habit: { ...habit, checkInDates: ['2026-12-21', '2026-12-22'] } } });
  });
  expect(screen.getByRole('button', { name: 'Walk, Tuesday: done' }).getAttribute('aria-pressed')).toBe('true');
  expect((monday as HTMLButtonElement).disabled).toBe(true);
  await act(async () => {
    finishMonday({ data: { habit: { ...habit, checkInDates: ['2026-12-21'] } } });
  });
  expect(screen.getByRole('button', { name: 'Walk, Monday: done' }).getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('button', { name: 'Walk, Tuesday: done' }).getAttribute('aria-pressed')).toBe('true');
});

test('a failed check-in leaves the existing dates intact and permits retrying', async () => {
  api.get.mockResolvedValue({ data: { habits: [{ ...habit, checkInDates: ['2026-12-21'] }] } });
  api.patch.mockRejectedValueOnce(new Error('Save failed'));
  api.patch.mockResolvedValueOnce({ data: { habit: { ...habit, checkInDates: ['2026-12-21', '2026-12-22'] } } });
  render(<RecurringRoutines />);
  const tuesday = await screen.findByRole('button', { name: 'Walk, Tuesday: not done' });
  await act(async () => { fireEvent.click(tuesday); });
  expect(toast.error).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Walk, Monday: done' }).getAttribute('aria-pressed')).toBe('true');
  expect((tuesday as HTMLButtonElement).disabled).toBe(false);
  await act(async () => { fireEvent.click(tuesday); });
  expect(screen.getByRole('button', { name: 'Walk, Tuesday: done' }).getAttribute('aria-pressed')).toBe('true');
});
