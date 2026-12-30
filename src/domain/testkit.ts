/** Small builders for unit tests. */
import { EVERYONE } from './audience';
import { contentHash } from './hash';
import type { Attestation, Audience, ChangeKind, Person, Policy, PolicyVersion } from './types';

export function person(over: Partial<Person> = {}): Person {
  return {
    id: 'p900',
    name: 'Ada Quint',
    email: 'ada.quint@cedarlinehealth.example',
    dept: 'clinical',
    location: 'durham',
    title: 'Registered Nurse',
    isManager: false,
    managerId: 'p901',
    startDate: '2020-01-06',
    ...over,
  };
}

export function policy(over: Partial<Policy> & { audience?: Audience; from?: string } = {}): Policy {
  const { audience, from, ...rest } = over;
  return {
    id: 'POL-T',
    title: 'Test Policy',
    category: 'Governance',
    ownerId: 'p004',
    approver: 'Committee',
    graceDays: 30,
    annual: false,
    reviewMonths: 12,
    quiz: [],
    quizRequired: false,
    frameworks: [],
    audienceHistory: [{ from: from ?? '2020-01-01', audience: audience ?? EVERYONE, by: 'p004' }],
    ...rest,
  };
}

export function version(
  v: string,
  publishedOn: string,
  kind: ChangeKind = 'major',
  body?: string,
): PolicyVersion {
  const text = body ?? `## Purpose\n\nVersion ${v} text.\n`;
  return {
    policyId: 'POL-T',
    version: v,
    kind,
    publishedOn,
    author: 'Tester',
    summary: '',
    body: text,
    hash: contentHash(text),
  };
}

let n = 0;
export function signed(
  p: Person,
  v: PolicyVersion,
  on: string,
  over: Partial<Attestation> = {},
): Attestation {
  n++;
  return {
    id: `T-${n}`,
    personId: p.id,
    policyId: v.policyId,
    version: v.version,
    hash: v.hash,
    signedName: p.name,
    signedAt: `${on}T15:00:00Z`,
    ...over,
  };
}
