import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from '../App';
import { apiClient } from '../helpers/auth';
import { useAuthContext } from '../contexts/auth-context';
import { SIDEBAR_MODULES } from '../config/modules';

jest.mock('../helpers/auth', () => ({ apiClient: { get: jest.fn(), put: jest.fn() } }));
jest.mock('../contexts/auth-context', () => ({
  AuthProvider: ({ children }: any) => children,
  useAuthContext: jest.fn(),
}));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
  Toaster: () => null,
}));
jest.mock('../components/Header', () => () => null);
jest.mock('../components/Footer', () => () => null);
jest.mock('../pages/homepage', () => () => <p>Home content</p>);
jest.mock('../pages/side-quests', () => () => <h1>Side Quests content</h1>);

const api = apiClient as jest.Mocked<typeof apiClient>;
const auth = useAuthContext as jest.Mock;
const blank = () => ({ meals: {}, breakfast: '', lunch: '', backup: '', shopping: [] });
const account = (id: string) => ({
  user: { id, enabledModules: ['meal-planner'] },
  isAuthenticated: true,
  loading: false,
  error: null,
  checkAuthStatus: jest.fn(),
  setError: jest.fn(),
});

beforeEach(() => {
  jest.clearAllMocks();
  window.localStorage.clear();
  auth.mockReturnValue(account('owner'));
  api.get.mockResolvedValue({ data: { plan: blank(), revision: 0 } });
  api.put.mockResolvedValue({ data: { revision: 1 } });
});

test('opens the renamed Side Quests module and follows the configured sidebar order', () => {
  const owner = account('owner');
  owner.user.enabledModules = ['wellness', 'side-quests'];
  auth.mockReturnValue(owner);
  render(<App />);
  const sideQuests = screen.getByRole('button', { name: 'Side Quests' });
  const navigation = screen.getByRole('navigation', { name: 'Module navigation' });
  const expectedOrder = SIDEBAR_MODULES.filter((module) =>
    ['home', 'my-week', ...owner.user.enabledModules].includes(module.id)
  ).map((module) => module.label);
  expect(
    within(navigation)
      .getAllByRole('button')
      .map((button) => button.textContent)
  ).toEqual(expectedOrder);
  fireEvent.click(sideQuests);
  expect(screen.getByRole('heading', { name: 'Side Quests content' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Side Quests content' })).toHaveFocus();
  expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1');
});

test('continues saving and retains the plan when navigating to another module', async () => {
  let finish: (value: any) => void = () => {};
  api.put.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      })
  );
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Meals & Home' }));
  fireEvent.change(await screen.findByLabelText('Monday dinner'), { target: { value: 'Pasta' } });
  fireEvent.click(screen.getByRole('button', { name: 'Today' }));
  expect(screen.queryByRole('heading', { name: 'Meals & home' })).toBeNull();
  await waitFor(() => expect(api.put).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: 'Meals & Home', hidden: false }));
  fireEvent.change(screen.getByLabelText('Usual breakfast'), { target: { value: 'Toast' } });
  fireEvent.click(screen.getByRole('button', { name: 'Today' }));
  await act(async () => finish({ data: { revision: 1 } }));
  await waitFor(() => expect(api.put).toHaveBeenCalledTimes(2));
  expect(api.put.mock.calls[1][1]).toEqual(
    expect.objectContaining({
      revision: 1,
      plan: expect.objectContaining({ breakfast: 'Toast', meals: { 'day-1': 'Pasta' } }),
    })
  );
  fireEvent.click(screen.getByRole('button', { name: 'Meals & Home', hidden: false }));
  expect((screen.getByLabelText('Monday dinner') as HTMLInputElement).value).toBe('Pasta');
  expect(api.get).toHaveBeenCalledTimes(1);
});

test('clears the retained meal plan when the signed-in account changes', async () => {
  const view = render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Meals & Home' }));
  fireEvent.change(await screen.findByLabelText('Monday dinner'), {
    target: { value: 'Private dinner' },
  });
  auth.mockReturnValue(account('other-owner'));
  view.rerender(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Meals & Home' }));
  expect(((await screen.findByLabelText('Monday dinner')) as HTMLInputElement).value).toBe('');
  expect(api.get).toHaveBeenCalledTimes(2);
  expect(api.put).not.toHaveBeenCalled();
});
