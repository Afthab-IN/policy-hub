import { describe, expect, it } from 'vitest';
import { audience } from './audience';
import { makeAttestation, signatureMatches, statusFor, verifySignature } from './attestation';
import { person, policy, signed, version } from './testkit';

const p = person({ startDate: '2020-01-06' });
const v1 = version('1.0', '2024-01-15');
const v11 = version('1.1', '2024-06-03', 'minor', '## Purpose\n\nVersion 1.1 text, clarified.\n');
const v2 = version('2.0', '2026-12-01');
const all = [v1, v11, v2];

describe('requirement and due dates', () => {
  it('a never-signed person is due a grace period after the version they must sign', () => {
    const s = statusFor(p, policy(), [v1], [], '2024-02-01');
    expect(s).toMatchObject({ status: 'due', dueOn: '2024-02-14', reason: 'first-issue', daysOverdue: 0 });
  });

  it('is still due on the due date and overdue the day after', () => {
    expect(statusFor(p, policy(), [v1], [], '2024-02-14').status).toBe('due');
    expect(statusFor(p, policy(), [v1], [], '2024-02-15')).toMatchObject({
      status: 'overdue',
      daysOverdue: 1,
    });
  });

  it('respects the policy grace period', () => {
    expect(statusFor(p, policy({ graceDays: 14 }), [v1], [], '2024-02-01')).toMatchObject({
      status: 'overdue',
      dueOn: '2024-01-29',
      daysOverdue: 3,
    });
  });

  it('a new starter is due from their start date, not the publication date', () => {
    const starter = person({ id: 'new', startDate: '2026-12-14' });
    expect(statusFor(starter, policy(), all, [], '2026-12-30')).toMatchObject({
      status: 'due',
      reason: 'new-hire',
      dueOn: '2027-01-13',
    });
  });

  it('someone who has not started yet is not assigned', () => {
    expect(statusFor(person({ startDate: '2027-01-04' }), policy(), all, [], '2026-12-30').status).toBe(
      'not-assigned',
    );
  });

  it('people outside the audience are not assigned', () => {
    expect(
      statusFor(p, policy({ audience: audience({ departments: ['billing'] }) }), all, [], '2026-12-30')
        .status,
    ).toBe('not-assigned');
  });

  it('someone added to the audience by an edit is due from the edit, not the publication', () => {
    const pol = policy({
      audienceHistory: [
        { from: '2024-01-01', audience: audience({ departments: ['billing'] }), by: 'p004' },
        { from: '2026-12-20', audience: audience({ departments: ['billing', 'clinical'] }), by: 'p004' },
      ],
    });
    expect(statusFor(p, pol, [v1], [], '2026-12-30')).toMatchObject({
      status: 'due',
      reason: 'joined-audience',
      dueOn: '2027-01-19',
    });
  });

  it('nothing is assigned before the first version is published', () => {
    expect(statusFor(p, policy(), [v1], [], '2023-12-31').status).toBe('not-assigned');
  });
});

describe('the major and minor rule', () => {
  it('a signature on a minor version counts for the whole major', () => {
    const s = statusFor(p, policy(), [v1, v11], [signed(p, v1, '2024-01-20')], '2024-08-01');
    expect(s.status).toBe('complete');
    expect(s.signature?.version).toBe('1.0');
  });

  it('a new major version resets everyone: the old signature no longer counts', () => {
    const sig = signed(p, v11, '2024-06-10');
    const before = statusFor(p, policy(), all, [sig], '2026-11-30');
    const after = statusFor(p, policy(), all, [sig], '2026-12-02');
    expect(before.status).toBe('complete');
    expect(after).toMatchObject({ status: 'due', reason: 'new-major', dueOn: '2026-12-31' });
    expect(after.signature).toBeUndefined();
    expect(after.lastSigned?.version).toBe('1.1');
  });

  it('signing the new major clears it', () => {
    const s = statusFor(
      p,
      policy(),
      all,
      [signed(p, v11, '2024-06-10'), signed(p, v2, '2026-12-03')],
      '2026-12-30',
    );
    expect(s).toMatchObject({ status: 'complete', reason: 'signed' });
    expect(s.signature?.version).toBe('2.0');
  });

  it('a signature dated in the future of the as-of date does not count yet', () => {
    expect(statusFor(p, policy(), [v1], [signed(p, v1, '2024-03-01')], '2024-02-01').status).toBe('due');
  });

  it('a version published after the as-of date does not reset anyone yet', () => {
    expect(statusFor(p, policy(), all, [signed(p, v1, '2024-01-20')], '2026-06-01').status).toBe('complete');
  });

  it('ignores signatures by other people or for other policies', () => {
    const other = person({ id: 'someone-else' });
    expect(
      statusFor(
        p,
        policy(),
        [v1],
        [signed(other, v1, '2024-01-20'), { ...signed(p, v1, '2024-01-20'), policyId: 'POL-X' }],
        '2024-03-01',
      ).status,
    ).toBe('overdue');
  });
});

