import {
  getPayPeriod,
  getRecurringOccurrencesInPeriod,
  normalizePayment,
} from '../helpers/budget-calendar';
import { toInputDate } from '../helpers/helper';
import { RecurringPayment } from '../interfaces/Budget';

const date = (value: string) => new Date(`${value}T12:00:00`);
const payment: RecurringPayment = {
  id: 'rent',
  title: 'Rent',
  type: 'expense',
  kind: 'recurring',
  amount: 10,
  startDate: '2023-01-31',
  paidDates: [],
  amountChanges: [],
  amountOverrides: [],
};

test('pay periods clamp to month end across leap years and year boundaries', () => {
  const leap = getPayPeriod(date('2024-02-29'), 31);
  expect([toInputDate(leap.start), toInputDate(leap.end)]).toEqual(['2024-02-29', '2024-03-30']);
  const january = getPayPeriod(date('2026-01-01'), 28);
  expect([toInputDate(january.start), toInputDate(january.end)]).toEqual([
    '2025-12-28',
    '2026-01-27',
  ]);
});

test('recurring dates retain their original anchor after short months and respect the end date', () => {
  const occurrences = getRecurringOccurrencesInPeriod(
    {
      ...payment,
      endDate: '2024-04-29',
      paidDates: ['2024-02-29'],
      amountOverrides: [{ date: '2024-03-31', amount: 15 }],
    },
    date('2024-02-01'),
    date('2024-05-31')
  );
  expect(occurrences.map((item) => [item.date, item.amount, item.isPaid])).toEqual([
    ['2024-02-29', 10, true],
    ['2024-03-31', 15, false],
  ]);
});

test('long-running recurrences only produce occurrences within the requested period', () => {
  const occurrences = getRecurringOccurrencesInPeriod(
    { ...payment, startDate: '1960-01-31' },
    date('2026-02-01'),
    date('2026-03-31')
  );
  expect(occurrences.map((item) => item.date)).toEqual(['2026-02-28', '2026-03-31']);
});

test('normalization preserves stored recurring amounts and supplies missing optional arrays', () => {
  expect(
    normalizePayment({
      _id: 'old',
      kind: 'recurring',
      title: 'Rent',
      type: 'expense',
      amount: 20,
      startDate: '2026-01-31',
    })
  ).toEqual(
    expect.objectContaining({
      id: 'old',
      amount: 20,
      paidDates: [],
      amountChanges: [],
      amountOverrides: [],
    })
  );
});
