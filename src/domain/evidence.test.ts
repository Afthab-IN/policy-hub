import { describe, expect, it } from 'vitest';
import { buildPackage, evidenceCsv, evidenceRows, EVIDENCE_HEADER, inScope, verifyPackage } from './evidence';
import { contentHash } from './hash';
import { person, policy, signed, version } from './testkit';
import type { ExceptionRequest } from './types';

const v1 = version('1.0', '2025-01-06');
const v2 = version('2.0', '2026-06-01', 'major', '## Purpose\n\nVersion two.\n');
const ada = person({ id: 'a', name: 'Ada Quint' });
const ben = person({ id: 'b', name: 'Ben Ortiz', email: 'ben.ortiz@cedarlinehealth.example' });
const pol = policy();
const versions = new Map([[pol.id, [v1, v2]]]);
const s1 = signed(ada, v1, '2025-01-10');
const s2 = signed(ada, v2, '2026-06-03');
const s3 = signed(ben, v1, '2025-02-01');
const atts = [s2, s1, s3];
const scope = { policyIds: [pol.id], asOf: '2026-12-30' };

describe('evidence rows', () => {
  const rows = evidenceRows([ada, ben], [pol], versions, atts, scope);

  it('lists every signature in time order with the exact version and hash', () => {
    expect(rows.map((r) => `${r.name} ${r.version}`)).toEqual([
      'Ada Quint 1.0',
      'Ben Ortiz 1.0',
      'Ada Quint 2.0',
    ]);
    expect(rows[2]).toMatchObject({ hash: v2.hash, hashCheck: 'match', kind: 'major', recordId: s2.id });
  });

  it('marks which signature satisfies the current requirement', () => {
    expect(rows.map((r) => r.countsNow)).toEqual([false, false, true]);
  });

  it('filters by date range, policy and as-of date', () => {
    expect(
      evidenceRows([ada, ben], [pol], versions, atts, { ...scope, from: '2025-01-15', to: '2025-12-31' }).map(
        (r) => r.name,
      ),
    ).toEqual(['Ben Ortiz']);
    expect(evidenceRows([ada, ben], [pol], versions, atts, { ...scope, policyIds: ['POL-OTHER'] })).toEqual(
      [],
    );
    expect(evidenceRows([ada, ben], [pol], versions, atts, { ...scope, asOf: '2025-12-31' })).toHaveLength(2);
    expect(inScope(s2, { ...scope, asOf: '2026-06-02' })).toBe(false);
  });

  it('flags a signature whose hash does not match the published text', () => {
    const bad = { ...signed(ben, v2, '2026-07-01'), hash: '0'.repeat(64) };
    const r = evidenceRows([ada, ben], [pol], versions, [...atts, bad], scope).find(
      (x) => x.recordId === bad.id,
    );
    expect(r).toMatchObject({ hashCheck: 'mismatch', countsNow: false });
  });
});

describe('CSV export', () => {
  it('has a header row and one line per signature', () => {
    const csv = evidenceCsv(evidenceRows([ada, ben], [pol], versions, atts, scope));
    const lines = csv.trim().split('\r\n');
    expect(lines[0]).toBe(EVIDENCE_HEADER.join(','));
    expect(lines).toHaveLength(4);
    expect(lines[3]).toContain(v2.hash);
    expect(lines[3]?.endsWith(',yes')).toBe(true);
  });

  it('neutralises a typed signature that looks like a formula', () => {
    const evil = { ...signed(ben, v2, '2026-07-01'), signedName: '=HYPERLINK("http://x.example")' };
    const csv = evidenceCsv(evidenceRows([ada, ben], [pol], versions, [evil], scope));
    expect(csv).toContain(`"'=HYPERLINK(""http://x.example"")"`);
  });
});

