/**
 * Comparing two versions of a policy.
 *
 * Two levels: first the documents are lined up block by block (headings, paragraphs, clauses), so a
 * change stays inside the clause it belongs to; then each changed block is compared word by word.
 * Both levels use a longest-common-subsequence diff with the common start and end trimmed first.
 */
import { blockKey, blockText, numberBlocks, parseBlocks, type Block } from './markdown';

export type Op = 'equal' | 'insert' | 'delete';
export interface Segment {
  op: Op;
  text: string;
}

/** Words (with inner apostrophes, hyphens and dots, so "30-day" and "164.308" stay whole), spaces, punctuation. */
export function tokenize(text: string): string[] {
  return text.match(/\s+|[\p{L}\p{N}]+(?:['’.\-/][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu) ?? [];
}

export const isWord = (token: string) => /[\p{L}\p{N}]/u.test(token);

/** Above this many cells the middle of a diff is reported as one replacement instead. */
const MAX_CELLS = 4_000_000;

/** Edit script turning `a` into `b`, as a list of operations on single items. */
export function lcsDiff<T>(a: readonly T[], b: readonly T[], eq: (x: T, y: T) => boolean): [Op, T][] {
  let start = 0;
  while (start < a.length && start < b.length && eq(a[start] as T, b[start] as T)) start++;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && eq(a[endA - 1] as T, b[endB - 1] as T)) {
    endA--;
    endB--;
  }
  const out: [Op, T][] = [];
  for (let i = 0; i < start; i++) out.push(['equal', a[i] as T]);

  const n = endA - start;
  const m = endB - start;
  if (n * m > MAX_CELLS) {
    for (let i = start; i < endA; i++) out.push(['delete', a[i] as T]);
    for (let j = start; j < endB; j++) out.push(['insert', b[j] as T]);
  } else if (n > 0 || m > 0) {
    // table[i][j] = LCS length of a[start+i..endA) and b[start+j..endB)
    const w = m + 1;
    const table = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        table[i * w + j] = eq(a[start + i] as T, b[start + j] as T)
          ? (table[(i + 1) * w + j + 1] as number) + 1
          : Math.max(table[(i + 1) * w + j] as number, table[i * w + j + 1] as number);
      }
    }
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (eq(a[start + i] as T, b[start + j] as T)) {
        out.push(['equal', a[start + i] as T]);
        i++;
        j++;
      } else if ((table[(i + 1) * w + j] as number) >= (table[i * w + j + 1] as number)) {
        out.push(['delete', a[start + i] as T]);
        i++;
      } else {
        out.push(['insert', b[start + j] as T]);
        j++;
      }
    }
    for (; i < n; i++) out.push(['delete', a[start + i] as T]);
    for (; j < m; j++) out.push(['insert', b[start + j] as T]);
  }
  for (let i = endA; i < a.length; i++) out.push(['equal', a[i] as T]);
  return out;
}

/**
 * Word-level diff of two strings. Tiny islands of sameness between two changes (a space, a comma,
 * "a" or "the") are folded into the change, so the result reads as whole phrases, not confetti.
 */
export function diffWords(before: string, after: string): Segment[] {
  const raw = lcsDiff(tokenize(before), tokenize(after), (x, y) => x === y);
  const segs: Segment[] = [];
  for (const [op, text] of raw) {
    const last = segs[segs.length - 1];
    if (last && last.op === op) last.text += text;
    else segs.push({ op, text });
  }
  // Fold small equalities sitting between two changes.
  for (let k = 1; k < segs.length - 1; k++) {
    const s = segs[k] as Segment;
    if (s.op !== 'equal') continue;
    const prev = segs[k - 1] as Segment;
    const next = segs[k + 1] as Segment;
    if (prev.op === 'equal' || next.op === 'equal') continue;
    const words = tokenize(s.text).filter(isWord);
    if (words.length === 0 || (words.length === 1 && (words[0] as string).length <= 3)) {
      segs.splice(k, 1, { op: 'delete', text: s.text }, { op: 'insert', text: s.text });
      k++;
    }
  }
  // Coalesce each run of changes into one deletion followed by one insertion.
  const out: Segment[] = [];
  let del = '';
  let ins = '';
  const flush = () => {
    if (del) out.push({ op: 'delete', text: del });
    if (ins) out.push({ op: 'insert', text: ins });
    del = '';
    ins = '';
  };
  for (const s of segs) {
    if (s.op === 'delete') del += s.text;
    else if (s.op === 'insert') ins += s.text;
    else {
      flush();
      const last = out[out.length - 1];
      if (last && last.op === 'equal') last.text += s.text;
      else out.push({ op: 'equal', text: s.text });
    }
  }
  flush();
  return out;
}

