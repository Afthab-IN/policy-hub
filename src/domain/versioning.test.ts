import { describe, expect, it } from 'vitest';
import { buildCatalogue } from './catalogue';
import { version } from './testkit';
import {
  baselineVersion,
  checkBump,
  classifyChange,
  compareVersions,
  currentVersion,
  formatVersion,
  majorOf,
  nextReviewOn,
  nextVersion,
  parseVersion,
  resetsAttestation,
  sortVersions,
} from './versioning';

describe('version numbers', () => {
  it('parses and formats MAJOR.MINOR', () => {
    expect(parseVersion('3.12')).toEqual({ major: 3, minor: 12 });
    expect(formatVersion({ major: 2, minor: 0 })).toBe('2.0');
    expect(() => parseVersion('v3')).toThrow();
    expect(() => parseVersion('3.1.4')).toThrow();
  });

  it('compares numerically, not as text', () => {
    expect(compareVersions('2.10', '2.9')).toBeGreaterThan(0);
    expect(compareVersions('10.0', '9.9')).toBeGreaterThan(0);
    expect(
      sortVersions([{ version: '2.10' }, { version: '1.0' }, { version: '2.9' }]).map((v) => v.version),
    ).toEqual(['1.0', '2.9', '2.10']);
  });

  it('bumps the major and resets the minor for a major change', () => {
    expect(nextVersion('2.3', 'major')).toBe('3.0');
  });

  it('bumps the minor for minor and editorial changes', () => {
    expect(nextVersion('2.3', 'minor')).toBe('2.4');
    expect(nextVersion('2.3', 'editorial')).toBe('2.4');
    expect(nextVersion('2.9', 'minor')).toBe('2.10');
  });

  it('only a major version asks people to sign again', () => {
    expect(resetsAttestation('major')).toBe(true);
    expect(resetsAttestation('minor')).toBe(false);
    expect(resetsAttestation('editorial')).toBe(false);
  });
});

describe('current and baseline versions', () => {
  const vs = [
    version('1.0', '2023-01-01'),
    version('2.0', '2025-01-01'),
    version('2.1', '2025-06-01', 'minor'),
    version('3.0', '2027-02-01'),
  ];

  it('the current version is the newest one published by the date', () => {
    expect(currentVersion(vs, '2026-12-30')?.version).toBe('2.1');
    expect(currentVersion(vs, '2027-02-01')?.version).toBe('3.0');
    expect(currentVersion(vs, '2022-12-31')).toBeUndefined();
  });

  it('the baseline is the first version of the current major', () => {
    expect(baselineVersion(vs, '2026-12-30')?.version).toBe('2.0');
    expect(baselineVersion(vs, '2027-03-01')?.version).toBe('3.0');
    expect(majorOf('2.1')).toBe(2);
  });

  it('the next review is due a set number of months after the current version', () => {
    expect(nextReviewOn(vs, 12, '2026-12-30')).toBe('2026-06-01');
    expect(nextReviewOn(vs, 24, '2026-12-30')).toBe('2027-06-01');
  });
});

describe('classifying a change', () => {
  const base =
    '## Policy statements\n\n- You must lock your screen after 15 minutes.\n- The IT team checks this regularly.\n\n## Review\n\nReviewed every year.';

  it('identical text cannot be published', () => {
    expect(classifyChange(base, base).suggested).toBe('none');
  });

  it('a changed obligation is major', () => {
    const c = classifyChange(base, base.replace('15 minutes', '10 minutes'));
    expect(c.suggested).toBe('major');
    expect(c.reasons[0]).toBe('Changes an obligation (§1.1): “You must lock your screen after 10 minutes.”');
  });

  it('a new prohibition is major even when nothing else changes', () => {
    expect(
      classifyChange(
        base,
        base.replace('Reviewed every year.', 'Reviewed every year.\n\n- Never share badges.'),
      ).suggested,
    ).toBe('major');
  });

  it('removing an obligation is major too, because people stop being told', () => {
    expect(
      classifyChange(base, base.replace('- You must lock your screen after 15 minutes.\n', '')).suggested,
    ).toBe('major');
  });

  it('punctuation or a small word fix is editorial', () => {
    expect(classifyChange(base, base.replace('Reviewed every year.', 'Reviewed every year!')).suggested).toBe(
      'editorial',
    );
    expect(classifyChange(base, base.replace('checks this regularly', 'checks it regularly')).suggested).toBe(
      'editorial',
    );
  });

  it('a changed number outside an obligation is not editorial', () => {
    expect(
      classifyChange(base, base.replace('Reviewed every year.', 'Reviewed every 2 years.')).suggested,
    ).toBe('minor');
  });

  it('new explanation without obligations is minor', () => {
    const c = classifyChange(
      base,
      base.replace('checks this regularly.', 'checks this every working day and blocks devices that fail.'),
    );
    expect(c.suggested).toBe('minor');
  });

  it('agrees with the kind recorded for every published version in the register', () => {
    const { versions } = buildCatalogue();
    const byPolicy = new Map<string, typeof versions>();
    for (const v of versions) byPolicy.set(v.policyId, [...(byPolicy.get(v.policyId) ?? []), v]);
    let checked = 0;
    for (const list of byPolicy.values())
      for (let i = 1; i < list.length; i++) {
        expect(
          classifyChange(list[i - 1]!.body, list[i]!.body).suggested,
          `${list[i]!.policyId} ${list[i]!.version}`,
        ).toBe(list[i]!.kind);
        checked++;
      }
    expect(checked).toBeGreaterThanOrEqual(25);
  });
});

describe('checking the chosen kind against the suggestion', () => {
  const base = '## A\n\n- You must lock it after 15 minutes.';
  const major = classifyChange(base, base.replace('15', '5'));
  const editorial = classifyChange(base, base.replace('lock it', 'lock it,'));

  it('warns when an obligation change is published as minor', () => {
    const c = checkBump('minor', major);
    expect(c.warning).toMatch(/changes 1 obligation/);
    expect(c.effect).toMatch(/stay valid/);
  });

  it('warns when a typo fix would make everyone sign again', () => {
    expect(checkBump('major', editorial).warning).toMatch(/sign again/);
  });

  it('is quiet when the choice matches', () => {
    expect(checkBump('major', major)).toEqual({
      effect: expect.stringMatching(/Every earlier signature stops counting/),
    });
    expect(checkBump('editorial', editorial).warning).toBeUndefined();
  });
});
