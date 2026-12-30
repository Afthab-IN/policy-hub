/** Who a policy applies to, and since when. */
import type { IsoDate } from './dates';
import type { Audience, AudienceChange, Person } from './types';

export const EVERYONE: Audience = {
  everyone: true,
  departments: [],
  locations: [],
  managersOnly: false,
  include: [],
  exclude: [],
};

export function audience(partial: Partial<Audience>): Audience {
  return { ...EVERYONE, everyone: false, ...partial };
}

/**
 * Membership rule:
 * - Explicit exclusion always wins, then explicit inclusion.
 * - "Everyone" means every member of staff.
 * - Otherwise a person must match every filter that is set (department AND site AND manager).
 *   A filtered audience with no filters at all matches nobody, so an empty form never means "all".
 */
export function inAudience(person: Person, a: Audience): boolean {
  if (a.exclude.includes(person.id)) return false;
  if (a.include.includes(person.id)) return true;
  if (a.everyone) return true;
  const hasFilter = a.departments.length > 0 || a.locations.length > 0 || a.managersOnly;
  if (!hasFilter) return false;
  if (a.departments.length > 0 && !a.departments.includes(person.dept)) return false;
  if (a.locations.length > 0 && !a.locations.includes(person.location)) return false;
  if (a.managersOnly && !person.isManager) return false;
  return true;
}

export function members(people: readonly Person[], a: Audience): Person[] {
  return people.filter((p) => inAudience(p, a));
}

/** The audience in force on a date: the latest change dated on or before it. */
export function audienceOn(history: readonly AudienceChange[], date: IsoDate): Audience | undefined {
  let found: Audience | undefined;
  for (const h of history) if (h.from <= date) found = h.audience;
  return found;
}

/**
 * The date a person's current, unbroken membership began, or undefined if they are not a member on
 * `asOf`. Someone added to the audience by an edit today has a requirement that starts today, not on
 * the day the policy was first published.
 */
export function membershipStart(
  person: Person,
  history: readonly AudienceChange[],
  asOf: IsoDate,
): IsoDate | undefined {
  const live = history.filter((h) => h.from <= asOf);
  let start: IsoDate | undefined;
  for (let i = live.length - 1; i >= 0; i--) {
    const h = live[i] as AudienceChange;
    if (!inAudience(person, h.audience)) break;
    start = h.from;
  }
  return start;
}

export interface AudienceDelta {
  added: Person[];
  removed: Person[];
  size: number;
}

export function compareAudiences(
  people: readonly Person[],
  before: Audience | undefined,
  after: Audience,
): AudienceDelta {
  const added: Person[] = [];
  const removed: Person[] = [];
  let size = 0;
  for (const p of people) {
    const was = before ? inAudience(p, before) : false;
    const is = inAudience(p, after);
    if (is) size++;
    if (is && !was) added.push(p);
    if (was && !is) removed.push(p);
  }
  return { added, removed, size };
}

/** "Clinical and Front Desk at Knoxville, managers only, plus 2 named people". */
export function describeAudience(
  a: Audience,
  names: { dept: (id: string) => string; location: (id: string) => string },
): string {
  const extra: string[] = [];
  if (a.include.length)
    extra.push(`plus ${a.include.length} named ${a.include.length === 1 ? 'person' : 'people'}`);
  if (a.exclude.length)
    extra.push(`except ${a.exclude.length} named ${a.exclude.length === 1 ? 'person' : 'people'}`);
  let base: string;
  if (a.everyone) base = 'All staff';
  else if (!a.departments.length && !a.locations.length && !a.managersOnly) base = 'Nobody by filter';
  else {
    const who = a.departments.length
      ? listJoin(a.departments.map(names.dept))
      : a.managersOnly
        ? 'Managers'
        : 'All staff';
    const where = a.locations.length ? ` at ${listJoin(a.locations.map(names.location))}` : '';
    const mgr = a.managersOnly && a.departments.length ? ', managers only' : '';
    base = `${who}${where}${mgr}`;
  }
  return [base, ...extra].join(', ');
}

export function listJoin(items: string[]): string {
  if (items.length <= 1) return items.join('');
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
