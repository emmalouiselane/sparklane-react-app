import { useCallback, useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import { apiClient } from '../helpers/auth';
import { useRefreshOnPageActivation } from '../helpers/page-refresh';
import {
  SideQuestsJournalPage,
  SideQuestsMutation,
  SideQuestsSnapshot,
  SideQuestsUpdate,
} from '../interfaces/SideQuests';

const API_PATH = '/api/side-quests';
const SUCCESS_MESSAGE_DURATION = 3500;

function errorMessage(error: unknown, fallback: string) {
  if (isAxiosError<{ error?: string }>(error) && typeof error.response?.data?.error === 'string') {
    return error.response.data.error;
  }
  return fallback;
}

function mergeJournal(
  current: SideQuestsSnapshot | null,
  next: SideQuestsSnapshot
): SideQuestsSnapshot {
  if (!current || current.entries.length <= next.entries.length || !next.entries.length)
    return next;

  // Only join overlapping pages. Otherwise new activity could leave an unseen gap in the history.
  const overlaps = next.entries.some((entry) =>
    current.entries.some((saved) => saved.id === entry.id)
  );
  if (!overlaps) return next;
  const boundary = next.entries[next.entries.length - 1]._id;
  const olderEntries = current.entries.filter((entry) => entry._id < boundary);
  return {
    ...next,
    entries: [...next.entries, ...olderEntries],
    hasMore: olderEntries.length ? current.hasMore : next.hasMore,
  };
}

export function useSideQuests(pauseRefresh = false) {
  const [data, setData] = useState<SideQuestsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const busyRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const loadSequence = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!notice || busy) return;
    const timeoutId = window.setTimeout(() => setNotice(null), SUCCESS_MESSAGE_DURATION);
    return () => window.clearTimeout(timeoutId);
  }, [notice, busy]);

  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    try {
      const response = await apiClient.get<SideQuestsSnapshot>(API_PATH);
      if (mounted.current && sequence === loadSequence.current) {
        setData((current) => mergeJournal(current, response.data));
        setError('');
      }
    } catch {
      if (mounted.current && sequence === loadSequence.current) {
        setError(
          'Your Side Quests could not be refreshed. Your saved progress is kept. Try again when connected.'
        );
      }
    } finally {
      if (mounted.current && sequence === loadSequence.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  useRefreshOnPageActivation('side-quests', () => {
    if (!busyRef.current && !loadingMoreRef.current && !pauseRefresh) void load();
  });

  const mutate: SideQuestsMutation = async (request, success) => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice(null);
    ++loadSequence.current;
    try {
      const response = await request();
      if (!mounted.current) return true;
      const update = response.data;
      const updatedProfile = update.profile;
      if (updatedProfile) {
        setData((current) =>
          current
            ? { ...current, profile: updatedProfile, stats: update.stats || current.stats }
            : current
        );
      }
      setNotice({ message: success });
      await load();
      return true;
    } catch (requestError) {
      if (mounted.current)
        setError(
          errorMessage(
            requestError,
            'This could not be saved. Your draft is still here. Please try again.'
          )
        );
      return false;
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  const loadMore = async () => {
    if (!data?.entries.length || loadingMoreRef.current || busyRef.current) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    const sequence = loadSequence.current;
    try {
      const before = data.entries[data.entries.length - 1]._id;
      const response = await apiClient.get<SideQuestsJournalPage>(`${API_PATH}/entries`, {
        params: { before },
      });
      if (mounted.current && sequence === loadSequence.current) {
        setData((current) =>
          current
            ? {
                ...current,
                entries: [
                  ...current.entries,
                  ...response.data.entries.filter(
                    (entry) => !current.entries.some((saved) => saved.id === entry.id)
                  ),
                ],
                hasMore: response.data.hasMore,
              }
            : current
        );
      }
    } catch {
      if (mounted.current && sequence === loadSequence.current)
        setError('Older entries could not be loaded. Please try again.');
    } finally {
      loadingMoreRef.current = false;
      if (mounted.current) setLoadingMore(false);
    }
  };

  const removeReflection = (id: string) =>
    mutate(async () => {
      const response = await apiClient.delete<SideQuestsUpdate>(
        `${API_PATH}/entries/${id}/reflection`
      );
      if (mounted.current)
        setData((current) =>
          current
            ? {
                ...current,
                entries: current.entries.map((entry) =>
                  entry.id === id
                    ? { ...entry, note: '', feeling: '', symptoms: [], capacity: null }
                    : entry
                ),
              }
            : current
        );
      return response;
    }, 'Reflection removed. Your lifetime achievements and quest history are kept.');

  const exportData = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice(null);
    try {
      const response = await apiClient.get(`${API_PATH}/export`);
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' })
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'my-side-quests.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (mounted.current)
        setNotice({
          message:
            'Your Side Quests download is ready. It contains any private reflections you saved.',
        });
    } catch (requestError) {
      if (mounted.current)
        setError(
          errorMessage(requestError, 'Your download could not be prepared. Please try again.')
        );
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return {
    data,
    loading,
    error,
    status: notice?.message || '',
    busy,
    loadingMore,
    load,
    mutate,
    loadMore,
    removeReflection,
    exportData,
    clearError: () => setError(''),
  };
}
