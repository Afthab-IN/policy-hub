import { sha256Hex } from './sha256';

/**
 * The canonical form of a policy text, which is what gets hashed. Changes that cannot alter the
 * meaning or the rendering (Windows line endings, trailing spaces, extra blank lines, a missing
 * final newline, Unicode composition) do not change the hash. Any visible change does.
 */
export function canonicalize(markdown: string): string {
  const lines = markdown
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''));
  const text = lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return `${text}\n`;
}

/** sha256 of the canonical text, as 64 lowercase hex characters. */
export function contentHash(markdown: string): string {
  return sha256Hex(canonicalize(markdown));
}

/** sha256:3f9a1c0b…e4d2 for display. The full hash is always kept and exported. */
export function shortHash(hash: string): string {
  return `sha256:${hash.slice(0, 10)}…${hash.slice(-4)}`;
}

/** JSON with keys sorted at every level, so the same data always serialises (and hashes) the same. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      const v = (value as Record<string, unknown>)[key];
      if (v !== undefined) out[key] = sortKeys(v);
    }
    return out;
  }
  return value;
}
