import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ClockHistory, Trash } from 'react-bootstrap-icons';
import toast from 'react-hot-toast';

import { apiClient } from '../helpers/auth';
import { useRefreshOnPageActivation } from '../helpers/page-refresh';
import {
  addDays,
  formatDateDisplay,
  formatHours,
  formatWeekdayLabel,
  getWeekStart,
  parseInputDate,
  toInputDate,
} from '../helpers/helper';
import { TimeLog } from '../interfaces/TimeLog';

import '../assets/styles/planner-sections.css';
import '../assets/styles/time-logs.css';

function TimeLogsPage() {
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [durationHours, setDurationHours] = useState('');
  const [date, setDate] = useState(toInputDate(new Date()));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isWeekSummaryOpen, setIsWeekSummaryOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const hasLoaded = useRef(false);
  const requestVersion = useRef(0);
  const pendingWrites = useRef(0);

  useRefreshOnPageActivation('time-logs', () => {
    if (!pendingWrites.current) setRefreshTick((current) => current + 1);
  });

  useEffect(() => {
    let active = true;
    const version = ++requestVersion.current;
    const fetchTimeLogs = async () => {
      try {
        if (!hasLoaded.current) setIsLoading(true);
        setError(null);
        const response = await apiClient.get('/api/time-logs');
        if (!active || version !== requestVersion.current) return;

        const parsedLogs = Array.isArray(response.data.timeLogs) ? response.data.timeLogs : [];
        setTimeLogs(
          parsedLogs.map((log: any) => ({
            id: log._id || log.id,
            title: log.title,
            durationHours: log.durationHours,
            date: log.date,
          }))
        );
      } catch (requestError: any) {
        if (!active || version !== requestVersion.current) return;
        console.error('Failed to fetch time logs', requestError);
        setError(requestError.response?.data?.error || 'Failed to load time logs.');
      } finally {
        if (active && version === requestVersion.current) {
          hasLoaded.current = true;
          setIsLoading(false);
        }
      }
    };

    fetchTimeLogs();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const groupedLogs = useMemo(() => {
    const grouped = timeLogs.reduce<Record<string, TimeLog[]>>((acc, log) => {
      if (!acc[log.date]) {
        acc[log.date] = [];
      }
      acc[log.date].push(log);
      return acc;
    }, {});

    return Object.entries(grouped)
      .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
      .map(([groupDate, logs]) => ({
        date: groupDate,
        logs,
        totalHours: logs.reduce((sum, log) => sum + log.durationHours, 0),
      }));
  }, [timeLogs]);

  const selectedDayGroup = useMemo(() => {
    const matchingGroup = groupedLogs.find((group) => group.date === date);

    return (
      matchingGroup || {
        date,
        logs: [],
        totalHours: 0,
      }
    );
  }, [date, groupedLogs]);

  const weekSummary = useMemo(() => {
    const weekStart = getWeekStart(parseInputDate(date));
    const weekDates = Array.from({ length: 7 }, (_, index) =>
      toInputDate(addDays(weekStart, index))
    );
    const logsInWeek = timeLogs.filter((log) => weekDates.includes(log.date));

    return {
      startDate: toInputDate(weekStart),
      endDate: toInputDate(addDays(weekStart, 6)),
      totalHours: logsInWeek.reduce((sum, log) => sum + log.durationHours, 0),
      dayGroups: weekDates.map((weekDate) => {
        const logsForDay = logsInWeek.filter((log) => log.date === weekDate);

        return {
          date: weekDate,
          logs: logsForDay,
          totalHours: logsForDay.reduce((sum, log) => sum + log.durationHours, 0),
        };
      }),
    };
  }, [date, timeLogs]);

  const handleAddTimeLog = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;

    const parsedDuration = Number(durationHours);

    if (
      !title.trim() ||
      title.trim().length > 200 ||
      !Number.isFinite(parsedDuration) ||
      parsedDuration < 0.01
    ) {
      setError('Please enter a valid activity and duration.');
      return;
    }

    pendingWrites.current += 1;
    requestVersion.current += 1;
    try {
      setIsSubmitting(true);
      setError(null);

      const response = await apiClient.post('/api/time-logs', {
        title: title.trim(),
        durationHours: parsedDuration,
        date,
      });

      const savedLog = response.data.timeLog;
      setTimeLogs((current) => [
        {
          id: savedLog._id,
          title: savedLog.title,
          durationHours: savedLog.durationHours,
          date: savedLog.date,
        },
        ...current.filter((log) => log.id !== savedLog._id),
      ]);
      setTitle((current) => (current === title ? '' : current));
      setDurationHours((current) => (current === durationHours ? '' : current));
      toast.success('Time log saved.');
    } catch (requestError: any) {
      console.error('Failed to save time log', requestError);
      toast.error(requestError.response?.data?.error || 'Failed to save time log.');
    } finally {
      setIsSubmitting(false);
      pendingWrites.current -= 1;
      if (!pendingWrites.current) setRefreshTick((current) => current + 1);
    }
  };

  const handleDeleteTimeLog = async (logId: string) => {
    pendingWrites.current += 1;
    requestVersion.current += 1;
    try {
      setError(null);

      await apiClient.delete(`/api/time-logs/${logId}`);

      setTimeLogs((current) => current.filter((log) => log.id !== logId));
      toast.success('Time log deleted.');
    } catch (requestError: any) {
      console.error('Failed to delete time log', requestError);
      toast.error(requestError.response?.data?.error || 'Failed to delete time log.');
    } finally {
      pendingWrites.current -= 1;
      if (!pendingWrites.current) setRefreshTick((current) => current + 1);
    }
  };

  const handleShiftDate = (days: number) => {
    setDate(toInputDate(addDays(parseInputDate(date), days)));
  };

  return (
    <section
      className="page-container planner-section-page time-logs-page"
      aria-labelledby="time-logs-title"
    >
      <header className="page-heading">
        <div>
          <span className="page-eyebrow">A little space for you</span>
          <h1 id="time-logs-title">Time logs</h1>
          <p>Track what you did each day and keep a simple running total.</p>
        </div>
        <ClockHistory size={34} aria-hidden="true" />
      </header>

      <section className="time-log-entry-card">
        <div className="time-log-card-header">
          <h2>Add a time log</h2>
          <p>Capture an activity and how long it took.</p>
        </div>

        <form className="time-log-form" onSubmit={handleAddTimeLog}>
          <label className="visually-hidden" htmlFor="time-log-activity">
            Activity
          </label>
          <input
            id="time-log-activity"
            maxLength={200}
            type="text"
            placeholder="Activity"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
          <label className="visually-hidden" htmlFor="time-log-hours">
            Hours
          </label>
          <input
            id="time-log-hours"
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            placeholder="Hours"
            value={durationHours}
            onChange={(event) => setDurationHours(event.target.value)}
            required
          />
          <label className="visually-hidden" htmlFor="time-log-date">
            Date
          </label>
          <input
            id="time-log-date"
            type="date"
            value={date}
            onChange={(event) => {
              if (event.target.value) setDate(event.target.value);
            }}
            required
          />
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Add Log'}
          </button>
        </form>

        {error && <p className="time-log-error">{error}</p>}
      </section>

      <section className="time-log-list-card">
        {isLoading ? (
          <p className="time-log-empty">Loading time logs...</p>
        ) : (
          <>
            <section className="time-log-day-card" key={selectedDayGroup.date}>
              <div className="time-log-day-header">
                <button
                  type="button"
                  className="time-log-date-btn"
                  onClick={() => handleShiftDate(-1)}
                  aria-label="Previous date"
                >
                  <ChevronLeft size={16} />
                </button>
                <h2>{formatDateDisplay(selectedDayGroup.date)}</h2>
                <button
                  type="button"
                  className="time-log-date-btn"
                  onClick={() => handleShiftDate(1)}
                  aria-label="Next date"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              {selectedDayGroup.logs.length === 0 ? (
                <p className="time-log-empty">No time logs for this date yet.</p>
              ) : (
                <>
                  <ul className="time-log-list">
                    {selectedDayGroup.logs.map((log) => (
                      <li key={log.id}>
                        <div className="time-log-item-copy">
                          <span>{formatHours(log.durationHours)}</span>
                          <strong>{log.title}</strong>
                        </div>
                        <button
                          type="button"
                          className="time-log-delete-btn"
                          onClick={() => handleDeleteTimeLog(log.id)}
                          aria-label={`Delete ${log.title} time log`}
                        >
                          <Trash size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="time-log-day-total">
                    <span>Total</span>
                    <strong>{formatHours(selectedDayGroup.totalHours)}</strong>
                  </div>
                </>
              )}
            </section>

            <button
              type="button"
              className="time-log-week-summary-btn"
              onClick={() => setIsWeekSummaryOpen(true)}
            >
              View Week Summary
            </button>
          </>
        )}
      </section>

      {isWeekSummaryOpen && (
        <div
          className="time-log-modal-backdrop"
          role="presentation"
          onClick={() => setIsWeekSummaryOpen(false)}
        >
          <div
            className="time-log-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="week-summary-heading"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="time-log-day-header">
              <button
                type="button"
                className="time-log-date-btn"
                onClick={() => setIsWeekSummaryOpen(false)}
                aria-label="Close week summary"
              >
                <ChevronLeft size={16} />
              </button>
              <h2 id="week-summary-heading">
                {formatDateDisplay(weekSummary.startDate)} to{' '}
                {formatDateDisplay(weekSummary.endDate)}
              </h2>
              <div className="time-log-modal-spacer" aria-hidden="true" />
            </div>

            {weekSummary.dayGroups.every((dayGroup) => dayGroup.logs.length === 0) ? (
              <p className="time-log-empty">No time logged in this week yet.</p>
            ) : (
              <>
                <ul className="time-log-list">
                  {weekSummary.dayGroups.map((dayGroup) => (
                    <li key={dayGroup.date}>
                      <div className="time-log-week-item-copy">
                        <div className="time-log-item-copy">
                          <span>{formatHours(dayGroup.totalHours)}</span>
                          <strong>{formatWeekdayLabel(dayGroup.date)}</strong>
                        </div>
                        <div className="time-log-week-day-groups">
                          {dayGroup.logs.length === 0 ? (
                            <span className="time-log-week-day-pill empty">No logs</span>
                          ) : (
                            dayGroup.logs.map((log) => (
                              <span key={log.id} className="time-log-week-day-pill">
                                {log.title} ~ {formatHours(log.durationHours)}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="time-log-day-total">
                  <span>Week Total</span>
                  <strong>{formatHours(weekSummary.totalHours)}</strong>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export default TimeLogsPage;
