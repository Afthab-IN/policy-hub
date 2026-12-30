import { NavLink } from 'react-router-dom';

export function PolicyTabs({ id }: { id: string }) {
  const tabs = [
    { to: `/policies/${id}`, label: 'Text', end: true },
    { to: `/policies/${id}/history`, label: 'History and redline' },
    { to: `/policies/${id}/audience`, label: 'Audience and settings' },
    { to: `/policies/${id}/revise`, label: 'Draft a revision' },
  ];
  return (
    <nav className="tabs no-print" aria-label="Policy">
      <ul>
        {tabs.map((t) => (
          <li key={t.to}>
            <NavLink to={t.to} end={t.end}>
              {t.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
