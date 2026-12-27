import React from 'react';
import { Button, Card } from 'react-bootstrap';
import { Heart, HeartPulse, Trash3 } from 'react-bootstrap-icons';

import { useWellness } from '../hooks/use-wellness';
import { Mood } from '../interfaces/CheckIn';

import '../assets/styles/planner-sections.css';

const CHECK_INS = [
  { value: 'Very low', face: '😔' },
  { value: 'Low', face: '😕' },
  { value: 'Okay', face: '😐' },
  { value: 'Good', face: '🙂' },
  { value: 'Great', face: '☺️' },
] satisfies { value: Mood; face: string }[];

function WellnessPage({ userId }: { userId?: string }) {
  const {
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
  } = useWellness(userId);

  const formatSavedAt = (savedAt: string) =>
    new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(savedAt));

  return (
    <section
      className="page-container planner-section-page wellness-page"
      aria-labelledby="wellness-heading"
    >
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">A soft place to notice</span>
          <h1 id="wellness-heading">Wellness</h1>
          <p>Not a scorecard. Your feelings don’t need fixing to be worth noticing.</p>
        </div>
        <HeartPulse size={34} aria-hidden="true" />
      </div>
      <div className="wellness-layout">
        <Card className="wellness-checkin-card">
          <Card.Body>
            <div className="wellness-checkin-heading">
              <div>
                <span className="page-eyebrow">A quick check-in</span>
                <h2>How are you arriving in this moment?</h2>
              </div>
              <div className="wellness-icon">
                <Heart aria-hidden="true" />
              </div>
            </div>
            <div className="wellness-mood-options" role="group" aria-label="Choose your mood">
              {CHECK_INS.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  className={checkIn.mood === option.value ? 'is-selected' : ''}
                  aria-pressed={checkIn.mood === option.value}
                  onClick={() => updateCheckIn({ mood: option.value })}
                >
                  <span aria-hidden="true">{option.face}</span>
                  <span>{option.value}</span>
                </button>
              ))}
            </div>
            <label htmlFor="wellness-note">
              A note to yourself <span>(optional)</span>
            </label>
            <textarea
              id="wellness-note"
              value={checkIn.note}
              maxLength={500}
              placeholder="Add a private note for yourself…"
              onChange={(event) => updateCheckIn({ note: event.target.value })}
            />
            <div className="wellness-save-row">
              <Button
                variant="outline-primary"
                onClick={saveCheckIn}
                disabled={!checkIn.mood || saving || historyLoading || Boolean(deletingId)}
              >
                {saving ? 'Saving…' : 'Save check-in'}
              </Button>
              {saveMessage && <span role="status">{saveMessage}</span>}
            </div>
          </Card.Body>
        </Card>
        <div className="wellness-side-column">
          <Card className="wellness-reminder-card">
            <Card.Body>
              <span className="page-eyebrow">A gentle reminder</span>
              <h2>Small steps count, too.</h2>
              <p>
                Pause for a breath, take a sip of water, or give yourself permission to begin again.
                You can return to this check-in whenever it feels useful.
              </p>
            </Card.Body>
          </Card>
          <Card className="wellness-history-card">
            <Card.Body>
              <span className="page-eyebrow">Looking back</span>
              <h2>Your check-in history</h2>
              {historyLoading ? (
                <p className="wellness-history-empty">Loading saved check-ins…</p>
              ) : historyError ? (
                <p className="wellness-history-empty" role="alert">
                  {historyError}
                </p>
              ) : entries.length === 0 ? (
                <p className="wellness-history-empty">Your saved check-ins will appear here.</p>
              ) : (
                <ol className="wellness-history-list">
                  {entries.map((entry) => (
                    <li key={entry._id}>
                      <div className="wellness-history-heading">
                        <strong>{entry.mood}</strong>
                        <time dateTime={entry.savedAt}>{formatSavedAt(entry.savedAt)}</time>
                        <Button
                          variant="link"
                          className="wellness-delete-entry"
                          onClick={() => deleteCheckIn(entry)}
                          disabled={Boolean(deletingId) || saving}
                          aria-label={`${deletingId === entry._id ? 'Removing' : 'Remove'} check-in from ${formatSavedAt(entry.savedAt)}`}
                          title="Remove check-in"
                        >
                          <Trash3 aria-hidden="true" />
                        </Button>
                      </div>
                      {entry.note && <p>{entry.note}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </Card.Body>
          </Card>
        </div>
      </div>
    </section>
  );
}

export default WellnessPage;
