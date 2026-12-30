import { describe, expect, it } from 'vitest';
import { applyBack, buildCatalogue, SOURCES } from './catalogue';
import { computeStatuses, tally } from './completion';
import { contentHash } from './hash';
import { clauses, parseBlocks, blockText } from './markdown';
import { buildPeople, SEED_DATE } from './org';
import { quizProblems } from './quiz';
import { buildSeed } from './seed';
import { compareVersions, majorOf, nextVersion } from './versioning';
import type { PolicyVersion } from './types';

const catalogue = buildCatalogue();
const REQUIRED = [
  'Purpose',
  'Scope',
  'Policy statements',
  'Roles and responsibilities',
  'Enforcement',
  'Review',
];

describe('the policy register', () => {
  it('has fifteen policies with unique ids', () => {
    expect(catalogue.policies).toHaveLength(15);
    expect(new Set(catalogue.policies.map((p) => p.id)).size).toBe(15);
  });

  it('every version has all six sections in order', () => {
    for (const v of catalogue.versions) {
      const headings = parseBlocks(v.body)
        .filter((b) => b.type === 'heading')
        .map(blockText);
      expect(headings, `${v.policyId} ${v.version}`).toEqual(REQUIRED);
    }
  });

  it('every policy keeps two to four versions with numbers that follow the bump rules', () => {
    for (const s of SOURCES) {
      expect(s.versions.length, s.id).toBeGreaterThanOrEqual(2);
      expect(s.versions.length, s.id).toBeLessThanOrEqual(4);
      expect(s.versions[0]).toMatchObject({ version: '1.0', kind: 'major' });
      for (let i = 1; i < s.versions.length; i++) {
        const prev = s.versions[i - 1]!;
        const cur = s.versions[i]!;
        expect(cur.version, `${s.id} ${cur.version}`).toBe(nextVersion(prev.version, cur.kind));
        expect(cur.publishedOn > prev.publishedOn, `${s.id} ${cur.version} date`).toBe(true);
      }
    }
  });

  it('every version text is different, so every hash is different', () => {
    const hashes = catalogue.versions.map((v) => v.hash);
    expect(new Set(hashes).size).toBe(hashes.length);
    for (const v of catalogue.versions) expect(v.hash).toBe(contentHash(v.body));
  });

  it('back patches refuse to apply when the text is not found exactly once', () => {
    expect(() => applyBack('a b a', [['a', 'c']], 'test')).toThrow(/found 2/);
    expect(() => applyBack('a b', [['z', 'c']], 'test')).toThrow(/found 0/);
    expect(applyBack('a b', [['b', '$&$1']], 'test')).toBe('a $&$1');
  });

  it('includes the healthcare rules staff are asked about most', () => {
    const all = catalogue.versions
      .filter((v, _i, list) => list.findLast((x) => x.policyId === v.policyId) === v)
      .map((v) => v.body)
      .join('\n');
    expect(all).toMatch(/decline every offer from a web browser to save or remember a work password/);
    expect(all).toMatch(/Exporting PHI .* requires written approval/);
    expect(all).toMatch(/Report button/);
    expect(all).toMatch(/lock your screen/);
    expect(all).toMatch(/Cedarline password manager/);
    expect(all).toMatch(/Multi-factor authentication is required on every system/);
    expect(all).toMatch(/PHI must never be stored in personal cloud storage/);
  });

  it('every policy maps to HIPAA and to SOC 2', () => {
    for (const p of catalogue.policies) {
      expect(
        p.frameworks.some((f) => f.framework === 'HIPAA'),
        p.id,
      ).toBe(true);
      expect(
        p.frameworks.some((f) => f.framework === 'SOC 2'),
        p.id,
      ).toBe(true);
    }
  });

  it('quiz questions are well formed and point at real clauses', () => {
    for (const s of SOURCES) {
      expect(quizProblems(s.quiz), s.id).toEqual([]);
      if (s.quizRequired) expect(s.quiz.length, s.id).toBeGreaterThan(0);
      const refs = clauses(s.body).map((c) => c.ref);
      for (const q of s.quiz) expect(refs, `${s.id} ${q.id}`).toContain(q.clause);
    }
  });

  it('follows the house style: no em dashes, no double hyphens, only .example domains', () => {
    for (const v of catalogue.versions) {
      expect(v.body, v.policyId).not.toMatch(/\u2014|\u2013|--/);
      for (const m of v.body.matchAll(/[a-z0-9-]+\.(com|org|net|io)\b/gi)) expect(m[0]).toBeUndefined();
    }
    for (const s of SOURCES)
      expect(`${s.title} ${s.versions.map((v) => v.summary).join(' ')}`).not.toMatch(/\u2014|--/);
  });
});

