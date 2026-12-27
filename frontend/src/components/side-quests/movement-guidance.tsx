import React from 'react';
import { ChevronRight, ShieldCheck } from 'react-bootstrap-icons';
export default function MovementGuidance() {
  return (
    <details className="sq-guidance">
      <summary>
        <ShieldCheck size={17} aria-hidden="true" /> A gentle note on movement & joint care{' '}
        <ChevronRight aria-hidden="true" />
      </summary>
      <div>
        <p>
          Built around choice, predictable steps, sensory needs, pacing, and health benefits
          independent of weight loss, with autism, ADHD, PMOS, and symptomatic generalised joint
          hypermobility in mind. A check-in filters suggestions; it is not a medical assessment.
        </p>
        <p>
          Choose comfortable movement, use your usual supports, and avoid forcing joints to their
          end range. Stop if symptoms increase, particularly pain, dizziness, or instability. Seek
          advice from your clinician for new or worsening symptoms. Strengthening should follow an
          individual plan agreed with your physiotherapist; the app does not prescribe exercises or
          certify them as suitable for you.
        </p>
        <p>
          Guidance informed by{' '}
          <a
            href="https://www.nhs.uk/conditions/joint-hypermobility-syndrome/"
            target="_blank"
            rel="noreferrer"
          >
            NHS joint hypermobility advice
          </a>{' '}
          and the{' '}
          <a
            href="https://www.monash.edu/medicine/mchri/pcos/guideline"
            target="_blank"
            rel="noreferrer"
          >
            2023 International Evidence-Based PCOS Guideline
          </a>{' '}
          (published using the PCOS name). Rest, mobility aids, adapted routes, and asking for help
          are valid choices.
        </p>
      </div>
    </details>
  );
}
