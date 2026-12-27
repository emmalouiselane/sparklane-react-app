import React from 'react';
import { ArrowRight, Heart, Pencil, Plus } from 'react-bootstrap-icons';
import {
  Capacity,
  SideQuest,
  SideQuestsSection,
  SideQuestsSnapshot,
} from '../../interfaces/SideQuests';
import QuestCard from './quest-card';
import { SideQuestsLandscape } from './quest-visuals';
export default function Overview({
  data,
  capacity,
  featured,
  checkIn,
  onNavigate,
  onCreateQuest,
  onOpenQuest,
  onRecovery,
}: {
  data: SideQuestsSnapshot;
  capacity: Capacity | null;
  featured: SideQuest[];
  checkIn: React.ReactNode;
  onNavigate: (section: SideQuestsSection) => void;
  onCreateQuest: () => void;
  onOpenQuest: (quest: SideQuest) => void;
  onRecovery: () => void;
}) {
  return (
    <>
      <div className="sq-hero">
        <div className="sq-hero-copy">
          <span className="sq-kicker">THERE'S NO CATCHING UP TO DO</span>
          <h2>
            A small adventure.
            <br />A softer kind of progress.
          </h2>
          <p>
            Follow a curiosity, do one useful thing, or give yourself a little room to rest. It all
            belongs here.
          </p>
          <button type="button" className="sq-primary" onClick={() => onNavigate('quests')}>
            Find a quest <ArrowRight aria-hidden="true" />
          </button>
          <span className="sq-hero-note">Nothing expires. You can always begin here.</span>
        </div>
        <SideQuestsLandscape />
      </div>
      {checkIn}
      <div className="sq-dashboard-grid">
        <div>
          <div className="sq-section-heading">
            <div>
              <span className="sq-kicker">A PLACE TO BEGIN</span>
              <h2>
                {capacity === 'rest' ? 'A little room to recover' : 'A few gentle possibilities'}
              </h2>
            </div>
            <button type="button" className="sq-text-button" onClick={() => onNavigate('quests')}>
              All quests <ArrowRight aria-hidden="true" />
            </button>
          </div>
          <p className="sq-section-description">
            {capacity
              ? 'Chosen around this check-in. Adapt, pause, or skip anything.'
              : 'Try a check-in for a smaller selection, or follow what feels right.'}
          </p>
          <div className="sq-featured-grid">
            {featured.map((q) => (
              <QuestCard
                key={q.id}
                quest={q}
                count={data.stats.perQuest[q.id] || 0}
                onOpen={() => onOpenQuest(q)}
              />
            ))}
          </div>
          <div className="sq-custom-banner">
            <span className="sq-icon-box">
              <Pencil aria-hidden="true" />
            </span>
            <div>
              <h3>Your interests make the best quests.</h3>
              <p>
                {data.profile.interests
                  ? `Make a little space for ${data.profile.interests}.`
                  : 'Birds, books, tiny errands, favourite places. Make it yours.'}
              </p>
            </div>
            <button type="button" className="sq-secondary" onClick={() => onCreateQuest()}>
              <Plus aria-hidden="true" />
              Create a quest
            </button>
          </div>
        </div>
        <aside className="sq-side-column">
          <div className="sq-lifetime">
            <span className="sq-kicker">YOURS TO KEEP</span>
            <h2>A story that keeps growing.</h2>
            <div className="sq-stats">
              <div>
                <strong>{data.stats.total}</strong>
                <span>quests recorded</span>
              </div>
              <div>
                <strong>{data.profile.achievements.length}</strong>
                <span>lifetime achievements</span>
              </div>
              <div>
                <strong>{data.stats.categories.recovery || 0}</strong>
                <span>moments of recovery</span>
              </div>
            </div>
            <p>Every little thing stays. No streak to keep, no pace to match.</p>
            <button
              type="button"
              className="sq-text-button"
              onClick={() => onNavigate('achievements')}
            >
              Your achievements <ArrowRight aria-hidden="true" />
            </button>
          </div>
          <div className="sq-note-card">
            <Heart size={21} aria-hidden="true" />
            <h3>Rest is part of the story.</h3>
            <p>Choosing support, changing a plan, and stopping early are all worth recognising.</p>
            <button
              type="button"
              className="sq-text-button"
              onClick={() => {
                onRecovery();
              }}
            >
              Explore recovery <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
