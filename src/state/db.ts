/** Browser storage. Everything the demo changes lives in this browser's IndexedDB. People are regenerated from the seed. */
import Dexie, { type Table } from 'dexie';
import type { Attestation, ExceptionRequest, Policy, PolicyVersion, ReminderRecord } from '../domain/types';

export interface SettingRecord {
  key: string;
  value: string | boolean;
}

class PolicyHubDb extends Dexie {
  policies!: Table<Policy, string>;
  versions!: Table<PolicyVersion, [string, string]>;
  attestations!: Table<Attestation, string>;
  exceptions!: Table<ExceptionRequest, string>;
  reminders!: Table<ReminderRecord, string>;
  settings!: Table<SettingRecord, string>;

  constructor() {
    super('policy-hub');
    this.version(1).stores({
      policies: 'id',
      versions: '[policyId+version], policyId',
      attestations: 'id, personId, policyId',
      exceptions: 'id',
      reminders: 'id',
      settings: 'key',
    });
  }
}

export const db = new PolicyHubDb();

/** Bumped when the seed changes shape, so old browser data is replaced instead of misread. */
export const SEED_VERSION = 'policy-hub-seed-1';