describe('evidence package', () => {
  const exceptions: ExceptionRequest[] = [
    {
      id: 'EX-1',
      policyId: pol.id,
      clause: '1.1',
      requesterId: 'a',
      title: 'T',
      justification: 'J',
      compensatingControls: 'C',
      risk: 'low',
      requestedOn: '2026-01-01',
      requestedDays: 30,
      status: 'approved',
      decidedBy: 'b',
      decidedOn: '2026-01-02',
      expiresOn: '2026-02-01',
    },
    {
      id: 'EX-2',
      policyId: pol.id,
      clause: '1.1',
      requesterId: 'a',
      title: 'Later',
      justification: 'J',
      compensatingControls: 'C',
      risk: 'low',
      requestedOn: '2027-03-01',
      requestedDays: 30,
      status: 'pending',
    },
  ];
  const signedPkg = buildPackage({
    people: [ada, ben],
    policies: [pol],
    versions,
    attestations: atts,
    exceptions,
    scope,
  });

  it('carries every published version with its text and hash, and the current status', () => {
    const p = signedPkg.package.policies[0]!;
    expect(p.versions.map((v) => [v.version, v.sha256])).toEqual([
      ['1.0', v1.hash],
      ['2.0', v2.hash],
    ]);
    expect(p.status).toMatchObject({ assigned: 2, complete: 1, overdue: 1 });
    expect(signedPkg.manifest).toMatchObject({ signatures: 3, versions: 2 });
  });

  it('includes exceptions known by the as-of date with their effective status and the decider by name', () => {
    expect(signedPkg.package.exceptions).toEqual([
      expect.objectContaining({ id: 'EX-1', status: 'expired', decidedBy: 'Ben Ortiz' }),
    ]);
  });

  it('verifies cleanly when untouched', () => {
    expect(verifyPackage(signedPkg, contentHash)).toEqual({
      manifestMatches: true,
      badSignatures: 0,
      badVersions: 0,
    });
  });

  it('detects tampering with a signature, a policy text or anything else', () => {
    const copy = JSON.parse(JSON.stringify(signedPkg)) as typeof signedPkg;
    copy.package.signatures[0]!.version = '2.0';
    expect(verifyPackage(copy, contentHash)).toMatchObject({ manifestMatches: false, badSignatures: 1 });
    const copy2 = JSON.parse(JSON.stringify(signedPkg)) as typeof signedPkg;
    copy2.package.policies[0]!.versions[0]!.text += 'Extra sentence.';
    expect(verifyPackage(copy2, contentHash)).toMatchObject({ manifestMatches: false, badVersions: 1 });
  });

  it('still verifies after a JSON round trip, as an auditor would receive it', () => {
    const received = JSON.parse(JSON.stringify(signedPkg)) as typeof signedPkg;
    expect(verifyPackage(received, contentHash)).toEqual({
      manifestMatches: true,
      badSignatures: 0,
      badVersions: 0,
    });
  });

  it('can keep only the signatures that count now, and the manifest covers that choice', () => {
    const counting = buildPackage({
      people: [ada, ben],
      policies: [pol],
      versions,
      attestations: atts,
      exceptions,
      scope: { ...scope, countingOnly: true },
    });
    expect(counting.package.signatures.every((s) => s.countsNow)).toBe(true);
    expect(counting.package.signatures.length).toBeLessThan(signedPkg.package.signatures.length);
    expect(counting.package.scope.countingOnly).toBe(true);
    expect(verifyPackage(counting, contentHash).manifestMatches).toBe(true);
  });

  it('is identical every time for the same data', () => {
    const again = buildPackage({
      people: [ada, ben],
      policies: [pol],
      versions,
      attestations: [...atts].reverse(),
      exceptions,
      scope,
    });
    expect(again.manifest.sha256).toBe(signedPkg.manifest.sha256);
  });

  it('leaves out versions published after the as-of date', () => {
    const early = buildPackage({
      people: [ada, ben],
      policies: [pol],
      versions,
      attestations: atts,
      exceptions,
      scope: { ...scope, asOf: '2026-01-01' },
    });
    expect(early.package.policies[0]!.versions.map((v) => v.version)).toEqual(['1.0']);
  });
});
