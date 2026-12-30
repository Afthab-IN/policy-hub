import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PolicyDocument } from '../components/Document';
import { Redline } from '../components/Redline';
import { Crumbs, KindMark, Notice, plural, useTitle } from '../components/ui';
import { audienceOn, members } from '../domain/audience';
import { addDays, formatLong } from '../domain/dates';
import { parseBlocks } from '../domain/markdown';
import type { ChangeKind } from '../domain/types';
import { checkBump, classifyChange, nextVersion } from '../domain/versioning';
import { useStore } from '../state/store';
import { NotFound } from './NotFound';
import { PolicyHeader } from './PolicyReader';
import { PolicyTabs } from './PolicyTabs';

const KINDS: { kind: ChangeKind; label: string; rule: string }[] = [
  {
    kind: 'major',
    label: 'Major',
    rule: 'Changes what people must do. Everyone in the audience signs again.',
  },
  { kind: 'minor', label: 'Minor', rule: 'Clarifies or adds explanation. Existing signatures stay valid.' },
  {
    kind: 'editorial',
    label: 'Editorial',
    rule: 'Fixes wording, spelling or formatting. Existing signatures stay valid.',
  },
];

function addObligation(body: string): string {
  return body.replace(
    /(## Policy statements\n\n(?:- .*\n)+)/,
    (m) =>
      `${m}- **Yearly confirmation.** Every manager must confirm once a year that their team has read this policy.\n`,
  );
}

function addClarification(body: string): string {
  return body.replace(
    /(## Purpose\n\n.+?)(\n)/,
    (_m, para: string, nl: string) =>
      `${para} Questions about it go to the IT Service Desk on extension 4357.${nl}`,
  );
}

function fixWording(body: string): string {
  return body.replace(/review(s?) this policy/, 'review$1 the policy');
}

export default function Revise() {
  const { id = '' } = useParams();
  const { policyById, versionsByPolicy, settings, isAdmin, actor, publish, people, current } = useStore();
  const p = policyById.get(id);
  useTitle(p ? `${p.title}: draft a revision` : 'Draft a revision');
  const all = versionsByPolicy.get(id) ?? [];
  const latest = all[all.length - 1];
  const base = current(id);
  const [draft, setDraft] = useState<string | undefined>(undefined);
  const [kind, setKind] = useState<ChangeKind | undefined>(undefined);
  const [summaryText, setSummaryText] = useState('');
  const [ack, setAck] = useState(false);
  const [error, setError] = useState<string>();
  const [published, setPublished] = useState<string>();
  const [view, setView] = useState<'changes' | 'preview'>('changes');
  const text = draft ?? base?.body ?? '';
  const deferred = useDeferredValue(text);
  const classification = useMemo(
    () => (base ? classifyChange(base.body, deferred) : undefined),
    [base, deferred],
  );
  if (!p || !base || !latest) return <NotFound title={`No policy with the ID ${id}`} />;

  const suggested = classification?.suggested;
  const chosen: ChangeKind | undefined = kind ?? (suggested && suggested !== 'none' ? suggested : undefined);
  const check = chosen && classification ? checkBump(chosen, classification) : undefined;
  const aud = audienceOn(p.audienceHistory, settings.asOf);
  const audienceSize = aud ? members(people, aud).filter((x) => x.startDate <= settings.asOf).length : 0;
  const futureLocked = latest.publishedOn > settings.asOf;
  const unchanged = suggested === 'none';

  const onPublish = async () => {
    setError(undefined);
    if (!chosen) return setError('Choose the kind of change.');
    if (check?.warning && !ack) return setError('Tick the box to confirm you have read the warning.');
    const r = await publish({ policyId: id, body: text, kind: chosen, summary: summaryText });
    if (!r.ok) return setError(r.error);
    setPublished(`Published v${r.value.version} (${r.value.kind}).`);
    setDraft(undefined);
    setKind(undefined);
    setSummaryText('');
    setAck(false);
  };

  return (
    <div className="page">
      <Crumbs
        items={[
          { to: '/policies', label: 'Library' },
          { to: `/policies/${id}`, label: p.id },
          { label: 'Draft a revision' },
        ]}
      />
      <PolicyHeader id={id} />
      <PolicyTabs id={id} />

      {published && (
        <Notice tone="ok" title={published}>
          <p>
            <Link to={`/policies/${id}/history`}>See it in the history</Link> or{' '}
            <Link to={`/compliance?policy=${id}`}>check who needs to sign</Link>.
          </p>
        </Notice>
      )}
      {!isAdmin && (
        <Notice tone="warn" title={`${actor.name} cannot publish`}>
          <p>
            Only a policy administrator (the Security Officer, the Privacy and Compliance Officer or the HR
            Director) can publish. Switch Acting as at the top of the page. You can still draft and see how
            the change would be classified.
          </p>
        </Notice>
      )}
      {futureLocked && (
        <Notice tone="warn" title="A later version exists">
          <p>
            Version {latest.version} is dated {formatLong(latest.publishedOn)}, after the demo clock. Move the
            clock forward to revise it.
          </p>
        </Notice>
      )}

      <div className="revise">
        <section className="revise-editor" aria-labelledby="draft-h">
          <div className="section-head">
            <h2 id="draft-h">Draft of v{chosen ? nextVersion(base.version, chosen) : '…'}</h2>
            <div className="examples no-print">
              <span className="control-label">Try an example</span>
              <button type="button" className="link-button" onClick={() => setDraft(addObligation(text))}>
                Add an obligation
              </button>
              <button type="button" className="link-button" onClick={() => setDraft(addClarification(text))}>
                Add a clarification
              </button>
              <button type="button" className="link-button" onClick={() => setDraft(fixWording(text))}>
                Fix a word
              </button>
              {draft !== undefined && (
                <button type="button" className="link-button" onClick={() => setDraft(undefined)}>
                  Start again
                </button>
              )}
            </div>
          </div>
          <label className="visually-hidden" htmlFor="draft">
            Policy text in Markdown
          </label>
          <textarea
            id="draft"
            className="editor"
            value={text}
            spellCheck
            onChange={(e) => setDraft(e.target.value)}
            rows={26}
          />
          <p className="fine">
            Markdown: <code>## Heading</code>, <code>- clause</code>, <code>**bold**</code>,{' '}
            <code>*italic*</code>, <code>[link](https://…)</code>. HTML is shown as plain text, never run.
          </p>
        </section>

        <section className="revise-panel" aria-labelledby="classify-h">
          <h2 id="classify-h">What kind of change is this?</h2>
          {unchanged ? (
            <p className="empty">No changes yet. Edit the text or try an example.</p>
          ) : (
            classification && (
              <div className="classify" aria-live="polite">
                <p>Suggested: {suggested ? <KindMark kind={suggested} /> : null}</p>
                <ul className="reasons">
                  {classification.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
                <p className="fine">{classification.summary.headline}</p>
              </div>
            )
          )}
          <fieldset className="kinds" disabled={unchanged}>
            <legend>Publish as</legend>
            {KINDS.map((k) => (
              <label key={k.kind} className={`kind-option${chosen === k.kind ? ' is-chosen' : ''}`}>
                <input
                  type="radio"
                  name="kind"
                  value={k.kind}
                  checked={chosen === k.kind}
                  onChange={() => {
                    setKind(k.kind);
                    setAck(false);
                  }}
                />
                <span>
                  <strong>
                    {k.label} (v{nextVersion(base.version, k.kind)})
                  </strong>
                  <span className="kind-rule">{k.rule}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {check && !unchanged && (
            <div className="impact">
              <p>
                <strong>Effect:</strong> {check.effect}
              </p>
              {chosen === 'major' && (
                <p>
                  {plural(audienceSize, 'person', 'people')} will be asked to sign v
                  {nextVersion(base.version, 'major')} by {formatLong(addDays(settings.asOf, p.graceDays))}.
                </p>
              )}
              {check.warning && (
                <Notice tone="warn" title="Check the kind">
                  <p>{check.warning}</p>
                  <label className="check">
                    <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} /> I have
                    read this and want to publish as {chosen}
                  </label>
                </Notice>
              )}
            </div>
          )}
          <label className="field">
            <span className="field-label">One-line summary for the history</span>
            <input
              value={summaryText}
              onChange={(e) => setSummaryText(e.target.value)}
              placeholder="For example: MFA now required on site as well as remote"
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button
            type="button"
            className="button"
            disabled={!isAdmin || unchanged || futureLocked}
            onClick={onPublish}
          >
            Publish revision
          </button>
          <p className="fine">
            Publishing is dated {formatLong(settings.asOf)} on the demo clock and recorded with its content
            hash.
          </p>
        </section>
      </div>

      {!unchanged && (
        <section className="section" aria-labelledby="preview-h">
          <div className="section-head">
            <h2 id="preview-h">{view === 'changes' ? 'Redline against the current version' : 'Preview'}</h2>
            <div className="segmented no-print" role="group" aria-label="Show">
              <button type="button" aria-pressed={view === 'changes'} onClick={() => setView('changes')}>
                Redline
              </button>
              <button type="button" aria-pressed={view === 'preview'} onClick={() => setView('preview')}>
                Preview
              </button>
            </div>
          </div>
          {view === 'changes' ? (
            <Redline before={base.body} after={deferred} changesOnly />
          ) : (
            <PolicyDocument blocks={parseBlocks(deferred)} />
          )}
        </section>
      )}
    </div>
  );
}
