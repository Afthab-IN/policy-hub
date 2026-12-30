import { useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PolicyDocument } from '../components/Document';
import { Crumbs, KindMark, RateBar, StatusMark, useTitle } from '../components/ui';
import { lineage } from '../domain/annotate';
import { audienceOn, describeAudience, members } from '../domain/audience';
import { percent, tally } from '../domain/completion';
import { formatLong, formatShort } from '../domain/dates';
import { deptName, locationName } from '../domain/org';
import { nextReviewOn } from '../domain/versioning';
import { useStore } from '../state/store';
import { NotFound } from './NotFound';
import { PolicyTabs } from './PolicyTabs';

export function HashText({ hash }: { hash: string }) {
  return (
    <code className="hash" title={hash}>
      sha256:{hash.slice(0, 12)}…{hash.slice(-6)}
    </code>
  );
}

export function PolicyHeader({ id, children }: { id: string; children?: ReactNode }) {
  const { policyById, current, peopleById, people, settings, versionsByPolicy } = useStore();
  const p = policyById.get(id);
  const v = current(id);
  if (!p || !v) return null;
  const aud = audienceOn(p.audienceHistory, settings.asOf);
  const size = aud ? members(people, aud).filter((x) => x.startDate <= settings.asOf).length : 0;
  const review = nextReviewOn(versionsByPolicy.get(id) ?? [], p.reviewMonths, settings.asOf);
  const owner = peopleById.get(p.ownerId);
  return (
    <header className="policy-head">
      <p className="kicker">
        Policy {p.id} · {p.category}
      </p>
      <h1>{p.title}</h1>
      <dl className="meta">
        <div>
          <dt>Version</dt>
          <dd>
            {v.version} <KindMark kind={v.kind} />, published {formatLong(v.publishedOn)}
          </dd>
        </div>
        <div>
          <dt>Owner</dt>
          <dd>
            {owner?.name}, {owner?.title}
          </dd>
        </div>
        <div>
          <dt>Approved by</dt>
          <dd>{p.approver}</dd>
        </div>
        <div>
          <dt>Applies to</dt>
          <dd>
            {aud
              ? describeAudience(aud, {
                  dept: (x) => deptName(x as never),
                  location: (x) => locationName(x as never),
                })
              : 'Nobody'}{' '}
            ({size} people)
          </dd>
        </div>
        <div>
          <dt>Signing</dt>
          <dd>
            {p.annual ? 'Every year, and after each major version' : 'After each major version'}; due{' '}
            {p.graceDays} days after it starts
            {p.quizRequired ? '; short quiz first' : ''}
          </dd>
        </div>
        <div>
          <dt>Next review</dt>
          <dd className={review && review < settings.asOf ? 'flag' : undefined}>
            {review ? formatLong(review) : 'n/a'}
          </dd>
        </div>
        <div>
          <dt>Content hash</dt>
          <dd>
            <HashText hash={v.hash} />
          </dd>
        </div>
      </dl>
      {children}
    </header>
  );
}

export function PolicyReader() {
  const { id = '' } = useParams();
  const { policyById, versionsByPolicy, settings, rows, rowFor, actor, current } = useStore();
  const p = policyById.get(id);
  useTitle(p?.title ?? 'Policy');
  const [notesOn, setNotesOn] = useState(true);
  const live = useMemo(
    () => (versionsByPolicy.get(id) ?? []).filter((v) => v.publishedOn <= settings.asOf),
    [versionsByPolicy, id, settings.asOf],
  );
  const lin = useMemo(() => lineage(live), [live]);
  if (!p || live.length === 0) return <NotFound title={`No policy with the ID ${id}`} />;
  const v = current(id);
  const t = tally(rows.filter((r) => r.policy.id === id));
  const mine = rowFor(actor.id, id);

  const notes = new Map<number, ReactNode>();
  const marks = new Map<number, string>();
  const inserts = new Map<number, ReactNode>();
  if (notesOn) {
    lin.origins.forEach((o, i) => {
      if (o.change === 'original') return;
      marks.set(i, `changed-in ${o.kind === 'major' ? 'changed-major' : ''}`);
      notes.set(
        i,
        <>
          <span className="note-label">{o.change === 'added' ? 'Added' : 'Amended'}</span> in{' '}
          <Link to={`/policies/${id}/history?to=${o.version}`}>v{o.version}</Link>,{' '}
          {formatShort(o.publishedOn)}
        </>,
      );
    });
    for (const r of lin.removed)
      inserts.set(
        r.beforeIndex,
        <>
          <div className="doc-main">
            <p className="doc-struck">
              <del>{r.text}</del>
            </p>
          </div>
          <aside className="doc-note">
            <span className="note-label">Removed</span> in v{r.version}, {formatShort(r.publishedOn)}
          </aside>
        </>,
      );
  }

  return (
    <div className="page">
      <Crumbs items={[{ to: '/policies', label: 'Library' }, { label: p.id }]} />
      <PolicyHeader id={id}>
        <div className="head-actions no-print">
          {mine && mine.s.status !== 'complete' && (
            <Link className="button" to={`/my/${id}`}>
              Read and sign as {actor.name}
            </Link>
          )}
          {mine && mine.s.status === 'complete' && (
            <span className="mine">
              {actor.name}: <StatusMark s={mine.s} />
            </span>
          )}
          <Link className="button quiet" to={`/exceptions/new?policy=${id}`}>
            Request an exception
          </Link>
          <button type="button" className="button quiet" onClick={() => window.print()}>
            Print this policy
          </button>
        </div>
      </PolicyHeader>
      <PolicyTabs id={id} />

      <div className="reader">
        <div className="reader-toolbar no-print">
          <label className="check">
            <input type="checkbox" checked={notesOn} onChange={(e) => setNotesOn(e.target.checked)} /> Show
            margin notes for changes
          </label>
          <span className="reader-sign">
            <RateBar rate={t.rate} label={`${percent(t.rate)} signed`} />
            <Link to={`/compliance?policy=${id}`}>
              {percent(t.rate)} signed · {t.overdue} overdue · {t.due} due
            </Link>
          </span>
        </div>
        <article aria-label={`${p.title} text`}>
          <PolicyDocument blocks={lin.blocks} notes={notes} marks={marks} inserts={inserts} />
        </article>
        <section className="references" aria-labelledby="refs">
          <h2 id="refs" className="sc-heading">
            Regulatory references
          </h2>
          <div className="refs-cols">
            {(['HIPAA', 'SOC 2'] as const).map((fw) => (
              <div key={fw}>
                <h3>{fw === 'HIPAA' ? 'HIPAA (45 CFR)' : 'SOC 2 (2017 Trust Services Criteria)'}</h3>
                <ul>
                  {p.frameworks
                    .filter((f) => f.framework === fw)
                    .map((f) => (
                      <li key={f.ref}>
                        <span className="ref">{fw === 'HIPAA' ? `§${f.ref}` : f.ref}</span> {f.title}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
          {v && (
            <p className="fine">
              Version {v.version} by {v.author}. Content hash <HashText hash={v.hash} />. A signature counts
              only when its recorded hash matches the published text.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
