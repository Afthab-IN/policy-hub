import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Crumbs, Notice, useTitle } from '../components/ui';
import { addDays, daysBetween, formatLong } from '../domain/dates';
import { effectiveStatus, MAX_DAYS, STATUS_LABEL } from '../domain/exceptions';
import { clauses } from '../domain/markdown';
import { useStore } from '../state/store';
import { NotFound } from './NotFound';

export default function ExceptionDetail() {
  const { id = '' } = useParams();
  const {
    exceptions,
    peopleById,
    policyById,
    current,
    settings,
    actor,
    approversFor,
    decideException,
    revokeException,
  } = useStore();
  const ex = exceptions.find((e) => e.id === id);
  useTitle(ex ? `${ex.id}: ${ex.title}` : 'Exception');
  const [note, setNote] = useState('');
  const [days, setDays] = useState<number>(ex?.requestedDays ?? 30);
  const [error, setError] = useState<string>();
  if (!ex) return <NotFound title={`No exception with the reference ${id}`} />;
  const st = effectiveStatus(ex, settings.asOf);
  const policy = policyById.get(ex.policyId);
  const clause = clauses(current(ex.policyId)?.body ?? '').find((c) => c.ref === ex.clause);
  const approvers = approversFor(ex.policyId);
  const canDecide = approvers.includes(actor.id) && actor.id !== ex.requesterId;
  const name = (pid?: string) => (pid ? (peopleById.get(pid)?.name ?? pid) : '');

  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>) => {
    setError(undefined);
    const r = await fn();
    if (!r.ok) setError(r.error);
    else setNote('');
  };

  return (
    <div className="page narrow">
      <Crumbs items={[{ to: '/exceptions', label: 'Exceptions' }, { label: ex.id }]} />
      <p className="kicker">
        Exception {ex.id} · <span className={`pill pill-${st}`}>{STATUS_LABEL[st]}</span>
      </p>
      <h1>{ex.title}</h1>
      <dl className="meta">
        <div>
          <dt>Policy</dt>
          <dd>
            <Link to={`/policies/${ex.policyId}#s-${ex.clause}`}>{policy?.title}</Link>, clause {ex.clause}
          </dd>
        </div>
        <div>
          <dt>Requested</dt>
          <dd>
            {formatLong(ex.requestedOn)} by{' '}
            <Link to={`/people/${ex.requesterId}`}>{name(ex.requesterId)}</Link>
          </dd>
        </div>
        <div>
          <dt>Risk</dt>
          <dd>
            <span className={`risk risk-${ex.risk}`}>{ex.risk}</span> (up to {MAX_DAYS[ex.risk]} days)
          </dd>
        </div>
        <div>
          <dt>Asked for</dt>
          <dd>{ex.requestedDays} days</dd>
        </div>
        {ex.decidedOn && (
          <div>
            <dt>
              {ex.status === 'revoked' ? 'Revoked' : ex.status === 'rejected' ? 'Rejected' : 'Approved'}
            </dt>
            <dd>
              {formatLong(ex.decidedOn)} by {name(ex.decidedBy)}
            </dd>
          </div>
        )}
        {ex.expiresOn && ex.status === 'approved' && (
          <div>
            <dt>Expires</dt>
            <dd className={st === 'expired' || st === 'expiring' ? 'flag' : undefined}>
              {formatLong(ex.expiresOn)}
              {st === 'expiring' && ` (in ${daysBetween(settings.asOf, ex.expiresOn)} days)`}
              {st === 'expired' && ` (${daysBetween(ex.expiresOn, settings.asOf)} days ago)`}
            </dd>
          </div>
        )}
      </dl>
      {clause && (
        <blockquote className="statement small">
          §{clause.ref} {clause.text}
        </blockquote>
      )}
      <section className="section">
        <h2 className="sc-heading">Why it is needed</h2>
        <p>{ex.justification}</p>
        <h2 className="sc-heading">Compensating controls</h2>
        <p>{ex.compensatingControls || 'None given (low risk).'}</p>
        {ex.decisionNote && (
          <>
            <h2 className="sc-heading">Decision note</h2>
            <p>{ex.decisionNote}</p>
          </>
        )}
      </section>

      {st === 'expired' && (
        <Notice tone="warn" title="Expired">
          <p>
            This exception no longer covers anyone. The clause applies in full again unless a renewal is
            approved.
          </p>
          <p>
            <Link to={`/exceptions/new?policy=${ex.policyId}`}>Request a renewal</Link>
          </p>
        </Notice>
      )}

      {ex.status === 'pending' && (
        <section className="decision no-print" aria-labelledby="decide-h">
          <h2 id="decide-h">Decision</h2>
          {!canDecide ? (
            <Notice
              tone="warn"
              title={
                actor.id === ex.requesterId
                  ? 'You asked for this exception'
                  : `${actor.name} cannot decide this request`
              }
            >
              <p>
                {actor.id === ex.requesterId
                  ? 'Someone else must review it. Segregation of duties: nobody approves their own exception.'
                  : 'Decisions are made by the policy owner, the Security Officer or the Privacy and Compliance Officer.'}{' '}
                Approvers: {approvers.map(name).join(', ')}. Switch Acting as at the top of the page.
              </p>
            </Notice>
          ) : (
            <>
              <label className="field narrow-field">
                <span className="field-label">Approve for (days, at most {MAX_DAYS[ex.risk]})</span>
                <input
                  type="number"
                  min={1}
                  max={MAX_DAYS[ex.risk]}
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                />
              </label>
              <p className="fine">
                If approved today it expires on{' '}
                {formatLong(addDays(settings.asOf, Math.min(Math.max(1, days || 1), MAX_DAYS[ex.risk])))}.
              </p>
              <label className="field">
                <span className="field-label">Note (required to reject)</span>
                <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              <div className="form-actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => act(() => decideException(ex.id, { decision: 'approved', note, days }))}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="button quiet"
                  onClick={() => act(() => decideException(ex.id, { decision: 'rejected', note }))}
                >
                  Reject
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {ex.status === 'approved' && (st === 'active' || st === 'expiring') && approvers.includes(actor.id) && (
        <section className="decision no-print" aria-labelledby="revoke-h">
          <h2 id="revoke-h">Revoke early</h2>
          <label className="field">
            <span className="field-label">Reason</span>
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button
            type="button"
            className="button quiet"
            onClick={() => act(() => revokeException(ex.id, note))}
          >
            Revoke exception
          </button>
        </section>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
