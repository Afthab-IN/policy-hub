/**
 * A deliberately small Markdown dialect for policy text: headings, paragraphs, bulleted or numbered
 * clauses, block quotes, rules, and inline strong, emphasis, code and links.
 *
 * It parses to a plain syntax tree that React renders as elements. There is no HTML output and no
 * HTML input: anything that looks like a tag is kept as literal text, so a policy can never inject
 * markup or script, and the strict Content Security Policy holds.
 */

export type Inline =
  | { type: 'text'; text: string }
  | { type: 'strong'; children: Inline[] }
  | { type: 'em'; children: Inline[] }
  | { type: 'code'; text: string }
  | { type: 'link'; href: string; children: Inline[] };

export type Block =
  | { type: 'heading'; level: 1 | 2 | 3; inline: Inline[] }
  | { type: 'paragraph'; inline: Inline[] }
  | { type: 'item'; ordered: boolean; inline: Inline[] }
  | { type: 'quote'; inline: Inline[] }
  | { type: 'rule' };

const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const BULLET = /^\s{0,3}[-*+]\s+(.*)$/;
const NUMBERED = /^\s{0,3}\d{1,3}[.)]\s+(.*)$/;
const QUOTE = /^\s{0,3}>\s?(.*)$/;
const RULE = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;

function startsBlock(line: string): boolean {
  return (
    HEADING.test(line) || BULLET.test(line) || NUMBERED.test(line) || QUOTE.test(line) || RULE.test(line)
  );
}

export function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? '';
    if (line.trim() === '') {
      i++;
      continue;
    }
    if (RULE.test(line)) {
      blocks.push({ type: 'rule' });
      i++;
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      const level = Math.min(3, (heading[1] ?? '#').length) as 1 | 2 | 3;
      blocks.push({ type: 'heading', level, inline: parseInline(heading[2] ?? '') });
      i++;
      continue;
    }
    const item = BULLET.exec(line) ?? NUMBERED.exec(line);
    if (item) {
      const ordered = !BULLET.test(line);
      const parts = [item[1] ?? ''];
      i++;
      // Continuation lines: indented, or lazy (plain text straight after the item).
      while (i < lines.length) {
        const next = lines[i] ?? '';
        if (next.trim() === '' || startsBlock(next)) break;
        parts.push(next.trim());
        i++;
      }
      blocks.push({ type: 'item', ordered, inline: parseInline(parts.join(' ')) });
      continue;
    }
    if (QUOTE.test(line)) {
      const parts: string[] = [];
      while (i < lines.length) {
        const q = QUOTE.exec(lines[i] ?? '');
        if (!q) break;
        parts.push((q[1] ?? '').trim());
        i++;
      }
      blocks.push({ type: 'quote', inline: parseInline(parts.filter(Boolean).join(' ')) });
      continue;
    }
    const parts = [line.trim()];
    i++;
    while (i < lines.length) {
      const next = lines[i] ?? '';
      if (next.trim() === '' || startsBlock(next)) break;
      parts.push(next.trim());
      i++;
    }
    blocks.push({ type: 'paragraph', inline: parseInline(parts.join(' ')) });
  }
  return blocks;
}