/** Dice similarity of the words in two texts, 0 to 1. */
export function similarity(a: string, b: string): number {
  const wa = tokenize(a.toLowerCase()).filter(isWord);
  const wb = tokenize(b.toLowerCase()).filter(isWord);
  if (wa.length === 0 && wb.length === 0) return 1;
  const counts = new Map<string, number>();
  for (const w of wa) counts.set(w, (counts.get(w) ?? 0) + 1);
  let shared = 0;
  for (const w of wb) {
    const c = counts.get(w) ?? 0;
    if (c > 0) {
      shared++;
      counts.set(w, c - 1);
    }
  }
  return (2 * shared) / (wa.length + wb.length);
}

export type Hunk =
  | { kind: 'equal'; oldIndex: number; newIndex: number; block: Block }
  | { kind: 'added'; newIndex: number; block: Block }
  | { kind: 'removed'; oldIndex: number; block: Block }
  | { kind: 'changed'; oldIndex: number; newIndex: number; before: Block; block: Block; words: Segment[] };

const PAIR_THRESHOLD = 0.4;

/** Block-level comparison. A removed block and an added block of the same kind that share enough words are reported as one changed block. */
export function diffBlocks(before: Block[], after: Block[]): Hunk[] {
  const a = before.map((block, i) => ({ block, i, key: blockKey(block) }));
  const b = after.map((block, i) => ({ block, i, key: blockKey(block) }));
  const ops = lcsDiff(a, b, (x, y) => x.key === y.key);

  const hunks: Hunk[] = [];
  let dels: typeof a = [];
  let ins: typeof b = [];
  const flush = () => {
    let j = 0;
    for (const d of dels) {
      let match = -1;
      let best = PAIR_THRESHOLD;
      for (let k = j; k < ins.length; k++) {
        const cand = ins[k] as (typeof b)[number];
        if (cand.block.type !== d.block.type) continue;
        const s = similarity(blockText(d.block), blockText(cand.block));
        if (s >= best) {
          best = s;
          match = k;
        }
      }
      if (match === -1) {
        hunks.push({ kind: 'removed', oldIndex: d.i, block: d.block });
        continue;
      }
      for (; j < match; j++) {
        const add = ins[j] as (typeof b)[number];
        hunks.push({ kind: 'added', newIndex: add.i, block: add.block });
      }
      const to = ins[match] as (typeof b)[number];
      hunks.push({
        kind: 'changed',
        oldIndex: d.i,
        newIndex: to.i,
        before: d.block,
        block: to.block,
        words: diffWords(blockText(d.block), blockText(to.block)),
      });
      j = match + 1;
    }
    for (; j < ins.length; j++) {
      const add = ins[j] as (typeof b)[number];
      hunks.push({ kind: 'added', newIndex: add.i, block: add.block });
    }
    dels = [];
    ins = [];
  };
  // Walk the edit script with a cursor into each document; equal items advance both.
  let oi = 0;
  let ni = 0;
  for (const [op] of ops) {
    if (op === 'delete') dels.push(a[oi++] as (typeof a)[number]);
    else if (op === 'insert') ins.push(b[ni++] as (typeof b)[number]);
    else {
      flush();
      hunks.push({ kind: 'equal', oldIndex: oi, newIndex: ni, block: (b[ni] as (typeof b)[number]).block });
      oi++;
      ni++;
    }
  }
  flush();
  return hunks;
}

export function diffMarkdown(before: string, after: string): Hunk[] {
  return diffBlocks(parseBlocks(before), parseBlocks(after));
}

