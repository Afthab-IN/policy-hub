import type { ReactNode } from 'react';
import { numberBlocks, type Block, type Inline } from '../domain/markdown';

export function InlineText({ nodes }: { nodes: Inline[] }) {
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.type) {
          case 'text':
            return <span key={i}>{n.text}</span>;
          case 'strong':
            return (
              <strong key={i}>
                <InlineText nodes={n.children} />
              </strong>
            );
          case 'em':
            return (
              <em key={i}>
                <InlineText nodes={n.children} />
              </em>
            );
          case 'code':
            return <code key={i}>{n.text}</code>;
          case 'link': {
            const external = /^https?:/i.test(n.href);
            return (
              <a
                key={i}
                href={n.href}
                {...(external ? { rel: 'noopener noreferrer', target: '_blank' } : {})}
              >
                <InlineText nodes={n.children} />
              </a>
            );
          }
        }
      })}
    </>
  );
}

export interface DocumentProps {
  blocks: Block[];
  /** Margin note for the block at an index. */
  notes?: Map<number, ReactNode>;
  /** Extra class for the block at an index (for example to highlight a change). */
  marks?: Map<number, string>;
  /** Passages removed before a block index, shown as struck-through margin notes. */
  inserts?: Map<number, ReactNode>;
  idPrefix?: string;
}

/**
 * A policy rendered as a legal document: numbered sections, hanging clause numbers and a margin
 * column for notes. Built from the parsed syntax tree, never from HTML.
 */
export function PolicyDocument({ blocks, notes, marks, inserts, idPrefix = 's' }: DocumentProps) {
  const numbered = numberBlocks(blocks);
  const rows: ReactNode[] = [];
  numbered.forEach((nb, index) => {
    const before = inserts?.get(index);
    if (before)
      rows.push(
        <div key={`ins-${index}`} className="doc-row doc-removed">
          {before}
        </div>,
      );
    const b = nb.block;
    let main: ReactNode;
    if (b.type === 'heading') {
      const H = b.level === 3 ? 'h4' : 'h3';
      main = (
        <H className="doc-heading" id={nb.section ? `${idPrefix}-${nb.section}` : undefined}>
          {nb.section && <span className="doc-section-num">{nb.section}.</span>}{' '}
          <InlineText nodes={b.inline} />
        </H>
      );
    } else if (b.type === 'item') {
      main = (
        <p className="doc-clause" id={nb.clause ? `${idPrefix}-${nb.clause}` : undefined}>
          <span className="doc-clause-num">{nb.clause ?? '•'}</span>
          <span className="doc-clause-text">
            <InlineText nodes={b.inline} />
          </span>
        </p>
      );
    } else if (b.type === 'quote') {
      main = (
        <blockquote className="doc-quote">
          <InlineText nodes={b.inline} />
        </blockquote>
      );
    } else if (b.type === 'rule') {
      main = <hr className="doc-rule" />;
    } else {
      main = (
        <p className="doc-para">
          <InlineText nodes={b.inline} />
        </p>
      );
    }
    const note = notes?.get(index);
    rows.push(
      <div key={index} className={`doc-row ${marks?.get(index) ?? ''}`}>
        <div className="doc-main">{main}</div>
        {note ? <aside className="doc-note">{note}</aside> : null}
      </div>,
    );
  });
  const tail = inserts?.get(blocks.length);
  if (tail)
    rows.push(
      <div key="ins-end" className="doc-row doc-removed">
        {tail}
      </div>,
    );
  return <div className="doc">{rows}</div>;
}
