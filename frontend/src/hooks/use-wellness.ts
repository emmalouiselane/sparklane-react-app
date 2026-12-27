import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

import { apiClient } from '../helpers/auth';
import { getLocalDayBounds, toInputDate } from '../helpers/helper';
import { useRefreshOnPageActivation } from '../helpers/page-refresh';
import { CheckIn, CheckInEntry } from '../interfaces/CheckIn';

const EMPTY_CHECK_IN: CheckIn = { mood: null, note: '' };
const sameCheckIn = (first: CheckIn, second: CheckIn) =>
  first.mood === second.mood && first.note === second.note;

export function useWellness(userId?: string) {
  const [checkIn, setCheckIn] = useState<CheckIn>(EMPTY_CHECK_IN);
  const [entries, setEntries] = useState<CheckInEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const draft = useRef(checkIn);
  const saved = useRef(EMPTY_CHECK_IN);
  const requestVersion = useRef(0);
  const busy = useRef(false);
  const hasLoaded = useRef(false);
  const todayKey = toInputDate(new Date());

  const updateCheckIn = (update: Partial<CheckIn>) => {
    draft.current = { ...draft.current, ...update };
    setCheckIn(draft.current);
    setSaveMessage('');
  };

  const refresh = useCallback(async () => {
    if (busy.current) return;
    const version = ++requestVersion.current;
    const initialDraft = draft.current;
    const wasClean = sameCheckIn(initialDraft, saved.current);
    try {
      const [historyResponse, todayResponse] = await Promise.all([
        apiClient.get('/api/wellness/check-ins'),
        apiClient.get('/api/wellness/check-ins/today', {
          params: { dateKey: todayKey, ...getLocalDayBounds(new Date()) },
        }),
      ]);
      if (version !== requestVersion.current) return;
      setEntries(historyResponse.data.entries || []);
      setHistoryError('');
      const entry: CheckInEntry | null = todayResponse.data.entry;
      saved.current = entry ? { mood: entry.mood, note: entry.note || '' } : EMPTY_CHECK_IN;
      // A refresh may update history while the person continues writing their note.
      if (wasClean && draft.current === initialDraft) {
        draft.current = saved.current;
        setCheckIn(saved.current);
      }
    } catch {
      if (version === requestVersion.current) {
        setHistoryError('Saved check-ins could not be loaded.');
      }
    } finally {
      if (version === requestVersion.current) {
        hasLoaded.current = true;
        setHistoryLoading(false);
      }
    }
  }, [todayKey]);

  useEffect(() => {
    requestVersion.current += 1;
    busy.current = false;
    draft.current = EMPTY_CHECK_IN;
    saved.current = EMPTY_CHECK_IN;
    hasLoaded.current = false;
    setCheckIn(EMPTY_CHECK_IN);
    setEntries([]);
    setHistoryLoading(true);
    setHistoryError('');
    setSaveMessage('');
    setSaving(false);
    setDeletingId(null);
    void refresh();
    return () => {
      requestVersion.current += 1;
    };
  }, [refresh, userId]);

  useRefreshOnPageActivation('wellness', refresh);

  useEffect(() => {
    if (!saveMessage || saving) return;
    const timer = window.setTimeout(() => setSaveMessage(''), 3500);
    return () => window.clearTimeout(timer);
  }, [saveMessage, saving]);

  const saveCheckIn = async () => {
    if (!draft.current.mood || busy.current || !hasLoaded.current) return;
    const snapshot = draft.current;
    busy.current = true;
    const version = ++requestVersion.current;
    setSaving(true);
    setSaveMessage('');
    try {
      const response = await apiClient.post('/api/wellness/check-ins', {
        ...snapshot,
        dateKey: todayKey,
        ...getLocalDayBounds(new Date()),
      });
      if (version !== requestVersion.current) return;
      const entry: CheckInEntry = response.data.entry;
      saved.current = { mood: entry.mood, note: entry.note || '' };
      setEntries((current) =>
        [
          entry,
          ...current.filter((item) => item._id !== entry._id && item.dateKey !== entry.dateKey),
        ].sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime())
      );
      if (draft.current === snapshot) {
        draft.current = saved.current;
        setCheckIn(saved.current);
        setSaveMessage('Your check-in has been saved.');
      } else {
        setSaveMessage('Check-in saved. Your latest changes are not saved yet.');
      }
    } catch {
      if (version === requestVersion.current) {
        setSaveMessage('This check-in could not be saved. Please try again.');
        toast.error('Unable to save your check-in. Please try again.');
      }
    } finally {
      if (version === requestVersion.current) {
        busy.current = false;
        setSaving(false);
        setHistoryLoading(false);
      }
    }
  };

  const deleteCheckIn = async (entry: CheckInEntry) => {
    if (busy.current) return;
    busy.current = true;
    const version = ++requestVersion.current;
    setDeletingId(entry._id);
    try {
      await apiClient.delete(`/api/wellness/check-ins/${entry._id}`);
      if (version !== requestVersion.current) return;
      setEntries((current) => current.filter((item) => item._id !== entry._id));
      if (
        entry.dateKey === todayKey ||
        (!entry.dateKey && toInputDate(new Date(entry.savedAt)) === todayKey)
      ) {
        if (sameCheckIn(draft.current, saved.current)) {
          draft.current = EMPTY_CHECK_IN;
          setCheckIn(EMPTY_CHECK_IN);
        }
        saved.current = EMPTY_CHECK_IN;
        setSaveMessage('Today’s check-in was removed.');
      }
      toast.success('Check-in removed.');
    } catch {
      if (version === requestVersion.current) {
        toast.error('This check-in could not be removed. Please try again.');
      }
    } finally {
      if (version === requestVersion.current) {
        busy.current = false;
        setDeletingId(null);
        setHistoryLoading(false);
      }
    }
  };

  return {
    checkIn,
    updateCheckIn,
    entries,
    historyLoading,
    historyError,
    saving,
    saveMessage,
    deletingId,
    saveCheckIn,
    deleteCheckIn,
  };
}