/** Sentences, split after . ! or ? when the next sentence starts with a capital, digit or bracket. */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[\p{Lu}\p{N}"“(])/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** A sentence that states an obligation or a prohibition. */
export function isNormative(sentence: string): boolean {
  return /\b(must|shall|never|required|requires|prohibited|not permitted|may not|may only|not allowed|forbidden)\b/i.test(
    sentence,
  );
}

/** Lower case, no punctuation, single spaces: two sentences that differ only in this way say the same thing. */
export function normalizeSentence(sentence: string): string {
  return tokenize(sentence.toLowerCase()).filter(isWord).join(' ');
}

export interface ObligationChange {
  change: 'added' | 'removed' | 'changed';
  before?: string;
  after?: string;
  /** Clause or section reference in the newer version ("3.4"), or the older one for removals. */
  ref?: string;
  section?: string;
}

function obligationDelta(before: string, after: string): Omit<ObligationChange, 'ref' | 'section'>[] {
  const oldS = sentences(before).filter(isNormative);
  const newS = sentences(after).filter(isNormative);
  const oldN = new Set(oldS.map(normalizeSentence));
  const newN = new Set(newS.map(normalizeSentence));
  const removed = oldS.filter((s) => !newN.has(normalizeSentence(s)));
  const added = newS.filter((s) => !oldN.has(normalizeSentence(s)));
  const out: Omit<ObligationChange, 'ref' | 'section'>[] = [];
  const used = new Set<number>();
  for (const r of removed) {
    let best = -1;
    let score = PAIR_THRESHOLD;
    added.forEach((a, k) => {
      if (used.has(k)) return;
      const s = similarity(r, a);
      if (s >= score) {
        score = s;
        best = k;
      }
    });
    if (best === -1) out.push({ change: 'removed', before: r });
    else {
      used.add(best);
      out.push({ change: 'changed', before: r, after: added[best] });
    }
  }
  added.forEach((a, k) => {
    if (!used.has(k)) out.push({ change: 'added', after: a });
  });
  return out;
}

export interface SectionChange {
  section: string;
  added: number;
  removed: number;
  changed: number;
}

export interface DiffSummary {
  identical: boolean;
  wordsAdded: number;
  wordsRemoved: number;
  blocksAdded: number;
  blocksRemoved: number;
  blocksChanged: number;
  sections: SectionChange[];
  obligations: ObligationChange[];
  /** True when every change is punctuation, capitalisation or spacing. */
  cosmeticOnly: boolean;
  /** One or two plain sentences for a reader. */
  headline: string;
}

const countWords = (text: string) => tokenize(text).filter(isWord).length;

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function summarize(before: string, after: string): DiffSummary {
  const oldBlocks = numberBlocks(parseBlocks(before));
  const newBlocks = numberBlocks(parseBlocks(after));
  const hunks = diffBlocks(
    oldBlocks.map((b) => b.block),
    newBlocks.map((b) => b.block),
  );
  let wordsAdded = 0;
  let wordsRemoved = 0;
  let blocksAdded = 0;
  let blocksRemoved = 0;
  let blocksChanged = 0;
  let cosmeticOnly = true;
  const sections = new Map<string, SectionChange>();
  const obligations: ObligationChange[] = [];
  const touch = (name: string | undefined, field: 'added' | 'removed' | 'changed') => {
    const key = name ?? 'Preamble';
    const s = sections.get(key) ?? { section: key, added: 0, removed: 0, changed: 0 };
    s[field]++;
    sections.set(key, s);
  };
  const where = (side: 'old' | 'new', index: number) => {
    const nb = (side === 'old' ? oldBlocks : newBlocks)[index];
    return { ref: nb?.clause ?? nb?.section, section: nb?.sectionTitle };
  };

  for (const h of hunks) {
    if (h.kind === 'equal') continue;
    if (h.kind === 'added') {
      const text = blockText(h.block);
      blocksAdded++;
      wordsAdded += countWords(text);
      cosmeticOnly = false;
      const w = where('new', h.newIndex);
      touch(w.section, 'added');
      for (const o of obligationDelta('', text)) obligations.push({ ...o, ...w });
    } else if (h.kind === 'removed') {
      const text = blockText(h.block);
      blocksRemoved++;
      wordsRemoved += countWords(text);
      cosmeticOnly = false;
      const w = where('old', h.oldIndex);
      touch(w.section, 'removed');
      for (const o of obligationDelta(text, '')) obligations.push({ ...o, ...w });
    } else {
      blocksChanged++;
      for (const s of h.words) {
        if (s.op === 'insert') wordsAdded += countWords(s.text);
        if (s.op === 'delete') wordsRemoved += countWords(s.text);
      }
      if (normalizeSentence(blockText(h.before)) !== normalizeSentence(blockText(h.block)))
        cosmeticOnly = false;
      const w = where('new', h.newIndex);
      touch(w.section, 'changed');
      for (const o of obligationDelta(blockText(h.before), blockText(h.block)))
        obligations.push({ ...o, ...w });
    }
  }
  const identical = blocksAdded + blocksRemoved + blocksChanged === 0;

  let headline: string;
  if (identical) headline = 'No changes to the text.';
  else {
    const parts: string[] = [];
    if (blocksChanged) parts.push(`${plural(blocksChanged, 'passage')} amended`);
    if (blocksAdded) parts.push(`${plural(blocksAdded, 'passage')} added`);
    if (blocksRemoved) parts.push(`${plural(blocksRemoved, 'passage')} removed`);
    const names = [...sections.keys()];
    const inWhere =
      names.length === 1
        ? ` in ${names[0]}`
        : names.length === 2
          ? ` in ${names[0]} and ${names[1]}`
          : ` across ${names.length} sections`;
    headline = `${parts.join(', ')}${inWhere}; ${plural(wordsAdded, 'word')} in, ${plural(wordsRemoved, 'word')} out.`;
    headline = headline.charAt(0).toUpperCase() + headline.slice(1);
    if (obligations.length) headline += ` ${plural(obligations.length, 'obligation')} changed.`;
    else if (cosmeticOnly) headline += ' Wording and punctuation only.';
  }
  return {
    identical,
    wordsAdded,
    wordsRemoved,
    blocksAdded,
    blocksRemoved,
    blocksChanged,
    sections: [...sections.values()],
    obligations,
    cosmeticOnly: !identical && cosmeticOnly,
    headline,
  };
}
