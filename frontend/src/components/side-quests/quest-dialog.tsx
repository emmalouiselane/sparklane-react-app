import React, { FormEvent, useState } from 'react';
import { Check2, ShieldCheck } from 'react-bootstrap-icons';
import SelectField from '../select-field';
import { apiClient } from '../../helpers/auth';
import {
  CAPACITIES,
  CATEGORIES,
  FEELINGS,
  newSideQuestId,
  SYMPTOMS,
} from '../../helpers/side-quests';
import {
  Capacity,
  Feeling,
  Outcome,
  QuestCategory,
  SideQuestsDialog,
  SideQuestsMutation,
  SideQuestsProfile,
  SideQuestsSnapshot,
  Symptom,
} from '../../interfaces/SideQuests';
import { Icon, CATEGORY_ICONS } from './quest-visuals';
export default function SideQuestDialog({
  dialog,
  data,
  capacity,
  symptoms,
  busy,
  onClose,
  onSaved,
  mutate,
}: {
  dialog: SideQuestsDialog;
  data: SideQuestsSnapshot;
  capacity: Capacity | null;
  symptoms: Symptom[];
  busy: boolean;
  onClose: () => void;
  onSaved: () => void;
  mutate: SideQuestsMutation;
}) {
  const [id] = useState(newSideQuestId);
  const [outcome, setOutcome] = useState<Outcome>('as-planned');
  const [note, setNote] = useState('');
  const [feeling, setFeeling] = useState<Feeling>('');
  const [entrySymptoms, setEntrySymptoms] = useState<Symptom[]>(symptoms);
  const [profile, setProfile] = useState<SideQuestsProfile>(data.profile);
  const [quest, setQuest] = useState({
    id,
    title: '',
    description: '',
    adaptation: '',
    category: 'discovery' as QuestCategory,
    capacity: 'low' as Capacity,
    outdoor: false,
  });
  const [archiveReady, setArchiveReady] = useState(false);
  const selectedQuest = dialog.type === 'quest' ? dialog.quest : null;
  const isJoint = selectedQuest?.category === 'joint';
  const save = async (e: FormEvent) => {
    e.preventDefault();
    let saved = false;
    if (dialog.type === 'preferences')
      saved = await mutate(
        () =>
          apiClient.put('/api/side-quests/profile', {
            interests: profile.interests,
            physioPlan: profile.physioPlan,
            physioAgreed: profile.physioAgreed,
          }),
        'Your preferences are saved.'
      );
    else if (dialog.type === 'custom')
      saved = await mutate(
        () => apiClient.post('/api/side-quests/quests', quest),
        'A quest of your own, and a permanent achievement. Explore it in Quests.'
      );
    else
      saved = await mutate(
        () =>
          apiClient.post('/api/side-quests/entries', {
            id,
            kind: selectedQuest ? 'quest' : 'reflection',
            ...(selectedQuest ? { questId: selectedQuest.id, outcome } : {}),
            capacity,
            symptoms: entrySymptoms,
            note,
            feeling,
          }),
        selectedQuest
          ? 'A little moment, yours to keep. Your progress has been saved.'
          : 'Your reflection is saved.'
      );
    if (saved) onSaved();
  };
  const reflectionFields = (
    <>
      <label htmlFor="sq-reflection">
        {selectedQuest?.category === 'discovery'
          ? 'What caught your attention?'
          : 'Anything you would like to remember?'}{' '}
        <span>(optional)</span>
      </label>
      <textarea
        id="sq-reflection"
        maxLength={1000}
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="An observation, a useful adaptation, how you felt later…"
      />
      <label htmlFor="sq-feeling">
        How did it feel? <span>(optional)</span>
      </label>
      <SelectField
        id="sq-feeling"
        value={feeling}
        onChange={(e) => setFeeling(e.target.value as Feeling)}
      >
        <option value="">Leave this blank</option>
        {Object.entries(FEELINGS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </SelectField>
      <p className="sq-muted">
        You can add a separate reflection later if symptoms change. No explanation is required to
        record a quest.
      </p>
    </>
  );
  return (
    <form className="sq-form" onSubmit={save} aria-busy={busy}>
      <fieldset disabled={busy}>
        {selectedQuest && (
          <>
            <div className={`sq-dialog-intro sq-${selectedQuest.category}`}>
              <Icon name={selectedQuest.icon || CATEGORY_ICONS[selectedQuest.category]} size={28} />
              <p>{selectedQuest.description}</p>
            </div>
            {isJoint && (
              <div className="sq-plan-note">
                <ShieldCheck aria-hidden="true" />
                <div>
                  <strong>Your own physiotherapy plan</strong>
                  <p>
                    {data.profile.physioAgreed
                      ? data.profile.physioPlan
                      : 'No agreed plan is saved. You can record adapting or stopping, or add your own physiotherapist-agreed plan in “Make it yours”.'}
                  </p>
                </div>
              </div>
            )}
            <h3>A small way to begin</h3>
            <ol className="sq-quest-steps">
              {(
                selectedQuest.steps || [
                  selectedQuest.description || 'Choose a version that feels comfortable.',
                  'Pause, change the plan, or stop whenever you need.',
                ]
              ).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="sq-adaptation">
              <span className="sq-kicker">MAKE IT SMALLER</span>
              <p>
                {selectedQuest.adaptation ||
                  'Stay where you are, ask for help, or simply plan a comfortable version for another time.'}
              </p>
            </div>
            <fieldset className="sq-outcomes">
              <legend>How did you approach it?</legend>
              {(
                [
                  ['as-planned', 'I did a comfortable version'],
                  ['adapted', 'I adapted it to my capacity'],
                  ['stopped', 'I stopped or chose to rest'],
                ] as const
              ).map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="outcome"
                    value={value}
                    checked={outcome === value}
                    onChange={() => setOutcome(value)}
                    disabled={isJoint && !data.profile.physioAgreed && value === 'as-planned'}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
            <p className="sq-muted">
              All three count towards your collection. No minimum effort or distance.
            </p>
            {reflectionFields}
          </>
        )}
        {dialog.type === 'reflection' && (
          <>
            <p>
              Notice what felt manageable, what you changed, or any delayed symptoms. A note,
              feeling, or symptom is enough.
            </p>
            {reflectionFields}
            <p className="sq-muted">
              Current capacity check-in:{' '}
              {capacity ? CAPACITIES.find((c) => c.id === capacity)?.label : 'none selected'}. The
              optional symptoms below can describe how you feel now.
            </p>
          </>
        )}
        {dialog.type === 'preferences' && (
          <>
            <p>Just the details that help make this space feel like yours.</p>
            <label htmlFor="sq-interests">
              Your interests <span>(optional)</span>
            </label>
            <input
              id="sq-interests"
              value={profile.interests}
              maxLength={300}
              onChange={(e) => setProfile({ ...profile, interests: e.target.value })}
              placeholder="e.g. birds, bookshops, architecture, cosy games"
            />
            <div className="sq-preference-section">
              <h3>Joint support, on your terms</h3>
              <p>
                Include gentle strengthening from your own physiotherapist-agreed plan. This app
                does not approve exercises or set repetitions.
              </p>
              <label htmlFor="sq-physio-plan">
                Your agreed activity and instructions <span>(optional)</span>
              </label>
              <textarea
                id="sq-physio-plan"
                rows={4}
                maxLength={1000}
                required={profile.physioAgreed}
                value={profile.physioPlan}
                onChange={(e) => setProfile({ ...profile, physioPlan: e.target.value })}
                placeholder="The activity, supports, comfortable range, and amount agreed with your physiotherapist…"
              />
              <label className="sq-checkbox-label">
                <input
                  type="checkbox"
                  checked={profile.physioAgreed}
                  onChange={(e) => setProfile({ ...profile, physioAgreed: e.target.checked })}
                />
                I have an individual plan agreed with my physiotherapist and would like to include
                it.
              </label>
              <p className="sq-muted">
                You can turn this off anytime. Choose recovery if you are flaring or feel unstable;
                seek clinical advice if symptoms worsen.
              </p>
            </div>
            <div className="sq-preference-section">
              <h3>A space without pressure</h3>
              <p>
                No streaks, missed-day penalties, calorie targets, compulsory step counts, or
                expiring achievements. This check-in is temporary; your saved progress is permanent.
              </p>
              <p className="sq-muted">
                Your quests and journal are stored in your authenticated Sparklane account. Optional
                health notes are personal; only save what you are comfortable storing. You can
                remove reflections in Journal and download your data.
              </p>
            </div>
          </>
        )}
        {dialog.type === 'custom' && (
          <>
            <p>
              A favourite interest or an existing routine is a good place to start. A rest quest is
              a real quest.
            </p>
            <label htmlFor="sq-quest-title">Quest name</label>
            <input
              id="sq-quest-title"
              required
              maxLength={100}
              value={quest.title}
              onChange={(e) => setQuest({ ...quest, title: e.target.value })}
              placeholder="e.g. Find a bird on my tea break"
            />
            <label htmlFor="sq-quest-description">
              What would you like to do? <span>(optional)</span>
            </label>
            <textarea
              id="sq-quest-description"
              maxLength={1000}
              rows={3}
              value={quest.description}
              onChange={(e) => setQuest({ ...quest, description: e.target.value })}
              placeholder="A useful destination, an observation, or a little recovery…"
            />
            <div className="sq-form-columns">
              <div>
                <label htmlFor="sq-quest-category">Quest type</label>
                <SelectField
                  id="sq-quest-category"
                  value={quest.category}
                  onChange={(e) =>
                    setQuest({ ...quest, category: e.target.value as QuestCategory })
                  }
                >
                  {Object.entries(CATEGORIES).map(([value, label]) => (
                    <option
                      key={value}
                      value={value}
                      disabled={value === 'joint' && !data.profile.physioAgreed}
                    >
                      {label}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div>
                <label htmlFor="sq-quest-capacity">Comfortable capacity</label>
                <SelectField
                  id="sq-quest-capacity"
                  value={quest.capacity}
                  onChange={(e) => setQuest({ ...quest, capacity: e.target.value as Capacity })}
                >
                  {CAPACITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>
            <label htmlFor="sq-quest-adaptation">
              A smaller or supported version <span>(optional)</span>
            </label>
            <textarea
              id="sq-quest-adaptation"
              maxLength={500}
              rows={2}
              value={quest.adaptation}
              onChange={(e) => setQuest({ ...quest, adaptation: e.target.value })}
              placeholder="e.g. Watch from the window, or ask for company"
            />
            <label className="sq-checkbox-label">
              <input
                type="checkbox"
                checked={quest.outdoor}
                onChange={(event) => setQuest({ ...quest, outdoor: event.target.checked })}
              />
              This quest involves going outdoors.
            </label>
            {quest.category === 'joint' && (
              <p className="sq-muted">
                Use an activity from your agreed physiotherapy plan. Follow its instructions and
                stop if symptoms increase.
              </p>
            )}
          </>
        )}
        {(selectedQuest || dialog.type === 'reflection') && (
          <fieldset className="sq-outcomes">
            <legend>
              Anything you noticed? <span className="sq-muted">(optional)</span>
            </legend>
            {SYMPTOMS.map((symptom) => (
              <label key={symptom.id}>
                <input
                  type="checkbox"
                  checked={entrySymptoms.includes(symptom.id)}
                  onChange={(e) =>
                    setEntrySymptoms(
                      e.target.checked
                        ? [...entrySymptoms, symptom.id]
                        : entrySymptoms.filter((s) => s !== symptom.id)
                    )
                  }
                />
                {symptom.label}
              </label>
            ))}
          </fieldset>
        )}
        <div className="sq-form-actions">
          <button type="button" className="sq-secondary" onClick={onClose}>
            Maybe later
          </button>
          <button
            type="submit"
            className="sq-primary"
            disabled={busy || (isJoint && !data.profile.physioAgreed && outcome === 'as-planned')}
          >
            {busy
              ? 'Saving…'
              : dialog.type === 'preferences'
                ? 'Save preferences'
                : dialog.type === 'custom'
                  ? 'Create my quest'
                  : selectedQuest
                    ? 'Save this moment'
                    : 'Save reflection'}
            <Check2 aria-hidden="true" />
          </button>
        </div>
        {selectedQuest?.custom && (
          <div className="sq-archive">
            {archiveReady ? (
              <>
                <p>Archive this quest? Its journal entries and lifetime achievements will stay.</p>
                <button
                  type="button"
                  className="sq-text-button"
                  onClick={async () => {
                    if (
                      await mutate(
                        () => apiClient.delete(`/api/side-quests/quests/${selectedQuest.id}`),
                        'Quest archived. Your history and achievements are kept.'
                      )
                    )
                      onSaved();
                  }}
                >
                  Yes, archive this quest
                </button>
                <button
                  type="button"
                  className="sq-text-button"
                  onClick={() => setArchiveReady(false)}
                >
                  Keep quest
                </button>
              </>
            ) : (
              <button
                type="button"
                className="sq-text-button"
                onClick={() => setArchiveReady(true)}
              >
                Archive this custom quest
              </button>
            )}
          </div>
        )}
      </fieldset>
    </form>
  );
}
