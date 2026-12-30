import { describe, expect, it } from 'vitest';
import {
  audience,
  audienceOn,
  compareAudiences,
  describeAudience,
  EVERYONE,
  inAudience,
  listJoin,
  members,
  membershipStart,
} from './audience';
import { person } from './testkit';

const nurse = person({ id: 'n1', dept: 'clinical', location: 'durham' });
const lead = person({ id: 'm1', dept: 'clinical', location: 'durham', isManager: true });
const biller = person({ id: 'b1', dept: 'billing', location: 'remote' });

describe('audience membership', () => {
  it('everyone means everyone', () => {
    expect([nurse, lead, biller].every((p) => inAudience(p, EVERYONE))).toBe(true);
  });

  it('every filter that is set must match (department AND site AND manager)', () => {
    const a = audience({ departments: ['clinical'], locations: ['durham'], managersOnly: true });
    expect(members([nurse, lead, biller], a).map((p) => p.id)).toEqual(['m1']);
    expect(inAudience(nurse, audience({ departments: ['clinical', 'billing'] }))).toBe(true);
    expect(inAudience(biller, audience({ locations: ['durham'] }))).toBe(false);
  });

  it('a filtered audience with no filters matches nobody, never everybody', () => {
    expect(members([nurse, lead, biller], audience({}))).toEqual([]);
  });

  it('named inclusion adds people the filters miss', () => {
    expect(inAudience(biller, audience({ managersOnly: true, include: ['b1'] }))).toBe(true);
  });

  it('named exclusion wins over everything, including inclusion', () => {
    expect(inAudience(nurse, { ...EVERYONE, exclude: ['n1'] })).toBe(false);
    expect(inAudience(nurse, audience({ departments: ['clinical'], include: ['n1'], exclude: ['n1'] }))).toBe(
      false,
    );
  });
});

describe('audience history', () => {
  const history = [
    { from: '2023-01-01', audience: audience({ departments: ['billing'] }), by: 'p004' },
    { from: '2026-12-30', audience: audience({ departments: ['billing', 'clinical'] }), by: 'p004' },
  ];

  it('finds the audience in force on a date', () => {
    expect(audienceOn(history, '2025-06-01')?.departments).toEqual(['billing']);
    expect(audienceOn(history, '2026-12-30')?.departments).toEqual(['billing', 'clinical']);
    expect(audienceOn(history, '2022-01-01')).toBeUndefined();
  });

  it('dates membership from the start of the unbroken run that reaches today', () => {
    expect(membershipStart(biller, history, '2026-12-30')).toBe('2023-01-01');
    expect(membershipStart(nurse, history, '2026-12-30')).toBe('2026-12-30');
    expect(membershipStart(nurse, history, '2026-12-29')).toBeUndefined();
  });

  it('restarts membership after a gap', () => {
    const gap = [
      { from: '2023-01-01', audience: EVERYONE, by: 'x' },
      { from: '2024-01-01', audience: audience({ departments: ['billing'] }), by: 'x' },
      { from: '2025-01-01', audience: EVERYONE, by: 'x' },
    ];
    expect(membershipStart(nurse, gap, '2025-06-01')).toBe('2025-01-01');
    expect(membershipStart(biller, gap, '2025-06-01')).toBe('2023-01-01');
  });

  it('ignores changes dated after the as-of date', () => {
    expect(membershipStart(nurse, history, '2026-06-01')).toBeUndefined();
  });
});

describe('comparing and describing audiences', () => {
  it('lists who joins and who leaves', () => {
    const d = compareAudiences(
      [nurse, lead, biller],
      audience({ departments: ['clinical'] }),
      audience({ managersOnly: true, include: ['b1'] }),
    );
    expect(d.added.map((p) => p.id)).toEqual(['b1']);
    expect(d.removed.map((p) => p.id)).toEqual(['n1']);
    expect(d.size).toBe(2);
  });

  it('describes an audience in plain words', () => {
    const names = {
      dept: (id: string) => ({ clinical: 'Clinical', billing: 'Billing' })[id] ?? id,
      location: (id: string) => id[0]!.toUpperCase() + id.slice(1),
    };
    expect(describeAudience(EVERYONE, names)).toBe('All staff');
    expect(
      describeAudience(audience({ departments: ['clinical', 'billing'], locations: ['durham'] }), names),
    ).toBe('Clinical and Billing at Durham');
    expect(describeAudience(audience({ managersOnly: true, include: ['a', 'b'] }), names)).toBe(
      'Managers, plus 2 named people',
    );
    expect(describeAudience(audience({}), names)).toBe('Nobody by filter');
    expect(listJoin(['a', 'b', 'c'])).toBe('a, b and c');
  });
});
