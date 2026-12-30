/**
 * Evidence for auditors: who signed which exact text, when. Every signature row carries the content
 * hash of the version signed, and the JSON package carries the hash of every published version, so
 * an auditor can check each signature against the text without trusting this app.
 */
import { statusFor, verifySignature, type HashCheck } from './attestation';
import { computeStatuses, indexSignatures, pairKey, tally, type Tally } from './completion';
import { toCsv } from './csv';
import { dateOf, type IsoDate } from './dates';
import { canonicalJson } from './hash';
import { deptName, locationName, ORG_NAME } from './org';
import { sha256Hex } from './sha256';
import type { Attestation, ChangeKind, ExceptionRequest, Person, Policy, PolicyVersion } from './types';
import { effectiveStatus } from './exceptions';

export interface EvidenceScope {
  policyIds: readonly string[];
  from?: IsoDate;
  to?: IsoDate;
  asOf: IsoDate;
  /** Keep only the signature that satisfies each person's current requirement. */
  countingOnly?: boolean;
}

export interface EvidenceRow {
  recordId: string;
  signedAt: string;
  personId: string;
  name: string;
  email: string;
  department: string;
  location: string;
  jobTitle: string;
  policyId: string;
  policyTitle: string;
  version: string;
  kind: ChangeKind | 'unknown';
  hash: string;
  hashCheck: HashCheck;
  signedName: string;
  quiz: string;
  /** This is the signature that satisfies the person's current requirement. */
  countsNow: boolean;
}

export function inScope(a: Attestation, scope: EvidenceScope): boolean {
  const d = dateOf(a.signedAt);
  if (!scope.policyIds.includes(a.policyId)) return false;
  if (d > scope.asOf) return false;
  if (scope.from && d < scope.from) return false;
  if (scope.to && d > scope.to) return false;
  return true;
}

export function evidenceRows(
  people: readonly Person[],
  policies: readonly Policy[],
  versions: ReadonlyMap<string, readonly PolicyVersion[]>,
  attestations: readonly Attestation[],
  scope: EvidenceScope,
): EvidenceRow[] {
  const peopleById = new Map(people.map((p) => [p.id, p]));
  const policyById = new Map(policies.map((p) => [p.id, p]));
  const index = indexSignatures(attestations);
  const counting = new Set<string>();
  const seen = new Set<string>();
  const rows: EvidenceRow[] = [];
  for (const a of attestations) {
    if (!inScope(a, scope)) continue;
    const person = peopleById.get(a.personId);
    const policy = policyById.get(a.policyId);
    if (!person || !policy) continue;
    const vs = versions.get(policy.id) ?? [];
    const k = pairKey(person.id, policy.id);
    if (!seen.has(k)) {
      seen.add(k);
      const id = statusFor(person, policy, vs, index.get(k) ?? [], scope.asOf).signature?.id;
      if (id) counting.add(id);
    }
    const v = vs.find((x) => x.version === a.version);
    rows.push({
      recordId: a.id,
      signedAt: a.signedAt,
      personId: person.id,
      name: person.name,
      email: person.email,
      department: deptName(person.dept),
      location: locationName(person.location),
      jobTitle: person.title,
      policyId: policy.id,
      policyTitle: policy.title,
      version: a.version,
      kind: v?.kind ?? 'unknown',
      hash: a.hash,
      hashCheck: verifySignature(a, vs),
      signedName: a.signedName,
      quiz: a.quizTotal ? `${a.quizScore ?? 0}/${a.quizTotal}` : '',
      countsNow: counting.has(a.id),
    });
  }
  return rows
    .filter((r) => !scope.countingOnly || r.countsNow)
    .sort((a, b) => a.signedAt.localeCompare(b.signedAt) || a.name.localeCompare(b.name));
}

export const EVIDENCE_HEADER = [
  'record_id',
  'signed_at_utc',
  'person_id',
  'name',
  'email',
  'department',
  'location',
  'job_title',
  'policy_id',
  'policy_title',
  'version',
  'version_kind',
  'content_sha256',
  'hash_check',
  'typed_signature',
  'quiz',
  'counts_toward_current_requirement',
];

export function evidenceCsv(rows: readonly EvidenceRow[]): string {
  return toCsv(
    EVIDENCE_HEADER,
    rows.map((r) => [
      r.recordId,
      r.signedAt,
      r.personId,
      r.name,
      r.email,
      r.department,
      r.location,
      r.jobTitle,
      r.policyId,
      r.policyTitle,
      r.version,
      r.kind,
      r.hash,
      r.hashCheck,
      r.signedName,
      r.quiz,
      r.countsNow ? 'yes' : 'no',
    ]),
  );
}

