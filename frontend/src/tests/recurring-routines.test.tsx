import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import RecurringRoutines from '../components/recurring-routines';
import { apiClient } from '../helpers/auth';
import { PAGE_ACTIVATED_EVENT } from '../helpers/page-refresh';

jest.mock('../helpers/auth', () => ({
  apiClient: {
    get: jest.fn(),
    patch: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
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
  const habit = {
    _id: 'walk',
    name: 'Walk',
    days: Array(7).fill(false),
    checkInDates: ['2026-12-20'],
  };
  api.get.mockResolvedValue({ data: { habits: [habit] } });
  api.patch.mockResolvedValue({
    data: { habit: { ...habit, checkInDates: ['2026-12-20', '2026-12-21'] } },
  });
  render(<RecurringRoutines todayOnly />);
  const monday = await screen.findByRole('button', { name: 'Walk, Monday: not done' });
  expect(monday.getAttribute('aria-pressed')).toBe('false');
  await act(async () => {
    monday.click();
  });
  await waitFor(() =>
    expect(api.patch).toHaveBeenCalledWith('/api/habits/walk/days/0', {
      dateKey: '2026-12-21',
      completed: true,
    })
  );
  expect(
    (await screen.findByRole('button', { name: 'Walk, Monday: done' })).getAttribute('aria-pressed')
  ).toBe('true');
});

test('the empty homepage habits card links to the full habits module', async () => {
  api.get.mockResolvedValue({ data: { habits: [] } });
  const openHabits = jest.fn();
  render(<RecurringRoutines todayOnly onViewHabits={openHabits} />);
  await screen.findByText('Add a habit that feels right for you.');
  fireEvent.click(screen.getByRole('button', { name: /View habits/ }));
  expect(openHabits).toHaveBeenCalledTimes(1);
});

test('refreshing habits preserves an edited name while accepting saved changes to other habits', async () => {
  const habit = { _id: 'read', name: 'Read', days: Array(7).fill(false), checkInDates: [] };
  api.get.mockResolvedValue({ data: { habits: [habit] } });
  render(<RecurringRoutines />);
  const input = (await screen.findByRole('textbox', { name: 'Habit name' })) as HTMLInputElement;
  fireEvent.change(input, { target: { value: 'Read a chapter' } });
  api.get.mockResolvedValue({ data: { habits: [{ ...habit, name: 'Remote name' }] } });
  await act(async () => {
    window.dispatchEvent(new CustomEvent(PAGE_ACTIVATED_EVENT, { detail: 'recurring-routines' }));
  });
  expect(input.value).toBe('Read a chapter');
});

test('a failed habit rename keeps the draft available for retry', async () => {
  const habit = { _id: 'read', name: 'Read', days: Array(7).fill(false), checkInDates: [] };
  api.get.mockResolvedValue({ data: { habits: [habit] } });
  api.put.mockRejectedValueOnce(new Error('Offline'));
  api.put.mockResolvedValueOnce({ data: { habit: { ...habit, name: 'Read a chapter' } } });
  render(<RecurringRoutines />);
  const input = (await screen.findByRole('textbox', { name: 'Habit name' })) as HTMLInputElement;
  fireEvent.change(input, { target: { value: 'Read a chapter' } });
  await act(async () => {
    fireEvent.blur(input);
  });
  expect(input.value).toBe('Read a chapter');
  expect(input.disabled).toBe(false);
  await act(async () => {
    fireEvent.blur(input);
  });
  expect(api.put).toHaveBeenCalledTimes(2);
  expect(input.value).toBe('Read a chapter');
});
