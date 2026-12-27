import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import AccountSettingsPage from '../pages/account-settings';
import { apiClient } from '../helpers/auth';
import { PAGE_ACTIVATED_EVENT } from '../helpers/page-refresh';

jest.mock('../helpers/auth', () => ({ apiClient: { get: jest.fn(), put: jest.fn() } }));
jest.mock('../contexts/auth-context', () => {
  const user = { id: 'owner', name: 'Reader', enabledModules: [] };
  return { useAuthContext: () => ({ user }) };
});
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
const api = apiClient as jest.Mocked<typeof apiClient>;

afterEach(() => jest.resetAllMocks());

test('a failed pay-day save restores the saved value', async () => {
  api.get.mockResolvedValue({ data: { payDay: 15 } });
  api.put.mockRejectedValue(new Error('Offline'));
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    render(<AccountSettingsPage />);
    const select = screen.getByRole('combobox', { name: /Pay day/ }) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('15'));
    await act(async () => fireEvent.change(select, { target: { value: '20' } }));
    expect(select.value).toBe('15');
    expect(select.disabled).toBe(false);
  } finally {
    log.mockRestore();
  }
});

test('a late settings read cannot undo a pay-day update', async () => {
  api.get.mockResolvedValue({ data: { payDay: 15 } });
  api.put.mockResolvedValue({ data: { payDay: 20 } });
  render(<AccountSettingsPage />);
  const select = screen.getByRole('combobox', { name: /Pay day/ }) as HTMLSelectElement;
  await waitFor(() => expect(select.value).toBe('15'));
  let finish!: (value: any) => void;
  api.get.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      })
  );
  act(() => {
    window.dispatchEvent(new CustomEvent(PAGE_ACTIVATED_EVENT, { detail: 'account-settings' }));
  });
  await act(async () => fireEvent.change(select, { target: { value: '20' } }));
  await act(async () => finish({ data: { payDay: 15 } }));
  expect(select.value).toBe('20');
});
