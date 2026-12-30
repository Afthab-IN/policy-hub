import { Link, useParams } from 'react-router-dom';
import { Crumbs, StatusMark, useTitle } from '../components/ui';
import { REASON_TEXT, verifySignature } from '../domain/attestation';
import { formatLong, formatShort } from '../domain/dates';
import { effectiveStatus, STATUS_LABEL } from '../domain/exceptions';
import { deptName, locationName } from '../domain/org';
import { STAGE_LABEL } from '../domain/reminders';
import { useStore } from '../state/store';
import { NotFound } from './NotFound';
import { HashText } from './PolicyReader';

export default function PersonRecord() {
  const { id = '' } = useParams();
  const {
    peopleById,
    rows,
    attestations,
    policyById,
    versionsByPolicy,
    reminders,
    exceptions,
    settings,
    setSetting,
  } = useStore();
  const person = peopleById.get(id);
  useTitle(person?.name ?? 'Person');
  if (!person) return <NotFound title={`No one with the ID ${id}`} />;
  const mine = rows.filter((r) => r.person.id === id).sort((a, b) => a.policy.id.localeCompare(b.policy.id));
  const history = attestations
    .filter((a) => a.personId === id && a.signedAt.slice(0, 10) <= settings.asOf)
    .reverse();
  const manager = person.managerId ? peopleById.get(person.managerId) : undefined;
  const sent = reminders.filter((r) => r.personId === id && r.sentOn <= settings.asOf);
  const asked = exceptions.filter((e) => e.requesterId === id);

  return (
    <div className="page">
      <Crumbs items={[{ to: '/compliance', label: 'Compliance' }, { label: person.name }]} />
      <p className="kicker">Staff record · {person.id}</p>
      <h1>{person.name}</h1>
      <dl className="meta">
        <div>
          <dt>Role</dt>
          <dd>{person.title}</dd>
        </div>
        <div>
          <dt>Department and site</dt>
          <dd>
            {deptName(person.dept)}, {locationName(person.location)}
          </dd>
        </div>
        <div>
          <dt>Line manager</dt>
          <dd>{manager ? <Link to={`/people/${manager.id}`}>{manager.name}</Link> : 'None'}</dd>
        </div>
        <div>
          <dt>Started</dt>
          <dd>{formatLong(person.startDate)}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{person.email}</dd>
        </div>
      </dl>
      <p className="no-print">
        <button type="button" className="button quiet" onClick={() => setSetting('actingAs', person.id)}>
          Act as {person.name.split(' ')[0]}
        </button>{' '}
        <Link to="/my">Open My policies</Link>
      </p>

      <section className="section" aria-labelledby="pol-h">
        <h2 id="pol-h">Policies that apply ({mine.length})</h2>
        <div className="table-scroll">
          <table className="ledger-table">
            <thead>
              <tr>
                <th scope="col">Policy</th>
                <th scope="col">Status</th>
                <th scope="col">Why</th>
                <th scope="col">Counting signature</th>
              </tr>
            </thead>
            <tbody>
              {mine.map((r) => (
                <tr key={r.policy.id}>
                  <th scope="row">
                    <Link to={`/policies/${r.policy.id}`}>{r.policy.title}</Link>
                  </th>
                  <td>
                    <StatusMark s={r.s} />
                  </td>
                  <td>{r.s.reason && r.s.status !== 'complete' ? REASON_TEXT[r.s.reason] : ''}</td>
                  <td>
                    {r.s.signature
                      ? `v${r.s.signature.version}, ${formatShort(r.s.signature.signedAt.slice(0, 10))}`
                      : 'None'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section" aria-labelledby="sig-h">
        <h2 id="sig-h">Every signature ({history.length})</h2>
        {history.length === 0 ? (
          <p className="empty">No signatures on record yet.</p>
        ) : (
          <div className="table-scroll">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th scope="col">Signed (UTC)</th>
                  <th scope="col">Policy</th>
                  <th scope="col">Version</th>
                  <th scope="col">Typed name</th>
                  <th scope="col">Text signed</th>
                  <th scope="col">Hash check</th>
                </tr>
              </thead>
              <tbody>
                {history.map((a) => (
                  <tr key={a.id}>
                    <td>
                      {formatShort(a.signedAt.slice(0, 10))} {a.signedAt.slice(11, 16)}
                    </td>
                    <td>{policyById.get(a.policyId)?.title.replace(/ Policy$/, '')}</td>
                    <td>v{a.version}</td>
                    <td className="typed">{a.signedName}</td>
                    <td>
                      <HashText hash={a.hash} />
                    </td>
                    <td>
                      {verifySignature(a, versionsByPolicy.get(a.policyId) ?? []) === 'match'
                        ? 'Matches'
                        : 'Does not match'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="columns-2">
        <section className="section" aria-labelledby="rem-h">
          <h2 id="rem-h">Reminders sent</h2>
          {sent.length === 0 ? (
            <p className="empty">None.</p>
          ) : (
            <ol className="ledger compact">
              {sent.map((r) => (
                <li key={r.id}>
                  {formatShort(r.sentOn)}{' '}
                  <span className={`pill pill-${r.stage}`}>{STAGE_LABEL[r.stage]}</span>
                  <span className="ledger-sub">{r.subject}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="section" aria-labelledby="ex-h">
          <h2 id="ex-h">Exception requests</h2>
          {asked.length === 0 ? (
            <p className="empty">None.</p>
          ) : (
            <ol className="ledger compact">
              {asked.map((e) => (
                <li key={e.id}>
                  <Link to={`/exceptions/${e.id}`}>{e.title}</Link>
                  <span className="ledger-sub">{STATUS_LABEL[effectiveStatus(e, settings.asOf)]}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
