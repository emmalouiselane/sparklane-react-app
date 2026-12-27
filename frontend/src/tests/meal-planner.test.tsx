import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import MealPlanner from '../components/meal-planner';
import { Plan, useMealPlan } from '../hooks/use-meal-plan';
import { apiClient } from '../helpers/auth';
import toast from 'react-hot-toast';

jest.mock('../helpers/auth', () => ({ apiClient: { get: jest.fn(), put: jest.fn() } }));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
const api = apiClient as jest.Mocked<typeof apiClient>;
const blank = (): Plan => ({ meals: {}, breakfast: '', lunch: '', backup: '', shopping: [], homeReset: [] });
beforeEach(() => {
    jest.clearAllMocks();
    api.get.mockResolvedValue({ data: { plan: blank(), revision: 0 } });
    api.put.mockResolvedValue({ data: { revision: 1 } });
});

test('shows seven dinners and saves an edited meal to its stable slot', async () => {
    render(<MealPlanner />);
    const monday = await screen.findByLabelText('Monday dinner');
    expect(screen.getAllByPlaceholderText('Add a meal idea')).toHaveLength(7);
    expect(screen.queryByLabelText('Start date')).toBeNull();
    fireEvent.change(monday, { target: { value: 'Beans on toast' } });
    expect((screen.getByLabelText('Tuesday dinner') as HTMLInputElement).value).toBe('');
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/meal-planner', expect.objectContaining({ revision: 0, plan: expect.objectContaining({ meals: { 'day-1': 'Beans on toast' } }) })));
});

test('honours saved weekday assignments and preserves them while editing meals', async () => {
    api.get.mockResolvedValue({ data: { plan: { ...blank(), startDay: 1, dayWeekdays: { 'day-3': 6 }, meals: { 'day-1': 'Pasta' } }, revision: 2 } });
    render(<MealPlanner />);
    const tuesday = await screen.findByLabelText('Tuesday dinner');
    expect((tuesday as HTMLInputElement).value).toBe('Pasta');
    expect(screen.getAllByLabelText('Sunday dinner')).toHaveLength(2);
    fireEvent.change(tuesday, { target: { value: 'Pasta and beans' } });
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/meal-planner', expect.objectContaining({ plan: expect.objectContaining({ startDay: 1, dayWeekdays: { 'day-3': 6 }, meals: { 'day-1': 'Pasta and beans' } }) })));
});

test('clears only the selected dinner while keeping its saved weekday', async () => {
    api.get.mockResolvedValue({ data: { plan: { ...blank(), dayWeekdays: { 'day-1': 5 }, meals: { 'day-1': 'Pasta', 'day-2': 'Soup' } }, revision: 2 } });
    render(<MealPlanner />);
    const clear = (await screen.findAllByRole('button', { name: 'Clear Saturday dinner' }))[0];
    fireEvent.click(clear);
    expect((screen.getAllByLabelText('Saturday dinner')[0] as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText('Tuesday dinner') as HTMLInputElement).value).toBe('Soup');
    expect((clear as HTMLButtonElement).disabled).toBe(true);
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/meal-planner', expect.objectContaining({ plan: expect.objectContaining({ meals: { 'day-1': '', 'day-2': 'Soup' }, dayWeekdays: { 'day-1': 5 } }) })));
});

