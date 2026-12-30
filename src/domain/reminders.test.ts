import { describe, expect, it } from 'vitest';
import type { StatusRow } from './completion';
import { pendingReminders, stageFor, toRecord } from './reminders';
import { person, policy } from './testkit';
import type { ReminderRecord } from './types';

const mgr = person({ id: 'm', name: 'Mo Manager', title: 'Clinical Lead' });
const ada = person({ id: 'a', name: 'Ada Quint', managerId: 'm' });
const sender = person({
  id: 'p004',
  name: 'Jamal Whitfield',
  title: 'IT Manager and HIPAA Security Officer',
});
const peopleById = new Map([mgr, ada, sender].map((p) => [p.id, p]));
const polA = policy({ id: 'POL-A', title: 'Alpha Policy' });
const polB = policy({ id: 'POL-B', title: 'Beta Policy' });

const due = (dueOn: string, pol = polA): StatusRow => ({
  person: ada,
  policy: pol,
  s: { status: 'due', dueOn, daysOverdue: 0, renewalOpen: false },
});
const overdue = (days: number, pol = polA): StatusRow => ({
  person: ada,
  policy: pol,
  s: { status: 'overdue', dueOn: '2026-12-01', daysOverdue: days, renewalOpen: false },
});
const sent = (stage: ReminderRecord['stage'], sentOn: string, policyIds = ['POL-A']): ReminderRecord => ({
  id: 'R',
  personId: 'a',
  policyIds,
  stage,
  sentOn,
  subject: '',
  body: '',
});

describe('reminder stage', () => {
  const asOf = '2026-12-30';
  it('says nothing more than 14 days out', () => {
    expect(stageFor(due('2027-01-14'), asOf)).toBeUndefined();
  });
  it('sends an upcoming notice from 14 days and a final one from 3 days', () => {
    expect(stageFor(due('2027-01-13'), asOf)).toBe('upcoming');
    expect(stageFor(due('2027-01-03'), asOf)).toBe('upcoming');
    expect(stageFor(due('2027-01-02'), asOf)).toBe('final');
    expect(stageFor(due('2026-12-30'), asOf)).toBe('final');
  });
  it('is overdue for the first week, then escalates', () => {
    expect(stageFor(overdue(1), asOf)).toBe('overdue');
    expect(stageFor(overdue(6), asOf)).toBe('overdue');
    expect(stageFor(overdue(7), asOf)).toBe('escalation');
  });
  it('reminds about an open annual renewal on a valid signature', () => {
    const row: StatusRow = {
      person: ada,
      policy: polA,
      s: {
        status: 'complete',
        dueOn: '2027-01-05',
        validUntil: '2027-01-05',
        daysOverdue: 0,
        renewalOpen: true,
      },
    };
    expect(stageFor(row, asOf)).toBe('upcoming');
    expect(stageFor({ ...row, s: { ...row.s, renewalOpen: false } }, asOf)).toBeUndefined();
  });
});

describe('pending reminders', () => {
  const asOf = '2026-12-30';

  it('sends one message per person listing everything they owe', () => {
    const drafts = pendingReminders([overdue(3), due('2027-01-02', polB)], [], asOf, peopleById, sender);
    expect(drafts).toHaveLength(1);
    expect(drafts[0]!.stage).toBe('overdue');
    expect(drafts[0]!.subject).toBe('Overdue: 2 policies need your signature');
    expect(drafts[0]!.body).toContain('- Alpha Policy (POL-A), overdue by 3 days');
    expect(drafts[0]!.body).toContain('- Beta Policy (POL-B), due 2 Jan 2027');
    expect(drafts[0]!.body.startsWith('Hi Ada,')).toBe(true);
    expect(drafts[0]!.body).toContain('Jamal Whitfield');
  });

  it('copies the line manager when something is a week overdue', () => {
    const [d] = pendingReminders([overdue(9)], [], asOf, peopleById, sender);
    expect(d!.stage).toBe('escalation');
    expect(d!.ccManager?.id).toBe('m');
    expect(d!.body).toContain('Your manager, Mo Manager, is copied');
  });

  it('does not repeat an overdue reminder within a week', () => {
    expect(pendingReminders([overdue(3)], [sent('overdue', '2026-12-25')], asOf, peopleById, sender)).toEqual(
      [],
    );
    expect(
      pendingReminders([overdue(10)], [sent('overdue', '2026-12-23')], asOf, peopleById, sender),
    ).toHaveLength(1);
  });

  it('sends the upcoming and final notices once each per due date', () => {
    expect(
      pendingReminders([due('2027-01-10')], [sent('upcoming', '2026-12-28')], asOf, peopleById, sender),
    ).toEqual([]);
    expect(
      pendingReminders([due('2027-01-01')], [sent('upcoming', '2026-12-28')], asOf, peopleById, sender)[0]
        ?.stage,
    ).toBe('final');
    // An upcoming notice from an earlier cycle does not count for this due date.
    expect(
      pendingReminders([due('2027-01-10')], [sent('upcoming', '2025-12-28')], asOf, peopleById, sender),
    ).toHaveLength(1);
  });

  it('ignores reminders recorded after the as-of date', () => {
    expect(
      pendingReminders([overdue(3)], [sent('overdue', '2027-01-02')], asOf, peopleById, sender),
    ).toHaveLength(1);
  });

  it('turns a draft into an outbox record', () => {
    const [d] = pendingReminders([overdue(9)], [], asOf, peopleById, sender);
    expect(toRecord(d!, 'R-1', asOf)).toMatchObject({
      id: 'R-1',
      personId: 'a',
      policyIds: ['POL-A'],
      stage: 'escalation',
      sentOn: asOf,
      ccManagerId: 'm',
    });
  });
});
