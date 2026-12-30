import { describe, expect, it } from 'vitest';
import {
  diffMarkdown,
  diffWords,
  isNormative,
  lcsDiff,
  normalizeSentence,
  sentences,
  similarity,
  summarize,
  tokenize,
  type Segment,
} from './diff';

const render = (segs: Segment[]) =>
  segs
    .map((s) => (s.op === 'equal' ? s.text : s.op === 'insert' ? `{+${s.text}+}` : `[-${s.text}-]`))
    .join('');
const side = (segs: Segment[], keep: 'insert' | 'delete') =>
  segs
    .filter((s) => s.op !== (keep === 'insert' ? 'delete' : 'insert'))
    .map((s) => s.text)
    .join('');

describe('tokenising', () => {
  it('keeps hyphenated words, decimals and citations whole', () => {
    expect(tokenize('A 30-day limit under 164.308 applies.')).toEqual([
      'A',
      ' ',
      '30-day',
      ' ',
      'limit',
      ' ',
      'under',
      ' ',
      '164.308',
      ' ',
      'applies',
      '.',
    ]);
  });

  it('keeps contractions whole', () => {
    expect(tokenize("don't")).toEqual(["don't"]);
  });
});

describe('LCS diff', () => {
  it('returns an edit script that rebuilds both sides', () => {
    const a = 'kitten'.split('');
    const b = 'sitting'.split('');
    const ops = lcsDiff(a, b, (x, y) => x === y);
    expect(
      ops
        .filter(([o]) => o !== 'insert')
        .map(([, t]) => t)
        .join(''),
    ).toBe('kitten');
    expect(
      ops
        .filter(([o]) => o !== 'delete')
        .map(([, t]) => t)
        .join(''),
    ).toBe('sitting');
    expect(ops.filter(([o]) => o === 'equal')).toHaveLength(4);
  });

  it('handles empty inputs', () => {
    expect(lcsDiff([], ['a'], (x, y) => x === y)).toEqual([['insert', 'a']]);
    expect(lcsDiff(['a'], [], (x, y) => x === y)).toEqual([['delete', 'a']]);
    expect(lcsDiff([], [], (x, y) => x === y)).toEqual([]);
  });
});

describe('word diff', () => {
  it('marks a changed number in place', () => {
    const segs = diffWords('Screens lock after 15 minutes.', 'Screens lock after 10 minutes.');
    expect(render(segs)).toBe('Screens lock after [-15-]{+10+} minutes.');
  });

  it('always rebuilds the old and new text exactly', () => {
    const a = 'Passwords must be at least 12 characters. Use three or more words.';
    const b =
      'Passwords you create must be at least 14 characters. Let the manager generate them, or use four words.';
    const segs = diffWords(a, b);
    expect(side(segs, 'delete')).toBe(a);
    expect(side(segs, 'insert')).toBe(b);
  });

  it('folds tiny islands of sameness into the change so it reads as a phrase', () => {
    const segs = diffWords('report it within 24 hours of noticing', 'report it within one hour of noticing');
    expect(render(segs)).toBe('report it within [-24 hours-]{+one hour+} of noticing');
  });

  it('reports identical text as a single equal segment', () => {
    expect(diffWords('same', 'same')).toEqual([{ op: 'equal', text: 'same' }]);
  });
});

describe('similarity', () => {
  it('is 1 for the same words and 0 for none shared', () => {
    expect(similarity('Lock your screen', 'lock YOUR screen.')).toBe(1);
    expect(similarity('alpha beta', 'gamma delta')).toBe(0);
    expect(similarity('a b c d', 'a b x y')).toBe(0.5);
  });
});

