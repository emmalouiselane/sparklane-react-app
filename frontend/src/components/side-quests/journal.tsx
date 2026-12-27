import React from 'react';
import { ArrowDown, Plus } from 'react-bootstrap-icons';
import { CAPACITIES, FEELINGS, SYMPTOMS } from '../../helpers/side-quests';
import { SideQuestsSnapshot } from '../../interfaces/SideQuests';
import { Icon, CATEGORY_ICONS, dateLabel } from './quest-visuals';
export default function Journal({
  data,
  busy,
  loadingMore,
  onAddReflection,
  loadMore,
  removeReflection,
  exportData,
}: {
  data: SideQuestsSnapshot;
  busy: boolean;
  loadingMore: boolean;
  onAddReflection: () => void;
  loadMore: () => Promise<void>;
  removeReflection: (id: string) => Promise<boolean>;
  exportData: () => Promise<void>;
}) {
  return (
    <>
      <div className="sq-section-heading sq-tab-heading">
        <div>
          <span className="sq-kicker">NOTICE, WITHOUT JUDGEMENT</span>
          <h2>Pages from your journey</h2>
          <p>
            Optional observations about what felt manageable. You can notice delayed effects later,
            too.
          </p>
        </div>
        <button type="button" className="sq-primary" onClick={() => onAddReflection()}>
          <Plus aria-hidden="true" />
          Add a reflection
        </button>
      </div>
      <div className="sq-journal-summary">
        <Icon name="book" />
        <p>
          Your notes can help you notice patterns. A single entry cannot tell you what caused a
          symptom. These reflections are saved to your Sparklane account.
        </p>
      </div>
      {!data.entries.length ? (
        <div className="sq-empty">
          <Icon name="book" size={36} />
          <h3>A fresh page, whenever you like.</h3>
          <p>Recorded quests and optional reflections will find a home here.</p>
        </div>
      ) : (
        <ol className="sq-journal-list">
          {data.entries.map((entry) => (
            <li key={entry.id}>
              <span className={`sq-journal-icon sq-${entry.category || 'discovery'}`}>
                <Icon name={entry.category ? CATEGORY_ICONS[entry.category] : 'book'} />
              </span>
              <article>
                <div className="sq-entry-heading">
                  <h3>{entry.title || 'A note to yourself'}</h3>
                  <time dateTime={entry.createdAt}>{dateLabel(entry.createdAt)}</time>
                </div>
                <div className="sq-entry-tags">
                  {entry.capacity && (
                    <span>{CAPACITIES.find((c) => c.id === entry.capacity)?.label}</span>
                  )}
                  {entry.outcome && (
                    <span>
                      {entry.outcome === 'as-planned'
                        ? 'My version, recorded'
                        : entry.outcome === 'adapted'
                          ? 'Adapted with care'
                          : 'Stopped to protect my capacity'}
                    </span>
                  )}
                  {entry.feeling && <span>{FEELINGS[entry.feeling]}</span>}
                  {entry.symptoms.map((s) => (
                    <span key={s}>{SYMPTOMS.find((symptom) => symptom.id === s)?.label}</span>
                  ))}
                </div>
                {entry.note && <p className="sq-entry-note">{entry.note}</p>}
                {(entry.note || entry.feeling || entry.symptoms.length > 0 || entry.capacity) && (
                  <button
                    type="button"
                    className="sq-text-button sq-remove-reflection"
                    disabled={busy}
                    onClick={() => void removeReflection(entry.id)}
                  >
                    Remove private reflection
                  </button>
                )}
                {entry.kind === 'reflection' &&
                  !entry.note &&
                  !entry.feeling &&
                  !entry.symptoms.length && (
                    <p className="sq-muted">Reflection removed. Your achievement stays yours.</p>
                  )}
              </article>
            </li>
          ))}
        </ol>
      )}
      {data.hasMore && (
        <button
          type="button"
          className="sq-secondary sq-load-more"
          onClick={() => void loadMore()}
          disabled={loadingMore}
        >
          {loadingMore ? 'Opening older pages…' : 'Open older pages'}
          <ArrowDown aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        className="sq-text-button"
        onClick={() => void exportData()}
        disabled={busy}
      >
        Download all your Side Quests <ArrowDown aria-hidden="true" />
      </button>
    </>
  );
}
