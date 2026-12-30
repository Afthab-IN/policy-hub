import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { formatLong } from '../domain/dates';
import { DEPARTMENTS, ORG_NAME } from '../domain/org';
import { ADMINS, CLOCK_OPTIONS, useStore } from '../state/store';

function ResetButton() {
  const { resetDemo } = useStore();
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(t);
  }, [armed]);
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 5000);
    return () => window.clearTimeout(t);
  }, [done]);
  return (
    <>
      <button
        type="button"
        className={`link-button${armed ? ' danger' : ''}`}
        onClick={async () => {
          if (!armed) return setArmed(true);
          setArmed(false);
          await resetDemo();
          setDone(true);
        }}
      >
        {armed ? 'Click again to reset' : 'Reset demo data'}
      </button>
      <p className="toast" role="status" aria-live="polite">
        {done ? 'Demo data reset to 30 December 2026.' : ''}
      </p>
    </>
  );
}

const NAV = [
  { to: '/', label: 'Register', end: true },
  { to: '/policies', label: 'Library' },
  { to: '/my', label: 'My policies' },
  { to: '/compliance', label: 'Compliance' },
  { to: '/exceptions', label: 'Exceptions' },
  { to: '/evidence', label: 'Evidence' },
];

export function Shell({ children }: { children: ReactNode }) {
  const { settings, setSetting, people, peopleById, rows } = useStore();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);
  const owing = rows.filter((r) => r.person.id === settings.actingAs && r.s.status !== 'complete').length;

  // After client-side navigation, move focus to the page heading for keyboard and screen reader users.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    const h1 = mainRef.current?.querySelector('h1');
    if (h1 instanceof HTMLElement) {
      h1.tabIndex = -1;
      h1.focus({ preventScroll: true });
    }
  }, [pathname]);

  const admins = ADMINS.map((id) => peopleById.get(id)).filter((p) => p !== undefined);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="masthead">
        <div className="masthead-top">
          <Link to="/" className="wordmark">
            <svg
              className="wordmark-mark"
              viewBox="0 0 24 28"
              width="20"
              height="24"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M12 1 L12 27 M12 6 L5 11 M12 6 L19 11 M12 12 L3 18 M12 12 L21 18 M12 18 L6 22 M12 18 L18 22"
                fill="none"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span>
              <span className="wordmark-org">{ORG_NAME}</span>
              <span className="wordmark-title">Policy Register</span>
            </span>
          </Link>
          <div className="masthead-controls no-print">
            <label className="control">
              <span className="control-label">Demo clock</span>
              <select value={settings.asOf} onChange={(e) => setSetting('asOf', e.target.value)}>
                {CLOCK_OPTIONS.map((o) => (
                  <option key={o.date} value={o.date}>
                    {o.label === CLOCK_OPTIONS[0]?.label ? o.label : `${formatLong(o.date)} (${o.label})`}
                  </option>
                ))}
              </select>
            </label>
            <label className="control">
              <span className="control-label">Acting as</span>
              <select value={settings.actingAs} onChange={(e) => setSetting('actingAs', e.target.value)}>
                <optgroup label="Policy administrators">
                  {admins.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}, {p.title}
                    </option>
                  ))}
                </optgroup>
                {DEPARTMENTS.map((d) => (
                  <optgroup key={d.id} label={d.name}>
                    {people
                      .filter((p) => p.dept === d.id && !ADMINS.includes(p.id))
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>
        </div>
        <nav className="nav no-print" aria-label="Main">
          <ul>
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} end={n.end}>
                  {n.label}
                  {n.to === '/my' && owing > 0 && (
                    <span className="nav-count" aria-label={`${owing} to sign`}>
                      {owing}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" ref={mainRef}>
        {children}
      </main>
      <footer className="colophon">
        <p>
          A demonstration with a fictional clinic group. Every person and record is made up, and nothing
          leaves this browser. Built by <a href="https://afthab-in.github.io/">Syed Afthab</a>.
        </p>
        <div className="no-print">
          <ResetButton />
        </div>
      </footer>
    </>
  );
}