export interface EvidencePackage {
  format: 'cedarline-policy-evidence/1';
  organisation: string;
  generatedOn: IsoDate;
  scope: { policyIds: string[]; from?: IsoDate; to?: IsoDate; asOf: IsoDate; countingOnly: boolean };
  policies: {
    id: string;
    title: string;
    owner: string;
    annual: boolean;
    frameworks: string[];
    status: Tally;
    versions: {
      version: string;
      kind: ChangeKind;
      publishedOn: IsoDate;
      author: string;
      summary: string;
      sha256: string;
      text: string;
    }[];
  }[];
  signatures: EvidenceRow[];
  exceptions: {
    id: string;
    policyId: string;
    clause: string;
    title: string;
    status: string;
    risk: string;
    decidedBy?: string;
    decidedOn?: IsoDate;
    expiresOn?: IsoDate;
  }[];
}

export interface SignedPackage {
  package: EvidencePackage;
  manifest: { sha256: string; signatures: number; versions: number };
}

export function buildPackage(input: {
  people: readonly Person[];
  policies: readonly Policy[];
  versions: ReadonlyMap<string, readonly PolicyVersion[]>;
  attestations: readonly Attestation[];
  exceptions: readonly ExceptionRequest[];
  scope: EvidenceScope;
}): SignedPackage {
  const { people, versions, attestations, scope } = input;
  const policies = input.policies.filter((p) => scope.policyIds.includes(p.id));
  const peopleById = new Map(people.map((p) => [p.id, p]));
  const statusRows = computeStatuses(people, policies, versions, attestations, scope.asOf);
  const pkg: EvidencePackage = {
    format: 'cedarline-policy-evidence/1',
    organisation: ORG_NAME,
    generatedOn: scope.asOf,
    scope: {
      policyIds: [...scope.policyIds],
      from: scope.from,
      to: scope.to,
      asOf: scope.asOf,
      countingOnly: scope.countingOnly ?? false,
    },
    policies: policies.map((p) => ({
      id: p.id,
      title: p.title,
      owner: peopleById.get(p.ownerId)?.name ?? p.ownerId,
      annual: p.annual,
      frameworks: p.frameworks.map((f) => `${f.framework} ${f.ref}`),
      status: tally(statusRows.filter((r) => r.policy.id === p.id)),
      versions: (versions.get(p.id) ?? [])
        .filter((v) => v.publishedOn <= scope.asOf)
        .map((v) => ({
          version: v.version,
          kind: v.kind,
          publishedOn: v.publishedOn,
          author: v.author,
          summary: v.summary,
          sha256: v.hash,
          text: v.body,
        })),
    })),
    signatures: evidenceRows(people, policies, versions, attestations, scope),
    exceptions: input.exceptions
      .filter((e) => scope.policyIds.includes(e.policyId) && e.requestedOn <= scope.asOf)
      .map((e) => ({
        id: e.id,
        policyId: e.policyId,
        clause: e.clause,
        title: e.title,
        status: effectiveStatus(e, scope.asOf),
        risk: e.risk,
        decidedBy: e.decidedBy ? (peopleById.get(e.decidedBy)?.name ?? e.decidedBy) : undefined,
        decidedOn: e.decidedOn,
        expiresOn: e.expiresOn,
      })),
  };
  return {
    package: pkg,
    manifest: {
      sha256: sha256Hex(canonicalJson(pkg)),
      signatures: pkg.signatures.length,
      versions: pkg.policies.reduce((n, p) => n + p.versions.length, 0),
    },
  };
}

export interface PackageCheck {
  manifestMatches: boolean;
  /** Signatures whose hash is not the published hash of the version they name. */
  badSignatures: number;
  /** Versions whose text does not hash to the recorded value. */
  badVersions: number;
}

/** What an auditor would run on a package they were given: re-hash everything and compare. */
export function verifyPackage(signed: SignedPackage, hashText: (text: string) => string): PackageCheck {
  const pkg = signed.package;
  const published = new Map<string, string>();
  let badVersions = 0;
  for (const p of pkg.policies)
    for (const v of p.versions) {
      published.set(`${p.id}@${v.version}`, v.sha256);
      if (hashText(v.text) !== v.sha256) badVersions++;
    }
  const badSignatures = pkg.signatures.filter(
    (s) => published.get(`${s.policyId}@${s.version}`) !== s.hash,
  ).length;
  return {
    manifestMatches: sha256Hex(canonicalJson(pkg)) === signed.manifest.sha256,
    badSignatures,
    badVersions,
  };
}
