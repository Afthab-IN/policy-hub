import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Notice, plural, useTitle } from '../components/ui';
import { formatLong, formatShort, isIsoDate } from '../domain/dates';
import {
  buildPackage,
  evidenceCsv,
  evidenceRows,
  verifyPackage,
  type PackageCheck,
  type SignedPackage,
} from '../domain/evidence';
import { contentHash } from '../domain/hash';
import { useStore } from '../state/store';
import { downloadText } from '../lib/download';
import { HashText } from './PolicyReader';

const PREVIEW = 25;

export default function Evidence() {
  useTitle('Evidence');
  const { people, policies, versionsByPolicy, attestations, exceptions, settings } = useStore();
  const [chosen, setChosen] = useState<string[]>(() => policies.map((p) => p.id));
  const [from, setFrom] = useState('2026-01-01');
  const [to, setTo] = useState(settings.asOf);
  const [onlyCounting, setOnlyCounting] = useState(false);
  const [check, setCheck] = useState<{ name: string; result?: PackageCheck; error?: string }>();
  const rangeError =
    (from && !isIsoDate(from)) || (to && !isIsoDate(to))
      ? 'Enter dates as YYYY-MM-DD.'
      : from && to && from > to
        ? 'The start date is after the end date.'
        : undefined;
  const scope = useMemo(
    () => ({
      policyIds: chosen,
      from: from || undefined,
      to: to || undefined,
      asOf: settings.asOf,
      countingOnly: onlyCounting,
    }),
    [chosen, from, to, settings.asOf, onlyCounting],
  );
  const rows = useMemo(() => {
    if (rangeError || chosen.length === 0) return [];
    return evidenceRows(people, policies, versionsByPolicy, attestations, scope);
  }, [people, policies, versionsByPolicy, attestations, scope, rangeError, chosen.length]);
  const mismatches = rows.filter((r) => r.hashCheck !== 'match').length;
  const stamp = `${settings.asOf}${chosen.length === policies.length ? '' : `-${chosen.length}-policies`}`;

  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const downloadJson = () => {
    const signed = buildPackage({
      people,
      policies,
      versions: versionsByPolicy,
      attestations,
      exceptions,
      scope,
    });
    downloadText(
      `cedarline-policy-evidence-${stamp}.json`,
      `${JSON.stringify(signed, null, 2)}\n`,
      'application/json',
    );
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as SignedPackage;
      if (parsed?.package?.format !== 'cedarline-policy-evidence/1' || !parsed.manifest)
        throw new Error('This is not an evidence package from this register.');
      setCheck({ name: file.name, result: verifyPackage(parsed, contentHash) });
    } catch (e) {
      setCheck({
        name: file.name,
        error:
          e instanceof SyntaxError
            ? 'The file is not valid JSON.'
            : e instanceof Error
              ? e.message
              : 'The file could not be read.',
      });
    }
  };

  return (
    <div className="page">
      <p className="kicker">Evidence for auditors</p>
      <h1>Who signed which version, and when</h1>
      <p className="lede">
        Each signature records the SHA-256 hash of the exact text signed. The CSV lists every signature in
        scope; the JSON package adds the full text of every version with its hash, so an auditor can re-hash
        the text and check each signature without trusting this app.
      </p>

      <form className="evidence-scope no-print" onSubmit={(e) => e.preventDefault()} aria-label="Scope">
        <fieldset>
          <legend>Policies</legend>
          <div className="check-grid">
            {policies.map((p) => (
              <label key={p.id} className="check">
                <input type="checkbox" checked={chosen.includes(p.id)} onChange={() => toggle(p.id)} /> {p.id}{' '}
                {p.title.replace(/ Policy$/, '')}
              </label>
            ))}
          </div>
          <p>
            <button
              type="button"
              className="link-button"
              onClick={() => setChosen(policies.map((p) => p.id))}
            >
              Select all
            </button>{' '}
            ·{' '}
            <button type="button" className="link-button" onClick={() => setChosen([])}>
              Clear
            </button>
          </p>
        </fieldset>
        <fieldset>
          <legend>Signed between</legend>
          <div className="inline-field">
            <label className="field narrow-field">
              <span className="field-label">From</span>
              <input type="date" value={from} max={settings.asOf} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="field narrow-field">
              <span className="field-label">To</span>
              <input type="date" value={to} max={settings.asOf} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={onlyCounting}
              onChange={(e) => setOnlyCounting(e.target.checked)}
            />{' '}
            Only signatures that count toward the current requirement
          </label>
        </fieldset>
      </form>

      {rangeError && (
        <p className="error" role="alert">
          {rangeError}
        </p>
      )}

      <section className="section" aria-labelledby="ev-h">
        <div className="section-head">
          <h2 id="ev-h">
            {plural(rows.length, 'signature')} in scope
            {from && to && !rangeError ? `, ${formatShort(from)} to ${formatShort(to)}` : ''}
          </h2>
          <div className="head-actions no-print">
            <button
              type="button"
              className="button"
              disabled={rows.length === 0}
              onClick={() => downloadText(`cedarline-attestations-${stamp}.csv`, evidenceCsv(rows))}
            >
              Download CSV
            </button>
            <button
              type="button"
              className="button quiet"
              disabled={chosen.length === 0 || !!rangeError}
              onClick={downloadJson}
            >
              Download JSON package
            </button>
            <button type="button" className="button quiet" onClick={() => window.print()}>
              Print register
            </button>
          </div>
        </div>
        {mismatches > 0 ? (
          <Notice tone="warn" title={`${plural(mismatches, 'signature')} do not match the published text`}>
            <p>Those rows are marked in the hash check column. They never count toward compliance.</p>
          </Notice>
        ) : (
          rows.length > 0 && (
            <p className="ok-text">
              Every signature in scope matches the published hash of the version it names.
            </p>
          )
        )}
        {chosen.length === 0 ? (
          <p className="empty">Choose at least one policy.</p>
        ) : rows.length === 0 ? (
          <p className="empty">No signatures in this scope.</p>
        ) : (
          <div className="table-scroll">
            <table className="ledger-table evidence-table">
              <caption className="print-only">
                Cedarline Health policy attestation register, as of {formatLong(settings.asOf)}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Record</th>
                  <th scope="col">Signed (UTC)</th>
                  <th scope="col">Person</th>
                  <th scope="col">Policy</th>
                  <th scope="col">Version</th>
                  <th scope="col">Text hash</th>
                  <th scope="col">Typed signature</th>
                  <th scope="col">Counts now</th>
                </tr>
              </thead>
              <tbody>
                {rows
                  .slice(-PREVIEW)
                  .reverse()
                  .map((r) => (
                    <tr key={r.recordId}>
                      <td className="mono">{r.recordId}</td>
                      <td>
                        {formatShort(r.signedAt.slice(0, 10))} {r.signedAt.slice(11, 16)}
                      </td>
                      <td>
                        <Link to={`/people/${r.personId}`}>{r.name}</Link>
                        <span className="fine block">{r.department}</span>
                      </td>
                      <td>{r.policyId}</td>
                      <td>
                        v{r.version} <span className="fine">{r.kind}</span>
                      </td>
                      <td>
                        <HashText hash={r.hash} />{' '}
                        {r.hashCheck !== 'match' && <span className="flag">does not match</span>}
                      </td>
                      <td className="typed">{r.signedName}</td>
                      <td>{r.countsNow ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
        {rows.length > PREVIEW && (
          <p className="fine no-print">
            Showing the latest {PREVIEW}. The downloads contain all {rows.length.toLocaleString('en-US')}.
          </p>
        )}
      </section>

      <section className="section no-print" aria-labelledby="verify-h">
        <h2 id="verify-h">Check a package</h2>
        <p>
          Choose a JSON package downloaded from this page. Everything is re-hashed in your browser; nothing is
          uploaded.
        </p>
        <label className="field">
          <span className="field-label">Evidence package (.json)</span>
          <input
            type="file"
            accept="application/json,.json"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </label>
        {check?.error && (
          <p className="error" role="alert">
            {check.name}: {check.error}
          </p>
        )}
        {check?.result && (
          <Notice
            tone={
              check.result.manifestMatches &&
              check.result.badSignatures === 0 &&
              check.result.badVersions === 0
                ? 'ok'
                : 'error'
            }
            title={
              check.result.manifestMatches &&
              check.result.badSignatures === 0 &&
              check.result.badVersions === 0
                ? `${check.name} checks out`
                : `${check.name} has been altered`
            }
          >
            <ul>
              <li>
                Manifest hash{' '}
                {check.result.manifestMatches ? 'matches the contents' : 'does not match the contents'}.
              </li>
              <li>
                {check.result.badVersions === 0
                  ? 'Every version text hashes to its recorded value.'
                  : `${plural(check.result.badVersions, 'version')} do not hash to their recorded value.`}
              </li>
              <li>
                {check.result.badSignatures === 0
                  ? 'Every signature names a published version hash.'
                  : `${plural(check.result.badSignatures, 'signature')} name a hash that was never published.`}
              </li>
            </ul>
          </Notice>
        )}
      </section>
    </div>
  );
}
