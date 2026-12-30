import { Link } from 'react-router-dom';
import { StatusMark, useTitle } from '../components/ui';
import { REASON_TEXT } from '../domain/attestation';
import { formatShort } from '../domain/dates';
import { deptName, locationName } from '../domain/org';
import { useStore } from '../state/store';
import { HashText } from './PolicyReader';

export function MyPolicies() {
  useTitle('My policies');
  const { actor, rows, setSetting, current } = useStore();
  const mine = rows.filter((r) => r.person.id === actor.id);
  const owing = mine
    .filter((r) => r.s.status !== 'complete' || r.s.renewalOpen)
    .sort(
      (a, b) =>
        (a.s.status === 'overdue' ? 0 : 1) - (b.s.status === 'overdue' ? 0 : 1) ||
        (a.s.dueOn ?? '').localeCompare(b.s.dueOn ?? ''),
    );
  const done = mine.filter((r) => r.s.status === 'complete' && !r.s.renewalOpen);
  const suggestions = [
    ...new Map(
      rows
        .filter((r) => r.s.status !== 'complete' && r.person.id !== actor.id)
        .sort((a, b) => b.s.daysOverdue - a.s.daysOverdue)
        .map((r) => [r.person.id, r.person]),
    ).values(),
  ].slice(0, 6);

  return (
    <div className="page">
      <p className="kicker">My policies</p>
      <h1>
        {actor.name}
        {owing.length > 0 ? `: ${owing.length} to sign` : ': all signed'}
      </h1>
      <p className="lede">
        {actor.title}, {deptName(actor.dept)}, {locationName(actor.location)}. {mine.length} of the 15
        policies apply to this role.
      </p>
      <section className="signing-as no-print" aria-labelledby="as-h">
        <h2 id="as-h" className="sc-heading">
          Sign as someone else
        </h2>
        <p>
          Use <strong>Acting as</strong> at the top to choose anyone. These people have something outstanding:
        </p>
        <ul className="quick-picks">
          {suggestions.map((p) => (
            <li key={p.id}>
              <button type="button" className="button quiet" onClick={() => setSetting('actingAs', p.id)}>
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="owing-h">
        <h2 id="owing-h">To read and sign</h2>
        {owing.length === 0 ? (
          <p className="empty">
            Nothing to sign. Every policy that applies to {actor.name.split(' ')[0]} has a current signature.
          </p>
        ) : (
          <ol className="cards">
            {owing.map((r) => {
              const v = current(r.policy.id);
              return (
                <li key={r.policy.id} className="card">
                  <div>
                    <p className="card-kicker">
                      {r.policy.id} · {r.s.reason ? REASON_TEXT[r.s.reason] : ''}
                      {r.s.renewalOpen ? 'Annual renewal' : ''}
                    </p>
                    <h3>
                      <Link to={`/my/${r.policy.id}`}>{r.policy.title}</Link>
                    </h3>
                    <p className="card-sub">
                      Version {v?.version}
                      {r.policy.quizRequired ? `, with a ${r.policy.quiz.length}-question quiz` : ''}
                      {r.s.lastSigned && r.s.lastSigned.version !== v?.version
                        ? `. You last signed v${r.s.lastSigned.version}.`
                        : '.'}
                    </p>
                  </div>
                  <div className="card-side">
                    <StatusMark s={r.s} />
                    <Link className="button" to={`/my/${r.policy.id}`}>
                      Read and sign
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="section" aria-labelledby="done-h">
        <h2 id="done-h">Signed</h2>
        {done.length === 0 ? (
          <p className="empty">No current signatures yet.</p>
        ) : (
          <div className="table-scroll">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th scope="col">Policy</th>
                  <th scope="col">Signed version</th>
                  <th scope="col">On</th>
                  <th scope="col">Lasts until</th>
                  <th scope="col">Text signed</th>
                </tr>
              </thead>
              <tbody>
                {done.map((r) => (
                  <tr key={r.policy.id}>
                    <th scope="row">
                      <Link to={`/policies/${r.policy.id}`}>{r.policy.title}</Link>
                    </th>
                    <td>
                      v{r.s.signature?.version}
                      {r.s.signature && current(r.policy.id)?.version !== r.s.signature.version && (
                        <span className="fine block">
                          current v{current(r.policy.id)?.version} is a minor change
                        </span>
                      )}
                    </td>
                    <td>{r.s.signature ? formatShort(r.s.signature.signedAt.slice(0, 10)) : ''}</td>
                    <td>{r.s.validUntil ? formatShort(r.s.validUntil) : 'Next major version'}</td>
                    <td>{r.s.signature && <HashText hash={r.s.signature.hash} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
