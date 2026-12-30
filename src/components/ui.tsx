import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { PolicyStatus } from '../domain/attestation';
import { formatShort } from '../domain/dates';
import type { ChangeKind } from '../domain/types';

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Cedarline Policy Register`;
  }, [title]);
}

/** A small printed mark: a ring for signed, an open circle for due, a solid lozenge for overdue. */
function Glyph({ kind }: { kind: 'complete' | 'due' | 'overdue' | 'renewal' }) {
  return (
    <svg
      className={`glyph glyph-${kind}`}
      viewBox="0 0 12 12"
      width="11"
      height="11"
      aria-hidden="true"
      focusable="false"
    >
      {kind === 'complete' && (
        <>
          <circle cx="6" cy="6" r="5" fill="none" strokeWidth="1.3" />
          <circle cx="6" cy="6" r="2.3" />
        </>
      )}
      {(kind === 'due' || kind === 'renewal') && (
        <circle cx="6" cy="6" r="4.6" fill="none" strokeWidth="1.4" />
      )}
      {kind === 'overdue' && <path d="M6 0.8 11.2 6 6 11.2 0.8 6Z" />}
    </svg>
  );
}

export function StatusMark({ s, short = false }: { s: PolicyStatus; short?: boolean }) {
  if (s.status === 'complete') {
    if (s.renewalOpen && s.dueOn)
      return (
        <span className="status status-renewal">
          <Glyph kind="renewal" /> {short ? 'Renew' : 'Renew by'} {formatShort(s.dueOn)}
        </span>
      );
    return (
      <span className="status status-complete">
        <Glyph kind="complete" /> Signed{s.signature && !short ? ` v${s.signature.version}` : ''}
      </span>
    );
  }
  if (s.status === 'overdue')
    return (
      <span className="status status-overdue">
        <Glyph kind="overdue" /> Overdue {s.daysOverdue} day{s.daysOverdue === 1 ? '' : 's'}
      </span>
    );
  if (s.status === 'due')
    return (
      <span className="status status-due">
        <Glyph kind="due" /> Due {s.dueOn ? formatShort(s.dueOn) : ''}
      </span>
    );
  return <span className="status status-none">Not assigned</span>;
}

export function KindMark({ kind }: { kind: ChangeKind }) {
  return <span className={`kind kind-${kind}`}>{kind}</span>;
}

/** Horizontal proportion bar drawn in SVG, so no inline styles are needed under the strict CSP. */
export function RateBar({ rate, label }: { rate: number | null; label: string }) {
  const w = rate === null ? 0 : Math.max(0, Math.min(1, rate)) * 100;
  return (
    <svg className="ratebar" viewBox="0 0 100 6" preserveAspectRatio="none" role="img" aria-label={label}>
      <rect className="ratebar-track" x="0" y="0" width="100" height="6" />
      <rect
        className={`ratebar-fill ${rate !== null && rate < 0.9 ? 'low' : ''}`}
        x="0"
        y="0"
        width={w}
        height="6"
      />
    </svg>
  );
}

export function Notice({
  tone = 'info',
  children,
  title,
}: {
  tone?: 'info' | 'warn' | 'ok' | 'error';
  children: ReactNode;
  title?: string;
}) {
  return (
    <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      {title && <p className="notice-title">{title}</p>}
      {children}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

export function Crumbs({ items }: { items: { to?: string; label: string }[] }) {
  return (
    <nav className="crumbs no-print" aria-label="Breadcrumb">
      <ol>
        {items.map((c, i) => (
          <li key={i}>
            {c.to ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** A seal drawn for this app: two rings, a ribbon of small caps text and a cedar sprig. */
export function Seal({ label = 'Attested', size = 92 }: { label?: string; size?: number }) {
  return (
    <svg
      className="seal"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <path id="seal-ring" d="M50 50 m-35 0 a35 35 0 1 1 70 0 a35 35 0 1 1 -70 0" />
      </defs>
      <circle cx="50" cy="50" r="46" fill="none" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="42" fill="none" strokeWidth="0.75" />
      <circle cx="50" cy="50" r="26" fill="none" strokeWidth="0.75" />
      <text className="seal-text">
        <textPath href="#seal-ring" startOffset="0" textLength="216" lengthAdjust="spacing">
          {`${label.toUpperCase()} · CEDARLINE HEALTH · `}
        </textPath>
      </text>
      <path
        className="seal-sprig"
        d="M50 34 L50 66 M50 40 L42 46 M50 40 L58 46 M50 48 L40 55 M50 48 L60 55 M50 56 L43 61 M50 56 L57 61"
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
}
