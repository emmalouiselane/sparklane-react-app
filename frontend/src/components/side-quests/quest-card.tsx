import React from 'react';
import { ArrowRight, Check2 } from 'react-bootstrap-icons';
import { CATEGORIES } from '../../helpers/side-quests';
import { SideQuest } from '../../interfaces/SideQuests';
import { Icon, CATEGORY_ICONS } from './quest-visuals';
export default function QuestCard({
  quest,
  count,
  onOpen,
}: {
  quest: SideQuest;
  count: number;
  onOpen: () => void;
}) {
  return (
    <article className={`sq-quest-card sq-${quest.category}`}>
      <div className="sq-card-top">
        <span className="sq-icon-box">
          <Icon name={quest.icon || CATEGORY_ICONS[quest.category]} />
        </span>
        <span className="sq-small-label">{CATEGORIES[quest.category]}</span>
        {count > 0 && (
          <span className="sq-recorded" title="Already part of your story">
            <Check2 aria-hidden="true" />
            <span className="visually-hidden">Recorded {count} times</span>
          </span>
        )}
      </div>
      <h3>{quest.title}</h3>
      <p>{quest.description}</p>
      <div className="sq-card-foot">
        <span>{quest.custom ? 'Made by you' : quest.hint || 'At your own pace'}</span>
        <button
          type="button"
          className="sq-text-button"
          onClick={onOpen}
          aria-label={`Open quest: ${quest.title}`}
        >
          Explore <ArrowRight aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
