import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTitle } from '../components/ui';
import { formatLong, formatShort } from '../domain/dates';
import { effectiveStatus, MAX_DAYS, STATUS_LABEL, type EffectiveStatus } from '../domain/exceptions';
import { useStore } from '../state/store';

const FILTERS: { value: '' | EffectiveStatus; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Awaiting decision' },
  { value: 'active', label: 'Active' },
  { value: 'expiring', label: 'Expiring soon' },
  { value: 'expired', label: 'Expired' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'revoked', label: 'Revoked' },
];

export default function Exceptions() {
  useTitle('Exceptions');
  const { exceptions, settings, peopleById, policyById } = useStore();
  const [filter, setFilter] = useState<'' | EffectiveStatus>('');
  const list = exceptions
    .filter((e) => e.requestedOn <= settings.asOf)
    .map((e) => ({ e, st: effectiveStatus(e, settings.asOf) }));
  const shown = list.filter((x) => !filter || x.st === filter);
  const count = (s: EffectiveStatus) => list.filter((x) => x.st === s).length;
  return (
    <div className="page">
      <p className="kicker">Exception register as of {formatLong(settings.asOf)}</p>
      <h1>
        {count('active') + count('expiring')} active exceptions, {count('pending')} awaiting a decision
      </h1>
      <p className="lede">
        An exception is a written, time-limited permission not to follow one clause, with controls that reduce
        the risk. Low risk lasts up to {MAX_DAYS.low} days, medium {MAX_DAYS.medium}, high {MAX_DAYS.high}.
        Nobody can approve their own request, and an expired exception covers nobody.
      </p>
      <div className="section-head no-print">
        <div className="segmented" role="group" aria-label="Filter by status">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
              {f.value ? ` (${count(f.value)})` : ''}
            </button>
          ))}
        </div>
        <Link className="button" to="/exceptions/new">
          Request an exception
        </Link>
      </div>
      {shown.length === 0 ? (
        <p className="empty">No exceptions with this status.</p>
      ) : (
        <div className="table-scroll">
          <table className="ledger-table">
            <thead>
              <tr>
                <th scope="col">Reference</th>
                <th scope="col">Exception</th>
                <th scope="col">Policy and clause</th>
                <th scope="col">Requested by</th>
                <th scope="col">Risk</th>
                <th scope="col">Status</th>
                <th scope="col">Expires</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(({ e, st }) => (
                <tr key={e.id}>
                  <td className="mono">{e.id}</td>
                  <th scope="row">
                    <Link to={`/exceptions/${e.id}`}>{e.title}</Link>
                  </th>
                  <td>
                    {policyById.get(e.policyId)?.title.replace(/ Policy$/, '')} §{e.clause}
                  </td>
                  <td>{peopleById.get(e.requesterId)?.name}</td>
                  <td>
                    <span className={`risk risk-${e.risk}`}>{e.risk}</span>
                  </td>
                  <td>
                    <span className={`pill pill-${st}`}>{STATUS_LABEL[st]}</span>
                  </td>
                  <td>{e.expiresOn && e.status !== 'rejected' ? formatShort(e.expiresOn) : 'None'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
