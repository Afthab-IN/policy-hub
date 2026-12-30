/** Turns the policy sources into policies and fully written versions, each with its content hash. */
import { POL01, POL02, POL03, POL04, POL05 } from './content/policies-a';
import { POL06, POL07, POL08, POL09, POL10 } from './content/policies-b';
import { POL11, POL12, POL13, POL14, POL15 } from './content/policies-c';
import type { PolicySource } from './content/source';
import { contentHash } from './hash';
import type { Policy, PolicyVersion } from './types';

export const SOURCES: PolicySource[] = [
  POL01,
  POL02,
  POL03,
  POL04,
  POL05,
  POL06,
  POL07,
  POL08,
  POL09,
  POL10,
  POL11,
  POL12,
  POL13,
  POL14,
  POL15,
];

function occurrences(text: string, find: string): number {
  let n = 0;
  for (let i = text.indexOf(find); i !== -1; i = text.indexOf(find, i + 1)) n++;
  return n;
}

/** Applies back patches; throws if any `find` is not present exactly once. */
export function applyBack(text: string, back: readonly [string, string][], label: string): string {
  let out = text;
  for (const [find, replace] of back) {
    const n = occurrences(out, find);
    if (n !== 1) throw new Error(`${label}: expected "${find.slice(0, 60)}" once, found ${n}`);
    out = out.replace(find, () => replace);
  }
  return out;
}

export function buildVersions(source: PolicySource): PolicyVersion[] {
  const texts: string[] = new Array<string>(source.versions.length);
  texts[source.versions.length - 1] = source.body;
  for (let i = source.versions.length - 1; i > 0; i--) {
    const v = source.versions[i];
    if (!v) continue;
    texts[i - 1] = applyBack(texts[i] as string, v.back ?? [], `${source.id} ${v.version}`);
  }
  return source.versions.map((v, i) => ({
    policyId: source.id,
    version: v.version,
    kind: v.kind,
    publishedOn: v.publishedOn,
    author: v.author,
    summary: v.summary,
    body: texts[i] as string,
    hash: contentHash(texts[i] as string),
  }));
}

export function buildPolicy(source: PolicySource): Policy {
  const first = source.versions[0];
  if (!first) throw new Error(`${source.id} has no versions`);
  return {
    id: source.id,
    title: source.title,
    category: source.category,
    ownerId: source.ownerId,
    approver: source.approver,
    graceDays: source.graceDays,
    annual: source.annual,
    reviewMonths: source.reviewMonths,
    quiz: source.quiz,
    quizRequired: source.quizRequired,
    frameworks: source.frameworks,
    audienceHistory: [{ from: first.publishedOn, audience: source.audience, by: source.ownerId }],
  };
}

export interface Catalogue {
  policies: Policy[];
  versions: PolicyVersion[];
}

export function buildCatalogue(sources: readonly PolicySource[] = SOURCES): Catalogue {
  return { policies: sources.map(buildPolicy), versions: sources.flatMap(buildVersions) };
}
