import React from 'react';
import { Check2 } from 'react-bootstrap-icons';
import { CAPACITIES, SYMPTOMS } from '../../helpers/side-quests';
import { Capacity, Symptom } from '../../interfaces/SideQuests';
import { Icon } from './quest-visuals';
export default function CheckIn({
  capacity,
  symptoms,
  onCapacity,
  onSymptoms,
}: {
  capacity: Capacity | null;
  symptoms: Symptom[];
  onCapacity: (value: Capacity | null) => void;
  onSymptoms: (value: Symptom[]) => void;
}) {
  return (
    <section className="sq-checkin" aria-label="Optional capacity check-in">
      <div className="sq-checkin-heading">
        <div>
          <span className="sq-kicker">AN OPTIONAL CHECK-IN</span>
          <h2>What feels possible right now?</h2>
        </div>
        <span className="sq-muted">Change your mind anytime.</span>
      </div>
      <div className="sq-capacities" role="group" aria-label="Choose your current capacity">
        {CAPACITIES.map((option) => (
          <button
            type="button"
            key={option.id}
            aria-pressed={capacity === option.id}
            className={capacity === option.id ? 'is-selected' : ''}
            onClick={() => onCapacity(capacity === option.id ? null : option.id)}
          >
            <span className="sq-capacity-icon">
              <Icon name={option.icon} />
            </span>
            <span>
              <strong>{option.label}</strong>
              <small>{option.description}</small>
            </span>
            <span className="sq-radio-mark">
              {capacity === option.id && <Check2 aria-hidden="true" />}
            </span>
          </button>
        ))}
      </div>
      <details className="sq-symptom-options">
        <summary>
          Anything to make room for?{' '}
          <span>{symptoms.length ? `${symptoms.length} selected` : 'Optional'}</span>
        </summary>
        <div role="group" aria-label="Symptoms to consider">
          {SYMPTOMS.map((option) => (
            <label key={option.id}>
              <input
                type="checkbox"
                checked={symptoms.includes(option.id)}
                onChange={(e) =>
                  onSymptoms(
                    e.target.checked
                      ? [...symptoms, option.id]
                      : symptoms.filter((s) => s !== option.id)
                  )
                }
              />
              {option.label}
            </label>
          ))}
        </div>
        <p>
          This narrows suggestions. You decide what feels tolerable; there is no recommendation to
          increase intensity.
        </p>
      </details>
    </section>
  );
}
