import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Redline } from '../components/Redline';
import { Crumbs, KindMark, useTitle } from '../components/ui';
import { summarize } from '../domain/diff';
import { formatLong, formatShort } from '../domain/dates';
import { compareVersions } from '../domain/versioning';
import { useStore } from '../state/store';
import { NotFound } from './NotFound';
import { HashText, PolicyHeader } from './PolicyReader';
import { PolicyTabs } from './PolicyTabs';

export default function History() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { policyById, versionsByPolicy, settings } = useStore();
  const p = policyById.get(id);
  useTitle(p ? `${p.title}: history` : 'History');
  const [changesOnly, setChangesOnly] = useState(false);
  const live = useMemo(
    () => (versionsByPolicy.get(id) ?? []).filter((v) => v.publishedOn <= settings.asOf),
    [versionsByPolicy, id, settings.asOf],
  );
  const newest = live[live.length - 1];
  const toV = live.find((v) => v.version === params.get('to')) ?? newest;
  const toIndex = toV ? live.indexOf(toV) : -1;
  const fromV =
    live.find(
      (v) => v.version === params.get('from') && compareVersions(v.version, toV?.version ?? '0.0') < 0,
    ) ?? live[toIndex - 1];
  const summary = useMemo(() => (fromV && toV ? summarize(fromV.body, toV.body) : undefined), [fromV, toV]);
  if (!p || !newest || !toV) return <NotFound title={`No policy with the ID ${id}`} />;

  const choose = (key: 'from' | 'to', value: string) => {
    const next = new URLSearchParams(params);
    next.set(key, value);
    if (key === 'to') {
      const i = live.findIndex((v) => v.version === value);
      const prev = live[i - 1];
      if (prev && compareVersions(next.get('from') ?? '0.0', value) >= 0) next.set('from', prev.version);
    }
    setParams(next, { replace: true });
  };

  return (
    <div className="page">
      <Crumbs
        items={[
          { to: '/policies', label: 'Library' },
          { to: `/policies/${id}`, label: p.id },
          { label: 'History' },
        ]}
      />
      <PolicyHeader id={id} />
      <PolicyTabs id={id} />

      <section className="section" aria-labelledby="versions">
        <h2 id="versions">Version history</h2>
        <div className="table-scroll">
          <table className="ledger-table">
            <thead>
              <tr>
                <th scope="col">Version</th>
                <th scope="col">Kind</th>
                <th scope="col">Published</th>
                <th scope="col">Author</th>
                <th scope="col">What changed</th>
                <th scope="col">Content hash</th>
              </tr>
            </thead>
            <tbody>
              {[...live].reverse().map((v) => (
                <tr key={v.version} className={v === toV ? 'is-selected' : undefined}>
                  <th scope="row">
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => choose('to', v.version)}
                      disabled={v === live[0]}
                      aria-label={`Compare version ${v.version} with the one before`}
                    >
                      v{v.version}
                    </button>
                  </th>
                  <td>
                    <KindMark kind={v.kind} />
                    {v.kind === 'major' && v !== live[0] && (
                      <span className="fine block">everyone signs again</span>
                    )}
                  </td>
                  <td>{formatShort(v.publishedOn)}</td>
                  <td>{v.author}</td>
                  <td className="wrap">{v.summary}</td>
                  <td>
                    <HashText hash={v.hash} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {live.length < 2 || !fromV ? (
        <p className="empty">
          This policy has only one published version, so there is nothing to compare yet.
        </p>
      ) : (
        <section className="section" aria-labelledby="compare">
          <div className="section-head">
            <h2 id="compare">
              Changes from v{fromV.version} to v{toV.version}
            </h2>
            <div className="compare-controls no-print">
              <label className="control">
                <span className="control-label">From</span>
                <select value={fromV.version} onChange={(e) => choose('from', e.target.value)}>
                  {live
                    .filter((v) => compareVersions(v.version, toV.version) < 0)
                    .map((v) => (
                      <option key={v.version} value={v.version}>
                        v{v.version}, {formatShort(v.publishedOn)}
                      </option>
                    ))}
                </select>
              </label>
              <label className="control">
                <span className="control-label">To</span>
                <select value={toV.version} onChange={(e) => choose('to', e.target.value)}>
                  {live.slice(1).map((v) => (
                    <option key={v.version} value={v.version}>
                      v{v.version}, {formatShort(v.publishedOn)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={changesOnly}
                  onChange={(e) => setChangesOnly(e.target.checked)}
                />{' '}
                Changes only
              </label>
            </div>
          </div>
          {summary && (
            <div className="summary" aria-label="Summary of changes">
              <p className="summary-headline">{summary.headline}</p>
              {toIndex === live.indexOf(fromV) + 1 && (
                <p>
                  Published as <KindMark kind={toV.kind} /> on {formatLong(toV.publishedOn)}:{' '}
                  {toV.kind === 'major'
                    ? 'every earlier signature stopped counting and the audience was asked to sign again.'
                    : 'existing signatures stayed valid.'}{' '}
                  <em>{toV.summary}</em>
                </p>
              )}
              {summary.obligations.length > 0 && (
                <>
                  <h3 className="sc-heading">Obligations that changed</h3>
                  <ul className="obligations">
                    {summary.obligations.map((o, i) => (
                      <li key={i}>
                        <span className={`ob ob-${o.change}`}>{o.change}</span>{' '}
                        {o.ref && <span className="ref">§{o.ref}</span>}{' '}
                        {o.change === 'removed' ? <del>{o.before}</del> : o.after}
                        {o.change === 'changed' && (
                          <span className="ob-was">
                            Was: <del>{o.before}</del>
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          <Redline before={fromV.body} after={toV.body} changesOnly={changesOnly} />
          <p className="fine">
            Inserted words are <ins>underlined</ins> and removed words are <del>struck through</del>. Each
            changed passage carries a margin note. <Link to={`/policies/${id}`}>Read the current text</Link>
          </p>
        </section>
      )}
    </div>
  );
}
