import { getRecurringPaymentAmount } from '../helpers/budget-payments';

test('legacy recurring payments retain their base amount and individual edits', () => {
  const payment = { amount: 10, amountOverrides: [{ date: '2026-02-01', amount: 15 }] };
  expect(getRecurringPaymentAmount(payment, '2026-01-01')).toBe(10);
  expect(getRecurringPaymentAmount(payment, '2026-02-01')).toBe(15);
  expect(getRecurringPaymentAmount(payment, '2026-03-01')).toBe(10);
});

test('dated changes affect the selected and future occurrences while preserving earlier amounts', () => {
  const payment = { amount: 10, amountChanges: [
    { date: '2026-05-01', amount: 30 }, { date: '2026-03-01', amount: 20 }
  ] };
  expect(['2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01', '2027-01-01']
    .map(date => getRecurringPaymentAmount(payment, date))).toEqual([10, 20, 20, 30, 30]);
});

test('individual occurrence edits take precedence without changing the next occurrence', () => {
  const payment = { amount: 10,
    amountChanges: [{ date: '2026-03-01', amount: 20 }],
    amountOverrides: [{ date: '2026-04-01', amount: 35 }]
  };
  expect(getRecurringPaymentAmount(payment, '2026-03-01')).toBe(20);
  expect(getRecurringPaymentAmount(payment, '2026-04-01')).toBe(35);
  expect(getRecurringPaymentAmount(payment, '2026-05-01')).toBe(20);
});

test('first-occurrence changes and short-month dates use the new amount', () => {
  const payment = { amount: 10, amountChanges: [
    { date: '2026-01-31', amount: 20 }, { date: '2026-02-28', amount: 25 }
  ] };
  expect(getRecurringPaymentAmount(payment, '2026-01-31')).toBe(20);
  expect(getRecurringPaymentAmount(payment, '2026-02-28')).toBe(25);
  expect(getRecurringPaymentAmount(payment, '2026-03-31')).toBe(25);
});
