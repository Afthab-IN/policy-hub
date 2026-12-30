import type { IsoDate } from '../dates';
import type { Audience, Category, ChangeKind, FrameworkRef, QuizQuestion } from '../types';

export interface VersionSource {
  version: string;
  kind: ChangeKind;
  publishedOn: IsoDate;
  author: string;
  summary: string;
  /**
   * Find-and-replace pairs that turn THIS version's text into the previous version's text. Each
   * `find` must occur exactly once. Written newest to oldest, the way a policy owner remembers it.
   */
  back?: [find: string, replace: string][];
}

export interface PolicySource {
  id: string;
  title: string;
  category: Category;
  ownerId: string;
  approver: string;
  graceDays: number;
  annual: boolean;
  reviewMonths: number;
  quizRequired: boolean;
  quiz: QuizQuestion[];
  frameworks: FrameworkRef[];
  audience: Audience;
  /** Oldest first. */
  versions: VersionSource[];
  /** The text of the newest version. */
  body: string;
}

export const COMMITTEE = 'Security and Privacy Committee';

export const hipaa = (ref: string, title: string): FrameworkRef => ({ framework: 'HIPAA', ref, title });
export const soc2 = (ref: string, title: string): FrameworkRef => ({ framework: 'SOC 2', ref, title });

export const CC22 = soc2('CC2.2', 'Communicates responsibilities for internal control');
export const CC53 = soc2('CC5.3', 'Deploys control activities through policies and procedures');
export const CC14 = soc2('CC1.4', 'Commitment to competence');
export const CC15 = soc2('CC1.5', 'Holds individuals accountable');
