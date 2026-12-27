import React, { useRef, useState } from 'react';
import { Modal } from 'react-bootstrap';
import { Book, Compass, Gear, Pencil, Plus, Search, Tree, Trophy, X } from 'react-bootstrap-icons';
import SelectField from '../components/select-field';
import Achievements from '../components/side-quests/achievements';
import CheckIn from '../components/side-quests/check-in';
import Overview from '../components/side-quests/overview';
import MovementGuidance from '../components/side-quests/movement-guidance';
import Collections from '../components/side-quests/collections';
import Journal from '../components/side-quests/journal';
import QuestCard from '../components/side-quests/quest-card';
import SideQuestDialog from '../components/side-quests/quest-dialog';
import { Icon } from '../components/side-quests/quest-visuals';
import { useSideQuests } from '../hooks/use-side-quests';
import { useRefreshOnPageActivation } from '../helpers/page-refresh';
import { CATEGORIES, recommendQuests } from '../helpers/side-quests';
import {
  Capacity,
  QuestCategory,
  SideQuest,
  SideQuestsDialog,
  SideQuestsSection,
  Symptom,
} from '../interfaces/SideQuests';
import '../assets/styles/side-quests.css';
type Tab = SideQuestsSection;
type Dialog = SideQuestsDialog | null;
const SECTIONS = [
  ['overview', 'Your Side Quests', Compass],
  ['quests', 'Quests', Tree],
  ['collections', 'Collections', Book],
  ['achievements', 'Achievements', Trophy],
  ['journal', 'Journal', Pencil],
] as const;
function SideQuestsPage() {
  const [tab, setTab] = useState<Tab>('overview');
  const [capacity, setCapacity] = useState<Capacity | null>(null);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [filter, setFilter] = useState<QuestCategory | 'all'>('all');
  const [query, setQuery] = useState('');
  const [collectionFilter, setCollectionFilter] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const {
    data,
    loading,
    error,
    status,
    busy,
    loadingMore,
    load,
    mutate,
    loadMore,
    removeReflection,
    exportData,
    clearError,
  } = useSideQuests(Boolean(dialog));
  const checkInAt = useRef(Date.now());
  useRefreshOnPageActivation('side-quests', () => {
    if (Date.now() - checkInAt.current > 4 * 60 * 60 * 1000) {
      setCapacity(null);
      setSymptoms([]);
      checkInAt.current = Date.now();
    }
  });

  const selectTab = (value: Tab) => {
    setTab(value);
    setCollectionFilter(null);
  };
  const openDialog = (value: Dialog) => {
    clearError();
    setDialog(value);
  };
  const closeDialog = () => {
    if (!busy) {
      setDialog(null);
      clearError();
    }
  };
  const allQuests: SideQuest[] = data
    ? [...data.catalog.quests, ...data.customQuests.map((q) => ({ ...q, custom: true }))]
    : [];
  const recommended = recommendQuests(
    allQuests,
    capacity,
    symptoms,
    Boolean(data?.profile.physioAgreed)
  );
  const visibleQuests = recommended.filter(
    (q) =>
      (filter === 'all' || q.category === filter) &&
      (!collectionFilter || q.collection === collectionFilter) &&
      `${q.title} ${q.description}`.toLowerCase().includes(query.toLowerCase())
  );
  // Offer a mix of recovery, curiosity, and practical purpose before showing repeats.
  const featured = [...recommended]
    .sort(
      (a, b) =>
        Number(Boolean(data?.stats.perQuest[a.id])) - Number(Boolean(data?.stats.perQuest[b.id]))
    )
    .filter((q, i, list) => list.findIndex((other) => other.category === q.category) === i)
    .slice(0, 3);

  const checkIn = (
    <CheckIn
      capacity={capacity}
      symptoms={symptoms}
      onCapacity={(value) => {
        setCapacity(value);
        checkInAt.current = Date.now();
      }}
      onSymptoms={(value) => {
        setSymptoms(value);
        checkInAt.current = Date.now();
      }}
    />
  );
  return (
    <section className="sq-page" aria-labelledby="side-quests-heading">
      <header className="sq-heading">
        <div>
          <span className="page-eyebrow">
            <Compass size={14} aria-hidden="true" /> A little curiosity. Your own pace.
          </span>
          <h1 id="side-quests-heading">
            Side Quests<span className="sq-heading-dot">.</span>
          </h1>
          <p>Your movement, discovery & recovery journal.</p>
        </div>
        <button
          type="button"
          className="sq-secondary"
          onClick={() => openDialog({ type: 'preferences' })}
          disabled={!data}
        >
          <Gear aria-hidden="true" />
          <span>Make it yours</span>
        </button>
      </header>
      <nav aria-label="Side Quests sections">
        <div className="sq-nav">
          {SECTIONS.map(([id, label, NavIcon]) => (
            <button
              type="button"
              key={id}
              aria-current={tab === id ? 'page' : undefined}
              onClick={() => selectTab(id)}
            >
              <NavIcon size={17} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <div className="sq-mobile-nav">
          <label htmlFor="side-quests-section">View section</label>
          <SelectField
            id="side-quests-section"
            value={tab}
            onChange={(event) => selectTab(event.target.value as Tab)}
          >
            {SECTIONS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </SelectField>
        </div>
      </nav>
      <div className="sq-feedback" role="status">
        {status}
      </div>
      {error && !dialog && (
        <div className="sq-error" role="alert">
          {error}{' '}
          <button
            type="button"
            className="sq-text-button"
            onClick={() => void load()}
            disabled={busy}
          >
            Try again
          </button>
        </div>
      )}
      {loading && (
        <p className="sq-loading" role="status">
          Opening your Side Quests…
        </p>
      )}
      {!loading && !data && (
        <div className="sq-empty">
          <Icon name="book" size={32} />
          <h2>Your story is safe to return to.</h2>
          <p>Connect to load your saved Side Quests.</p>
          <button type="button" className="sq-primary" onClick={() => void load()}>
            Try loading again
          </button>
        </div>
      )}
      {data && (
        <>
          {tab === 'overview' && (
            <Overview
              data={data}
              capacity={capacity}
              featured={featured}
              checkIn={checkIn}
              onNavigate={selectTab}
              onCreateQuest={() => openDialog({ type: 'custom' })}
              onOpenQuest={(quest) => openDialog({ type: 'quest', quest })}
              onRecovery={() => {
                setFilter('recovery');
                setQuery('');
                selectTab('quests');
              }}
            />
          )}
          {tab === 'quests' && (
            <>
              <div className="sq-section-heading sq-tab-heading">
                <div>
                  <span className="sq-kicker">FOLLOW WHAT FEELS RIGHT</span>
                  <h2>Your next little quest</h2>
                  <p>No time limits. No required distance. Your version counts.</p>
                </div>
                <button
                  type="button"
                  className="sq-primary"
                  onClick={() => openDialog({ type: 'custom' })}
                >
                  <Plus aria-hidden="true" />
                  Create a quest
                </button>
              </div>
              {checkIn}
              <div className="sq-quest-tools">
                <div className="sq-filter-group" role="group" aria-label="Filter quest category">
                  {(['all', 'practical', 'discovery', 'recovery', 'joint'] as const).map(
                    (value) => (
                      <button
                        type="button"
                        key={value}
                        className={filter === value ? 'is-active' : ''}
                        aria-pressed={filter === value}
                        onClick={() => setFilter(value)}
                      >
                        {value === 'all' ? 'All possibilities' : CATEGORIES[value]}
                      </button>
                    )
                  )}
                </div>
                <label className="sq-search">
                  <Search aria-hidden="true" />
                  <input
                    type="search"
                    aria-label="Search quests"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Find a little possibility…"
                  />
                </label>
              </div>
              {collectionFilter && (
                <div className="sq-filter-notice">
                  Collection:{' '}
                  {data.catalog.collections.find((c) => c.id === collectionFilter)?.title}
                  <button
                    type="button"
                    className="sq-text-button"
                    onClick={() => setCollectionFilter(null)}
                  >
                    Show all collections <X aria-hidden="true" />
                  </button>
                </div>
              )}
              {(capacity || symptoms.length > 0) && (
                <p className="sq-muted">
                  This optional check-in narrows your choices. Rest and adapted versions are always
                  available.{' '}
                  <button
                    type="button"
                    className="sq-text-button"
                    onClick={() => {
                      setCapacity(null);
                      setSymptoms([]);
                    }}
                  >
                    Clear check-in
                  </button>
                </p>
              )}
              <div className="sq-quest-grid">
                {visibleQuests.map((q) => (
                  <QuestCard
                    key={q.id}
                    quest={q}
                    count={data.stats.perQuest[q.id] || 0}
                    onOpen={() => openDialog({ type: 'quest', quest: q })}
                  />
                ))}
              </div>
              {!visibleQuests.length && (
                <div className="sq-empty">
                  <Icon name="sprout" size={32} />
                  <h3>A smaller selection is okay.</h3>
                  <p>
                    {filter === 'joint' && !data.profile.physioAgreed
                      ? 'Add your own physiotherapist-agreed plan in “Make it yours” to include strengthening practice.'
                      : 'There are no quests matching these choices. You can change the category, clear your search, or choose a recovery quest.'}
                  </p>
                  <button
                    type="button"
                    className="sq-secondary"
                    onClick={() => {
                      setFilter('recovery');
                      setQuery('');
                      setCollectionFilter(null);
                    }}
                  >
                    See recovery quests
                  </button>
                </div>
              )}
            </>
          )}
          {tab === 'collections' && (
            <Collections
              data={data}
              onExplore={(id) => {
                setCollectionFilter(id);
                setQuery('');
                setFilter('all');
                setTab('quests');
              }}
            />
          )}
          {tab === 'achievements' && <Achievements data={data} />}
          {tab === 'journal' && (
            <Journal
              data={data}
              busy={busy}
              loadingMore={loadingMore}
              onAddReflection={() => openDialog({ type: 'reflection' })}
              loadMore={loadMore}
              removeReflection={removeReflection}
              exportData={exportData}
            />
          )}
          <MovementGuidance />
        </>
      )}
      <Modal
        show={dialog !== null}
        onHide={closeDialog}
        centered
        scrollable
        className="sq-modal"
        backdrop={busy ? 'static' : true}
        keyboard={!busy}
        aria-labelledby="sq-dialog-title"
      >
        <Modal.Header>
          <Modal.Title id="sq-dialog-title">
            {dialog?.type === 'quest'
              ? dialog.quest.title
              : dialog?.type === 'custom'
                ? 'Make a quest of your own'
                : dialog?.type === 'preferences'
                  ? 'A little more you'
                  : 'A note to yourself'}
          </Modal.Title>
          <button
            type="button"
            className="sq-close"
            onClick={closeDialog}
            disabled={busy}
            aria-label="Close dialog"
          >
            <X size={25} aria-hidden="true" />
          </button>
        </Modal.Header>
        <Modal.Body>
          {error && (
            <div className="sq-error" role="alert">
              {error}
            </div>
          )}
          {dialog && data && (
            <SideQuestDialog
              key={dialog.type === 'quest' ? dialog.quest.id : dialog.type}
              dialog={dialog}
              data={data}
              capacity={capacity}
              symptoms={symptoms}
              busy={busy}
              onClose={closeDialog}
              onSaved={() => setDialog(null)}
              mutate={mutate}
            />
          )}
        </Modal.Body>
      </Modal>
    </section>
  );
}
export default SideQuestsPage;
