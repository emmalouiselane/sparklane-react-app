export type PaymentType = 'income' | 'expense';
export type PaymentKind = 'single' | 'recurring';
export interface AmountOverride {
  date: string;
  amount: number;
}

export interface SinglePayment {
  id: string;
  title: string;
  amount: number;
  type: PaymentType;
  kind: 'single';
  date: string; // YYYY-MM-DD
  paidDates: string[];
}

export interface RecurringPayment {
  id: string;
  title: string;
  amount: number;
  type: PaymentType;
  kind: 'recurring';
  startDate: string; // YYYY-MM-DD
  endDate?: string;
  paidDates: string[];
  amountOverrides: AmountOverride[];
  amountChanges: AmountOverride[];
}

export type PaymentItem = SinglePayment | RecurringPayment;

export interface PaymentOccurrence {
  id: string;
  sourceId: string;
  title: string;
  amount: number;
  type: PaymentType;
  date: string; // YYYY-MM-DD
  kind: PaymentKind;
  isPaid: boolean;
}

export interface CalendarMonth {
  year: number;
  month: number; // 0-11
}
