/**
 * Policy exceptions: a documented, time-limited permission not to follow one clause, with the
 * compensating controls that reduce the risk. Rules:
 * - The clause must exist in the policy's current text.
 * - Medium and high risk requests must describe compensating controls.
 * - Maximum length depends on risk: low 365 days, medium 180, high 90.
 * - The person deciding cannot be the person asking, and must be an approver for that policy
 *   (its owner, the Security Officer or the Privacy and Compliance Officer).
 * - Rejections and revocations need a written reason.
 * - An approved exception expires at the end of its expiry date and then no longer covers anyone.
 */
import { clauses } from './markdown';
import { addDays, daysBetween, type IsoDate } from './dates';
import type { ExceptionRequest, ExceptionRisk } from './types';

export const MAX_DAYS: Record<ExceptionRisk, number> = { low: 365, medium: 180, high: 90 };
export const EXPIRING_SOON_DAYS = 30;

export type EffectiveStatus = 'pending' | 'active' | 'expiring' | 'expired' | 'rejected' | 'revoked';

export function effectiveStatus(ex: ExceptionRequest, asOf: IsoDate): EffectiveStatus {
  if (ex.status !== 'approved') return ex.status;
  if (!ex.expiresOn) return 'active';
  if (asOf > ex.expiresOn) return 'expired';
  return daysBetween(asOf, ex.expiresOn) <= EXPIRING_SOON_DAYS ? 'expiring' : 'active';
}

export interface RequestInput {
  policyId: string;
  clause: string;
  requesterId: string;
  title: string;
  justification: string;
  compensatingControls: string;
  risk: ExceptionRisk;
  requestedDays: number;
}

export type Problems = Partial<Record<keyof RequestInput, string>>;

export function validateRequest(input: RequestInput, policyBody: string): Problems {
  const p: Problems = {};
  if (!input.title.trim()) p.title = 'Give the exception a short title.';
  if (!clauses(policyBody).some((c) => c.ref === input.clause))
    p.clause = 'Choose the clause this exception is from.';
  if (input.justification.trim().length < 30)
    p.justification = 'Explain the business or clinical need in at least 30 characters.';
  if (input.risk !== 'low' && input.compensatingControls.trim().length < 15)
    p.compensatingControls = 'Medium and high risk exceptions must say what reduces the risk.';
  const max = MAX_DAYS[input.risk];
  if (!Number.isInteger(input.requestedDays) || input.requestedDays < 1 || input.requestedDays > max)
    p.requestedDays = `Between 1 and ${max} days for a ${input.risk} risk exception.`;
  return p;
}

export function createRequest(input: RequestInput, id: string, requestedOn: IsoDate): ExceptionRequest {
  return {
    id,
    ...input,
    title: input.title.trim(),
    justification: input.justification.trim(),
    compensatingControls: input.compensatingControls.trim(),
    requestedOn,
    status: 'pending',
  };
}

export interface Decision {
  decision: 'approved' | 'rejected';
  by: string;
  on: IsoDate;
  note: string;
  /** Approved length in days; capped at the risk maximum. Defaults to the requested length. */
  days?: number;
}

export type DecideResult = { ok: true; exception: ExceptionRequest } | { ok: false; error: string };

export function decide(ex: ExceptionRequest, d: Decision, approvers: readonly string[]): DecideResult {
  if (ex.status !== 'pending') return { ok: false, error: 'This request has already been decided.' };
  if (d.by === ex.requesterId)
    return { ok: false, error: 'You cannot decide your own request. Someone else must review it.' };
  if (!approvers.includes(d.by))
    return {
      ok: false,
      error: 'Only the policy owner, the Security Officer or the Privacy and Compliance Officer can decide.',
    };
  if (d.decision === 'rejected' && d.note.trim().length < 10)
    return { ok: false, error: 'Say why the request is rejected.' };
  if (d.decision === 'rejected') {
    return {
      ok: true,
      exception: { ...ex, status: 'rejected', decidedBy: d.by, decidedOn: d.on, decisionNote: d.note.trim() },
    };
  }
  const days = Math.min(d.days ?? ex.requestedDays, MAX_DAYS[ex.risk]);
  if (!Number.isInteger(days) || days < 1) return { ok: false, error: 'Approve for at least one day.' };
  return {
    ok: true,
    exception: {
      ...ex,
      status: 'approved',
      decidedBy: d.by,
      decidedOn: d.on,
      decisionNote: d.note.trim() || undefined,
      expiresOn: addDays(d.on, days),
    },
  };
}

export function revoke(
  ex: ExceptionRequest,
  by: string,
  on: IsoDate,
  note: string,
  approvers: readonly string[],
): DecideResult {
  if (ex.status !== 'approved') return { ok: false, error: 'Only an approved exception can be revoked.' };
  if (!approvers.includes(by)) return { ok: false, error: 'Only an approver can revoke an exception.' };
  if (note.trim().length < 10) return { ok: false, error: 'Say why the exception is revoked.' };
  return {
    ok: true,
    exception: {
      ...ex,
      status: 'revoked',
      decidedBy: by,
      decidedOn: on,
      decisionNote: note.trim(),
      expiresOn: on,
    },
  };
}

/** EX-2026-007: the year of the request and a running number within that year. */
export function nextExceptionId(existing: readonly { id: string }[], on: IsoDate): string {
  const year = on.slice(0, 4);
  const prefix = `EX-${year}-`;
  const max = existing
    .filter((e) => e.id.startsWith(prefix))
    .reduce((m, e) => Math.max(m, Number(e.id.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export const STATUS_LABEL: Record<EffectiveStatus, string> = {
  pending: 'Awaiting decision',
  active: 'Active',
  expiring: 'Expiring soon',
  expired: 'Expired',
  rejected: 'Rejected',
  revoked: 'Revoked',
};
