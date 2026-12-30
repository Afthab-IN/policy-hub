import { Link } from 'react-router-dom';
import { KindMark, StatusMark, plural, useTitle } from '../components/ui';
import { byDepartment, groupBy, matrix, overdueList, percent, tally, worstFirst } from '../domain/completion';
import { formatLong, formatShort } from '../domain/dates';
import { effectiveStatus, STATUS_LABEL } from '../domain/exceptions';
import { DEPARTMENTS, deptName } from '../domain/org';
import { useStore } from '../state/store';

function StartHere({ onHide }: { onHide: () => void }) {
  return (
    <section className="preface" aria-labelledby="start-here">
      <h2 id="start-here">Start here</h2>
      <p>
        Cedarline Health, a fictional group of nine outpatient clinics with 162 staff, keeps fifteen security
        policies. HIPAA and SOC 2 auditors ask two questions about them: <em>are the policies current</em>,
        and <em>can you prove each person read the version that applies to them</em>. This register answers
        both.
      </p>
      <ol className="preface-steps">
        <li>
          <strong>Read a policy.</strong> Open the{' '}
          <Link to="/policies/POL-03">Password and Authentication Policy</Link>. Margin notes show which
          version changed each clause; the history shows a word-by-word redline.
        </li>
        <li>
          <strong>Sign as a member of staff.</strong> In <Link to="/my">My policies</Link>, pick someone with
          something due, read, answer the short quiz and sign with a typed name. The record keeps the exact
          text hash signed.
        </li>
        <li>
          <strong>Publish a revision.</strong> Change a rule and the register suggests major or minor. A major
          version asks everyone to sign again; a minor one does not. Then{' '}
          <Link to="/evidence">export the evidence</Link> an auditor would ask for.
        </li>
      </ol>
      <button type="button" className="button quiet" onClick={onHide}>
        Got it, hide this
      </button>
    </section>
  );
}

