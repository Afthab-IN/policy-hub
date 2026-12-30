/**
 * Reminder schedule. One message per person per run, listing everything they owe, at four stages:
 * - upcoming: 14 days or less before the due date (also for annual renewals)
 * - final: 3 days or less before the due date
 * - overdue: after the due date, repeated weekly
 * - escalation: 7 or more days overdue, repeated weekly, copied to the line manager
 * A stage is sent once per due date (upcoming, final) or at most once a week (overdue, escalation).
 */
import type { StatusRow } from './completion';
import { addDays, daysBetween, formatShort, type IsoDate } from './dates';
import type { Person, ReminderRecord, ReminderStage } from './types';

export const UPCOMING_DAYS = 14;
export const FINAL_DAYS = 3;
export const ESCALATE_AFTER_DAYS = 7;
export const REPEAT_DAYS = 7;

const SEVERITY: Record<ReminderStage, number> = { upcoming: 0, final: 1, overdue: 2, escalation: 3 };

export function stageFor(row: StatusRow, asOf: IsoDate): ReminderStage | undefined {
  const { s } = row;
  if (s.status === 'overdue') return s.daysOverdue >= ESCALATE_AFTER_DAYS ? 'escalation' : 'overdue';
  const open = s.status === 'due' || (s.status === 'complete' && s.renewalOpen);
  if (!open || !s.dueOn) return undefined;
  const left = daysBetween(asOf, s.dueOn);
  if (left <= FINAL_DAYS) return 'final';
  if (left <= UPCOMING_DAYS) return 'upcoming';
  return undefined;
}

function alreadySent(
  row: StatusRow,
  stage: ReminderStage,
  sent: readonly ReminderRecord[],
  asOf: IsoDate,
): boolean {
  return sent.some((r) => {
    if (r.personId !== row.person.id || !r.policyIds.includes(row.policy.id)) return false;
    if (r.sentOn > asOf) return false;
    if (stage === 'overdue' || stage === 'escalation')
      return SEVERITY[r.stage] >= SEVERITY.overdue && daysBetween(r.sentOn, asOf) < REPEAT_DAYS;
    // Upcoming and final: once each per due date. A reminder sent inside this cycle's window counts.
    const windowStart = addDays(row.s.dueOn as IsoDate, -UPCOMING_DAYS);
    return r.sentOn >= windowStart && SEVERITY[r.stage] >= SEVERITY[stage];
  });
}

export interface ReminderItem {
  row: StatusRow;
  stage: ReminderStage;
}

export interface ReminderDraft {
  person: Person;
  stage: ReminderStage;
  items: ReminderItem[];
  ccManager?: Person;
  subject: string;
  body: string;
}

const firstName = (name: string) => name.split(' ')[0] ?? name;

export function pendingReminders(
  rows: readonly StatusRow[],
  sent: readonly ReminderRecord[],
  asOf: IsoDate,
  peopleById: ReadonlyMap<string, Person>,
  sender: Person,
): ReminderDraft[] {
  const byPerson = new Map<string, ReminderItem[]>();
  for (const row of rows) {
    const stage = stageFor(row, asOf);
    if (!stage || alreadySent(row, stage, sent, asOf)) continue;
    const list = byPerson.get(row.person.id) ?? [];
    list.push({ row, stage });
    byPerson.set(row.person.id, list);
  }
  const drafts: ReminderDraft[] = [];
  for (const items of byPerson.values()) {
    const person = (items[0] as ReminderItem).row.person;
    const stage = items.reduce<ReminderStage>(
      (m, i) => (SEVERITY[i.stage] > SEVERITY[m] ? i.stage : m),
      'upcoming',
    );
    const ccManager =
      stage === 'escalation' && person.managerId ? peopleById.get(person.managerId) : undefined;
    items.sort(
      (a, b) =>
        SEVERITY[b.stage] - SEVERITY[a.stage] || (a.row.s.dueOn ?? '').localeCompare(b.row.s.dueOn ?? ''),
    );
    const n = items.length;
    const what = n === 1 ? (items[0] as ReminderItem).row.policy.title : `${n} policies`;
    const subject =
      stage === 'escalation' || stage === 'overdue'
        ? `Overdue: ${what} ${n === 1 ? 'needs' : 'need'} your signature`
        : stage === 'final'
          ? `Due in ${FINAL_DAYS} days or less: ${what}`
          : `Coming up: ${what} to read and sign`;
    const lines = items.map(({ row }) => {
      const due = row.s.dueOn ? formatShort(row.s.dueOn) : '';
      const v =
        row.s.status === 'overdue'
          ? `overdue by ${row.s.daysOverdue} day${row.s.daysOverdue === 1 ? '' : 's'}`
          : `due ${due}`;
      return `- ${row.policy.title} (${row.policy.id}), ${v}`;
    });
    const body = [
      `Hi ${firstName(person.name)},`,
      '',
      n === 1
        ? 'This policy is waiting for your signature in the Policy Register:'
        : 'These policies are waiting for your signature in the Policy Register:',
      '',
      ...lines,
      '',
      'Open "My policies", read each one and sign with your full name. Most take under ten minutes.',
      ccManager
        ? `Your manager, ${ccManager.name}, is copied because at least one item is more than a week overdue.`
        : '',
      'If you think a policy does not apply to your role, reply to this message.',
      '',
      sender.name,
      sender.title,
    ]
      .filter((l, i, all) => !(l === '' && all[i - 1] === ''))
      .join('\n');
    drafts.push({ person, stage, items, ccManager, subject, body });
  }
  return drafts.sort(
    (a, b) => SEVERITY[b.stage] - SEVERITY[a.stage] || a.person.name.localeCompare(b.person.name),
  );
}

export function toRecord(draft: ReminderDraft, id: string, sentOn: IsoDate): ReminderRecord {
  return {
    id,
    personId: draft.person.id,
    policyIds: draft.items.map((i) => i.row.policy.id),
    stage: draft.stage,
    sentOn,
    ccManagerId: draft.ccManager?.id,
    subject: draft.subject,
    body: draft.body,
  };
}

export const STAGE_LABEL: Record<ReminderStage, string> = {
  upcoming: 'Coming up',
  final: 'Final notice',
  overdue: 'Overdue',
  escalation: 'Escalated to manager',
};
