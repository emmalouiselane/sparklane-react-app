import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckLg,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeSlash,
  PiggyBank,
  PencilSquare,
  QuestionLg,
  Trash,
} from 'react-bootstrap-icons';
import toast from 'react-hot-toast';
import SelectField from '../components/select-field';

import { apiClient } from '../helpers/auth';
import {
  getMonthsInRange,
  getPayPeriod,
  getRecurringOccurrencesInPeriod,
  getVisibleMonthGrid,
  normalizePayment,
  toPaymentOccurrence,
} from '../helpers/budget-calendar';
import { PaymentItem, PaymentKind, PaymentOccurrence, PaymentType } from '../interfaces/Budget';
import { useRefreshOnPageActivation } from '../helpers/page-refresh';
import {
  addDays,
  formatCurrency,
  formatDayLabel,
  formatShortDateDisplay,
  getWeekStart,
  monthLabel,
  parseInputDate,
  toInputDate,
} from '../helpers/helper';

import '../assets/styles/monthly-budget.css';

type EditScope = 'single-instance' | 'this-and-future' | 'all';
type MobileBudgetView = 'weekly' | 'payments';

interface DaySummaryTarget {
  date: string;
  payments: PaymentOccurrence[];
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function MonthlyBudgetPage() {
  const paymentsListCardRef = useRef<HTMLElement | null>(null);
  const paymentsCalendarCardRef = useRef<HTMLElement | null>(null);
  const [payDay, setPayDay] = useState<number>(28);
  const [anchorDate, setAnchorDate] = useState<string>(toInputDate(new Date()));
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddPaymentModalOpen, setIsAddPaymentModalOpen] = useState(false);
  const [isAddSubmitting, setIsAddSubmitting] = useState(false);
  const addPaymentPending = useRef(false);
  const [showAllPayments, setShowAllPayments] = useState(false);
  const [kind, setKind] = useState<PaymentKind>('single');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [singleDate, setSingleDate] = useState(toInputDate(new Date()));
  const [recurringStartDate, setRecurringStartDate] = useState(toInputDate(new Date()));
  const [type, setType] = useState<PaymentType>('expense');
  const [updatingOccurrenceIds, setUpdatingOccurrenceIds] = useState<Record<string, boolean>>({});
  const paidUpdatesInFlight = useRef(new Set<string>());
  const [expandedMobileDay, setExpandedMobileDay] = useState<string | null>(null);
  const [recurringDeleteTarget, setRecurringDeleteTarget] = useState<PaymentOccurrence | null>(
    null
  );
  const [isRecurringDeleteSubmitting, setIsRecurringDeleteSubmitting] = useState(false);
  const [singleDeleteTarget, setSingleDeleteTarget] = useState<PaymentOccurrence | null>(null);
  const [isSingleDeleteSubmitting, setIsSingleDeleteSubmitting] = useState(false);
  const [editTarget, setEditTarget] = useState<PaymentOccurrence | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editScope, setEditScope] = useState<EditScope>('all');
  const [isEditSubmitting, setIsEditSubmitting] = useState(false);
  const [daySummaryTarget, setDaySummaryTarget] = useState<DaySummaryTarget | null>(null);
  const [showAllDaySummaryPayments, setShowAllDaySummaryPayments] = useState(false);
  const [mobileBudgetView, setMobileBudgetView] = useState<MobileBudgetView>('weekly');
  const [mobileWeekAnchor, setMobileWeekAnchor] = useState<string>(toInputDate(new Date()));
  const [refreshTick, setRefreshTick] = useState(0);
  const hasLoadedBudget = useRef(false);

  const requestVersion = useRef(0);
  const pendingWrites = useRef(0);
  const deferredRefresh = useRef(false);
  const beginWrite = () => {
    pendingWrites.current += 1;
    requestVersion.current += 1;
  };
  const finishWrite = () => {
    pendingWrites.current -= 1;
    if (!pendingWrites.current && (deferredRefresh.current || !hasLoadedBudget.current)) {
      deferredRefresh.current = false;
      setRefreshTick((current) => current + 1);
    }
  };
  useRefreshOnPageActivation('monthly-budget', () => {
    if (pendingWrites.current) deferredRefresh.current = true;
    else setRefreshTick((current) => current + 1);
  });

  useEffect(() => {
    let active = true;
    const version = ++requestVersion.current;
    const fetchBudgetData = async () => {
      try {
        if (!hasLoadedBudget.current) setIsLoading(true);
        const response = await apiClient.get('/api/budget');
        if (!active || version !== requestVersion.current) return;

        setPayDay(response.data.payDay ?? 28);
        const parsedPayments = response.data.payments as PaymentItem[];

        try {
          if (Array.isArray(parsedPayments)) {
            const migrated = parsedPayments
              .map((payment) => normalizePayment(payment))
              .filter((payment): payment is PaymentItem => payment !== null);
            setPayments(migrated);
          }
        } catch (parseError) {
          console.error('Failed to parse budget payments', parseError);
          toast.error('Failed to load budget payments.');
        }
      } catch (requestError: any) {
        if (!active || version !== requestVersion.current) return;
        console.error('Failed to fetch budget data', requestError);
        toast.error(requestError.response?.data?.error || 'Failed to load budget data.');
      } finally {
        if (active && version === requestVersion.current) {
          hasLoadedBudget.current = true;
          setIsLoading(false);
        }
      }
    };

    fetchBudgetData();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  useEffect(() => {
    const paymentsListCard = paymentsListCardRef.current;
    const paymentsCalendarCard = paymentsCalendarCardRef.current;
    if (!paymentsListCard || !paymentsCalendarCard) return undefined;

    const syncPaymentsCardHeight = () => {
      const calendarHeight = paymentsCalendarCard.getBoundingClientRect().height;
      if (window.innerWidth > 768 && calendarHeight > 0) {
        paymentsListCard.style.setProperty('--payments-calendar-max-height', `${calendarHeight}px`);
      } else {
        paymentsListCard.style.removeProperty('--payments-calendar-max-height');
      }
    };

    const resizeObserver = new ResizeObserver(syncPaymentsCardHeight);
    resizeObserver.observe(paymentsCalendarCard);
    window.addEventListener('resize', syncPaymentsCardHeight);
    syncPaymentsCardHeight();

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', syncPaymentsCardHeight);
    };
  }, []);

  const period = useMemo(
    () => getPayPeriod(parseInputDate(anchorDate), payDay),
    [anchorDate, payDay]
  );

  const paymentsInPeriod = useMemo(() => {
    const occurrences: PaymentOccurrence[] = [];

    payments.forEach((payment) => {
      if (payment.kind === 'single') {
        const paymentDate = parseInputDate(payment.date);
        if (paymentDate >= period.start && paymentDate <= period.end) {
          occurrences.push(toPaymentOccurrence(payment, payment.date));
        }
        return;
      }

      occurrences.push(...getRecurringOccurrencesInPeriod(payment, period.start, period.end));
    });

    return occurrences.sort((a, b) => {
      const dateDifference = parseInputDate(a.date).getTime() - parseInputDate(b.date).getTime();

      if (dateDifference !== 0) {
        return dateDifference;
      }

      if (a.type !== b.type) {
        return a.type === 'income' ? -1 : 1;
      }

      return b.amount - a.amount;
    });
  }, [payments, period]);

  const totals = useMemo(() => {
    const income = paymentsInPeriod
      .filter((payment) => payment.type === 'income')
      .reduce((sum, payment) => sum + payment.amount, 0);
    const expenses = paymentsInPeriod
      .filter((payment) => payment.type === 'expense')
      .reduce((sum, payment) => sum + payment.amount, 0);

    const outstandingExpenses = paymentsInPeriod
      .filter((payment) => payment.type === 'expense' && !payment.isPaid)
      .reduce((sum, payment) => sum + payment.amount, 0);

    return { income, expenses, balance: income - expenses, outstandingExpenses };
  }, [paymentsInPeriod]);

  const visiblePaymentsInPeriod = useMemo(
    () =>
      showAllPayments ? paymentsInPeriod : paymentsInPeriod.filter((payment) => !payment.isPaid),
    [paymentsInPeriod, showAllPayments]
  );
  const hasPaidPaymentsInPeriod = useMemo(
    () => paymentsInPeriod.some((payment) => payment.isPaid),
    [paymentsInPeriod]
  );

  const paymentsByDay = useMemo(() => {
    return paymentsInPeriod.reduce<Record<string, PaymentOccurrence[]>>((acc, payment) => {
      const key = payment.date;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(payment);
      return acc;
    }, {});
  }, [paymentsInPeriod]);

  const months = useMemo(() => getMonthsInRange(period.start, period.end), [period]);
  const mobileWeekDays = useMemo(() => {
    const selectedDate = parseInputDate(mobileWeekAnchor);
    const clampedDate =
      selectedDate < period.start
        ? period.start
        : selectedDate > period.end
          ? period.end
          : selectedDate;
    const weekStart = getWeekStart(clampedDate);

    return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  }, [mobileWeekAnchor, period]);
  const mobileWeekStart = mobileWeekDays[0];
  const mobileWeekEnd = mobileWeekDays[mobileWeekDays.length - 1];
  const firstPeriodWeekStart = getWeekStart(period.start);
  const canGoToPreviousWeek = mobileWeekStart > firstPeriodWeekStart;
  const canGoToNextWeek = addDays(mobileWeekStart, 7) <= period.end;

  const resetPaymentForm = () => {
    setTitle('');
    setAmount('');
    setSingleDate(toInputDate(new Date()));
    setRecurringStartDate(toInputDate(new Date()));
    setKind('single');
    setType('expense');
  };

  const handleAddPayment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (addPaymentPending.current) return;
    const parsedAmount = Number(amount);

    if (!title.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('Please enter a valid payment title and amount.');
      return;
    }

    addPaymentPending.current = true;
    setIsAddSubmitting(true);
    beginWrite();
    try {
      const selectedPaymentDate = kind === 'single' ? singleDate : recurringStartDate;
      const payload =
        kind === 'single'
          ? {
              title: title.trim(),
              amount: parsedAmount,
              date: singleDate,
              type,
              kind: 'single',
            }
          : {
              title: title.trim(),
              amount: parsedAmount,
              type,
              kind: 'recurring',
              startDate: recurringStartDate,
            };

      const response = await apiClient.post('/api/budget/payments', payload);

      const savedPayment = response.data.payment;
      const nextPayment = normalizePayment(savedPayment);

      if (!nextPayment) {
        throw new Error('Failed to parse saved payment.');
      }

      setPayments((current) => [
        nextPayment,
        ...current.filter((payment) => payment.id !== nextPayment.id),
      ]);
      toast.success(
        kind === 'single'
          ? `${title.trim()} added for ${formatShortDateDisplay(parseInputDate(selectedPaymentDate))}.`
          : `${title.trim()} starts on ${formatShortDateDisplay(parseInputDate(selectedPaymentDate))}.`
      );
      resetPaymentForm();
      setIsAddPaymentModalOpen(false);
    } catch (requestError: any) {
      console.error('Failed to save payment', requestError);
      toast.error(requestError.response?.data?.error || 'Failed to save payment.');
    } finally {
      addPaymentPending.current = false;
      setIsAddSubmitting(false);
      finishWrite();
    }
  };

  const handleOpenAddPaymentModal = () => {
    setIsAddPaymentModalOpen(true);
  };

  const handleOpenRecurringDeleteModal = (payment: PaymentOccurrence) => {
    setRecurringDeleteTarget(payment);
  };

  const handleOpenEditModal = (payment: PaymentOccurrence) => {
    setEditTarget(payment);
    setEditAmount(payment.amount.toFixed(2));
    setEditScope(payment.kind === 'recurring' ? 'single-instance' : 'all');
  };

  const handleCloseEditModal = () => {
    if (!isEditSubmitting) {
      setEditTarget(null);
      setEditAmount('');
      setEditScope('all');
    }
  };

  const handleOpenSingleDeleteModal = (payment: PaymentOccurrence) => {
    setSingleDeleteTarget(payment);
  };

  const handleCloseSingleDeleteModal = () => {
    if (!isSingleDeleteSubmitting) {
      setSingleDeleteTarget(null);
    }
  };

  const handleConfirmSingleDelete = async () => {
    if (!singleDeleteTarget) {
      return;
    }

    beginWrite();
    try {
      setIsSingleDeleteSubmitting(true);

      await apiClient.delete(`/api/budget/payments/${singleDeleteTarget.sourceId}`);

      setPayments((current) =>
        current.filter((payment) => payment.id !== singleDeleteTarget.sourceId)
      );
      toast.success('Payment removed.');
      setSingleDeleteTarget(null);
    } catch (requestError: any) {
      console.error('Failed to delete payment', requestError);
      toast.error(requestError.response?.data?.error || 'Failed to delete payment.');
    } finally {
      finishWrite();
      setIsSingleDeleteSubmitting(false);
    }
  };

  const handleCloseRecurringDeleteModal = () => {
    if (!isRecurringDeleteSubmitting) {
      setRecurringDeleteTarget(null);
    }
  };

  const handleRecurringDeleteChoice = async (mode: 'all' | 'this-and-future') => {
    if (!recurringDeleteTarget) {
      return;
    }

    beginWrite();
    try {
      setIsRecurringDeleteSubmitting(true);

      if (mode === 'all') {
        await apiClient.delete(`/api/budget/payments/${recurringDeleteTarget.sourceId}`);

        setPayments((current) =>
          current.filter((payment) => payment.id !== recurringDeleteTarget.sourceId)
        );
        toast.success('Recurring payment removed completely.');
      } else {
        const response = await apiClient.patch(
          `/api/budget/payments/${recurringDeleteTarget.sourceId}/recurring-end`,
          { fromDate: recurringDeleteTarget.date }
        );

        if (response.data.deleted) {
          setPayments((current) =>
            current.filter((payment) => payment.id !== recurringDeleteTarget.sourceId)
          );
          toast.success('Recurring payment removed completely.');
        } else {
          const updatedPayment = normalizePayment(response.data.payment);
          if (!updatedPayment || updatedPayment.kind !== 'recurring') {
            throw new Error('Failed to parse updated payment.');
          }
          setPayments((current) =>
            current.map((payment) =>
              payment.id === recurringDeleteTarget.sourceId && payment.kind === 'recurring'
                ? updatedPayment
                : payment
            )
          );
          toast.success(
            `${recurringDeleteTarget.title} will now stop after ${formatShortDateDisplay(parseInputDate(updatedPayment.endDate))}.`
          );
        }
      }

      setRecurringDeleteTarget(null);
    } catch (requestError: any) {
      console.error('Failed to update recurring payment', requestError);
      toast.error(requestError.response?.data?.error || 'Failed to update recurring payment.');
    } finally {
      finishWrite();
      setIsRecurringDeleteSubmitting(false);
    }
  };

  const handleToggleOccurrencePaid = async (payment: PaymentOccurrence) => {
    if (paidUpdatesInFlight.current.has(payment.id)) return;
    paidUpdatesInFlight.current.add(payment.id);
    setUpdatingOccurrenceIds((current) => ({ ...current, [payment.id]: true }));
    beginWrite();
    try {
      await apiClient.patch(`/api/budget/payments/${payment.sourceId}/paid`, {
        date: payment.date,
        paid: !payment.isPaid,
      });

      setPayments((current) =>
        current.map((existingPayment) => {
          if (existingPayment.id !== payment.sourceId) return existingPayment;
          if (
            existingPayment.kind === 'recurring' &&
            existingPayment.endDate &&
            payment.date > existingPayment.endDate
          ) {
            return existingPayment;
          }
          const paidDates = new Set(existingPayment.paidDates);
          if (!payment.isPaid) paidDates.add(payment.date);
          else paidDates.delete(payment.date);
          return { ...existingPayment, paidDates: Array.from(paidDates) };
        })
      );

      toast.success(
        !payment.isPaid
          ? `${payment.title} marked as paid for ${formatShortDateDisplay(parseInputDate(payment.date))}.`
          : `${payment.title} marked as unpaid for ${formatShortDateDisplay(parseInputDate(payment.date))}.`
      );
    } catch (requestError: any) {
      console.error('Failed to update paid status', requestError);
      toast.error(requestError.response?.data?.error || 'Failed to update paid status.');
    } finally {
      finishWrite();
      paidUpdatesInFlight.current.delete(payment.id);
      setUpdatingOccurrenceIds((current) => {
        const next = { ...current };
        delete next[payment.id];
        return next;
      });
    }
  };

  const handleSubmitEditAmount = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!editTarget) {
      return;
    }

    const parsedAmount = Number(editAmount);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('Please enter a valid payment amount.');
      return;
    }

    beginWrite();
    try {
      setIsEditSubmitting(true);

      const response = await apiClient.patch(`/api/budget/payments/${editTarget.sourceId}`, {
        amount: parsedAmount,
        scope: editTarget.kind === 'recurring' ? editScope : 'all',
        date: editTarget.date,
      });
      const updatedPayment = normalizePayment(response.data.payment);

      if (!updatedPayment) {
        throw new Error('Failed to parse updated payment.');
      }

      setPayments((current) =>
        current.map((payment) => (payment.id === editTarget.sourceId ? updatedPayment : payment))
      );
      toast.success(`${editTarget.title} amount updated.`);
      setEditTarget(null);
      setEditAmount('');
      setEditScope('all');
    } catch (requestError: any) {
      console.error('Failed to update payment amount', requestError);
      toast.error(requestError.response?.data?.error || 'Failed to update payment amount.');
    } finally {
      finishWrite();
      setIsEditSubmitting(false);
    }
  };

  const handleCloseAddPaymentModal = () => {
    if (addPaymentPending.current) return;
    resetPaymentForm();
    setIsAddPaymentModalOpen(false);
  };

  const handleCloseDaySummaryModal = () => {
    setDaySummaryTarget(null);
    setShowAllDaySummaryPayments(false);
  };

  const visibleDaySummaryPayments = useMemo(
    () =>
      daySummaryTarget
        ? showAllDaySummaryPayments
          ? daySummaryTarget.payments
          : daySummaryTarget.payments.filter((payment) => !payment.isPaid)
        : [],
    [daySummaryTarget, showAllDaySummaryPayments]
  );
  const hasPaidDaySummaryPayments = useMemo(
    () => Boolean(daySummaryTarget?.payments.some((payment) => payment.isPaid)),
    [daySummaryTarget]
  );

  const goToPreviousPayPeriod = () => {
    const previousPeriod = getPayPeriod(addDays(period.start, -1), payDay);
    const previousPeriodStart = toInputDate(previousPeriod.start);
    setAnchorDate(previousPeriodStart);
    setMobileWeekAnchor(previousPeriodStart);
    setExpandedMobileDay(null);
  };

  const goToNextPayPeriod = () => {
    const nextPeriodStart = toInputDate(addDays(period.end, 1));
    setAnchorDate(nextPeriodStart);
    setMobileWeekAnchor(nextPeriodStart);
    setExpandedMobileDay(null);
  };

  const goToPreviousWeek = () => {
    if (!canGoToPreviousWeek) {
      return;
    }

    setMobileWeekAnchor(toInputDate(addDays(mobileWeekStart, -7)));
    setExpandedMobileDay(null);
  };

  const goToNextWeek = () => {
    if (!canGoToNextWeek) {
      return;
    }

    setMobileWeekAnchor(toInputDate(addDays(mobileWeekStart, 7)));
    setExpandedMobileDay(null);
  };

  return (
    <section
      className="page-container monthly-budget-page"
      aria-labelledby="monthly-budget-heading"
    >
      <header className="page-heading">
        <div>
          <span className="page-eyebrow">A little space for you</span>
          <h1 id="monthly-budget-heading">Monthly budget</h1>
          <p>Plan what’s coming in and going out, one pay period at a time.</p>
        </div>
        <PiggyBank size={34} aria-hidden="true" />
      </header>
      <div className="pay-period-navigation">
        <button
          type="button"
          className="pay-period-chevron"
          onClick={goToPreviousPayPeriod}
          aria-label="Go to previous pay period"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="pay-period-pill">
          {formatShortDateDisplay(period.start)} to {formatShortDateDisplay(period.end)}
        </div>
        <button
          type="button"
          className="pay-period-chevron"
          onClick={goToNextPayPeriod}
          aria-label="Go to next pay period"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="budget-summary">
        <div className="budget-stat-card">
          <h2>Balance</h2>
          <p>{formatCurrency(totals.balance)}</p>
        </div>
        <div className="budget-stat-card">
          <h2>Outstanding Expenses</h2>
          <p>{formatCurrency(totals.outstandingExpenses)}</p>
        </div>
      </div>

      <div className="budget-views">
        <div className="budget-mobile-tabs" role="tablist" aria-label="Monthly budget views">
          <button
            type="button"
            id="weekly-view-tab"
            role="tab"
            aria-selected={mobileBudgetView === 'weekly'}
            aria-controls="weekly-view-panel"
            tabIndex={mobileBudgetView === 'weekly' ? 0 : -1}
            onClick={() => setMobileBudgetView('weekly')}
          >
            Weekly View
          </button>
          <button
            type="button"
            id="payments-in-period-tab"
            role="tab"
            aria-selected={mobileBudgetView === 'payments'}
            aria-controls="payments-in-period-panel"
            tabIndex={mobileBudgetView === 'payments' ? 0 : -1}
            onClick={() => setMobileBudgetView('payments')}
          >
            Payments in Period
          </button>
        </div>

        <section
          id="weekly-view-panel"
          className={`mobile-week-card${mobileBudgetView === 'weekly' ? ' is-mobile-active' : ''}`}
          role="tabpanel"
          aria-labelledby="weekly-view-tab"
        >
          <div className="payments-calendar-header">
            <h2>Weekly View</h2>
            <button
              type="button"
              className="open-payment-modal-btn"
              onClick={handleOpenAddPaymentModal}
            >
              Add Payment
            </button>
          </div>
          <div className="week-navigation" aria-label="Weekly view navigation">
            <button
              type="button"
              className="week-navigation-button"
              onClick={goToPreviousWeek}
              disabled={!canGoToPreviousWeek}
              aria-label="Show previous week"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="week-navigation-label" aria-live="polite">
              <span>Week</span>
              <strong>
                {formatShortDateDisplay(mobileWeekStart)} to {formatShortDateDisplay(mobileWeekEnd)}
              </strong>
            </div>
            <button
              type="button"
              className="week-navigation-button"
              onClick={goToNextWeek}
              disabled={!canGoToNextWeek}
              aria-label="Show next week"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="mobile-week-grid">
            {mobileWeekDays.map((day) => {
              const key = toInputDate(day);
              const dayPayments = paymentsByDay[key] ?? [];
              const inPayPeriod = day >= period.start && day <= period.end;
              const isExpanded = expandedMobileDay === key;
              const visiblePayments = isExpanded ? dayPayments : dayPayments.slice(0, 3);
              const canExpand = dayPayments.length > 3;

              return (
                <button
                  type="button"
                  key={key}
                  className={`mobile-week-day${inPayPeriod ? ' in-period' : ''}${isExpanded ? ' is-expanded' : ''}${canExpand ? ' is-clickable' : ''}`}
                  onClick={() => {
                    if (canExpand) {
                      setExpandedMobileDay((current) => (current === key ? null : key));
                    }
                  }}
                  aria-expanded={canExpand ? isExpanded : undefined}
                >
                  <span className="mobile-week-day-label">{formatDayLabel(day)}</span>
                  <span className="mobile-week-date">{day.getDate()}</span>
                  {dayPayments.length === 0 ? (
                    <span className="mobile-week-empty">No payments</span>
                  ) : (
                    visiblePayments.map((payment) => (
                      <span
                        key={payment.id}
                        className={`calendar-payment ${payment.type}${payment.isPaid ? ' paid' : ''}`}
                      >
                        {payment.title} ({formatCurrency(payment.amount)})
                      </span>
                    ))
                  )}
                  {canExpand && (
                    <span className="calendar-more">
                      {isExpanded ? 'Show less' : `+${dayPayments.length - 3} more`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section
          id="payments-in-period-panel"
          className={`payments-list-card${mobileBudgetView === 'payments' ? ' is-mobile-active' : ''}`}
          ref={paymentsListCardRef}
          role="tabpanel"
          aria-labelledby="payments-in-period-tab"
        >
          <div className="payments-list-card-header">
            <h2>Payments In Period</h2>
            <button
              type="button"
              className="payments-visibility-btn"
              onClick={() => {
                if (hasPaidPaymentsInPeriod) {
                  setShowAllPayments((current) => !current);
                }
              }}
              aria-pressed={showAllPayments}
              aria-label={showAllPayments ? 'Show unpaid payments only' : 'Show all payments'}
              title={showAllPayments ? 'Show unpaid only' : 'View all payments'}
              disabled={!hasPaidPaymentsInPeriod}
            >
              {showAllPayments ? (
                <EyeSlash size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="payments-list-card-summary">
            <div>
              <h3>Income</h3>
              <p>{formatCurrency(totals.income)}</p>
            </div>
            <div>
              <h3>Expenses</h3>
              <p>{formatCurrency(totals.expenses)}</p>
            </div>
          </div>

          {isLoading ? (
            <p className="empty-state">Loading budget data...</p>
          ) : visiblePaymentsInPeriod.length === 0 ? (
            <p className="empty-state">
              {showAllPayments
                ? 'No payments in this pay period yet.'
                : 'No unpaid payments in this pay period.'}
            </p>
          ) : (
            <ul>
              {visiblePaymentsInPeriod.map((payment) => (
                <li key={payment.id}>
                  <div className={payment.isPaid ? 'payment-details paid' : 'payment-details'}>
                    <strong>{payment.title}</strong>
                    {payment.kind === 'recurring' && (
                      <span className="payment-recurring-badge">Recurring monthly</span>
                    )}
                    <span>{formatShortDateDisplay(parseInputDate(payment.date))}</span>
                  </div>
                  <div>
                    <span className={`payment-type ${payment.type}`}>{payment.type}</span>
                    {payment.isPaid && <span className="payment-paid-badge">Paid</span>}
                    <strong>{formatCurrency(payment.amount)}</strong>
                    <div className="payment-action-row">
                      <button
                        type="button"
                        className="secondary-action-btn payment-edit-btn"
                        onClick={() => handleOpenEditModal(payment)}
                        aria-label={`Edit ${payment.title}`}
                      >
                        <PencilSquare size={14} />
                      </button>
                      <button
                        type="button"
                        className={
                          payment.isPaid
                            ? 'secondary-action-btn payment-status-btn unpaid'
                            : 'payment-status-btn paid'
                        }
                        onClick={() => handleToggleOccurrencePaid(payment)}
                        disabled={!!updatingOccurrenceIds[payment.id]}
                        aria-label={
                          updatingOccurrenceIds[payment.id]
                            ? `Saving ${payment.title}`
                            : payment.isPaid
                              ? `Mark ${payment.title} as unpaid`
                              : `Mark ${payment.title} as paid`
                        }
                      >
                        {updatingOccurrenceIds[payment.id] ? (
                          'Saving...'
                        ) : payment.isPaid ? (
                          <QuestionLg size={14} />
                        ) : (
                          <CheckLg size={14} />
                        )}
                      </button>
                      <button
                        type="button"
                        className="payment-delete-btn"
                        onClick={() =>
                          payment.kind === 'recurring'
                            ? handleOpenRecurringDeleteModal(payment)
                            : handleOpenSingleDeleteModal(payment)
                        }
                        aria-label={
                          payment.kind === 'recurring'
                            ? 'Delete recurring payment'
                            : 'Delete payment'
                        }
                      >
                        <Trash size={14} />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="payments-calendar-card" ref={paymentsCalendarCardRef}>
          <div className="payments-calendar-header">
            <h2>Payments Calendar</h2>
            <button
              type="button"
              className="open-payment-modal-btn"
              onClick={handleOpenAddPaymentModal}
            >
              Add Payment
            </button>
          </div>
          <div className="calendar-months">
            {months.map(({ year, month }) => (
              <div className="calendar-month" key={`${year}-${month}`}>
                <h3>{monthLabel(year, month)}</h3>
                <div className="calendar-grid">
                  {DAY_NAMES.map((name) => (
                    <div className="calendar-day-name" key={name}>
                      {name}
                    </div>
                  ))}
                  {getVisibleMonthGrid(year, month, period.start, period.end, paymentsByDay).map(
                    (cellDate) => {
                      const key = toInputDate(cellDate);
                      const inCurrentMonth = cellDate.getMonth() === month;
                      const inPayPeriod = cellDate >= period.start && cellDate <= period.end;
                      const dayPayments = paymentsByDay[key] ?? [];
                      const isAnchorDate = key === anchorDate;

                      return (
                        <div className="calendar-day-wrapper" key={`${year}-${month}-${key}`}>
                          <button
                            type="button"
                            className={`calendar-day${inCurrentMonth ? '' : ' muted'}${inPayPeriod ? ' in-period' : ''}${isAnchorDate ? ' is-selected' : ''}`}
                            onClick={() => setAnchorDate(key)}
                            aria-pressed={isAnchorDate}
                            aria-label={`View pay period containing ${formatShortDateDisplay(cellDate)}`}
                          >
                            <span className="calendar-date-number">{cellDate.getDate()}</span>
                            {dayPayments.slice(0, 2).map((payment) => (
                              <span
                                key={payment.id}
                                className={`calendar-payment ${payment.type}${payment.isPaid ? ' paid' : ''}`}
                              >
                                {payment.title} ({formatCurrency(payment.amount)})
                              </span>
                            ))}
                            {dayPayments.length > 2 && (
                              <span className="calendar-more">+{dayPayments.length - 2} more</span>
                            )}
                          </button>
                          {dayPayments.length > 0 && (
                            <button
                              type="button"
                              className="calendar-summary-btn"
                              onClick={() => {
                                setDaySummaryTarget({
                                  date: key,
                                  payments: dayPayments,
                                });
                                setShowAllDaySummaryPayments(false);
                              }}
                              aria-label={`View all payments for ${formatShortDateDisplay(cellDate)}`}
                            >
                              View day
                            </button>
                          )}
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {isAddPaymentModalOpen && (
        <div
          className="payment-modal-backdrop"
          role="presentation"
          onClick={handleCloseAddPaymentModal}
        >
          <div
            className="payment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-payment-heading"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payment-modal-header">
              <h2 id="add-payment-heading">Add Payment</h2>
            </div>

            <form className="payment-form" onSubmit={handleAddPayment}>
              <input
                type="text"
                aria-label="Payment name"
                placeholder="Name"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />
              <input
                type="number"
                aria-label="Payment amount"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                placeholder="Amount"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />

              <SelectField
                aria-label="Payment type"
                value={type}
                onChange={(event) => setType(event.target.value as PaymentType)}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </SelectField>

              <SelectField
                aria-label="Payment recurrence"
                value={kind}
                onChange={(event) => setKind(event.target.value as PaymentKind)}
              >
                <option value="single">Single</option>
                <option value="recurring">Recurring</option>
              </SelectField>

              {kind === 'single' && (
                <input
                  type="date"
                  aria-label="Payment date"
                  value={singleDate}
                  onChange={(event) => setSingleDate(event.target.value)}
                  required
                />
              )}
              {kind === 'recurring' && (
                <input
                  type="date"
                  aria-label="Recurring payment start date"
                  value={recurringStartDate}
                  onChange={(event) => setRecurringStartDate(event.target.value)}
                  required
                />
              )}
              <div className="payment-modal-actions">
                <button
                  type="button"
                  className="secondary-action-btn"
                  onClick={handleCloseAddPaymentModal}
                  disabled={isAddSubmitting}
                >
                  Cancel
                </button>
                <button type="submit" disabled={isAddSubmitting}>
                  {isAddSubmitting ? 'Saving...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editTarget && (
        <div className="payment-modal-backdrop" role="presentation" onClick={handleCloseEditModal}>
          <div
            className="payment-modal recurring-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-payment-heading"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payment-modal-header">
              <h2 id="edit-payment-heading">Edit Payment Amount</h2>
            </div>
            <div className="recurring-delete-copy">
              <p>
                Update <strong>{editTarget.title}</strong> for{' '}
                <strong>{formatShortDateDisplay(parseInputDate(editTarget.date))}</strong>.
              </p>
              {editTarget.kind === 'recurring' && (
                <p>
                  Choose whether to update only this occurrence, this and future occurrences, or the
                  whole series.
                </p>
              )}
            </div>
            <form className="payment-form edit-payment-form" onSubmit={handleSubmitEditAmount}>
              <input
                type="number"
                aria-label="Payment amount"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                placeholder="Amount"
                value={editAmount}
                onChange={(event) => setEditAmount(event.target.value)}
                required
              />
              {editTarget.kind === 'recurring' && (
                <SelectField
                  aria-label="Apply amount change to"
                  value={editScope}
                  onChange={(event) => setEditScope(event.target.value as EditScope)}
                >
                  <option value="single-instance">Single Instance</option>
                  <option value="this-and-future">This and Future</option>
                  <option value="all">All Instances</option>
                </SelectField>
              )}
              <div className="payment-modal-actions">
                <button
                  type="button"
                  className="secondary-action-btn"
                  onClick={handleCloseEditModal}
                  disabled={isEditSubmitting}
                >
                  Cancel
                </button>
                <button type="submit" disabled={isEditSubmitting}>
                  {isEditSubmitting ? 'Saving...' : 'Save Amount'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {recurringDeleteTarget && (
        <div
          className="payment-modal-backdrop"
          role="presentation"
          onClick={handleCloseRecurringDeleteModal}
        >
          <div
            className="payment-modal recurring-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="recurring-delete-heading"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payment-modal-header">
              <h2 id="recurring-delete-heading">Remove Recurring Payment</h2>
            </div>
            <div className="recurring-delete-copy">
              <p>
                Choose how to remove <strong>{recurringDeleteTarget.title}</strong> from{' '}
                <strong>
                  {formatShortDateDisplay(parseInputDate(recurringDeleteTarget.date))}
                </strong>
                .
              </p>
            </div>
            <div className="payment-modal-actions recurring-delete-actions">
              <button
                type="button"
                className="secondary-action-btn"
                onClick={handleCloseRecurringDeleteModal}
                disabled={isRecurringDeleteSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="secondary-action-btn"
                onClick={() => handleRecurringDeleteChoice('this-and-future')}
                disabled={isRecurringDeleteSubmitting}
              >
                {isRecurringDeleteSubmitting ? 'Saving...' : 'Remove This and Future'}
              </button>
              <button
                type="button"
                className="danger-action-btn"
                onClick={() => handleRecurringDeleteChoice('all')}
                disabled={isRecurringDeleteSubmitting}
              >
                {isRecurringDeleteSubmitting ? 'Saving...' : 'Remove All'}
              </button>
            </div>
          </div>
        </div>
      )}

      {singleDeleteTarget && (
        <div
          className="payment-modal-backdrop"
          role="presentation"
          onClick={handleCloseSingleDeleteModal}
        >
          <div
            className="payment-modal recurring-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="single-delete-heading"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payment-modal-header">
              <h2 id="single-delete-heading">Remove Payment</h2>
            </div>
            <div className="recurring-delete-copy">
              <p>
                Remove <strong>{singleDeleteTarget.title}</strong> on{' '}
                <strong>{formatShortDateDisplay(parseInputDate(singleDeleteTarget.date))}</strong>?
              </p>
            </div>
            <div className="payment-modal-actions recurring-delete-actions">
              <button
                type="button"
                className="secondary-action-btn"
                onClick={handleCloseSingleDeleteModal}
                disabled={isSingleDeleteSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-action-btn"
                onClick={handleConfirmSingleDelete}
                disabled={isSingleDeleteSubmitting}
              >
                {isSingleDeleteSubmitting ? 'Removing...' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

      {daySummaryTarget && (
        <div
          className="payment-modal-backdrop"
          role="presentation"
          onClick={handleCloseDaySummaryModal}
        >
          <div
            className="payment-modal day-summary-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="day-summary-heading"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="payment-modal-header">
              <h2 id="day-summary-heading">
                Payments for {formatShortDateDisplay(parseInputDate(daySummaryTarget.date))}
              </h2>
              <button
                type="button"
                className="payments-visibility-btn"
                onClick={() => {
                  if (hasPaidDaySummaryPayments) {
                    setShowAllDaySummaryPayments((current) => !current);
                  }
                }}
                aria-pressed={showAllDaySummaryPayments}
                aria-label={
                  showAllDaySummaryPayments ? 'Show unpaid payments only' : 'Show all payments'
                }
                title={showAllDaySummaryPayments ? 'Show unpaid only' : 'View all payments'}
                disabled={!hasPaidDaySummaryPayments}
              >
                {showAllDaySummaryPayments ? (
                  <EyeSlash size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>
            {visibleDaySummaryPayments.length === 0 ? (
              <p className="empty-state">
                {showAllDaySummaryPayments
                  ? 'No payments for this day.'
                  : 'No unpaid payments for this day.'}
              </p>
            ) : (
              <div className="day-summary-list">
                {visibleDaySummaryPayments.map((payment) => (
                  <div key={`${payment.id}-summary`} className="day-summary-item">
                    <div className={payment.isPaid ? 'payment-details paid' : 'payment-details'}>
                      <strong>{payment.title}</strong>
                      {payment.kind === 'recurring' && (
                        <span className="payment-recurring-badge">Recurring monthly</span>
                      )}
                      <span>{formatShortDateDisplay(parseInputDate(payment.date))}</span>
                    </div>
                    <div>
                      <span className={`payment-type ${payment.type}`}>{payment.type}</span>
                      {payment.isPaid && <span className="payment-paid-badge">Paid</span>}
                      <strong>{formatCurrency(payment.amount)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="payment-modal-actions">
              <button
                type="button"
                className="secondary-action-btn"
                onClick={handleCloseDaySummaryModal}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default MonthlyBudgetPage;
