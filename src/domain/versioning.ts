/**
 * Version numbers and the rule that decides who has to sign again.
 *
 * Versions are MAJOR.MINOR. A major version changes what people must do, so every earlier signature
 * stops counting and the whole audience has to sign the new text. Minor and editorial versions
 * (clarifications, examples, fixed typos, new contact details) bump MINOR and leave existing
 * signatures valid.
 */
import { addMonths, type IsoDate } from './dates';
import { summarize, type DiffSummary, type ObligationChange } from './diff';
import type { ChangeKind, PolicyVersion } from './types';

export interface VersionNumber {
  major: number;
  minor: number;
}

export function parseVersion(version: string): VersionNumber {
  const m = /^(\d+)\.(\d+)$/.exec(version.trim());
  if (!m) throw new Error(`Not a version number: ${version}`);
  return { major: Number(m[1]), minor: Number(m[2]) };
}

export function formatVersion(v: VersionNumber): string {
  return `${v.major}.${v.minor}`;
}

export function compareVersions(a: string, b: string): number {
  const x = parseVersion(a);
  const y = parseVersion(b);
  return x.major - y.major || x.minor - y.minor;
}

export function majorOf(version: string): number {
  return parseVersion(version).major;
}

export function nextVersion(current: string, kind: ChangeKind): string {
  const v = parseVersion(current);
  return kind === 'major'
    ? formatVersion({ major: v.major + 1, minor: 0 })
    : formatVersion({ major: v.major, minor: v.minor + 1 });
}

/** Only a major version asks people to sign again. */
export function resetsAttestation(kind: ChangeKind): boolean {
  return kind === 'major';
}

/** Versions in order, oldest first. */
export function sortVersions<T extends { version: string }>(versions: readonly T[]): T[] {
  return [...versions].sort((a, b) => compareVersions(a.version, b.version));
}

/** The newest version in force on a date. */
export function currentVersion<T extends Pick<PolicyVersion, 'version' | 'publishedOn'>>(
  versions: readonly T[],
  asOf: IsoDate,
): T | undefined {
  const live = sortVersions(versions).filter((v) => v.publishedOn <= asOf);
  return live[live.length - 1];
}

/**
 * The first version of the current major: the text whose publication started the current signing
 * requirement. Signing any later minor version of the same major counts the same.
 */
export function baselineVersion<T extends Pick<PolicyVersion, 'version' | 'publishedOn'>>(
  versions: readonly T[],
  asOf: IsoDate,
): T | undefined {
  const current = currentVersion(versions, asOf);
  if (!current) return undefined;
  const major = majorOf(current.version);
  return sortVersions(versions).find((v) => majorOf(v.version) === major && v.publishedOn <= asOf);
}

/** When the owner must next review the policy: a set number of months after the latest version. */
export function nextReviewOn(
  versions: readonly PolicyVersion[],
  reviewMonths: number,
  asOf: IsoDate,
): IsoDate | undefined {
  const current = currentVersion(versions, asOf);
  return current ? addMonths(current.publishedOn, reviewMonths) : undefined;
}

export interface Classification {
  /** What the change looks like. `none` means the text is identical and cannot be published. */
  suggested: ChangeKind | 'none';
  reasons: string[];
  obligations: ObligationChange[];
  summary: DiffSummary;
}

/**
 * Suggests the kind of a new version from the text itself.
 * - Any sentence with must, must not, never, required, prohibited, may only (and so on) added,
 *   removed or reworded: major, because what people must do has changed.
 * - Only punctuation, capitals and spacing, or at most four words with no numbers: editorial.
 * - Anything else (examples, explanations, new sections without obligations): minor.
 */
export function classifyChange(before: string, after: string): Classification {
  const summary = summarize(before, after);
  if (summary.identical) {
    return {
      suggested: 'none',
      reasons: ['The text is the same as the current version.'],
      obligations: [],
      summary,
    };
  }
  const obligations = summary.obligations;
  if (obligations.length > 0) {
    const reasons = obligations.slice(0, 4).map((o) => {
      const at = o.ref ? ` (§${o.ref})` : '';
      if (o.change === 'added') return `Adds an obligation${at}: “${o.after}”`;
      if (o.change === 'removed') return `Removes an obligation${at}: “${o.before}”`;
      return `Changes an obligation${at}: “${o.after}”`;
    });
    if (obligations.length > 4) reasons.push(`and ${obligations.length - 4} more.`);
    return { suggested: 'major', reasons, obligations, summary };
  }
  const changedWords = Math.max(summary.wordsAdded, summary.wordsRemoved);
  if (summary.cosmeticOnly) {
    return {
      suggested: 'editorial',
      reasons: ['Only punctuation, capitals or spacing changed.'],
      obligations,
      summary,
    };
  }
  const digitsChanged = digitSignature(before) !== digitSignature(after);
  if (changedWords <= 4 && !digitsChanged && summary.blocksAdded === 0 && summary.blocksRemoved === 0) {
    return {
      suggested: 'editorial',
      reasons: [
        `A small wording fix (${changedWords} word${changedWords === 1 ? '' : 's'}) that changes no obligation.`,
      ],
      obligations,
      summary,
    };
  }
  return {
    suggested: 'minor',
    reasons: [
      'Wording, examples or explanation changed, but no sentence that says what people must or must not do.',
    ],
    obligations,
    summary,
  };
}

function digitSignature(text: string): string {
  return (text.match(/\d+/g) ?? []).join(',');
}

export interface BumpCheck {
  /** A warning the publisher must acknowledge before publishing. */
  warning?: string;
  /** Plain statement of what will happen to existing signatures. */
  effect: string;
}

export function checkBump(chosen: ChangeKind, classification: Classification): BumpCheck {
  const effect = resetsAttestation(chosen)
    ? 'Every earlier signature stops counting. Everyone in the audience must read and sign this version.'
    : 'Existing signatures stay valid. Nobody is asked to sign again because of this version.';
  const n = classification.obligations.length;
  if (classification.suggested === 'major' && chosen !== 'major') {
    return {
      effect,
      warning: `This revision changes ${n} obligation${n === 1 ? '' : 's'}. Published as ${chosen}, people who signed the earlier text will not be asked to read the new rule.`,
    };
  }
  if (classification.suggested === 'editorial' && chosen === 'major') {
    return {
      effect,
      warning:
        'This looks like a wording fix. Published as major, everyone in the audience has to sign again for it.',
    };
  }
  return { effect };
}
