import { describe, expect, it } from 'vitest';
import { changesSince, lineage } from './annotate';
import { buildCatalogue } from './catalogue';

const v = (
  version: string,
  publishedOn: string,
  body: string,
  kind: 'major' | 'minor' | 'editorial' = 'major',
) => ({ version, publishedOn, kind, body });

describe('lineage for margin notes', () => {
  const v1 = '## Rules\n\n- Lock your screen.\n- Report within 24 hours.\n- Use the VPN.';
  const v2 =
    '## Rules\n\n- Lock your screen.\n- Report within one hour.\n- Use the VPN.\n- Never print at home.';
  const v3 = '## Rules\n\n- Lock your screen.\n- Report within one hour.\n- Never print at home.';

  it('marks every passage original for a single version', () => {
    const l = lineage([v('1.0', '2023-01-01', v1)]);
    expect(l.origins.map((o) => o.change)).toEqual(['original', 'original', 'original', 'original']);
  });

  it('records the version that last amended or added each passage', () => {
    const l = lineage([v('1.0', '2023-01-01', v1), v('2.0', '2024-01-01', v2)]);
    expect(l.origins.map((o) => `${o.version}:${o.change}`)).toEqual([
      '1.0:original',
      '1.0:original',
      '2.0:amended',
      '1.0:original',
      '2.0:added',
    ]);
  });

  it('carries earlier notes forward and lists what the latest version removed', () => {
    const l = lineage([
      v('1.0', '2023-01-01', v1),
      v('2.0', '2024-01-01', v2),
      v('2.1', '2025-01-01', v3, 'minor'),
    ]);
    expect(l.origins.map((o) => `${o.version}:${o.change}`)).toEqual([
      '1.0:original',
      '1.0:original',
      '2.0:amended',
      '2.0:added',
    ]);
    expect(l.removed).toEqual([
      { version: '2.1', publishedOn: '2025-01-01', text: 'Use the VPN.', beforeIndex: 3 },
    ]);
  });

  it('handles no versions', () => {
    expect(lineage([])).toEqual({ blocks: [], origins: [], removed: [] });
  });

  it('covers every passage of every policy in the register', () => {
    const { versions } = buildCatalogue();
    const ids = [...new Set(versions.map((x) => x.policyId))];
    for (const id of ids) {
      const l = lineage(versions.filter((x) => x.policyId === id));
      expect(l.origins.length).toBe(l.blocks.length);
      expect(l.origins.every(Boolean)).toBe(true);
    }
  });
});

describe('changes since the version a reader signed', () => {
  it('marks amended and added passages and lists removals', () => {
    const signed = '## Rules\n\n- A rule about screens.\n- Old rule.\n- Same.';
    const now = '## Rules\n\n- A rule about locked screens.\n- Same.\n- Brand new.';
    const c = changesSince(signed, now);
    expect(c.marks).toEqual(['unchanged', 'amended', 'unchanged', 'added']);
    expect(c.removed).toEqual([{ text: 'Old rule.', beforeIndex: 2 }]);
    expect(c.changedCount).toBe(3);
  });

  it('is empty when nothing changed', () => {
    expect(changesSince('## A\n\nB', '## A\n\nB').changedCount).toBe(0);
  });
});
