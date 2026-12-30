import { describe, expect, it } from 'vitest';
import {
  createRequest,
  decide,
  effectiveStatus,
  MAX_DAYS,
  nextExceptionId,
  revoke,
  validateRequest,
  type RequestInput,
} from './exceptions';

const body = '## Purpose\n\nWhy.\n\n## Policy statements\n\n- You must lock it.\n- Never share it.';
const input: RequestInput = {
  policyId: 'POL-04',
  clause: '2.1',
  requesterId: 'p100',
  title: 'Lab analyser stays signed in',
  justification: 'The analyser stops its overnight batch when the workstation locks.',
  compensatingControls: 'Locked room, isolated network segment.',
  risk: 'medium',
  requestedDays: 90,
};
const approvers = ['p004', 'p003', 'p100'];

describe('validating a request', () => {
  it('accepts a complete request', () => {
    expect(validateRequest(input, body)).toEqual({});
  });

  it('needs a clause that exists in the current text', () => {
    expect(validateRequest({ ...input, clause: '2.9' }, body).clause).toBeDefined();
  });

  it('needs a real justification', () => {
    expect(validateRequest({ ...input, justification: 'Because.' }, body).justification).toBeDefined();
  });

  it('needs compensating controls for medium and high risk but not low', () => {
    expect(validateRequest({ ...input, compensatingControls: '' }, body).compensatingControls).toBeDefined();
    expect(
      validateRequest({ ...input, risk: 'low', compensatingControls: '' }, body).compensatingControls,
    ).toBeUndefined();
  });

  it('caps the length by risk', () => {
    expect(MAX_DAYS).toEqual({ low: 365, medium: 180, high: 90 });
    expect(validateRequest({ ...input, risk: 'high', requestedDays: 91 }, body).requestedDays).toMatch(
      /1 and 90/,
    );
    expect(
      validateRequest({ ...input, risk: 'high', requestedDays: 90 }, body).requestedDays,
    ).toBeUndefined();
    expect(validateRequest({ ...input, requestedDays: 0 }, body).requestedDays).toBeDefined();
    expect(validateRequest({ ...input, requestedDays: 1.5 }, body).requestedDays).toBeDefined();
  });
});

describe('deciding', () => {
  const req = createRequest(input, 'EX-2026-010', '2026-12-30');

  it('starts pending with trimmed text', () => {
    expect(req.status).toBe('pending');
    expect(createRequest({ ...input, title: '  x  ' }, 'id', '2026-12-30').title).toBe('x');
  });

  it('nobody can decide their own request', () => {
    expect(decide(req, { decision: 'approved', by: 'p100', on: '2026-12-30', note: '' }, approvers)).toEqual({
      ok: false,
      error: expect.stringMatching(/own request/),
    });
  });

  it('only approvers can decide', () => {
    expect(decide(req, { decision: 'approved', by: 'p555', on: '2026-12-30', note: '' }, approvers).ok).toBe(
      false,
    );
  });

  it('approval sets the expiry from the decision date', () => {
    const r = decide(req, { decision: 'approved', by: 'p004', on: '2027-01-04', note: 'ok' }, approvers);
    expect(r.ok && r.exception).toMatchObject({
      status: 'approved',
      decidedBy: 'p004',
      decidedOn: '2027-01-04',
      expiresOn: '2027-04-04',
    });
  });

  it('an approver can shorten the period but never exceed the risk maximum', () => {
    const shorter = decide(
      req,
      { decision: 'approved', by: 'p004', on: '2026-12-30', note: '', days: 30 },
      approvers,
    );
    expect(shorter.ok && shorter.exception.expiresOn).toBe('2027-01-29');
    const longer = decide(
      req,
      { decision: 'approved', by: 'p004', on: '2026-12-30', note: '', days: 400 },
      approvers,
    );
    expect(longer.ok && longer.exception.expiresOn).toBe('2027-06-28');
  });

  it('rejection needs a reason', () => {
    expect(
      decide(req, { decision: 'rejected', by: 'p004', on: '2026-12-30', note: 'no' }, approvers).ok,
    ).toBe(false);
    const r = decide(
      req,
      { decision: 'rejected', by: 'p004', on: '2026-12-30', note: 'Use the shared mailbox instead.' },
      approvers,
    );
    expect(r.ok && r.exception.status).toBe('rejected');
    expect(r.ok && r.exception.expiresOn).toBeUndefined();
  });

  it('a decided request cannot be decided again', () => {
    const r = decide(req, { decision: 'approved', by: 'p004', on: '2026-12-30', note: '' }, approvers);
    if (!r.ok) throw new Error('expected approval');
    expect(
      decide(
        r.exception,
        { decision: 'rejected', by: 'p003', on: '2026-12-31', note: 'Changed my mind.' },
        approvers,
      ).ok,
    ).toBe(false);
  });

  it('revocation ends an approved exception the same day and needs a reason', () => {
    const r = decide(req, { decision: 'approved', by: 'p004', on: '2026-12-30', note: '' }, approvers);
    if (!r.ok) throw new Error('expected approval');
    expect(revoke(r.exception, 'p004', '2027-01-10', 'short', approvers).ok).toBe(false);
    expect(revoke(req, 'p004', '2027-01-10', 'Work finished early.', approvers).ok).toBe(false);
    const v = revoke(r.exception, 'p004', '2027-01-10', 'Work finished early.', approvers);
    expect(v.ok && v.exception).toMatchObject({ status: 'revoked', expiresOn: '2027-01-10' });
  });
});

describe('expiry', () => {
  const approved = {
    ...createRequest(input, 'EX', '2026-01-01'),
    status: 'approved' as const,
    expiresOn: '2027-01-29',
  };

  it('is active until 30 days out, then expiring, then expired the day after', () => {
    expect(effectiveStatus(approved, '2026-12-29')).toBe('active');
    expect(effectiveStatus(approved, '2026-12-30')).toBe('expiring');
    expect(effectiveStatus(approved, '2027-01-29')).toBe('expiring');
    expect(effectiveStatus(approved, '2027-01-30')).toBe('expired');
  });

  it('pending, rejected and revoked requests keep their status', () => {
    expect(effectiveStatus({ ...approved, status: 'pending' }, '2030-01-01')).toBe('pending');
    expect(effectiveStatus({ ...approved, status: 'revoked' }, '2026-01-01')).toBe('revoked');
  });
});

describe('IDs', () => {
  it('numbers within the year of the request', () => {
    expect(
      nextExceptionId([{ id: 'EX-2026-007' }, { id: 'EX-2026-012' }, { id: 'EX-2025-030' }], '2026-12-30'),
    ).toBe('EX-2026-013');
    expect(nextExceptionId([{ id: 'EX-2026-007' }], '2027-01-02')).toBe('EX-2027-001');
  });
});
