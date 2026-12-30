import { describe, expect, it } from 'vitest';
import {
  blockKey,
  blockText,
  clauses,
  numberBlocks,
  parseBlocks,
  parseInline,
  plainText,
  safeHref,
  wordCount,
} from './markdown';

describe('block parsing', () => {
  it('reads headings, paragraphs, clauses, quotes and rules', () => {
    const blocks = parseBlocks(
      '## Purpose\n\nOne line\nwrapped.\n\n- First\n- Second\n  continued\n\n1. Numbered\n\n> Quoted\n> text\n\n---\n',
    );
    expect(blocks.map((b) => b.type)).toEqual([
      'heading',
      'paragraph',
      'item',
      'item',
      'item',
      'quote',
      'rule',
    ]);
    expect(blockText(blocks[1]!)).toBe('One line wrapped.');
    expect(blockText(blocks[3]!)).toBe('Second continued');
    expect(blocks[4]).toMatchObject({ type: 'item', ordered: true });
    expect(blockText(blocks[5]!)).toBe('Quoted text');
  });

  it('caps heading levels at three and strips closing hashes', () => {
    const [a, b] = parseBlocks('# Title #\n###### Deep');
    expect(a).toMatchObject({ type: 'heading', level: 1 });
    expect(blockText(a!)).toBe('Title');
    expect(b).toMatchObject({ type: 'heading', level: 3 });
  });

  it('accepts Windows line endings', () => {
    expect(parseBlocks('## A\r\n\r\n- b\r\n').map(blockKey)).toEqual(['h:A', 'li:b']);
  });

  it('ends a clause at the next clause or heading even without a blank line', () => {
    expect(parseBlocks('- a\n- b\n## C').map(blockKey)).toEqual(['li:a', 'li:b', 'h:C']);
  });
});

describe('inline parsing', () => {
  it('reads strong, emphasis, code and links', () => {
    expect(
      parseInline('**Lock** your *screen*, use `Win+L` and [read more](https://cedarlinehealth.example/it)'),
    ).toEqual([
      { type: 'strong', children: [{ type: 'text', text: 'Lock' }] },
      { type: 'text', text: ' your ' },
      { type: 'em', children: [{ type: 'text', text: 'screen' }] },
      { type: 'text', text: ', use ' },
      { type: 'code', text: 'Win+L' },
      { type: 'text', text: ' and ' },
      {
        type: 'link',
        href: 'https://cedarlinehealth.example/it',
        children: [{ type: 'text', text: 'read more' }],
      },
    ]);
  });

  it('leaves underscores inside words alone', () => {
    expect(plainText(parseInline('the file_name_here field'))).toBe('the file_name_here field');
    expect(parseInline('the file_name_here')).toHaveLength(1);
  });

  it('keeps unmatched markers as text', () => {
    expect(plainText(parseInline('2 * 3 and **open'))).toBe('2 * 3 and **open');
  });

  it('honours backslash escapes', () => {
    expect(parseInline('\\*not emphasis\\*')).toEqual([{ type: 'text', text: '*not emphasis*' }]);
  });
});

describe('safety: no HTML in, no HTML out', () => {
  it('keeps tags as literal text', () => {
    const blocks = parseBlocks('<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">');
    expect(blocks.every((b) => b.type === 'paragraph')).toBe(true);
    expect(blockText(blocks[0]!)).toBe('<script>alert(1)</script>');
    expect(JSON.stringify(blocks)).not.toContain('"type":"html"');
  });

  it('drops links with unsafe targets but keeps their words', () => {
    expect(parseInline('[click](javascript:alert(1))')).toEqual([{ type: 'text', text: 'click' }]);
    expect(parseInline('[x](data:text/html;base64,AAAA)')).toEqual([{ type: 'text', text: 'x' }]);
    expect(parseInline('[x](//evil.example/path)')).toEqual([{ type: 'text', text: 'x' }]);
  });

  it('allows only web, mail, site-relative and fragment links', () => {
    expect(safeHref('https://example.org/a')).toBe('https://example.org/a');
    expect(safeHref('mailto:help@cedarlinehealth.example')).toBe('mailto:help@cedarlinehealth.example');
    expect(safeHref('/policies/POL-03')).toBe('/policies/POL-03');
    expect(safeHref('#section-3')).toBe('#section-3');
    expect(safeHref('JaVaScRiPt:alert(1)')).toBeUndefined();
    expect(safeHref('vbscript:x')).toBeUndefined();
    expect(safeHref('https://a.example/"onmouseover=x')).toBeUndefined();
    expect(safeHref('file:///etc/passwd')).toBeUndefined();
  });
});

describe('numbering', () => {
  const md =
    '## Purpose\n\nWhy.\n\n## Policy statements\n\n- One\n- Two\n\n### Note\n\n- Three\n\n## Roles\n\n- Owner';

  it('numbers sections and clauses the way a policy is cited', () => {
    const n = numberBlocks(parseBlocks(md));
    expect(n.filter((b) => b.section).map((b) => b.section)).toEqual(['1', '2', '3']);
    expect(n.filter((b) => b.clause).map((b) => b.clause)).toEqual(['2.1', '2.2', '2.3', '3.1']);
    expect(n.find((b) => b.clause === '2.3')?.sectionTitle).toBe('Policy statements');
  });

  it('lists clauses for exception requests', () => {
    expect(clauses(md).map((c) => `${c.ref} ${c.text}`)).toEqual([
      '2.1 One',
      '2.2 Two',
      '2.3 Three',
      '3.1 Owner',
    ]);
  });

  it('does not number list items before the first section', () => {
    expect(numberBlocks(parseBlocks('- loose\n\n## A\n\n- x')).map((b) => b.clause)).toEqual([
      undefined,
      undefined,
      '1.1',
    ]);
  });

  it('counts words, not markup', () => {
    expect(wordCount('## Two words\n\n- **Three** more *words*')).toBe(5);
  });
});
