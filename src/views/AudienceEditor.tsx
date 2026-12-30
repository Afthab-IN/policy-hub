import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Crumbs, Notice, plural, useTitle } from '../components/ui';
import { audienceOn, compareAudiences, EVERYONE } from '../domain/audience';
import { addDays, formatLong, formatShort } from '../domain/dates';
import { DEPARTMENTS, LOCATIONS, deptName } from '../domain/org';
import type { Audience, DeptId, LocationId } from '../domain/types';
import { useStore } from '../state/store';
import { NotFound } from './NotFound';
import { PolicyHeader } from './PolicyReader';
import { PolicyTabs } from './PolicyTabs';

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export default function AudienceEditor() {
  const { id = '' } = useParams();
  const { policyById, settings, people, peopleById, isAdmin, actor, saveAudience } = useStore();
  const p = policyById.get(id);
  useTitle(p ? `${p.title}: audience` : 'Audience');
  const saved = p ? (audienceOn(p.audienceHistory, settings.asOf) ?? EVERYONE) : EVERYONE;
  const [draft, setDraft] = useState<Audience>(saved);
  const [grace, setGrace] = useState(p?.graceDays ?? 30);
  const [annual, setAnnual] = useState(p?.annual ?? false);
  const [quiz, setQuiz] = useState(p?.quizRequired ?? false);
  const [pick, setPick] = useState('');
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string }>();
  const started = useMemo(() => people.filter((x) => x.startDate <= settings.asOf), [people, settings.asOf]);
  const delta = useMemo(() => compareAudiences(started, saved, draft), [started, saved, draft]);
  if (!p) return <NotFound title={`No policy with the ID ${id}`} />;

  const set = (patch: Partial<Audience>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setMessage(undefined);
  };
  const changed =
    JSON.stringify(draft) !== JSON.stringify(saved) ||
    grace !== p.graceDays ||
    annual !== p.annual ||
    quiz !== p.quizRequired;
  const graceValid = Number.isInteger(grace) && grace >= 7 && grace <= 90;

  const onSave = async () => {
    if (!graceValid)
      return setMessage({ tone: 'error', text: 'The grace period must be between 7 and 90 days.' });
    const r = await saveAudience(id, draft, {
      graceDays: grace,
      annual,
      quizRequired: quiz && p.quiz.length > 0,
    });
    setMessage(
      r.ok
        ? { tone: 'ok', text: 'Saved. The change is dated today on the demo clock.' }
        : { tone: 'error', text: r.error },
    );
  };

  const named = (ids: string[], key: 'include' | 'exclude') =>
    ids.length > 0 && (
      <ul className="chips">
        {ids.map((pid) => (
          <li key={pid}>
            {peopleById.get(pid)?.name ?? pid}{' '}
            <button
              type="button"
              className="link-button"
              aria-label={`Remove ${peopleById.get(pid)?.name ?? pid}`}
              onClick={() => set({ [key]: ids.filter((x) => x !== pid) })}
            >
              remove
            </button>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="page">
      <Crumbs
        items={[
          { to: '/policies', label: 'Library' },
          { to: `/policies/${id}`, label: p.id },
          { label: 'Audience' },
        ]}
      />
      <PolicyHeader id={id} />
      <PolicyTabs id={id} />
      {!isAdmin && (
        <Notice tone="warn" title={`${actor.name} cannot change audiences`}>
          <p>
            Switch Acting as to a policy administrator to save. You can still try changes and see who they
            would affect.
          </p>
        </Notice>
      )}
      <div className="audience">
        <form
          className="audience-form"
          onSubmit={(e) => {
            e.preventDefault();
            void onSave();
          }}
        >
          <fieldset>
            <legend>Who must sign</legend>
            <label className="check">
              <input
                type="radio"
                name="scope"
                checked={draft.everyone}
                onChange={() => set({ everyone: true })}
              />{' '}
              All staff
            </label>
            <label className="check">
              <input
                type="radio"
                name="scope"
                checked={!draft.everyone}
                onChange={() => set({ everyone: false })}
              />{' '}
              Only people who match every filter below
            </label>
          </fieldset>
          <fieldset disabled={draft.everyone}>
            <legend>Departments</legend>
            <div className="check-grid">
              {DEPARTMENTS.map((d) => (
                <label key={d.id} className="check">
                  <input
                    type="checkbox"
                    checked={draft.departments.includes(d.id)}
                    onChange={() => set({ departments: toggle<DeptId>(draft.departments, d.id) })}
                  />{' '}
                  {d.name}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset disabled={draft.everyone}>
            <legend>Sites</legend>
            <div className="check-grid">
              {LOCATIONS.map((l) => (
                <label key={l.id} className="check">
                  <input
                    type="checkbox"
                    checked={draft.locations.includes(l.id)}
                    onChange={() => set({ locations: toggle<LocationId>(draft.locations, l.id) })}
                  />{' '}
                  {l.name}
                </label>
              ))}
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={draft.managersOnly}
                onChange={(e) => set({ managersOnly: e.target.checked })}
              />{' '}
              Managers only
            </label>
          </fieldset>
          <fieldset>
            <legend>Named people</legend>
            <div className="inline-field">
              <label className="field">
                <span className="field-label">Person</span>
                <select value={pick} onChange={(e) => setPick(e.target.value)}>
                  <option value="">Choose someone…</option>
                  {[...people]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}, {deptName(x.dept)}
                      </option>
                    ))}
                </select>
              </label>
              <button
                type="button"
                className="button quiet"
                disabled={!pick}
                onClick={() => {
                  set({
                    include: [...new Set([...draft.include, pick])],
                    exclude: draft.exclude.filter((x) => x !== pick),
                  });
                  setPick('');
                }}
              >
                Always include
              </button>
              <button
                type="button"
                className="button quiet"
                disabled={!pick}
                onClick={() => {
                  set({
                    exclude: [...new Set([...draft.exclude, pick])],
                    include: draft.include.filter((x) => x !== pick),
                  });
                  setPick('');
                }}
              >
                Always exclude
              </button>
            </div>
            {draft.include.length > 0 && <p className="field-label">Included</p>}
            {named(draft.include, 'include')}
            {draft.exclude.length > 0 && <p className="field-label">Excluded (wins over everything)</p>}
            {named(draft.exclude, 'exclude')}
          </fieldset>
          <fieldset>
            <legend>Schedule</legend>
            <label className="field narrow-field">
              <span className="field-label">Days to sign after a requirement starts</span>
              <input
                type="number"
                min={7}
                max={90}
                value={grace}
                onChange={(e) => setGrace(Number(e.target.value))}
                aria-invalid={!graceValid}
              />
            </label>
            <label className="check">
              <input type="checkbox" checked={annual} onChange={(e) => setAnnual(e.target.checked)} />{' '}
              Re-attest every year (a signature lasts one year)
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={quiz}
                disabled={p.quiz.length === 0}
                onChange={(e) => setQuiz(e.target.checked)}
              />{' '}
              Short quiz before signing
              {p.quiz.length === 0 ? ' (this policy has no questions)' : ` (${p.quiz.length} questions)`}
            </label>
          </fieldset>
          {message && (
            <p
              className={message.tone === 'ok' ? 'ok-text' : 'error'}
              role={message.tone === 'error' ? 'alert' : 'status'}
            >
              {message.text}
            </p>
          )}
          <div className="form-actions">
            <button type="submit" className="button" disabled={!isAdmin || !changed}>
              Save audience and schedule
            </button>
            <button
              type="button"
              className="button quiet"
              disabled={!changed}
              onClick={() => {
                setDraft(saved);
                setGrace(p.graceDays);
                setAnnual(p.annual);
                setQuiz(p.quizRequired);
              }}
            >
              Undo changes
            </button>
          </div>
        </form>
        <aside className="audience-preview" aria-live="polite" aria-labelledby="impact-h">
          <h2 id="impact-h">Who this reaches</h2>
          <p className="figure-num">{delta.size}</p>
          <p className="figure-label">people on {formatShort(settings.asOf)}</p>
          {(delta.added.length > 0 || delta.removed.length > 0) && (
            <div className="delta">
              {delta.added.length > 0 && (
                <>
                  <p>
                    <strong>{plural(delta.added.length, 'person', 'people')} added.</strong> Their requirement
                    starts today and is due {formatLong(addDays(settings.asOf, grace))}.
                  </p>
                  <ul className="names">
                    {delta.added.slice(0, 8).map((x) => (
                      <li key={x.id}>{x.name}</li>
                    ))}
                    {delta.added.length > 8 && <li>and {delta.added.length - 8} more</li>}
                  </ul>
                </>
              )}
              {delta.removed.length > 0 && (
                <>
                  <p>
                    <strong>{plural(delta.removed.length, 'person', 'people')} removed.</strong> They stop
                    being chased. Their past signatures stay on record.
                  </p>
                  <ul className="names">
                    {delta.removed.slice(0, 8).map((x) => (
                      <li key={x.id}>{x.name}</li>
                    ))}
                    {delta.removed.length > 8 && <li>and {delta.removed.length - 8} more</li>}
                  </ul>
                </>
              )}
            </div>
          )}
          <h3 className="sc-heading">Audience history</h3>
          <ol className="ledger compact">
            {[...p.audienceHistory].reverse().map((h, i) => (
              <li key={i}>
                From {formatShort(h.from)}{' '}
                <span className="ledger-sub">set by {peopleById.get(h.by)?.name ?? h.by}</span>
              </li>
            ))}
          </ol>
          <p className="fine">
            Filters combine with AND. A filtered audience with no filters reaches nobody.{' '}
            <Link to={`/compliance?policy=${id}`}>See current status</Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
