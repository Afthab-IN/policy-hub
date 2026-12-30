import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Crumbs, useTitle } from '../components/ui';
import { MAX_DAYS, validateRequest, type Problems, type RequestInput } from '../domain/exceptions';
import { clauses } from '../domain/markdown';
import type { ExceptionRisk } from '../domain/types';
import { useStore } from '../state/store';

export default function ExceptionNew() {
  useTitle('Request an exception');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { policies, current, actor, requestException } = useStore();
  const [policyId, setPolicyId] = useState(params.get('policy') ?? policies[0]?.id ?? '');
  const body = current(policyId)?.body ?? '';
  const options = clauses(body).filter((c) => c.section === 'Policy statements');
  const [clause, setClause] = useState('');
  const [title, setTitle] = useState('');
  const [justification, setJustification] = useState('');
  const [controls, setControls] = useState('');
  const [risk, setRisk] = useState<ExceptionRisk>('medium');
  const [days, setDays] = useState(90);
  const [problems, setProblems] = useState<Problems>({});
  const chosenClause = options.find((c) => c.ref === clause);

  const onSubmit = async () => {
    const input: RequestInput = {
      policyId,
      clause,
      requesterId: actor.id,
      title,
      justification,
      compensatingControls: controls,
      risk,
      requestedDays: days,
    };
    const p = validateRequest(input, body);
    setProblems(p);
    if (Object.keys(p).length > 0) {
      const first = Object.keys(p)[0];
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    const r = await requestException(input);
    if (r.ok) navigate(`/exceptions/${r.value.id}`);
  };

  const err = (k: keyof Problems) =>
    problems[k] ? (
      <span className="field-error" id={`e-${k}`}>
        {problems[k]}
      </span>
    ) : null;

  return (
    <div className="page narrow">
      <Crumbs items={[{ to: '/exceptions', label: 'Exceptions' }, { label: 'New request' }]} />
      <p className="kicker">Requested by {actor.name}</p>
      <h1>Request an exception</h1>
      <p className="lede">
        Ask for a time-limited permission not to follow one clause. The policy owner or the Security Officer
        decides.
      </p>
      <form
        className="form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmit();
        }}
      >
        <label className="field">
          <span className="field-label">Policy</span>
          <select
            id="f-policyId"
            value={policyId}
            onChange={(e) => {
              setPolicyId(e.target.value);
              setClause('');
            }}
          >
            {policies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} {p.title}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Clause</span>
          <select
            id="f-clause"
            value={clause}
            onChange={(e) => setClause(e.target.value)}
            aria-invalid={!!problems.clause}
            aria-describedby={problems.clause ? 'e-clause' : undefined}
          >
            <option value="">Choose a clause…</option>
            {options.map((c) => (
              <option key={c.ref} value={c.ref}>
                §{c.ref} {c.text.split('. ')[0]}
              </option>
            ))}
          </select>
          {err('clause')}
        </label>
        {chosenClause && (
          <blockquote className="statement small">
            §{chosenClause.ref} {chosenClause.text}
          </blockquote>
        )}
        <label className="field">
          <span className="field-label">Short title</span>
          <input
            id="f-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-invalid={!!problems.title}
            aria-describedby={problems.title ? 'e-title' : undefined}
          />
          {err('title')}
        </label>
        <label className="field">
          <span className="field-label">Why it is needed</span>
          <textarea
            id="f-justification"
            rows={4}
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            aria-invalid={!!problems.justification}
            aria-describedby={problems.justification ? 'e-justification' : undefined}
          />
          {err('justification')}
        </label>
        <fieldset className="field">
          <legend className="field-label">Risk if the clause is not followed</legend>
          <div className="inline-field">
            {(['low', 'medium', 'high'] as const).map((r) => (
              <label key={r} className="check">
                <input
                  type="radio"
                  name="risk"
                  checked={risk === r}
                  onChange={() => {
                    setRisk(r);
                    setDays((d) => Math.min(d, MAX_DAYS[r]));
                  }}
                />{' '}
                {r[0]?.toUpperCase()}
                {r.slice(1)} (up to {MAX_DAYS[r]} days)
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field">
          <span className="field-label">
            Compensating controls {risk === 'low' ? '(optional for low risk)' : ''}
          </span>
          <textarea
            id="f-compensatingControls"
            rows={3}
            value={controls}
            onChange={(e) => setControls(e.target.value)}
            aria-invalid={!!problems.compensatingControls}
            aria-describedby={problems.compensatingControls ? 'e-compensatingControls' : undefined}
          />
          {err('compensatingControls')}
        </label>
        <label className="field narrow-field">
          <span className="field-label">For how many days</span>
          <input
            id="f-requestedDays"
            type="number"
            min={1}
            max={MAX_DAYS[risk]}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-invalid={!!problems.requestedDays}
            aria-describedby={problems.requestedDays ? 'e-requestedDays' : undefined}
          />
          {err('requestedDays')}
        </label>
        <div className="form-actions">
          <button type="submit" className="button">
            Submit for decision
          </button>
        </div>
      </form>
    </div>
  );
}
