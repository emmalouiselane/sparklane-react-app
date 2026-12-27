import React from 'react';
import { ArrowRight, Check2 } from 'react-bootstrap-icons';
import { SideQuestsSnapshot } from '../../interfaces/SideQuests';
import { Icon } from './quest-visuals';
export default function Collections({
  data,
  onExplore,
}: {
  data: SideQuestsSnapshot;
  onExplore: (id: string) => void;
}) {
  return (
    <>
      <div className="sq-tab-heading">
        <span className="sq-kicker">COLLECT MOMENTS, AT YOUR PACE</span>
        <h2>A cabinet of little adventures</h2>
        <p>Each different quest adds a piece. Revisit favourites whenever you like.</p>
      </div>
      <div className="sq-collection-grid">
        {data.catalog.collections.map((collection) => {
          const quests = data.catalog.quests.filter((q) => q.collection === collection.id);
          const completed = quests.filter((q) => data.stats.perQuest[q.id] > 0).length;
          return (
            <article className="sq-collection-card" key={collection.id}>
              <div className="sq-collection-art">
                <Icon name={collection.icon} size={54} />
                <span className="sq-art-spark sq-spark-one" aria-hidden="true">
                  ✧
                </span>
                <span className="sq-art-spark sq-spark-two" aria-hidden="true">
                  ✧
                </span>
              </div>
              <h3>{collection.title}</h3>
              <p>{collection.description}</p>
              <div className="sq-progress-label">
                <span>
                  {completed} of {quests.length} discovered
                </span>
                {completed === quests.length && <Check2 aria-label="Collection complete" />}
              </div>
              <progress
                value={completed}
                max={quests.length}
                aria-label={`${collection.title}: ${completed} of ${quests.length}`}
              />
              <ul className="sq-collection-list">
                {quests.map((q) => (
                  <li key={q.id}>
                    <Check2
                      className={data.stats.perQuest[q.id] ? 'is-complete' : ''}
                      aria-hidden="true"
                    />
                    <span>{q.title}</span>
                    {data.stats.perQuest[q.id] > 0 && (
                      <span className="visually-hidden">Recorded</span>
                    )}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="sq-text-button"
                onClick={() => {
                  onExplore(collection.id);
                }}
              >
                Explore collection <ArrowRight aria-hidden="true" />
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}
