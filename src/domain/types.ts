import type { IsoDate } from './dates';

export type DeptId = 'clinical' | 'front-desk' | 'billing' | 'care' | 'hr' | 'finance' | 'it' | 'leadership';
export type LocationId =
  | 'asheville'
  | 'charlotte'
  | 'durham'
  | 'greenville'
  | 'knoxville'
  | 'roanoke'
  | 'chattanooga'
  | 'spartanburg'
  | 'boone'
  | 'remote';

export interface Department {
  id: DeptId;
  name: string;
}

export interface Location {
  id: LocationId;
  name: string;
}

export interface Person {
  id: string;
  name: string;
  email: string;
  dept: DeptId;
  location: LocationId;
  title: string;
  isManager: boolean;
  managerId?: string;
  startDate: IsoDate;
}

/** Major changes what people must do and needs everyone to sign again. Minor clarifies. Editorial fixes wording. */
export type ChangeKind = 'major' | 'minor' | 'editorial';

export interface PolicyVersion {
  policyId: string;
  version: string;
  kind: ChangeKind;
  publishedOn: IsoDate;
  author: string;
  summary: string;
  body: string;
  hash: string;
}

export interface Audience {
  /** Everyone, or only the people matching the filters below. */
  everyone: boolean;
  departments: DeptId[];
  locations: LocationId[];
  managersOnly: boolean;
  /** Always in, whatever the filters say. */
  include: string[];
  /** Always out. Wins over `include`. */
  exclude: string[];
}

export interface AudienceChange {
  from: IsoDate;
  audience: Audience;
  by: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  clause: string;
}

export type Framework = 'HIPAA' | 'SOC 2';
export interface FrameworkRef {
  framework: Framework;
  ref: string;
  title: string;
}

export type Category = 'Governance' | 'People and conduct' | 'Devices and access' | 'Information';

export interface Policy {
  id: string;
  title: string;
  category: Category;
  ownerId: string;
  approver: string;
  /** Days after a requirement starts before a signature is overdue. */
  graceDays: number;
  /** People must sign again every year, even without a new version. */
  annual: boolean;
  reviewMonths: number;
  quiz: QuizQuestion[];
  quizRequired: boolean;
  frameworks: FrameworkRef[];
  /** Every audience the policy has had, oldest first. The last one is current. */
  audienceHistory: AudienceChange[];
}

export interface Attestation {
  id: string;
  personId: string;
  policyId: string;
  version: string;
  hash: string;
  signedName: string;
  signedAt: string;
  quizScore?: number;
  quizTotal?: number;
}

export type ExceptionRisk = 'low' | 'medium' | 'high';
export type ExceptionDecision = 'pending' | 'approved' | 'rejected' | 'revoked';

export interface ExceptionRequest {
  id: string;
  policyId: string;
  clause: string;
  requesterId: string;
  title: string;
  justification: string;
  compensatingControls: string;
  risk: ExceptionRisk;
  requestedOn: IsoDate;
  requestedDays: number;
  status: ExceptionDecision;
  decidedBy?: string;
  decidedOn?: IsoDate;
  decisionNote?: string;
  expiresOn?: IsoDate;
}

export interface ReminderRecord {
  id: string;
  personId: string;
  policyIds: string[];
  stage: ReminderStage;
  sentOn: IsoDate;
  ccManagerId?: string;
  subject: string;
  body: string;
}

export type ReminderStage = 'upcoming' | 'final' | 'overdue' | 'escalation';
