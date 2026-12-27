import { addDays, parseInputDate, toInputDate } from './helper';
import { getRecurringPaymentAmount } from './budget-payments';
import {
  CalendarMonth,
  PaymentItem,
  PaymentOccurrence,
  RecurringPayment,
} from '../interfaces/Budget';

export function clampPayDate(year: number, month: number, payDay: number) {
  const maxDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(payDay, maxDay), 12, 0, 0, 0);
}

export function addMonthsKeepingDay(date: Date, monthsToAdd: number, dayOfMonth: number) {
  const year = date.getFullYear();
  const month = date.getMonth() + monthsToAdd;
  const maxDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(dayOfMonth, maxDay), 12, 0, 0, 0);
}

export function getPayPeriod(referenceDate: Date, payDay: number) {
  const periodCandidate = clampPayDate(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    payDay
  );
  const periodStart =
    referenceDate >= periodCandidate
      ? periodCandidate
      : clampPayDate(referenceDate.getFullYear(), referenceDate.getMonth() - 1, payDay);
  const nextPeriodStart = clampPayDate(
    periodStart.getFullYear(),
    periodStart.getMonth() + 1,
    payDay
  );
  const periodEnd = addDays(nextPeriodStart, -1);

  return { start: periodStart, end: periodEnd };
}

export function getMonthsInRange(start: Date, end: Date): CalendarMonth[] {
  const months: CalendarMonth[] = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);

  while (cursor <= end) {
    months.push({ year: cursor.getFullYear(), month: cursor.getMonth() });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
}

export function buildMonthGrid(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const mondayFirstStart = (firstDay.getDay() + 6) % 7;
  const totalDays = lastDay.getDate();
  const cells: Date[] = [];

  for (let i = 0; i < mondayFirstStart; i += 1) {
    cells.push(new Date(year, month, i - mondayFirstStart + 1, 12, 0, 0, 0));
  }

  for (let day = 1; day <= totalDays; day += 1) {
    cells.push(new Date(year, month, day, 12, 0, 0, 0));
  }

  while (cells.length % 7 !== 0) {
    const nextIndex = cells.length - (mondayFirstStart + totalDays) + 1;
    cells.push(new Date(year, month + 1, nextIndex, 12, 0, 0, 0));
  }

  return cells;
}

export function getVisibleMonthGrid(
  year: number,
  month: number,
  periodStart: Date,
  periodEnd: Date,
  paymentsByDay: Record<string, PaymentOccurrence[]>
) {
  const cells = buildMonthGrid(year, month);
  const visibleWeeks: Date[] = [];

  for (let index = 0; index < cells.length; index += 7) {
    const week = cells.slice(index, index + 7);
    const shouldShowWeek = week.some((cellDate) => {
      const key = toInputDate(cellDate);
      const inPayPeriod = cellDate >= periodStart && cellDate <= periodEnd;
      const hasPayments = (paymentsByDay[key] ?? []).length > 0;
      return inPayPeriod || hasPayments;
    });

    if (shouldShowWeek) {
      visibleWeeks.push(...week);
    }
  }

  return visibleWeeks;
}

export function toPaymentOccurrence(
  payment: PaymentItem,
  date: string,
  suffix = ''
): PaymentOccurrence {
  return {
    id: `${payment.id}-${date}${suffix}`,
    sourceId: payment.id,
    title: payment.title,
    amount:
      payment.kind === 'recurring' ? getRecurringPaymentAmount(payment, date) : payment.amount,
    type: payment.type,
    date,
    kind: payment.kind,
    isPaid: payment.paidDates.includes(date),
  };
}

export function getRecurringOccurrencesInPeriod(
  payment: RecurringPayment,
  periodStart: Date,
  periodEnd: Date
) {
  const occurrences: PaymentOccurrence[] = [];
  const recurrenceStart = parseInputDate(payment.startDate);
  const cappedEnd = payment.endDate
    ? new Date(Math.min(periodEnd.getTime(), parseInputDate(payment.endDate).getTime()))
    : periodEnd;

  if (recurrenceStart > cappedEnd) {
    return occurrences;
  }

  const monthlyAnchorDay = recurrenceStart.getDate();
  const monthsToPeriod = Math.max(
    0,
    (periodStart.getFullYear() - recurrenceStart.getFullYear()) * 12 +
      periodStart.getMonth() -
      recurrenceStart.getMonth()
  );
  // Jump directly to this period; the original day still anchors shorter months.
  let cursor = addMonthsKeepingDay(recurrenceStart, monthsToPeriod, monthlyAnchorDay);
  if (cursor < periodStart) {
    cursor = addMonthsKeepingDay(cursor, 1, monthlyAnchorDay);
  }

  while (cursor <= cappedEnd) {
    occurrences.push(toPaymentOccurrence(payment, toInputDate(cursor)));
    cursor = addMonthsKeepingDay(cursor, 1, monthlyAnchorDay);
  }

  return occurrences;
}

export function normalizePayment(payment: any): PaymentItem | null {
  if (payment && payment.kind === 'recurring') {
    return {
      id: payment.id || payment._id,
      title: payment.title,
      amount: payment.amount,
      type: payment.type,
      kind: 'recurring',
      startDate: payment.startDate,
      endDate: payment.endDate,
      paidDates: Array.isArray(payment.paidDates) ? payment.paidDates : [],
      amountOverrides: Array.isArray(payment.amountOverrides) ? payment.amountOverrides : [],
      amountChanges: Array.isArray(payment.amountChanges) ? payment.amountChanges : [],
    };
  }

  if (payment && (payment.kind === 'single' || 'date' in payment)) {
    return {
      id: payment.id || payment._id,
      title: payment.title,
      amount: payment.amount,
      type: payment.type,
      kind: 'single',
      date: payment.date,
      paidDates: Array.isArray(payment.paidDates) ? payment.paidDates : [],
    };
  }

  return null;
}
