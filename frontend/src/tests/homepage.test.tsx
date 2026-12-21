import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Homepage from '../pages/homepage';
import { apiClient } from '../helpers/auth';

jest.mock('../helpers/auth', () => ({ apiClient: { get: jest.fn(), post: jest.fn(), patch: jest.fn() } }));
jest.mock('../components/todo-list', () => ({ onManageTasks }: { onManageTasks: () => void }) => <button onClick={onManageTasks}>Manage tasks</button>);
jest.mock('../components/recurring-routines', () => () => <div>Habits content</div>);
jest.mock('../hooks/use-meal-plan', () => ({
  useMealPlan: () => ({ plan: { meals: {}, breakfast: '', lunch: '', backup: '', shopping: [] }, loading: false, loadError: false, reloadPlan: jest.fn() }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  (apiClient.get as jest.Mock).mockResolvedValue({ data: { entry: null } });
  (apiClient.post as jest.Mock).mockResolvedValue({ data: {} });
  (apiClient.patch as jest.Mock).mockResolvedValue({ data: {} });
});

test('shows the enabled Today dashboard blocks', async () => {
  render(<Homepage routinesEnabled mealsEnabled />);

  expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Manage tasks' })).toBeTruthy();
  expect(screen.getByText('Habits content')).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'On the menu' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'How are you feeling today?' })).toBeTruthy();
  await waitFor(() => expect(apiClient.get).toHaveBeenCalled());
});

test('keeps module settings at the bottom and hides disabled module placeholders', async () => {
  const openSettings = jest.fn();
  render(<Homepage enabledModuleCount={0} onOpenModuleSettings={openSettings} />);

  expect(screen.queryByText('Habits content')).toBeNull();
  expect(screen.queryByRole('region', { name: 'Meals block' })).toBeNull();
  expect(screen.queryByRole('button', { name: /Enable/ })).toBeNull();
  const guidance = screen.getByRole('region', { name: 'Choose the modules you want to use' });
  const regions = screen.getAllByRole('region');
  expect(regions[regions.length - 1]).toBe(guidance);
  fireEvent.click(screen.getByRole('button', { name: 'Manage modules' }));
  expect(openSettings).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(apiClient.get).toHaveBeenCalled());
});

test('links into week and wellness sections and saves the mood check-in', async () => {
  const selectModule = jest.fn();
  render(<Homepage userId="planner-owner" mealsEnabled onSelectModule={selectModule} />);
  await waitFor(() => expect(apiClient.get).toHaveBeenCalled());

  fireEvent.click(screen.getByRole('button', { name: 'Manage tasks' }));
  fireEvent.click(screen.getByRole('button', { name: 'Edit meals' }));
  fireEvent.click(screen.getByRole('button', { name: 'Open wellness' }));
  fireEvent.click(screen.getByRole('button', { name: 'Good' }));

  expect(selectModule.mock.calls).toEqual([[ 'my-week' ], [ 'meal-planner' ], [ 'wellness' ]]);
  await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/api/wellness/check-ins', expect.objectContaining({ mood: 'Good' })));
});

test('saves the rearranged blocks through account preferences and refreshes the account', async () => {
  const refresh = jest.fn().mockResolvedValue(undefined);
  render(<Homepage onLayoutSaved={refresh} />);
  fireEvent.click(screen.getByRole('button', { name: 'Edit homepage layout' }));
  fireEvent.click(screen.getByRole('button', { name: 'Move Wellness earlier' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save layout' }));
  await waitFor(() => expect(apiClient.patch).toHaveBeenCalledWith('/auth/preferences', { homeBlockOrder: ['wellness', 'tasks', 'meals', 'habits'] }));
  await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  await screen.findByRole('button', { name: 'Edit homepage layout' });
});
