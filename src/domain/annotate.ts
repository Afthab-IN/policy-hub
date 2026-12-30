/**
 * Margin notes. For each passage of the current text, which version last changed it; and which
 * passages a reader has not seen since the version they signed.
 */
import { diffBlocks } from './diff';
import { blockText, parseBlocks, type Block } from './markdown';
import type { ChangeKind } from './types';

export interface Origin {
  version: string;
  publishedOn: string;
  kind: ChangeKind;
  change: 'original' | 'added' | 'amended';
}

export interface Removal {
  version: string;
  publishedOn: string;
  text: string;
  /** Index in the current text of the passage that now follows the removed one (or the length, at the end). */
  beforeIndex: number;
}

export interface Lineage {
  blocks: Block[];
  origins: Origin[];
  /** Passages removed by the latest version. */
  removed: Removal[];
}

interface VersionInput {
  version: string;
  publishedOn: string;
  kind: ChangeKind;
  body: string;
}

/** Walks the versions oldest first and records, for every passage, the version that last touched it. */
export function lineage(versions: readonly VersionInput[]): Lineage {
  const [first, ...rest] = versions;
  if (!first) return { blocks: [], origins: [], removed: [] };
  let blocks = parseBlocks(first.body);
  let origins: Origin[] = blocks.map(() => ({
    version: first.version,
    publishedOn: first.publishedOn,
    kind: first.kind,
    change: 'original',
  }));
  let removed: Removal[] = [];
  for (const v of rest) {
    const next = parseBlocks(v.body);
    const nextOrigins: Origin[] = new Array<Origin>(next.length);
    removed = [];
    const stamp = (change: Origin['change']): Origin => ({
      version: v.version,
      publishedOn: v.publishedOn,
      kind: v.kind,
      change,
    });
    const hunks = diffBlocks(blocks, next);
    let cursor = 0;
    for (const h of hunks) {
      if (h.kind === 'equal') {
        nextOrigins[h.newIndex] = origins[h.oldIndex] as Origin;
        cursor = h.newIndex + 1;
      } else if (h.kind === 'changed') {
        nextOrigins[h.newIndex] = stamp('amended');
        cursor = h.newIndex + 1;
      } else if (h.kind === 'added') {
        nextOrigins[h.newIndex] = stamp('added');
        cursor = h.newIndex + 1;
      } else {
        removed.push({
          version: v.version,
          publishedOn: v.publishedOn,
          text: blockText(h.block),
          beforeIndex: cursor,
        });
      }
    }
    blocks = next;
    origins = nextOrigins;
  }
  return { blocks, origins, removed };
}

export type SinceMark = 'unchanged' | 'added' | 'amended';

export interface ChangesSince {
  marks: SinceMark[];
  removed: { text: string; beforeIndex: number }[];
  changedCount: number;
}

/** What a reader who signed `signedBody` has not yet seen in `currentBody`. */
export function changesSince(signedBody: string, currentBody: string): ChangesSince {
  const current = parseBlocks(currentBody);
  const marks: SinceMark[] = current.map(() => 'unchanged');
  const removed: ChangesSince['removed'] = [];
  let cursor = 0;
  for (const h of diffBlocks(parseBlocks(signedBody), current)) {
    if (h.kind === 'equal') cursor = h.newIndex + 1;
    else if (h.kind === 'changed') {
      marks[h.newIndex] = 'amended';
      cursor = h.newIndex + 1;
    } else if (h.kind === 'added') {
      marks[h.newIndex] = 'added';
      cursor = h.newIndex + 1;
    } else removed.push({ text: blockText(h.block), beforeIndex: cursor });
  }
  return { marks, removed, changedCount: marks.filter((m) => m !== 'unchanged').length + removed.length };
}