describe('the seed', () => {
  const seed = buildSeed();

  it('has 162 people with unique .example addresses', () => {
    const people = buildPeople();
    expect(people).toHaveLength(162);
    expect(new Set(people.map((p) => p.email)).size).toBe(162);
    expect(people.every((p) => p.email.endsWith('@cedarlinehealth.example'))).toBe(true);
    expect(people.every((p) => p.startDate <= SEED_DATE)).toBe(true);
  });

  it('is the same on every build', () => {
    const again = buildSeed();
    expect(again.attestations.length).toBe(seed.attestations.length);
    expect(again.attestations.slice(-5)).toEqual(seed.attestations.slice(-5));
    expect(again.reminders.map((r) => r.subject)).toEqual(seed.reminders.map((r) => r.subject));
  });

  it('every seeded signature is for a published version, with its exact hash, by someone who had started', () => {
    const byKey = new Map(seed.versions.map((v) => [`${v.policyId}@${v.version}`, v]));
    const people = new Map(seed.people.map((p) => [p.id, p]));
    for (const a of seed.attestations) {
      const v = byKey.get(`${a.policyId}@${a.version}`) as PolicyVersion;
      expect(v.hash).toBe(a.hash);
      expect(a.signedAt.slice(0, 10) >= v.publishedOn).toBe(true);
      expect(a.signedAt.slice(0, 10) <= SEED_DATE).toBe(true);
      expect(a.signedAt.slice(0, 10) >= (people.get(a.personId)?.startDate ?? '')).toBe(true);
      expect(a.signedName).toBe(people.get(a.personId)?.name);
    }
  });

  it('nobody signs a version older than the newest one of that major on the day they sign', () => {
    for (const a of seed.attestations) {
      const day = a.signedAt.slice(0, 10);
      const newer = seed.versions.find(
        (v) =>
          v.policyId === a.policyId &&
          majorOf(v.version) === majorOf(a.version) &&
          compareVersions(v.version, a.version) > 0 &&
          v.publishedOn <= day,
      );
      expect(newer, a.id).toBeUndefined();
    }
  });

  it('tells a realistic story on 30 December 2026', () => {
    const versions = new Map<string, PolicyVersion[]>();
    for (const v of seed.versions) versions.set(v.policyId, [...(versions.get(v.policyId) ?? []), v]);
    const rows = computeStatuses(seed.people, seed.policies, versions, seed.attestations, SEED_DATE);
    const t = tally(rows);
    expect(t.rate).toBeGreaterThan(0.85);
    expect(t.rate).toBeLessThan(0.99);
    // The new major Password and Authentication Policy is the main source of outstanding signatures.
    const pw = tally(rows.filter((r) => r.policy.id === 'POL-03'));
    expect(pw.due).toBeGreaterThan(10);
    expect(t.overdue).toBeGreaterThan(10);
  });

  it('has exceptions in every state and reminders from the last three weekly runs', () => {
    expect(new Set(seed.exceptions.map((e) => e.status))).toEqual(
      new Set(['approved', 'rejected', 'revoked', 'pending']),
    );
    expect(new Set(seed.reminders.map((r) => r.sentOn))).toEqual(
      new Set(['2026-12-09', '2026-12-16', '2026-12-23']),
    );
    for (const e of seed.exceptions) {
      const body = seed.versions.filter((v) => v.policyId === e.policyId).at(-1)?.body ?? '';
      expect(
        clauses(body).map((c) => c.ref),
        e.id,
      ).toContain(e.clause);
    }
  });
});
