import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import MonthlyBudgetPage from '../pages/monthly-budget';
import { apiClient } from '../helpers/auth';
import { PAGE_ACTIVATED_EVENT } from '../helpers/page-refresh';

jest.mock('../helpers/auth', () => ({
  apiClient: { get: jest.fn(), patch: jest.fn(), post: jest.fn() },
}));
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
}));
const api = apiClient as jest.Mocked<typeof apiClient>;
const originalResizeObserver = window.ResizeObserver;

beforeEach(() => {
  jest.useFakeTimers('modern');
  jest.setSystemTime(new Date(2026, 2, 15, 12));
  window.ResizeObserver = jest.fn().mockImplementation(() => ({
    observe: jest.fn(),
    disconnect: jest.fn(),
  }));
});

afterEach(() => {
  window.ResizeObserver = originalResizeObserver;
  jest.useRealTimers();
  jest.clearAllMocks();
});

test('this and future updates amounts immediately, after reload, and across pay periods', async () => {
  const payment = {
    _id: 'bill',
    title: 'Rent',
    type: 'expense',
    kind: 'recurring',
    amount: 10,
    startDate: '2026-01-31',
    paidDates: [],
    amountOverrides: [],
  };
  const updated = { ...payment, amountChanges: [{ date: '2026-03-31', amount: 20 }] };
  api.get.mockResolvedValue({ data: { payDay: 1, payments: [payment] } });
  api.patch.mockResolvedValue({ data: { payment: updated } });

  const { unmount } = render(<MonthlyBudgetPage />);
  const edit = await screen.findByRole('button', { name: 'Edit Rent' });
  expect(within(edit.closest('li')!).getByText('£10.00')).toBeTruthy();
  fireEvent.click(edit);
  const dialog = screen.getByRole('dialog', { name: 'Edit Payment Amount' });
  fireEvent.change(within(dialog).getByRole('spinbutton'), { target: { value: '20' } });
  fireEvent.change(within(dialog).getByRole('combobox'), { target: { value: 'this-and-future' } });
  await act(async () => {
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Amount' }));
  });

  await waitFor(() =>
    expect(api.patch).toHaveBeenCalledWith('/api/budget/payments/bill', {
      amount: 20,
      scope: 'this-and-future',
      date: '2026-03-31',
    })
  );
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(
    within(screen.getByRole('button', { name: 'Edit Rent' }).closest('li')!).getByText('£20.00')
  ).toBeTruthy();

  // Reload the API response to exercise normalization of the persisted schedule.
  unmount();
  api.get.mockResolvedValue({ data: { payDay: 1, payments: [updated] } });
  render(<MonthlyBudgetPage />);
  await screen.findByRole('button', { name: 'Edit Rent' });
  const expectOccurrence = (amount: string) => {
    const edits = screen.getAllByRole('button', { name: 'Edit Rent' });
    expect(edits).toHaveLength(1);
    expect(within(edits[0].closest('li')!).getByText(amount)).toBeTruthy();
  };
  expectOccurrence('£20.00');
  fireEvent.click(screen.getByRole('button', { name: 'Go to previous pay period' }));
  expectOccurrence('£10.00');
  fireEvent.click(screen.getByRole('button', { name: 'Go to next pay period' }));
  fireEvent.click(screen.getByRole('button', { name: 'Go to next pay period' }));
  expectOccurrence('£20.00');
  // The recurrence is still anchored to the 31st, clamped to April's last day.
  fireEvent.click(screen.getByRole('button', { name: 'Edit Rent' }));
  expect(within(screen.getByRole('dialog')).getByText('30 Apr 2026')).toBeTruthy();
});

test('overlapping paid-status responses preserve both occurrences and their pending indicators', async () => {
  const payment = {
    _id: 'bill',
    title: 'Rent',
    type: 'expense',
    kind: 'recurring',
    amount: 10,
    startDate: '2026-01-30',
    paidDates: [],
    amountOverrides: [],
  };
  api.get.mockResolvedValue({ data: { payDay: 31, payments: [payment] } });
  let finishFirst!: (value: any) => void;
  let finishSecond!: (value: any) => void;
  api.patch.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishFirst = resolve;
      })
  );
  api.patch.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishSecond = resolve;
      })
  );
  render(<MonthlyBudgetPage />);
  const buttons = await screen.findAllByRole('button', { name: 'Mark Rent as paid' });
  expect(buttons).toHaveLength(2);
  fireEvent.click(buttons[0]);
  fireEvent.click(buttons[1]);
  expect(buttons.every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
  expect(api.patch).toHaveBeenNthCalledWith(1, '/api/budget/payments/bill/paid', {
    date: '2026-02-28',
    paid: true,
  });
  expect(api.patch).toHaveBeenNthCalledWith(2, '/api/budget/payments/bill/paid', {
    date: '2026-03-30',
    paid: true,
  });

  await act(async () => {
    finishSecond({ data: { payment: { ...payment, paidDates: ['2026-02-28', '2026-03-30'] } } });
  });
  expect((screen.getByRole('button', { name: 'Saving Rent' }) as HTMLButtonElement).disabled).toBe(
    true
  );
  await act(async () => {
    finishFirst({ data: { payment: { ...payment, paidDates: ['2026-02-28'] } } });
  });
  fireEvent.click(screen.getByRole('button', { name: 'Show all payments' }));
  expect(screen.getAllByRole('button', { name: 'Mark Rent as unpaid' })).toHaveLength(2);
  expect(screen.queryByRole('button', { name: 'Mark Rent as paid' })).toBeNull();
});

test('adding a payment prevents duplicate submissions and ignores an older budget read', async () => {
  api.get.mockResolvedValue({ data: { payDay: 1, payments: [] } });
  render(<MonthlyBudgetPage />);
  await act(async () => {});
  let finishRead!: (value: any) => void;
  api.get.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishRead = resolve;
      })
  );
  act(() => {
    window.dispatchEvent(new CustomEvent(PAGE_ACTIVATED_EVENT, { detail: 'monthly-budget' }));
  });
  fireEvent.click(screen.getAllByRole('button', { name: /Add Payment/i })[0]);
  const dialog = screen.getByRole('dialog', { name: 'Add Payment' });
  fireEvent.change(within(dialog).getByRole('textbox', { name: 'Payment name' }), {
    target: { value: 'Books' },
  });
  fireEvent.change(within(dialog).getByRole('spinbutton', { name: 'Payment amount' }), {
    target: { value: '12' },
  });
  let finishSave!: (value: any) => void;
  api.post.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishSave = resolve;
      })
  );
  const save = within(dialog).getByRole('button', { name: 'Save Payment' });
  fireEvent.click(save);
  fireEvent.submit(save.closest('form')!);
  expect(api.post).toHaveBeenCalledTimes(1);
  expect((save as HTMLButtonElement).disabled).toBe(true);
  await act(async () =>
    finishSave({
      data: {
        payment: {
          _id: 'books',
          title: 'Books',
          type: 'expense',
          kind: 'single',
          amount: 12,
          date: '2026-03-15',
          paidDates: [],
        },
      },
    })
  );
  await act(async () => finishRead({ data: { payDay: 1, payments: [] } }));
  expect(screen.getByRole('button', { name: 'Edit Books' })).toBeTruthy();
});