test('adds, completes and removes a home-reset task while keeping meal ideas', async () => {
    api.get.mockResolvedValue({ data: { plan: { ...blank(), breakfast: 'Oats', lunch: 'Soup' }, revision: 0 } });
    render(<MealPlanner />);
    fireEvent.change(await screen.findByLabelText('New home task'), { target: { value: 'Wash dishes' } });
    fireEvent.click(screen.getByRole('button', { name: /Add$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete: Wash dishes' }));
    expect(screen.getByRole('button', { name: 'Mark incomplete: Wash dishes' }).getAttribute('aria-pressed')).toBe('true');
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/meal-planner', expect.objectContaining({ plan: expect.objectContaining({ breakfast: 'Oats', lunch: 'Soup', homeReset: [expect.objectContaining({ text: 'Wash dishes', done: true })] }) })));
    fireEvent.click(screen.getByRole('button', { name: 'Remove Wash dishes' }));
    expect(screen.queryByLabelText('Home task')).toBeNull();
    await waitFor(() => expect(api.put).toHaveBeenLastCalledWith('/api/meal-planner', expect.objectContaining({ plan: expect.objectContaining({ breakfast: 'Oats', lunch: 'Soup', homeReset: [] }) })));
});

test('editing another day keeps previously saved meals', async () => {
    api.get.mockResolvedValue({ data: { plan: { ...blank(), meals: { 'day-1': 'Pasta' } }, revision: 2 } });
    render(<MealPlanner />);
    await screen.findByLabelText('Monday dinner');
    fireEvent.change(screen.getByLabelText('Tuesday dinner'), { target: { value: 'Beans on toast' } });
    fireEvent.change(screen.getByLabelText('Wednesday dinner'), { target: { value: 'Soup and bread' } });
    expect((screen.getByLabelText('Monday dinner') as HTMLInputElement).value).toBe('Pasta');
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/meal-planner', expect.objectContaining({ revision: 2, plan: expect.objectContaining({ meals: { 'day-1': 'Pasta', 'day-2': 'Beans on toast', 'day-3': 'Soup and bread' } }) })));
});

test('carries the latest seven dated dinners into day slots and preserves older entries', async () => {
    const meals = Object.fromEntries(Array.from({ length: 8 }, (_, index) => [`2027-01-0${index + 1}`, `Dinner ${index + 1}`]));
    api.get.mockResolvedValue({ data: { plan: { ...blank(), meals }, revision: 3 } });
    render(<MealPlanner />);
    expect((await screen.findByLabelText('Monday dinner') as HTMLInputElement).value).toBe('Dinner 2');
    expect((screen.getByLabelText('Sunday dinner') as HTMLInputElement).value).toBe('Dinner 8');
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/meal-planner', expect.objectContaining({ plan: expect.objectContaining({ meals: expect.objectContaining({ ...meals, 'day-1': 'Dinner 2', 'day-7': 'Dinner 8' }) }) })));
});

test('editing breakfast and lunch preserves legacy backup and shopping data', async () => {
    const shopping = [{ id: 'bread', name: 'Bread', checked: true }];
    api.get.mockResolvedValue({ data: { plan: { ...blank(), backup: 'Frozen pizza', shopping }, revision: 4 } });
    render(<MealPlanner />);
    fireEvent.change(await screen.findByLabelText('Usual breakfast'), { target: { value: 'Cereal' } });
    fireEvent.change(screen.getByLabelText('Usual lunch'), { target: { value: 'Sandwich' } });
    await waitFor(() => expect(api.put).toHaveBeenCalledWith('/api/meal-planner', expect.objectContaining({ revision: 4, plan: expect.objectContaining({ breakfast: 'Cereal', lunch: 'Sandwich', backup: 'Frozen pizza', shopping }) })));
});

test('does not save an empty plan after loading fails and allows retry', async () => {
    api.get.mockRejectedValueOnce(new Error('Offline'));
    render(<MealPlanner />);
    await screen.findByRole('alert');
    expect(api.put).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByLabelText('Monday dinner');
    expect(api.put).not.toHaveBeenCalled();
});

test('the meal-plan hook retains unsaved changes and retries a failed save', async () => {
    api.put.mockRejectedValueOnce(new Error('Offline'));
    const { result } = renderHook(() => useMealPlan());
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setPlan(current => ({ ...current, meals: { 'day-1': 'Soup and bread' } })));
    await waitFor(() => expect(result.current.saveError).toBe('failed'));
    expect(toast.error).toHaveBeenCalledWith('Failed to save meal plan. Please try again.', { id: 'meal-plan-save' });
    expect(toast.success).not.toHaveBeenCalled();
    act(() => result.current.retrySave());
    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(2));
    expect(result.current.plan.meals['day-1']).toBe('Soup and bread');
});

test('shows a success toast only after an edit has been saved', async () => {
    let finish: (value: any) => void = () => {};
    api.put.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    render(<MealPlanner />);
    await screen.findByLabelText('Monday dinner');
    expect(toast.success).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Monday dinner'), { target: { value: 'Pasta' } });
    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(1));
    expect(toast.success).not.toHaveBeenCalled();
    await act(async () => finish({ data: { revision: 1 } }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Meal plan saved.', { id: 'meal-plan-save' }));
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(toast.error).not.toHaveBeenCalled();
});

test('serializes saves and keeps edits made during an in-flight request', async () => {
    let finish: (value: any) => void = () => {};
    api.put.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    render(<MealPlanner />);
    fireEvent.change(await screen.findByLabelText('Monday dinner'), { target: { value: 'Soup and bread' } });
    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByLabelText('Usual breakfast'), { target: { value: 'Toast' } });
    await act(async () => finish({ data: { revision: 1 } }));
    await waitFor(() => expect(api.put).toHaveBeenCalledTimes(2));
    expect(api.put.mock.calls[1][1]).toEqual(expect.objectContaining({ revision: 1, plan: expect.objectContaining({ breakfast: 'Toast', meals: { 'day-1': 'Soup and bread' } }) }));
});

test('the meal-plan hook reports a conflict and reloads without overwriting the saved plan', async () => {
    api.put.mockRejectedValueOnce({ response: { status: 409 } });
    const { result } = renderHook(() => useMealPlan());
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setPlan(current => ({ ...current, meals: { 'day-1': 'Beans on toast' } })));
    await waitFor(() => expect(result.current.saveError).toBe('conflict'));
    expect(toast.error).toHaveBeenCalledWith('Your meal plan changed on another device. Reload the saved plan before trying again.', { id: 'meal-plan-save' });
    expect(toast.success).not.toHaveBeenCalled();
    expect(api.put).toHaveBeenCalledTimes(1);
    api.get.mockResolvedValueOnce({ data: { plan: { ...blank(), meals: { 'day-1': 'Updated on another device' } }, revision: 1 } });
    act(() => result.current.reloadPlan());
    await waitFor(() => expect(result.current.plan.meals['day-1']).toBe('Updated on another device'));
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(api.put).toHaveBeenCalledTimes(1);
});