export function TheRule() {
  return (
    <section className="rule-card" aria-labelledby="the-rule">
      <h2 id="the-rule" className="sc-heading">
        The attestation rule
      </h2>
      <dl>
        <div>
          <dt>Major version (2.0 to 3.0)</dt>
          <dd>
            Changes what people must do. Every earlier signature stops counting; the audience must sign again
            within the grace period.
          </dd>
        </div>
        <div>
          <dt>Minor or editorial (3.0 to 3.1)</dt>
          <dd>Clarifies or corrects. Existing signatures stay valid and nobody is chased.</dd>
        </div>
        <div>
          <dt>Annual policies</dt>
          <dd>
            A signature lasts one year to the day. Renewal opens 30 days before and is overdue the day after.
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function Register() {
  useTitle('Register');
  const { rows, policies, settings, setSetting, versionsByPolicy, exceptions, policyById, current } =
    useStore();
  const all = tally(rows);
  const overdue = overdueList(rows);
  const overduePeople = new Set(overdue.map((r) => r.person.id)).size;
  const byPolicy = groupBy(rows, (r) => r.policy.id);
  const outstanding = [...byPolicy.entries()]
    .map(([id, list]) => ({ id, t: tally(list) }))
    .sort((a, b) => b.t.due + b.t.overdue - (a.t.due + a.t.overdue))[0];
  const leader = outstanding ? policyById.get(outstanding.id) : undefined;
  const leaderVersion = leader ? current(leader.id) : undefined;
  const grid = matrix(rows);
  const depts = byDepartment(
    rows,
    DEPARTMENTS.map((d) => d.id),
  );
  const recent = [...versionsByPolicy.values()]
    .flat()
    .filter((v) => v.publishedOn <= settings.asOf && v.version !== '1.0')
    .sort((a, b) => b.publishedOn.localeCompare(a.publishedOn))
    .slice(0, 6);
  const attention = exceptions
    .map((e) => ({ e, st: effectiveStatus(e, settings.asOf) }))
    .filter((x) => x.st === 'pending' || x.st === 'expiring');

  return (
    <div className="page">
      <p className="kicker">Register as of {formatLong(settings.asOf)}</p>
      <h1 className="headline">
        {all.complete.toLocaleString('en-US')} of {all.assigned.toLocaleString('en-US')} required signatures
        are current.
      </h1>
      <p className="lede">
        {all.overdue > 0 ? (
          <>
            {plural(all.overdue, 'signature')} {all.overdue === 1 ? 'is' : 'are'} overdue across{' '}
            {plural(overduePeople, 'person', 'people')} and {all.due} more {all.due === 1 ? 'is' : 'are'} due.
          </>
        ) : (
          <>Nothing is overdue. {plural(all.due, 'signature')} due.</>
        )}{' '}
        {leader && outstanding && outstanding.t.due + outstanding.t.overdue > 0 && leaderVersion && (
          <>
            The largest share is the <Link to={`/policies/${leader.id}`}>{leader.title}</Link> v
            {leaderVersion.version}, a {leaderVersion.kind} version published on{' '}
            {formatLong(leaderVersion.publishedOn)}, with {outstanding.t.due + outstanding.t.overdue} people
            still to sign.
          </>
        )}
      </p>

      {!settings.startHereHidden ? (
        <StartHere onHide={() => setSetting('startHereHidden', true)} />
      ) : (
        <p className="no-print">
          <button type="button" className="link-button" onClick={() => setSetting('startHereHidden', false)}>
            What is this?
          </button>
        </p>
      )}

      <div className="split">
        <TheRule />
        <section className="figures" aria-label="Totals">
          <div className="figure">
            <span className="figure-num">{percent(all.rate)}</span>
            <span className="figure-label">signatures current</span>
          </div>
          <div className="figure">
            <span className="figure-num">{all.overdue}</span>
            <span className="figure-label">overdue</span>
          </div>
          <div className="figure">
            <span className="figure-num">{all.due}</span>
            <span className="figure-label">due, not yet late</span>
          </div>
          <div className="figure">
            <span className="figure-num">{attention.length}</span>
            <span className="figure-label">exceptions to act on</span>
          </div>
        </section>
      </div>

      <section className="section" aria-labelledby="by-dept">
        <div className="section-head">
          <h2 id="by-dept">Completion by department and policy</h2>
          <p className="section-note">
            Share of required signatures that are current. A dot means the policy does not apply to that
            department. <Link to="/compliance">Open the compliance report</Link>
          </p>
        </div>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Completion grid, scrolls sideways"
        >
          <table className="grid">
            <thead>
              <tr>
                <th scope="col">Department</th>
                {policies.map((p) => (
                  <th key={p.id} scope="col" className="grid-col">
                    <Link to={`/policies/${p.id}`} title={p.title}>
                      <span aria-hidden="true">{p.id.slice(4)}</span>
                      <span className="visually-hidden">{p.title}</span>
                    </Link>
                  </th>
                ))}
                <th scope="col" className="num">
                  All
                </th>
              </tr>
            </thead>
            <tbody>
              {worstFirst(depts).map((d) => (
                <tr key={d.dept}>
                  <th scope="row">
                    <Link to={`/compliance?dept=${d.dept}`}>{deptName(d.dept)}</Link>
                  </th>
                  {policies.map((p) => {
                    const t = grid.get(`${d.dept}|${p.id}`);
                    if (!t)
                      return (
                        <td key={p.id} className="cell cell-na">
                          <span aria-hidden="true">·</span>
                          <span className="visually-hidden">Does not apply</span>
                        </td>
                      );
                    const r = t.rate ?? 0;
                    const band = r >= 1 ? 'full' : r >= 0.95 ? 'high' : r >= 0.85 ? 'mid' : 'low';
                    return (
                      <td key={p.id} className={`cell cell-${band}`}>
                        <Link
                          to={`/compliance?dept=${d.dept}&policy=${p.id}`}
                          aria-label={`${deptName(d.dept)}, ${p.title}: ${percent(t.rate)}`}
                        >
                          {percent(t.rate).replace('%', '')}
                        </Link>
                      </td>
                    );
                  })}
                  <td className="num total">{percent(d.tally.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ol className="grid-key" aria-label="Policy numbers">
          {policies.map((p) => (
            <li key={p.id}>
              <span className="grid-key-num">{p.id.slice(4)}</span> {p.title.replace(/ Policy$/, '')}
            </li>
          ))}
        </ol>
      </section>

      <div className="columns-3">
        <section className="section" aria-labelledby="longest">
          <h2 id="longest">Longest overdue</h2>
          {overdue.length === 0 ? (
            <p className="empty">Nobody is overdue.</p>
          ) : (
            <ol className="ledger">
              {overdue.slice(0, 7).map((r) => (
                <li key={`${r.person.id}-${r.policy.id}`}>
                  <Link to={`/people/${r.person.id}`}>{r.person.name}</Link>
                  <span className="ledger-sub">
                    {r.policy.title.replace(/ Policy$/, '')}, {deptName(r.person.dept)}
                  </span>
                  <StatusMark s={r.s} />
                </li>
              ))}
            </ol>
          )}
          <p>
            <Link to="/compliance?status=overdue">All {overdue.length} overdue signatures</Link>
          </p>
        </section>
        <section className="section" aria-labelledby="recent">
          <h2 id="recent">Recent revisions</h2>
          <ol className="ledger">
            {recent.map((v) => (
              <li key={`${v.policyId}-${v.version}`}>
                <Link to={`/policies/${v.policyId}/history?to=${v.version}`}>
                  {policyById.get(v.policyId)?.title.replace(/ Policy$/, '')} v{v.version}
                </Link>
                <span className="ledger-sub">{v.summary}</span>
                <span className="ledger-meta">
                  <KindMark kind={v.kind} /> {formatShort(v.publishedOn)}
                </span>
              </li>
            ))}
          </ol>
        </section>
        <section className="section" aria-labelledby="attention">
          <h2 id="attention">Exceptions to act on</h2>
          {attention.length === 0 ? (
            <p className="empty">No exception is waiting for a decision or about to expire.</p>
          ) : (
            <ol className="ledger">
              {attention.map(({ e, st }) => (
                <li key={e.id}>
                  <Link to={`/exceptions/${e.id}`}>{e.title}</Link>
                  <span className="ledger-sub">
                    {e.id}, {e.policyId} §{e.clause}
                  </span>
                  <span className={`pill pill-${st}`}>
                    {STATUS_LABEL[st]}
                    {st === 'expiring' && e.expiresOn ? `, ${formatShort(e.expiresOn)}` : ''}
                  </span>
                </li>
              ))}
            </ol>
          )}
          <p>
            <Link to="/exceptions">The exception register</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