describe('content hash integrity', () => {
  it('verifies a signature against the published text', () => {
    expect(verifySignature({ version: '1.0', hash: v1.hash }, all)).toBe('match');
    expect(verifySignature({ version: '1.0', hash: v2.hash }, all)).toBe('mismatch');
    expect(verifySignature({ version: '9.0', hash: v1.hash }, all)).toBe('unknown-version');
  });

  it('a signature whose hash does not match the published text does not count', () => {
    const forged = signed(p, v2, '2026-12-05', { hash: 'f'.repeat(64) });
    expect(statusFor(p, policy(), all, [forged], '2026-12-30').status).toBe('due');
  });
});

describe('annual re-attestation', () => {
  const annual = policy({ annual: true });

  it('a signature lasts one year to the same calendar date', () => {
    const s = statusFor(p, annual, [v1], [signed(p, v1, '2024-03-10')], '2024-12-01');
    expect(s).toMatchObject({ status: 'complete', validUntil: '2025-03-10', renewalOpen: false });
  });

  it('opens the renewal window 30 days before the anniversary', () => {
    const sig = [signed(p, v1, '2024-03-10')];
    expect(statusFor(p, annual, [v1], sig, '2025-02-07').renewalOpen).toBe(false);
    expect(statusFor(p, annual, [v1], sig, '2025-02-08')).toMatchObject({
      status: 'complete',
      renewalOpen: true,
    });
  });

  it('lapses on the anniversary: due that day, overdue the next', () => {
    const sig = [signed(p, v1, '2024-03-10')];
    expect(statusFor(p, annual, [v1], sig, '2025-03-10')).toMatchObject({
      status: 'due',
      reason: 'annual-renewal',
      dueOn: '2025-03-10',
    });
    expect(statusFor(p, annual, [v1], sig, '2025-03-25')).toMatchObject({
      status: 'overdue',
      daysOverdue: 15,
    });
  });

  it('handles a leap day signature', () => {
    const v = version('1.0', '2028-01-03');
    expect(statusFor(p, annual, [v], [signed(p, v, '2028-02-29')], '2028-06-01').validUntil).toBe(
      '2029-02-28',
    );
  });

  it('renewing on a later minor version restarts the year', () => {
    const s = statusFor(
      p,
      annual,
      [v1, v11],
      [signed(p, v1, '2024-01-20'), signed(p, v11, '2025-01-10')],
      '2025-06-01',
    );
    expect(s).toMatchObject({ status: 'complete', validUntil: '2026-01-10' });
  });

  it('a non-annual policy stays signed until the next major', () => {
    expect(statusFor(p, policy(), [v1], [signed(p, v1, '2024-01-20')], '2030-01-01').status).toBe('complete');
  });
});

describe('typed signatures', () => {
  it('accepts the full name, forgiving case, spacing, accents and punctuation', () => {
    expect(signatureMatches('renee  castellanos', 'Renée Castellanos')).toBe(true);
    expect(signatureMatches('Laurel Bennett-Sato', 'Laurel Bennett-Sato')).toBe(true);
    expect(signatureMatches('Laurel Bennett Sato', 'Laurel Bennett-Sato')).toBe(true);
  });

  it('rejects anything else', () => {
    expect(signatureMatches('Renée', 'Renée Castellanos')).toBe(false);
    expect(signatureMatches('', 'Renée Castellanos')).toBe(false);
    expect(signatureMatches('   ', '   ')).toBe(false);
    expect(signatureMatches('Jamal Whitfield', 'Renée Castellanos')).toBe(false);
  });

  it('records the exact version and content hash that was signed', () => {
    const a = makeAttestation({
      id: 'A-1',
      person: p,
      version: v2,
      signedName: '  ada   quint ',
      signedAt: '2026-12-30T15:00:00Z',
      quizScore: 3,
      quizTotal: 3,
    });
    expect(a).toEqual({
      id: 'A-1',
      personId: p.id,
      policyId: 'POL-T',
      version: '2.0',
      hash: v2.hash,
      signedName: 'ada quint',
      signedAt: '2026-12-30T15:00:00Z',
      quizScore: 3,
      quizTotal: 3,
    });
    expect(() =>
      makeAttestation({
        id: 'A-2',
        person: p,
        version: v2,
        signedName: 'Someone Else',
        signedAt: '2026-12-30T15:00:00Z',
      }),
    ).toThrow();
  });
});