/** Links may only point at web pages, mail addresses or places inside this site. */
export function safeHref(href: string): string | undefined {
  const h = href.trim();
  if (/[\s<>"'`]/.test(h) || [...h].some((c) => c.charCodeAt(0) < 32)) return undefined;
  if (/^https?:\/\/[^/]/i.test(h) || /^mailto:[^@\s]+@[^@\s]+$/i.test(h)) return h;
  if (/^\/(?!\/)/.test(h) || /^#[\w-]*$/.test(h)) return h;
  return undefined;
}

function pushText(out: Inline[], text: string) {
  if (!text) return;
  const last = out[out.length - 1];
  if (last && last.type === 'text') last.text += text;
  else out.push({ type: 'text', text });
}

const isWordChar = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c);

export function parseInline(source: string): Inline[] {
  const out: Inline[] = [];
  let i = 0;
  while (i < source.length) {
    const c = source[i] as string;
    if (c === '\\' && i + 1 < source.length && /[\\`*_[\]()#>+\-.!]/.test(source[i + 1] as string)) {
      pushText(out, source[i + 1] as string);
      i += 2;
      continue;
    }
    if (c === '`') {
      const end = source.indexOf('`', i + 1);
      if (end > i + 1) {
        out.push({ type: 'code', text: source.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (source.startsWith('**', i)) {
      const end = source.indexOf('**', i + 2);
      if (end > i + 2) {
        out.push({ type: 'strong', children: parseInline(source.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }
    if ((c === '*' || c === '_') && source[i + 1] !== c && source[i + 1] !== ' ') {
      // Underscores inside words (snake_case, file_names) are not emphasis.
      if (c === '*' || !isWordChar(source[i - 1])) {
        let end = source.indexOf(c, i + 1);
        while (end !== -1 && c === '_' && isWordChar(source[end + 1])) end = source.indexOf(c, end + 1);
        if (end > i + 1 && source[end - 1] !== ' ') {
          out.push({ type: 'em', children: parseInline(source.slice(i + 1, end)) });
          i = end + 1;
          continue;
        }
      }
    }
    if (c === '[') {
      const close = source.indexOf('](', i + 1);
      // The link target ends at the bracket that balances its opening one: [x](a(b)c).
      let end = -1;
      if (close !== -1)
        for (let k = close + 2, depth = 0; k < source.length; k++) {
          if (source[k] === '(') depth++;
          else if (source[k] === ')') {
            if (depth === 0) {
              end = k;
              break;
            }
            depth--;
          }
        }
      if (close > i && end > close) {
        const label = source.slice(i + 1, close);
        const href = safeHref(source.slice(close + 2, end));
        const children = parseInline(label);
        if (href) out.push({ type: 'link', href, children });
        else
          for (const child of children) {
            if (child.type === 'text') pushText(out, child.text);
            else out.push(child);
          }
        i = end + 1;
        continue;
      }
    }
    pushText(out, c);
    i++;
  }
  return out;
}

export function plainText(inline: Inline[]): string {
  return inline
    .map((n) => (n.type === 'text' || n.type === 'code' ? n.text : plainText(n.children)))
    .join('');
}

export function blockText(block: Block): string {
  return block.type === 'rule' ? '' : plainText(block.inline);
}

/** A stable identity for comparing blocks between versions: the kind of block plus its text. */
export function blockKey(block: Block): string {
  switch (block.type) {
    case 'heading':
      return `h:${blockText(block)}`;
    case 'item':
      return `li:${blockText(block)}`;
    case 'quote':
      return `q:${blockText(block)}`;
    case 'paragraph':
      return `p:${blockText(block)}`;
    case 'rule':
      return 'hr';
  }
}

export interface NumberedBlock {
  block: Block;
  index: number;
  /** "3" for the third section heading. */
  section?: string;
  /** "3.4" for the fourth clause in section 3. */
  clause?: string;
  /** Title of the section this block belongs to. */
  sectionTitle?: string;
}

/**
 * Numbers the document the way a legal policy is cited: each top-level heading is a section
 * ("3. Policy statements") and each list item inside it is a clause ("3.4"). Sub-headings and
 * paragraphs are not numbered.
 */
export function numberBlocks(blocks: Block[]): NumberedBlock[] {
  let section = 0;
  let clause = 0;
  let title: string | undefined;
  return blocks.map((block, index) => {
    if (block.type === 'heading' && block.level <= 2) {
      section++;
      clause = 0;
      title = blockText(block);
      return { block, index, section: String(section), sectionTitle: title };
    }
    if (block.type === 'item' && section > 0) {
      clause++;
      return { block, index, clause: `${section}.${clause}`, sectionTitle: title };
    }
    return { block, index, sectionTitle: title };
  });
}

export interface Clause {
  ref: string;
  section: string;
  text: string;
}

export function clauses(markdown: string): Clause[] {
  return numberBlocks(parseBlocks(markdown))
    .filter((b) => b.clause)
    .map((b) => ({ ref: b.clause as string, section: b.sectionTitle ?? '', text: blockText(b.block) }));
}

export function wordCount(markdown: string): number {
  return parseBlocks(markdown)
    .map(blockText)
    .join(' ')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}
