import React from 'react';
import { Check2 } from 'react-bootstrap-icons';
import { SideQuestsSnapshot } from '../../interfaces/SideQuests';
import { Icon } from './quest-visuals';
export default function Achievements({ data }: { data: SideQuestsSnapshot }) {
  return (
    <>
      <div className="sq-tab-heading">
        <span className="sq-kicker">PERMANENT LITTLE MILESTONES</span>
        <h2>Yours, for keeps.</h2>
        <p>
          {data.profile.achievements.length} of {data.catalog.achievements.length} discovered. No
          deadlines. No achievements expire.
        </p>
      </div>
      <div className="sq-achievement-grid">
        {data.catalog.achievements.map((achievement) => {
          const unlocked = data.profile.achievements.includes(achievement.id);
          return (
            <article
              key={achievement.id}
              className={`sq-achievement${unlocked ? ' is-unlocked' : ''}`}
            >
              <div className="sq-badge">
                <Icon name={achievement.icon} size={31} />
              </div>
              <div>
                <span className="sq-kicker">
                  {unlocked ? 'YOURS TO KEEP' : 'WAITING TO BE DISCOVERED'}
                </span>
                <h3>{achievement.title}</h3>
                <p>{achievement.description}</p>
              </div>
              {unlocked && <Check2 className="sq-achievement-check" aria-label="Unlocked" />}
            </article>
          );
        })}
      </div>
    </>
  );
}
