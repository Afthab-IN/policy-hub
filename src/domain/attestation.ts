/**
 * Attestation status: has this person signed the text they are currently required to sign?
 *
 * The rules, in order:
 * 1. Not in the audience (or not started yet): not assigned.
 * 2. A signature counts only if it is for a version of the current MAJOR version, its content hash
 *    matches that version's published text, and it is dated on or before the as-of date.
 * 3. For annual policies a counting signature lasts one year, to the same calendar date. The
 *    renewal window opens 30 days before that date.
 * 4. With no counting signature, the requirement starts on the latest of: the first publication of
 *    the current major version, the person's start date, and the day they joined the audience.
 *    It is due a grace period after that, and overdue the day after it is due.
 */
import { membershipStart } from './audience';
import { addDays, addYears, dateOf, daysBetween, maxDate, type IsoDate } from './dates';
import { baselineVersion, currentVersion, majorOf } from './versioning';
import type { Attestation, Person, Policy, PolicyVersion } from './types';

export const RENEWAL_WINDOW_DAYS = 30;

export type Status = 'not-assigned' | 'complete' | 'due' | 'overdue';

export type Reason =
  'new-hire' | 'new-major' | 'first-issue' | 'joined-audience' | 'annual-renewal' | 'signed';

export interface PolicyStatus {
  status: Status;
  reason?: Reason;
  /** When the current requirement must be met by. */
  dueOn?: IsoDate;
  /** Until when the counting signature lasts (annual policies). */
  validUntil?: IsoDate;
  /** The signature that counts now, if any. */
  signature?: Attestation;
  /** The most recent signature of any version, if any. */
  lastSigned?: Attestation;
  /** Positive when overdue. */
  daysOverdue: number;
  /** True while an annual renewal window is open on a still-valid signature. */
  renewalOpen: boolean;
}

export type HashCheck = 'match' | 'mismatch' | 'unknown-version';

/** Does the signature's content hash match the text published under that version number? */
export function verifySignature(
  a: Pick<Attestation, 'version' | 'hash'>,
  versions: readonly PolicyVersion[],
): HashCheck {
  const v = versions.find((x) => x.version === a.version);
  if (!v) return 'unknown-version';
  return v.hash === a.hash ? 'match' : 'mismatch';
}

export function statusFor(
  person: Person,
  policy: Policy,
  versions: readonly PolicyVersion[],
  signatures: readonly Attestation[],
  asOf: IsoDate,
): PolicyStatus {
  const none: PolicyStatus = { status: 'not-assigned', daysOverdue: 0, renewalOpen: false };
  if (person.startDate > asOf) return none;
  const joined = membershipStart(person, policy.audienceHistory, asOf);
  if (!joined) return none;
  const current = currentVersion(versions, asOf);
  const baseline = baselineVersion(versions, asOf);
  if (!current || !baseline) return none;

  const mine = signatures
    .filter((s) => s.personId === person.id && s.policyId === policy.id && dateOf(s.signedAt) <= asOf)
    .sort((a, b) => (a.signedAt < b.signedAt ? -1 : 1));
  const lastSigned = mine[mine.length - 1];
  const major = majorOf(current.version);
  const counting = mine.filter((s) => {
    const v = versions.find((x) => x.version === s.version);
    return (
      !!v && v.publishedOn <= asOf && majorOf(s.version) === major && verifySignature(s, versions) === 'match'
    );
  });
  const signature = counting[counting.length - 1];

  if (signature) {
    const signedOn = dateOf(signature.signedAt);
    if (!policy.annual)
      return {
        status: 'complete',
        reason: 'signed',
        signature,
        lastSigned,
        daysOverdue: 0,
        renewalOpen: false,
      };
    const validUntil = addYears(signedOn, 1);
    if (asOf < validUntil) {
      const renewalOpen = daysBetween(asOf, validUntil) <= RENEWAL_WINDOW_DAYS;
      return {
        status: 'complete',
        reason: 'signed',
        signature,
        lastSigned,
        validUntil,
        dueOn: validUntil,
        daysOverdue: 0,
        renewalOpen,
      };
    }
    // Lapsed: the anniversary is the deadline.
    const daysOverdue = daysBetween(validUntil, asOf);
    return {
      status: daysOverdue > 0 ? 'overdue' : 'due',
      reason: 'annual-renewal',
      dueOn: validUntil,
      validUntil,
      lastSigned,
      daysOverdue: Math.max(0, daysOverdue),
      renewalOpen: false,
    };
  }

  const since = maxDate(baseline.publishedOn, person.startDate, joined);
  let reason: Reason;
  if (since === person.startDate && person.startDate > baseline.publishedOn && person.startDate >= joined)
    reason = 'new-hire';
  else if (since === joined && joined > baseline.publishedOn) reason = 'joined-audience';
  else if (majorOf(baseline.version) > 1 || versions.some((v) => majorOf(v.version) < major))
    reason = 'new-major';
  else reason = 'first-issue';
  const dueOn = addDays(since, policy.graceDays);
  const daysOverdue = daysBetween(dueOn, asOf);
  return {
    status: daysOverdue > 0 ? 'overdue' : 'due',
    reason,
    dueOn,
    lastSigned,
    daysOverdue: Math.max(0, daysOverdue),
    renewalOpen: false,
  };
}

export const REASON_TEXT: Record<Reason, string> = {
  'new-hire': 'New starter',
  'new-major': 'New major version',
  'first-issue': 'Never signed',
  'joined-audience': 'Added to the audience',
  'annual-renewal': 'Annual renewal',
  signed: 'Signed',
};

/** The typed signature must be the person's full name. Case, accents, extra spaces and punctuation are forgiven. */
export function signatureMatches(typed: string, fullName: string): boolean {
  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  return norm(typed).length > 0 && norm(typed) === norm(fullName);
}

/** A signature record for the given person and version, dated at `signedAt`. */
export function makeAttestation(input: {
  id: string;
  person: Person;
  version: PolicyVersion;
  signedName: string;
  signedAt: string;
  quizScore?: number;
  quizTotal?: number;
}): Attestation {
  if (!signatureMatches(input.signedName, input.person.name))
    throw new Error('The typed name does not match the signer.');
  return {
    id: input.id,
    personId: input.person.id,
    policyId: input.version.policyId,
    version: input.version.version,
    hash: input.version.hash,
    signedName: input.signedName.trim().replace(/\s+/g, ' '),
    signedAt: input.signedAt,
    quizScore: input.quizScore,
    quizTotal: input.quizTotal,
  };
}
