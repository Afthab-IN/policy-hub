import { Link } from 'react-router-dom';
import { useTitle } from '../components/ui';
import { groupBy, percent, tally } from '../domain/completion';
import { formatShort } from '../domain/dates';
import type { Category } from '../domain/types';
import { nextReviewOn } from '../domain/versioning';
import { useStore } from '../state/store';

const ORDER: Category[] = ['Governance', 'People and conduct', 'Devices and access', 'Information'];

export function Library() {
  useTitle('Library');
  const { policies, rows, current, peopleById, versionsByPolicy, settings } = useStore();
  const byPolicy = groupBy(rows, (r) => r.policy.id);
  return (
    <div className="page">
      <p className="kicker">Library</p>
      <h1>Fifteen policies, in four parts</h1>
      <p className="lede">
        Each policy has an owner, a review date and a full version history. The figure on the right is the
        share of the people it applies to who have signed the version that currently counts.
      </p>
      <div className="toc">
        {ORDER.map((cat, ci) => (
          <section key={cat} className="toc-part" aria-labelledby={`part-${ci}`}>
            <h2 id={`part-${ci}`} className="toc-part-title">
              <span className="toc-part-num">Part {['I', 'II', 'III', 'IV'][ci]}</span> {cat}
            </h2>
            <ol className="toc-list">
              {policies
                .filter((p) => p.category === cat)
                .map((p) => {
                  const v = current(p.id);
                  const t = tally(byPolicy.get(p.id) ?? []);
                  const review = nextReviewOn(
                    versionsByPolicy.get(p.id) ?? [],
                    p.reviewMonths,
                    settings.asOf,
                  );
                  const reviewLate = review !== undefined && review < settings.asOf;
                  return (
                    <li key={p.id} className="toc-entry">
                      <span className="toc-num">{p.id}</span>
                      <span className="toc-title">
                        <Link to={`/policies/${p.id}`}>{p.title}</Link>
                        <span className="toc-sub">
                          Owner {peopleById.get(p.ownerId)?.name}
                          {v ? ` · v${v.version}, ${formatShort(v.publishedOn)}` : ''}
                          {p.annual ? ' · signed yearly' : ''}
                          {reviewLate && review ? (
                            <span className="flag"> · review was due {formatShort(review)}</span>
                          ) : (
                            ''
                          )}
                        </span>
                      </span>
                      <span className="toc-leader" aria-hidden="true" />
                      <span className="toc-rate" aria-label={`${percent(t.rate)} signed`}>
                        {percent(t.rate)}
                      </span>
                    </li>
                  );
                })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
