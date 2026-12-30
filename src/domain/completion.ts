/** Completion rates and overdue lists, by policy, department and person. */
import { statusFor, type PolicyStatus } from './attestation';
import type { IsoDate } from './dates';
import type { Attestation, DeptId, Person, Policy, PolicyVersion } from './types';

export interface StatusRow {
  person: Person;
  policy: Policy;
  s: PolicyStatus;
}

export const pairKey = (personId: string, policyId: string) => `${personId}|${policyId}`;

export function indexSignatures(attestations: readonly Attestation[]): Map<string, Attestation[]> {
  const index = new Map<string, Attestation[]>();
  for (const a of attestations) {
    const k = pairKey(a.personId, a.policyId);
    const list = index.get(k);
    if (list) list.push(a);
    else index.set(k, [a]);
  }
  return index;
}

/** Every assigned person-policy pair with its status. Pairs that are not assigned are left out. */
export function computeStatuses(
  people: readonly Person[],
  policies: readonly Policy[],
  versions: ReadonlyMap<string, readonly PolicyVersion[]>,
  attestations: readonly Attestation[],
  asOf: IsoDate,
): StatusRow[] {
  const index = indexSignatures(attestations);
  const rows: StatusRow[] = [];
  for (const policy of policies) {
    const vs = versions.get(policy.id) ?? [];
    for (const person of people) {
      const s = statusFor(person, policy, vs, index.get(pairKey(person.id, policy.id)) ?? [], asOf);
      if (s.status !== 'not-assigned') rows.push({ person, policy, s });
    }
  }
  return rows;
}

export interface Tally {
  assigned: number;
  complete: number;
  due: number;
  overdue: number;
  /** complete / assigned, or null when nothing is assigned (never NaN). */
  rate: number | null;
}

export function tally(rows: readonly StatusRow[]): Tally {
  let complete = 0;
  let due = 0;
  let overdue = 0;
  for (const r of rows) {
    if (r.s.status === 'complete') complete++;
    else if (r.s.status === 'due') due++;
    else if (r.s.status === 'overdue') overdue++;
  }
  const assigned = complete + due + overdue;
  return { assigned, complete, due, overdue, rate: assigned ? complete / assigned : null };
}

export function groupBy<K>(rows: readonly StatusRow[], key: (r: StatusRow) => K): Map<K, StatusRow[]> {
  const out = new Map<K, StatusRow[]>();
  for (const r of rows) {
    const k = key(r);
    const list = out.get(k);
    if (list) list.push(r);
    else out.set(k, [r]);
  }
  return out;
}

export interface DepartmentCompletion {
  dept: DeptId;
  tally: Tally;
  /** People in the department with at least one assignment. */
  people: number;
  /** Of those, how many have nothing due or overdue. */
  peopleClear: number;
  /** Of those, how many have at least one overdue policy. */
  peopleOverdue: number;
}

export function byDepartment(rows: readonly StatusRow[], depts: readonly DeptId[]): DepartmentCompletion[] {
  const grouped = groupBy(rows, (r) => r.person.dept);
  return depts.map((dept) => {
    const list = grouped.get(dept) ?? [];
    const perPerson = groupBy(list, (r) => r.person.id);
    let peopleClear = 0;
    let peopleOverdue = 0;
    for (const rs of perPerson.values()) {
      if (rs.every((r) => r.s.status === 'complete')) peopleClear++;
      if (rs.some((r) => r.s.status === 'overdue')) peopleOverdue++;
    }
    return { dept, tally: tally(list), people: perPerson.size, peopleClear, peopleOverdue };
  });
}

/** Lowest completion rate first; departments with nothing assigned go last. */
export function worstFirst(list: readonly DepartmentCompletion[]): DepartmentCompletion[] {
  return [...list].sort((a, b) => {
    if (a.tally.rate === null) return b.tally.rate === null ? 0 : 1;
    if (b.tally.rate === null) return -1;
    return a.tally.rate - b.tally.rate || b.tally.overdue - a.tally.overdue;
  });
}

/** Department by policy grid of tallies. */
export function matrix(rows: readonly StatusRow[]): Map<string, Tally> {
  const grouped = groupBy(rows, (r) => `${r.person.dept}|${r.policy.id}`);
  const out = new Map<string, Tally>();
  for (const [k, list] of grouped) out.set(k, tally(list));
  return out;
}

/** Overdue pairs, longest overdue first, then by name. */
export function overdueList(rows: readonly StatusRow[]): StatusRow[] {
  return rows
    .filter((r) => r.s.status === 'overdue')
    .sort((a, b) => b.s.daysOverdue - a.s.daysOverdue || a.person.name.localeCompare(b.person.name));
}

/** Whole percent, rounded down so 99.6% never shows as 100% while someone is still outstanding. */
export function percent(rate: number | null): string {
  if (rate === null) return 'n/a';
  return `${Math.floor(rate * 100)}%`;
}
