interface DatedAmount {
  date: string;
  amount: number;
}

interface RecurringAmounts {
  amount: number;
  amountChanges?: DatedAmount[];
  amountOverrides?: DatedAmount[];
}

export function getRecurringPaymentAmount(payment: RecurringAmounts, date: string): number {
  const override = payment.amountOverrides?.find((entry) => entry.date === date);
  if (override) {
    return override.amount;
  }

  // Pick the most recent change even if stored entries arrive out of order.
  let latestChange: DatedAmount | undefined;
  for (const change of payment.amountChanges ?? []) {
    if (change.date <= date && (!latestChange || change.date >= latestChange.date)) {
      latestChange = change;
    }
  }

  return latestChange?.amount ?? payment.amount;
}
