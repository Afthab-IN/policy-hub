import { useMemo, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PolicyDocument } from '../components/Document';
import { Crumbs, Notice, Seal, StatusMark, useTitle } from '../components/ui';
import { changesSince } from '../domain/annotate';
import { formatLong, formatShort } from '../domain/dates';
import { parseBlocks } from '../domain/markdown';
import { gradeQuiz, type QuizResult } from '../domain/quiz';
import type { Attestation } from '../domain/types';
import { useStore } from '../state/store';
import { NotFound } from './NotFound';
import { HashText } from './PolicyReader';

type Step = 'read' | 'quiz' | 'sign' | 'done';

const QUIZ_TITLE: Record<number, string> = {
  1: 'One quick question',
  2: 'Two quick questions',
  3: 'Three quick questions',
  4: 'Four quick questions',
};

export default function Attest() {
  const { id = '' } = useParams();
  const { policyById, actor, rowFor, current, versionsByPolicy, sign, rows } = useStore();
  const p = policyById.get(id);
  useTitle(p ? `Sign: ${p.title}` : 'Sign');
  const v = current(id);
  const row = rowFor(actor.id, id);
  const [step, setStep] = useState<Step>('read');
  const [readToEnd, setReadToEnd] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number | undefined>>({});
  const [result, setResult] = useState<QuizResult>();
  const [typed, setTyped] = useState('');
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string>();
  const [receipt, setReceipt] = useState<Attestation>();
  const [lastActor, setLastActor] = useState(actor.id);
  if (lastActor !== actor.id) {
    // Switching person mid-flow starts again.
    setLastActor(actor.id);
    setStep('read');
    setReadToEnd(false);
    setAnswers({});
    setResult(undefined);
    setTyped('');
    setAgree(false);
    setReceipt(undefined);
  }
  const lastSigned = row?.s.lastSigned;
  const signedBody = lastSigned
    ? versionsByPolicy.get(id)?.find((x) => x.version === lastSigned.version)?.body
    : undefined;
  const since = useMemo(
    () => (signedBody && v && signedBody !== v.body ? changesSince(signedBody, v.body) : undefined),
    [signedBody, v],
  );
  if (!p || !v) return <NotFound title={`No policy with the ID ${id}`} />;

  const quizOn = p.quizRequired && p.quiz.length > 0;
  const steps: { key: Step; label: string }[] = [
    { key: 'read', label: 'Read' },
    ...(quizOn ? [{ key: 'quiz' as Step, label: 'Check' }] : []),
    { key: 'sign', label: 'Sign' },
  ];

  if (!row && !receipt)
    return (
      <div className="page narrow">
        <Crumbs items={[{ to: '/my', label: 'My policies' }, { label: p.id }]} />
        <h1>{p.title}</h1>
        <Notice title={`This policy does not apply to ${actor.name}`}>
          <p>
            It applies to a different audience. <Link to={`/policies/${id}`}>Read it in the library</Link> or
            choose someone else under Acting as.
          </p>
        </Notice>
      </div>
    );

  if (receipt) {
    const next = rows.find(
      (r) => r.person.id === actor.id && r.s.status !== 'complete' && r.policy.id !== id,
    );
    return (
      <div className="page narrow">
        <Crumbs items={[{ to: '/my', label: 'My policies' }, { label: p.id }]} />
        <section className="receipt" aria-labelledby="receipt-h">
          <Seal />
          <h1 id="receipt-h">Signed</h1>
          <p className="lede">
            {receipt.signedName} signed the {p.title}, version {receipt.version}.
          </p>
          <dl className="meta">
            <div>
              <dt>Record</dt>
              <dd>{receipt.id}</dd>
            </div>
            <div>
              <dt>Signed at</dt>
              <dd>
                {formatLong(receipt.signedAt.slice(0, 10))}, {receipt.signedAt.slice(11, 16)} UTC
              </dd>
            </div>
            <div>
              <dt>Text signed</dt>
              <dd>
                <HashText hash={receipt.hash} />
              </dd>
            </div>
            {receipt.quizTotal ? (
              <div>
                <dt>Quiz</dt>
                <dd>
                  {receipt.quizScore} of {receipt.quizTotal}
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Counts until</dt>
              <dd>
                {p.annual
                  ? `${formatLong(row?.s.validUntil ?? receipt.signedAt.slice(0, 10))}, or the next major version`
                  : 'The next major version'}
              </dd>
            </div>
          </dl>
          <p className="no-print">
            {next ? (
              <Link className="button" to={`/my/${next.policy.id}`} onClick={() => setReceipt(undefined)}>
                Next: {next.policy.title}
              </Link>
            ) : (
              <Link className="button" to="/my">
                Back to My policies
              </Link>
            )}{' '}
            <button type="button" className="button quiet" onClick={() => window.print()}>
              Print receipt
            </button>
          </p>
        </section>
      </div>
    );
  }

  const alreadyCurrent = row?.s.status === 'complete' && !row.s.renewalOpen;
  const notes = new Map<number, ReactNode>();
  const marks = new Map<number, string>();
  const inserts = new Map<number, ReactNode>();
  if (since && lastSigned) {
    since.marks.forEach((m, i) => {
      if (m === 'unchanged') return;
      marks.set(i, 'changed-in changed-major');
      notes.set(
        i,
        <>
          <span className="note-label">{m === 'added' ? 'New' : 'Changed'}</span> since v{lastSigned.version},
          which you signed
        </>,
      );
    });
    for (const r of since.removed)
      inserts.set(
        r.beforeIndex,
        <>
          <div className="doc-main">
            <p className="doc-struck">
              <del>{r.text}</del>
            </p>
          </div>
          <aside className="doc-note">
            <span className="note-label">Removed</span> since v{lastSigned.version}
          </aside>
        </>,
      );
  }

  const onCheck = () => {
    const r = gradeQuiz(p.quiz, answers);
    setResult(r);
    if (r.passed) setStep('sign');
  };

  const onSign = async () => {
    setError(undefined);
    if (!agree) return setError('Tick the statement to confirm you have read and understood the policy.');
    const r = await sign({
      policyId: id,
      personId: actor.id,
      signedName: typed,
      quizScore: quizOn ? result?.correct : undefined,
      quizTotal: quizOn ? p.quiz.length : undefined,
    });
    if (!r.ok) return setError(r.error);
    setReceipt(r.value);
    setStep('done');
  };

  return (
    <div className="page">
      <Crumbs items={[{ to: '/my', label: 'My policies' }, { label: p.id }]} />
      <p className="kicker">
        Signing as {actor.name} · {p.id} version {v.version}
      </p>
      <h1>{p.title}</h1>
      {row && (
        <p className="lede">
          <StatusMark s={row.s} />{' '}
          {alreadyCurrent
            ? `${actor.name} already has a current signature (v${row.s.signature?.version}). Signing again is optional.`
            : row.s.reason === 'new-major' && lastSigned
              ? `Version ${v.version} is a major revision. Your signature on v${lastSigned.version} no longer counts. Changed passages are marked in the margin.`
              : row.s.reason === 'annual-renewal' || row.s.renewalOpen
                ? 'This policy is signed every year. Read it again and sign to renew.'
                : `Please read the policy and sign by ${row.s.dueOn ? formatShort(row.s.dueOn) : 'the due date'}.`}
        </p>
      )}
      <ol className="stepper" aria-label="Steps">
        {steps.map((s, i) => (
          <li
            key={s.key}
            aria-current={step === s.key ? 'step' : undefined}
            className={steps.findIndex((x) => x.key === step) > i ? 'is-done' : undefined}
          >
            <span className="stepper-num">{i + 1}</span> {s.label}
          </li>
        ))}
      </ol>

      {step === 'read' && (
        <section aria-labelledby="read-h">
          <h2 id="read-h" className="visually-hidden">
            Read the policy
          </h2>
          {since && (
            <p className="fine">
              {since.changedCount} passage{since.changedCount === 1 ? '' : 's'} changed since the version you
              signed.
            </p>
          )}
          <article className="reader" aria-label={`${p.title} text`}>
            <PolicyDocument blocks={parseBlocks(v.body)} notes={notes} marks={marks} inserts={inserts} />
          </article>
          <div className="end-of-text">
            <label className="check">
              <input type="checkbox" checked={readToEnd} onChange={(e) => setReadToEnd(e.target.checked)} /> I
              have read the whole of version {v.version}
            </label>
            <button
              type="button"
              className="button"
              disabled={!readToEnd}
              onClick={() => setStep(quizOn ? 'quiz' : 'sign')}
            >
              {quizOn ? 'Continue to the quiz' : 'Continue to sign'}
            </button>
          </div>
        </section>
      )}

      {step === 'quiz' && (
        <section className="quiz" aria-labelledby="quiz-h">
          <h2 id="quiz-h">{QUIZ_TITLE[p.quiz.length] ?? `${p.quiz.length} quick questions`}</h2>
          <p>Every answer must be right. A wrong answer points you to the clause to read again.</p>
          {p.quiz.map((q, qi) => {
            const wrong = result?.wrong.find((w) => w.id === q.id);
            return (
              <fieldset key={q.id} className={`question${wrong ? ' is-wrong' : ''}`}>
                <legend>
                  {qi + 1}. {q.prompt}
                </legend>
                {q.options.map((o, oi) => (
                  <label key={oi} className="check">
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === oi}
                      onChange={() => {
                        setAnswers((a) => ({ ...a, [q.id]: oi }));
                        setResult(undefined);
                      }}
                    />{' '}
                    {o}
                  </label>
                ))}
                {wrong && (
                  <p className="error" role="alert">
                    Not quite. Read{' '}
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => {
                        setStep('read');
                        window.setTimeout(
                          () => document.getElementById(`s-${q.clause}`)?.scrollIntoView({ block: 'center' }),
                          50,
                        );
                      }}
                    >
                      clause {q.clause}
                    </button>{' '}
                    again.
                  </p>
                )}
              </fieldset>
            );
          })}
          {result && result.unanswered.length > 0 && <p className="error">Answer every question.</p>}
          <div className="form-actions">
            <button type="button" className="button" onClick={onCheck}>
              Check my answers
            </button>
            <button type="button" className="button quiet" onClick={() => setStep('read')}>
              Back to the text
            </button>
          </div>
        </section>
      )}

      {step === 'sign' && (
        <section className="sign" aria-labelledby="sign-h">
          <h2 id="sign-h">Sign</h2>
          <blockquote className="statement">
            I, {actor.name}, confirm that I have read and understood the {p.title}, version {v.version}, and
            that I will follow it. I understand that breaking it can lead to disciplinary action.
          </blockquote>
          <p className="fine">
            Text being signed: <HashText hash={v.hash} />
            {quizOn && result?.passed ? `. Quiz passed, ${result.correct} of ${result.total}.` : ''}
          </p>
          <label className="check">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I agree
            with the statement above
          </label>
          <label className="field signature-field">
            <span className="field-label">Type your full name to sign</span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              placeholder="Full name"
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <button type="button" className="button" onClick={onSign}>
              Sign version {v.version}
            </button>
            <button type="button" className="button quiet" onClick={() => setStep('read')}>
              Back to the text
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
