import { describe, expect, it } from 'vitest';
import { audience } from './audience';
import {
  byDepartment,
  computeStatuses,
  matrix,
  overdueList,
  percent,
  tally,
  worstFirst,
  type StatusRow,
} from './completion';
import { person, policy, signed, version } from './testkit';

const v1 = version('1.0', '2026-01-05');
const nurseA = person({ id: 'a', name: 'Ana A', dept: 'clinical' });
const nurseB = person({ id: 'b', name: 'Ben B', dept: 'clinical' });
const desk = person({ id: 'c', name: 'Cy C', dept: 'front-desk' });
const biller = person({ id: 'd', name: 'Di D', dept: 'billing' });
const people = [nurseA, nurseB, desk, biller];
const pol = policy({ audience: audience({ departments: ['clinical', 'front-desk'] }) });
const versions = new Map([[pol.id, [v1]]]);

describe('statuses and tallies', () => {
  const rows = computeStatuses(people, [pol], versions, [signed(nurseA, v1, '2026-01-10')], '2026-03-01');

  it('includes only assigned people', () => {
    expect(rows.map((r) => r.person.id).sort()).toEqual(['a', 'b', 'c']);
  });

  it('counts complete, due and overdue and the rate', () => {
    expect(tally(rows)).toEqual({ assigned: 3, complete: 1, due: 0, overdue: 2, rate: 1 / 3 });
  });

  it('never divides by zero', () => {
    expect(tally([])).toEqual({ assigned: 0, complete: 0, due: 0, overdue: 0, rate: null });
    expect(percent(null)).toBe('n/a');
  });

  it('rounds percentages down so an incomplete group never shows 100%', () => {
    expect(percent(0.996)).toBe('99%');
    expect(percent(1)).toBe('100%');
    expect(percent(1 / 3)).toBe('33%');
  });
});

describe('departments', () => {
  const rows = computeStatuses(people, [pol], versions, [signed(nurseA, v1, '2026-01-10')], '2026-03-01');
  const depts = byDepartment(rows, ['clinical', 'front-desk', 'billing']);

  it('rates each department and counts people who are clear or overdue', () => {
    expect(depts[0]).toMatchObject({ dept: 'clinical', people: 2, peopleClear: 1, peopleOverdue: 1 });
    expect(depts[0]!.tally.rate).toBe(0.5);
    expect(depts[1]).toMatchObject({ dept: 'front-desk', people: 1, peopleClear: 0, peopleOverdue: 1 });
  });

  it('a department with nothing assigned has no rate rather than 0%', () => {
    expect(depts[2]).toMatchObject({ dept: 'billing', people: 0, tally: { assigned: 0, rate: null } });
  });

  it('sorts the worst first and puts unassigned departments last', () => {
    expect(worstFirst(depts).map((d) => d.dept)).toEqual(['front-desk', 'clinical', 'billing']);
  });

  it('builds a department by policy grid', () => {
    const grid = matrix(rows);
    expect(grid.get('clinical|POL-T')).toMatchObject({ assigned: 2, complete: 1 });
    expect(grid.get('billing|POL-T')).toBeUndefined();
  });
});

describe('overdue list', () => {
  it('puts the longest overdue first, then by name', () => {
    const mk = (p: typeof nurseA, days: number): StatusRow => ({
      person: p,
      policy: pol,
      s: { status: 'overdue', daysOverdue: days, renewalOpen: false },
    });
    const due: StatusRow = {
      person: biller,
      policy: pol,
      s: { status: 'due', daysOverdue: 0, renewalOpen: false },
    };
    expect(overdueList([mk(nurseB, 3), due, mk(desk, 10), mk(nurseA, 3)]).map((r) => r.person.id)).toEqual([
      'c',
      'a',
      'b',
    ]);
  });
});
