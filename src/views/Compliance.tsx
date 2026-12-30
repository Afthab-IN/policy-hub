import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Notice, RateBar, StatusMark, plural, useTitle } from '../components/ui';
import { REASON_TEXT } from '../domain/attestation';
import { byDepartment, percent, tally, type StatusRow } from '../domain/completion';
import { toCsv } from '../domain/csv';
import { formatLong, formatShort } from '../domain/dates';
import { DEPARTMENTS, LOCATIONS, deptName, locationName } from '../domain/org';
import { pendingReminders, STAGE_LABEL } from '../domain/reminders';
import { downloadText } from '../lib/download';
import { useStore } from '../state/store';

const STATUSES = [
  { value: 'outstanding', label: 'Due or overdue' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'due', label: 'Due, not late' },
  { value: 'complete', label: 'Signed' },
  { value: 'all', label: 'Everything' },
];

function matches(r: StatusRow, status: string) {
  if (status === 'all') return true;
  if (status === 'outstanding') return r.s.status === 'due' || r.s.status === 'overdue';
  return r.s.status === status;
}

const PAGE = 100;

export default function Compliance() {
  useTitle('Compliance');
  const [params, setParams] = useSearchParams();
  const { rows, policies, settings, reminders, peopleById, actor, isAdmin, sendReminders } = useStore();
  const policy = params.get('policy') ?? '';
  const dept = params.get('dept') ?? '';
  const location = params.get('location') ?? '';
  const status = params.get('status') ?? 'outstanding';
  const q = params.get('q') ?? '';
  const [limit, setLimit] = useState(PAGE);
  const [reviewing, setReviewing] = useState(false);
  const [sentNote, setSentNote] = useState<string>();
  const [openOutbox, setOpenOutbox] = useState<string>();

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && !(key === 'status' && value === 'outstanding')) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
    setLimit(PAGE);
  };

  const scoped = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!policy || r.policy.id === policy) &&
          (!dept || r.person.dept === dept) &&
          (!location || r.person.location === location) &&
          (!q || r.person.name.toLowerCase().includes(q.toLowerCase())),
      ),
    [rows, policy, dept, location, q],
  );
  const shown = useMemo(
    () =>
      scoped
        .filter((r) => matches(r, status))
        .sort(
          (a, b) =>
            b.s.daysOverdue - a.s.daysOverdue ||
            (a.s.dueOn ?? '9').localeCompare(b.s.dueOn ?? '9') ||
            a.person.name.localeCompare(b.person.name) ||
            a.policy.id.localeCompare(b.policy.id),
        ),
    [scoped, status],
  );
  const t = tally(scoped);
  const depts = byDepartment(
    scoped,
    DEPARTMENTS.map((d) => d.id),
  ).filter((d) => d.tally.assigned > 0);
  const drafts = useMemo(
    () => pendingReminders(scoped, reminders, settings.asOf, peopleById, actor),
    [scoped, reminders, settings.asOf, peopleById, actor],
  );
  const byStage = drafts.reduce<Record<string, number>>(
    (m, d) => ({ ...m, [d.stage]: (m[d.stage] ?? 0) + 1 }),
    {},
  );

  const exportCsv = () => {
    const csv = toCsv(
      [
        'person',
        'email',
        'department',
        'site',
        'manager',
        'policy_id',
        'policy',
        'status',
        'reason',
        'due_on',
        'days_overdue',
        'signed_version',
        'signed_at_utc',
      ],
      shown.map((r) => [
        r.person.name,
        r.person.email,
        deptName(r.person.dept),
        locationName(r.person.location),
        r.person.managerId ? peopleById.get(r.person.managerId)?.name : '',
        r.policy.id,
        r.policy.title,
        r.s.status,
        r.s.reason ? REASON_TEXT[r.s.reason] : '',
        r.s.dueOn ?? '',
        r.s.daysOverdue,
        r.s.signature?.version ?? '',
        r.s.signature?.signedAt ?? '',
      ]),
    );
    downloadText(`cedarline-attestation-status-${settings.asOf}.csv`, csv);
  };

  const scopeText = [
    policy && policies.find((p) => p.id === policy)?.title,
    dept && deptName(dept as never),
    location && locationName(location as never),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="page">
      <p className="kicker">Compliance report as of {formatLong(settings.asOf)}</p>
      <h1>
        {percent(t.rate)} signed{scopeText ? ` · ${scopeText}` : ''}
      </h1>
      <p className="lede">
        {plural(t.assigned, 'required signature')}: {t.complete.toLocaleString('en-US')} current, {t.due} due
        and {t.overdue} overdue.
      </p>

      <form className="filters no-print" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="control">
          <span className="control-label">Policy</span>
          <select value={policy} onChange={(e) => set('policy', e.target.value)}>
            <option value="">All policies</option>
            {policies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} {p.title}
              </option>
            ))}
          </select>
        </label>
        <label className="control">
          <span className="control-label">Department</span>
          <select value={dept} onChange={(e) => set('dept', e.target.value)}>
            <option value="">All departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="control">
          <span className="control-label">Site</span>
          <select value={location} onChange={(e) => set('location', e.target.value)}>
            <option value="">All sites</option>
            {LOCATIONS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <label className="control">
          <span className="control-label">Status</span>
          <select value={status} onChange={(e) => set('status', e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="control grow">
          <span className="control-label">Find a person</span>
          <input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Name" />
        </label>
      </form>

      <section className="section" aria-labelledby="dept-h">
        <h2 id="dept-h">By department</h2>
        {depts.length === 0 ? (
          <p className="empty">Nothing is assigned in this scope.</p>
        ) : (
          <div className="table-scroll">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th scope="col">Department</th>
                  <th scope="col" className="num">
                    People
                  </th>
                  <th scope="col" className="num">
                    All clear
                  </th>
                  <th scope="col" className="num">
                    Overdue
                  </th>
                  <th scope="col">Signatures current</th>
                </tr>
              </thead>
              <tbody>
                {depts.map((d) => (
                  <tr key={d.dept}>
                    <th scope="row">
                      <button type="button" className="link-button" onClick={() => set('dept', d.dept)}>
                        {deptName(d.dept)}
                      </button>
                    </th>
                    <td className="num">{d.people}</td>
                    <td className="num">{d.peopleClear}</td>
                    <td className={`num${d.peopleOverdue ? ' flag' : ''}`}>{d.peopleOverdue}</td>
                    <td className="bar-cell">
                      <RateBar rate={d.tally.rate} label={`${percent(d.tally.rate)} current`} />
                      <span>
                        {percent(d.tally.rate)}{' '}
                        <span className="fine">
                          ({d.tally.complete} of {d.tally.assigned})
                        </span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="rem-h">
        <div className="section-head">
          <h2 id="rem-h">Reminders</h2>
          <p className="section-note">
            One message per person, listing everything they owe: 14 days before the due date, again at 3 days,
            weekly once overdue, and copied to the line manager after 7 days. Nothing leaves this demo; sent
            messages go to the outbox below.
          </p>
        </div>
        {drafts.length === 0 ? (
          <p className="empty">
            Nobody in this scope needs a reminder today. Everyone due has been reminded at the right stage
            already.
          </p>
        ) : (
          <div className="reminder-box">
            <p>
              <strong>{plural(drafts.length, 'person', 'people')}</strong> need a reminder today:{' '}
              {Object.entries(byStage)
                .map(([k, n]) => `${n} ${STAGE_LABEL[k as keyof typeof STAGE_LABEL].toLowerCase()}`)
                .join(', ')}
              .
            </p>
            {!reviewing ? (
              <button type="button" className="button quiet no-print" onClick={() => setReviewing(true)}>
                Review reminders
              </button>
            ) : (
              <>
                <ol className="drafts">
                  {drafts.slice(0, 50).map((d) => (
                    <li key={d.person.id}>
                      <details>
                        <summary>
                          <span className={`pill pill-${d.stage}`}>{STAGE_LABEL[d.stage]}</span>{' '}
                          {d.person.name}: {d.subject}
                        </summary>
                        <pre className="message">
                          To: {d.person.email}
                          {d.ccManager ? `\nCc: ${d.ccManager.email}` : ''}
                          {`\nSubject: ${d.subject}\n\n${d.body}`}
                        </pre>
                      </details>
                    </li>
                  ))}
                </ol>
                {drafts.length > 50 && <p className="fine">and {drafts.length - 50} more</p>}
                {!isAdmin && (
                  <Notice tone="warn">
                    <p>
                      Only a policy administrator can send reminders. Switch Acting as at the top of the page.
                    </p>
                  </Notice>
                )}
                <button
                  type="button"
                  className="button"
                  disabled={!isAdmin}
                  onClick={async () => {
                    const n = await sendReminders(drafts);
                    setReviewing(false);
                    setSentNote(
                      `${plural(n, 'reminder')} recorded in the outbox, dated ${formatShort(settings.asOf)}.`,
                    );
                  }}
                >
                  Send {plural(drafts.length, 'reminder')}
                </button>
              </>
            )}
          </div>
        )}
        {sentNote && (
          <p className="ok-text" role="status">
            {sentNote}
          </p>
        )}
      </section>

      <section className="section" aria-labelledby="people-h">
        <div className="section-head">
          <h2 id="people-h">
            {shown.length.toLocaleString('en-US')} {shown.length === 1 ? 'signature' : 'signatures'} ·{' '}
            {STATUSES.find((s) => s.value === status)?.label.toLowerCase()}
          </h2>
          <div className="head-actions no-print">
            <button type="button" className="button quiet" onClick={exportCsv} disabled={shown.length === 0}>
              Export CSV
            </button>
            <button type="button" className="button quiet" onClick={() => window.print()}>
              Print report
            </button>
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="empty">No signatures match these filters.</p>
        ) : (
          <div className="table-scroll">
            <table className="ledger-table people-table">
              <thead>
                <tr>
                  <th scope="col">Person</th>
                  <th scope="col">Department and site</th>
                  <th scope="col">Policy</th>
                  <th scope="col">Status</th>
                  <th scope="col">Why</th>
                  <th scope="col">Last signed</th>
                </tr>
              </thead>
              <tbody>
                {shown.slice(0, limit).map((r) => (
                  <tr key={`${r.person.id}-${r.policy.id}`}>
                    <th scope="row">
                      <Link to={`/people/${r.person.id}`}>{r.person.name}</Link>
                    </th>
                    <td>
                      {deptName(r.person.dept)}, {locationName(r.person.location)}
                    </td>
                    <td>
                      <Link to={`/policies/${r.policy.id}`}>{r.policy.title.replace(/ Policy$/, '')}</Link>
                    </td>
                    <td>
                      <StatusMark s={r.s} />
                    </td>
                    <td>{r.s.reason ? REASON_TEXT[r.s.reason] : ''}</td>
                    <td>
                      {r.s.lastSigned
                        ? `v${r.s.lastSigned.version}, ${formatShort(r.s.lastSigned.signedAt.slice(0, 10))}`
                        : 'Never'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {shown.length > limit && (
          <p className="no-print">
            <button type="button" className="button quiet" onClick={() => setLimit((n) => n + PAGE * 3)}>
              Show more ({shown.length - limit} left)
            </button>
          </p>
        )}
      </section>

      <section className="section no-print" aria-labelledby="outbox-h">
        <h2 id="outbox-h">Outbox</h2>
        {reminders.length === 0 ? (
          <p className="empty">No reminders sent yet.</p>
        ) : (
          <ol className="outbox">
            {reminders.slice(0, 20).map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="outbox-row"
                  aria-expanded={openOutbox === r.id}
                  onClick={() => setOpenOutbox(openOutbox === r.id ? undefined : r.id)}
                >
                  <span className="outbox-date">{formatShort(r.sentOn)}</span>
                  <span className={`pill pill-${r.stage}`}>{STAGE_LABEL[r.stage]}</span>
                  <span>
                    {peopleById.get(r.personId)?.name}: {r.subject}
                  </span>
                </button>
                {openOutbox === r.id && <pre className="message">{r.body}</pre>}
              </li>
            ))}
          </ol>
        )}
        {reminders.length > 20 && (
          <p className="fine">Showing the latest 20 of {reminders.length} reminders.</p>
        )}
      </section>
    </div>
  );
}