describe('block diff', () => {
  const v1 =
    '## Policy statements\n\n- Lock your screen.\n- Report lost devices within 24 hours.\n- Use the VPN.';
  const v2 =
    '## Policy statements\n\n- Lock your screen.\n- Report lost devices within one hour.\n- Never print at home.\n- Use the VPN.';

  it('pairs a reworded clause as changed and finds the new one as added', () => {
    const hunks = diffMarkdown(v1, v2);
    expect(hunks.map((h) => h.kind)).toEqual(['equal', 'equal', 'changed', 'added', 'equal']);
    const changed = hunks.find((h) => h.kind === 'changed');
    expect(changed && changed.kind === 'changed' && render(changed.words)).toBe(
      'Report lost devices within [-24 hours-]{+one hour+}.',
    );
  });

  it('reports a dropped clause as removed with its old index', () => {
    const hunks = diffMarkdown(v2, v1);
    const removed = hunks.find((h) => h.kind === 'removed');
    expect(removed).toMatchObject({ kind: 'removed', oldIndex: 3 });
  });

  it('does not pair a heading with a clause', () => {
    const hunks = diffMarkdown('## Scope\n\n- Scope covers staff.', '## Scope covers staff\n\n- Other.');
    expect(hunks.some((h) => h.kind === 'changed' && h.before.type !== h.block.type)).toBe(false);
  });
});

describe('sentences and obligations', () => {
  it('splits sentences without breaking on lower-case abbreviations', () => {
    expect(sentences('Lock it, e.g. with the keys. Then go. 3 things remain.')).toEqual([
      'Lock it, e.g. with the keys.',
      'Then go.',
      '3 things remain.',
    ]);
  });

  it('recognises obligations and prohibitions', () => {
    for (const s of [
      'You must lock it.',
      'Never share it.',
      'MFA is required.',
      'Printing is prohibited.',
      'Vendors may only use named accounts.',
      'Staff shall comply.',
    ])
      expect(isNormative(s), s).toBe(true);
    for (const s of [
      'The IT team reviews alerts.',
      'Breaches can lead to discipline.',
      'We recommend a passphrase.',
    ])
      expect(isNormative(s), s).toBe(false);
  });

  it('normalises away punctuation, case and spacing', () => {
    expect(normalizeSentence('You MUST  lock it!')).toBe(normalizeSentence('you must lock it.'));
  });
});

describe('diff summary', () => {
  const base =
    '## Purpose\n\nKeep data safe.\n\n## Policy statements\n\n- You must lock your screen after 15 minutes.\n- The IT team checks this regularly.';

  it('says nothing changed for identical text', () => {
    const s = summarize(base, base);
    expect(s.identical).toBe(true);
    expect(s.headline).toBe('No changes to the text.');
  });

  it('counts words and passages and names the section', () => {
    const s = summarize(base, base.replace('checks this regularly', 'checks this every day'));
    expect(s).toMatchObject({ blocksChanged: 1, wordsAdded: 2, wordsRemoved: 1, obligations: [] });
    expect(s.sections).toEqual([{ section: 'Policy statements', added: 0, removed: 0, changed: 1 }]);
    expect(s.headline).toBe('1 passage amended in Policy statements; 2 words in, 1 word out.');
  });

  it('finds a changed obligation and cites its clause', () => {
    const s = summarize(base, base.replace('15 minutes', '10 minutes'));
    expect(s.obligations).toEqual([
      {
        change: 'changed',
        before: 'You must lock your screen after 15 minutes.',
        after: 'You must lock your screen after 10 minutes.',
        ref: '2.1',
        section: 'Policy statements',
      },
    ]);
    expect(s.headline).toContain('1 obligation changed.');
  });

  it('finds added and removed obligations in whole clauses', () => {
    const added = summarize(base, `${base}\n- Never prop doors open.`);
    expect(added.obligations).toMatchObject([
      { change: 'added', after: 'Never prop doors open.', ref: '2.3' },
    ]);
    const removed = summarize(`${base}\n- Never prop doors open.`, base);
    expect(removed.obligations).toMatchObject([{ change: 'removed', before: 'Never prop doors open.' }]);
  });

  it('flags punctuation-only changes as cosmetic', () => {
    const s = summarize(base, base.replace('Keep data safe.', 'Keep data safe!'));
    expect(s.cosmeticOnly).toBe(true);
    expect(s.headline).toContain('Wording and punctuation only.');
  });
});
