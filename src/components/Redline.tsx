import type { ReactNode } from 'react';
import {
  diffBlocks,
  isNormative,
  normalizeSentence,
  sentences,
  type Hunk,
  type Segment,
} from '../domain/diff';
import { blockText, numberBlocks, parseBlocks, type Block } from '../domain/markdown';

function Segments({ segs }: { segs: Segment[] }) {
  return (
    <>
      {segs.map((s, i) =>
        s.op === 'equal' ? (
          <span key={i}>{s.text}</span>
        ) : s.op === 'insert' ? (
          <ins key={i}>{s.text}</ins>
        ) : (
          <del key={i}>{s.text}</del>
        ),
      )}
    </>
  );
}

function Shell({ block, label, children }: { block: Block; label?: string; children: ReactNode }) {
  if (block.type === 'heading')
    return (
      <h3 className="doc-heading">
        {label && <span className="doc-section-num">{label}.</span>} {children}
      </h3>
    );
  if (block.type === 'item')
    return (
      <p className="doc-clause">
        <span className="doc-clause-num">{label ?? '•'}</span>
        <span className="doc-clause-text">{children}</span>
      </p>
    );
  return <p className="doc-para">{children}</p>;
}

function touchesObligation(before: string, after: string): boolean {
  const a = new Set(sentences(before).filter(isNormative).map(normalizeSentence));
  const b = new Set(sentences(after).filter(isNormative).map(normalizeSentence));
  if (a.size !== b.size) return true;
  for (const x of a) if (!b.has(x)) return true;
  return false;
}

export function Redline({
  before,
  after,
  changesOnly,
}: {
  before: string;
  after: string;
  changesOnly: boolean;
}) {
  const oldN = numberBlocks(parseBlocks(before));
  const newN = numberBlocks(parseBlocks(after));
  const hunks: Hunk[] = diffBlocks(
    oldN.map((b) => b.block),
    newN.map((b) => b.block),
  );
  const label = (side: 'old' | 'new', i: number) => {
    const nb = (side === 'old' ? oldN : newN)[i];
    return nb?.clause ?? nb?.section;
  };
  const out: ReactNode[] = [];
  let skipped = 0;
  const flushSkipped = (key: string) => {
    if (skipped > 0)
      out.push(
        <p key={key} className="redline-skip">
          {skipped} unchanged passage{skipped === 1 ? '' : 's'}
        </p>,
      );
    skipped = 0;
  };
  hunks.forEach((h, k) => {
    if (h.kind === 'equal') {
      if (changesOnly && h.block.type !== 'heading') {
        skipped++;
        return;
      }
      flushSkipped(`s${k}`);
      out.push(
        <div key={k} className="doc-row redline-equal">
          <div className="doc-main">
            <Shell block={h.block} label={label('new', h.newIndex)}>
              {blockText(h.block)}
            </Shell>
          </div>
        </div>,
      );
      return;
    }
    flushSkipped(`s${k}`);
    let body: ReactNode;
    let note: string;
    let obligation: boolean;
    if (h.kind === 'changed') {
      body = (
        <Shell block={h.block} label={label('new', h.newIndex)}>
          <Segments segs={h.words} />
        </Shell>
      );
      note = 'Amended';
      obligation = touchesObligation(blockText(h.before), blockText(h.block));
    } else if (h.kind === 'added') {
      body = (
        <Shell block={h.block} label={label('new', h.newIndex)}>
          <ins>{blockText(h.block)}</ins>
        </Shell>
      );
      note = 'Added';
      obligation = sentences(blockText(h.block)).some(isNormative);
    } else {
      body = (
        <Shell block={h.block} label={label('old', h.oldIndex)}>
          <del>{blockText(h.block)}</del>
        </Shell>
      );
      note = 'Removed';
      obligation = sentences(blockText(h.block)).some(isNormative);
    }
    out.push(
      <div key={k} className={`doc-row redline-${h.kind}`}>
        <div className="doc-main">{body}</div>
        <aside className="doc-note">
          <span className="note-label">{note}</span>
          {obligation && <span className="note-flag">Changes an obligation</span>}
        </aside>
      </div>,
    );
  });
  flushSkipped('end');
  return <div className="doc redline">{out}</div>;
}
