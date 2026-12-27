import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import RecurringRoutines from '../components/recurring-routines';
import { apiClient } from '../helpers/auth';

jest.mock('../helpers/auth', () => ({ apiClient: { get: jest.fn(), patch: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() } }));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
const api = apiClient as jest.Mocked<typeof apiClient>;

beforeEach(() => {
  jest.useFakeTimers('modern');
  jest.setSystemTime(new Date(2026, 11, 21, 12));
});
afterEach(() => {
  jest.useRealTimers();
  jest.resetAllMocks();
});

test('a check-in from yesterday does not complete today and today saves independently', async () => {
  const habit = { _id: 'walk', name: 'Walk', days: Array(7).fill(false), checkInDates: ['2026-12-20'] };
  api.get.mockResolvedValue({ data: { habits: [habit] } });
  api.patch.mockResolvedValue({ data: { habit: { ...habit, checkInDates: ['2026-12-20', '2026-12-21'] } } });
  render(<RecurringRoutines todayOnly />);
  const monday = await screen.findByRole('button', { name: 'Walk, Monday: not done' });
  expect(monday.getAttribute('aria-pressed')).toBe('false');
  await act(async () => { monday.click(); });
  await waitFor(() => expect(api.patch).toHaveBeenCalledWith('/api/habits/walk/days/0', { dateKey: '2026-12-21', completed: true }));
  expect((await screen.findByRole('button', { name: 'Walk, Monday: done' })).getAttribute('aria-pressed')).toBe('true');
});

test('the empty homepage habits card links to the full habits module', async () => {
  api.get.mockResolvedValue({ data: { habits: [] } });
  const openHabits = jest.fn();
  render(<RecurringRoutines todayOnly onViewHabits={openHabits} />);
  await screen.findByText('Add a habit that feels right for you.');
  fireEvent.click(screen.getByRole('button', { name: /View habits/ }));
  expect(openHabits).toHaveBeenCalledTimes(1);
});
