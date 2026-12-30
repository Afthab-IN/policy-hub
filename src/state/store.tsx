import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { makeAttestation, signatureMatches } from '../domain/attestation';
import { computeStatuses, pairKey, type StatusRow } from '../domain/completion';
import { addDays, type IsoDate } from '../domain/dates';
import {
  createRequest,
  decide,
  nextExceptionId,
  revoke,
  type Decision,
  type RequestInput,
} from '../domain/exceptions';
import { contentHash } from '../domain/hash';
import { buildPeople, KEY_PEOPLE, SEED_DATE } from '../domain/org';
import { toRecord, type ReminderDraft } from '../domain/reminders';
import { buildSeed } from '../domain/seed';
import type {
  Attestation,
  Audience,
  ChangeKind,
  ExceptionRequest,
  Person,
  Policy,
  PolicyVersion,
  ReminderRecord,
} from '../domain/types';
import { classifyChange, currentVersion, nextVersion, sortVersions } from '../domain/versioning';
import { db, SEED_VERSION } from './db';

export type LoadState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready' };

export interface Settings {
  actingAs: string;
  asOf: IsoDate;
  startHereHidden: boolean;
}

/** People who can publish, change audiences and send reminders. */
export const ADMINS: string[] = [KEY_PEOPLE.security, KEY_PEOPLE.privacy, KEY_PEOPLE.hr];

export const CLOCK_OPTIONS: { label: string; date: IsoDate }[] = [
  { label: '30 Dec 2026 (today in the demo)', date: SEED_DATE },
  { label: '+30 days', date: addDays(SEED_DATE, 30) },
  { label: '+90 days', date: addDays(SEED_DATE, 90) },
  { label: '+180 days', date: addDays(SEED_DATE, 180) },
  { label: '+1 year', date: addDays(SEED_DATE, 365) },
];

const DEFAULT_SETTINGS: Settings = { actingAs: KEY_PEOPLE.security, asOf: SEED_DATE, startHereHidden: false };

export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string };

interface StoreValue {
  load: LoadState;
  people: Person[];
  peopleById: Map<string, Person>;
  policies: Policy[];
  policyById: Map<string, Policy>;
  versionsByPolicy: Map<string, PolicyVersion[]>;
  attestations: Attestation[];
  exceptions: ExceptionRequest[];
  reminders: ReminderRecord[];
  settings: Settings;
  rows: StatusRow[];
  rowFor: (personId: string, policyId: string) => StatusRow | undefined;
  current: (policyId: string) => PolicyVersion | undefined;
  actor: Person;
  isAdmin: boolean;
  approversFor: (policyId: string) => string[];
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  sign: (input: {
    policyId: string;
    personId: string;
    signedName: string;
    quizScore?: number;
    quizTotal?: number;
  }) => Promise<Result<Attestation>>;
  publish: (input: {
    policyId: string;
    body: string;
    kind: ChangeKind;
    summary: string;
  }) => Promise<Result<PolicyVersion>>;
  saveAudience: (
    policyId: string,
    audience: Audience,
    options: Pick<Policy, 'graceDays' | 'annual' | 'quizRequired'>,
  ) => Promise<Result>;
  requestException: (input: RequestInput) => Promise<Result<ExceptionRequest>>;
  decideException: (id: string, d: Omit<Decision, 'by' | 'on'>) => Promise<Result<ExceptionRequest>>;
  revokeException: (id: string, note: string) => Promise<Result<ExceptionRequest>>;
  sendReminders: (drafts: ReminderDraft[]) => Promise<number>;
  resetDemo: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

async function seedDatabase() {
  const seed = buildSeed();
  await db.transaction(
    'rw',
    [db.policies, db.versions, db.attestations, db.exceptions, db.reminders, db.settings],
    async () => {
      await Promise.all([
        db.policies.clear(),
        db.versions.clear(),
        db.attestations.clear(),
        db.exceptions.clear(),
        db.reminders.clear(),
      ]);
      await db.policies.bulkPut(seed.policies);
      await db.versions.bulkPut(seed.versions);
      await db.attestations.bulkPut(seed.attestations);
      await db.exceptions.bulkPut(seed.exceptions);
      await db.reminders.bulkPut(seed.reminders);
      await db.settings.put({ key: 'seed', value: SEED_VERSION });
    },
  );
  return seed.people;
}

function timeNow(asOf: IsoDate): string {
  return `${asOf}T${new Date().toISOString().slice(11, 19)}Z`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' });
  const [people, setPeople] = useState<Person[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [versions, setVersions] = useState<PolicyVersion[]>([]);
  const [attestations, setAttestations] = useState<Attestation[]>([]);
  const [exceptions, setExceptions] = useState<ExceptionRequest[]>([]);
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const readAll = useCallback(async () => {
    const [pol, ver, att, exc, rem, set] = await Promise.all([
      db.policies.toArray(),
      db.versions.toArray(),
      db.attestations.toArray(),
      db.exceptions.toArray(),
      db.reminders.toArray(),
      db.settings.toArray(),
    ]);
    const order = new Map(buildOrder(pol));
    setPolicies([...pol].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)));
    setVersions(ver);
    setAttestations(att.sort((a, b) => a.signedAt.localeCompare(b.signedAt)));
    setExceptions(exc.sort((a, b) => b.requestedOn.localeCompare(a.requestedOn) || b.id.localeCompare(a.id)));
    setReminders(rem.sort((a, b) => b.sentOn.localeCompare(a.sentOn) || b.id.localeCompare(a.id)));
    const s = { ...DEFAULT_SETTINGS };
    for (const r of set) {
      if (r.key === 'actingAs' && typeof r.value === 'string') s.actingAs = r.value;
      if (r.key === 'asOf' && typeof r.value === 'string') s.asOf = r.value;
      if (r.key === 'startHereHidden' && typeof r.value === 'boolean') s.startHereHidden = r.value;
    }
    setSettings(s);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const marker = await db.settings.get('seed');
        const seededPeople = marker?.value === SEED_VERSION ? undefined : await seedDatabase();
        if (cancelled) return;
        setPeople(seededPeople ?? buildPeople());
        await readAll();
        if (!cancelled) setLoad({ status: 'ready' });
      } catch (e) {
        if (!cancelled)
          setLoad({
            status: 'error',
            message:
              e instanceof Error &&
              /IndexedDB|DatabaseClosed|OpenFailed|InvalidState/i.test(`${e.name} ${e.message}`)
                ? 'This browser blocked local storage (IndexedDB), which the demo needs to keep its records. Private browsing modes often do this.'
                : `The demo data could not be loaded: ${e instanceof Error ? e.message : String(e)}`,
          });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [readAll]);

  const peopleById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const policyById = useMemo(() => new Map(policies.map((p) => [p.id, p])), [policies]);
  const versionsByPolicy = useMemo(() => {
    const m = new Map<string, PolicyVersion[]>();
    for (const v of versions) m.set(v.policyId, [...(m.get(v.policyId) ?? []), v]);
    for (const [k, list] of m) m.set(k, sortVersions(list));
    return m;
  }, [versions]);
  const rows = useMemo(
    () =>
      people.length ? computeStatuses(people, policies, versionsByPolicy, attestations, settings.asOf) : [],
    [people, policies, versionsByPolicy, attestations, settings.asOf],
  );
  const rowIndex = useMemo(() => new Map(rows.map((r) => [pairKey(r.person.id, r.policy.id), r])), [rows]);
  const rowFor = useCallback(
    (personId: string, policyId: string) => rowIndex.get(pairKey(personId, policyId)),
    [rowIndex],
  );
  const current = useCallback(
    (policyId: string) => currentVersion(versionsByPolicy.get(policyId) ?? [], settings.asOf),
    [versionsByPolicy, settings.asOf],
  );
  const actor = peopleById.get(settings.actingAs) ?? (people[0] as Person);
  const isAdmin = ADMINS.includes(settings.actingAs);
  const approversFor = useCallback(
    (policyId: string) => [
      ...new Set(
        [policyById.get(policyId)?.ownerId ?? '', KEY_PEOPLE.security, KEY_PEOPLE.privacy].filter(Boolean),
      ),
    ],
    [policyById],
  );

  const setSetting = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings((s) => ({ ...s, [key]: value }));
    void db.settings.put({ key, value });
  }, []);

  const sign: StoreValue['sign'] = useCallback(
    async ({ policyId, personId, signedName, quizScore, quizTotal }) => {
      const person = peopleById.get(personId);
      const version = currentVersion(versionsByPolicy.get(policyId) ?? [], settings.asOf);
      if (!person || !version) return { ok: false, error: 'There is nothing to sign for this policy.' };
      if (!signatureMatches(signedName, person.name))
        return { ok: false, error: `Type your full name exactly as it appears: ${person.name}.` };
      const id = `A-${String(attestations.length + 1).padStart(5, '0')}-${Date.now().toString(36)}`;
      const a = makeAttestation({
        id,
        person,
        version,
        signedName,
        signedAt: timeNow(settings.asOf),
        quizScore,
        quizTotal,
      });
      await db.attestations.put(a);
      setAttestations((list) => [...list, a]);
      return { ok: true, value: a };
    },
    [peopleById, versionsByPolicy, settings.asOf, attestations.length],
  );

  const publish: StoreValue['publish'] = useCallback(
    async ({ policyId, body, kind, summary }) => {
      if (!ADMINS.includes(settings.actingAs))
        return { ok: false, error: 'Only a policy administrator can publish a revision.' };
      const all = versionsByPolicy.get(policyId) ?? [];
      const latest = all[all.length - 1];
      if (!latest) return { ok: false, error: 'Unknown policy.' };
      if (latest.publishedOn > settings.asOf)
        return {
          ok: false,
          error: `Version ${latest.version} is dated ${latest.publishedOn}, after the demo clock. Move the clock forward to revise it.`,
        };
      if (!summary.trim()) return { ok: false, error: 'Write a one-line summary of what changed.' };
      if (classifyChange(latest.body, body).suggested === 'none')
        return { ok: false, error: 'The text is the same as the current version.' };
      const v: PolicyVersion = {
        policyId,
        version: nextVersion(latest.version, kind),
        kind,
        publishedOn: settings.asOf,
        author: peopleById.get(settings.actingAs)?.name ?? settings.actingAs,
        summary: summary.trim(),
        body,
        hash: contentHash(body),
      };
      await db.versions.put(v);
      setVersions((list) => [...list, v]);
      return { ok: true, value: v };
    },
    [settings.actingAs, settings.asOf, versionsByPolicy, peopleById],
  );

  const saveAudience: StoreValue['saveAudience'] = useCallback(
    async (policyId, audience, options) => {
      if (!ADMINS.includes(settings.actingAs))
        return { ok: false, error: 'Only a policy administrator can change who a policy applies to.' };
      const p = policyById.get(policyId);
      if (!p) return { ok: false, error: 'Unknown policy.' };
      const history = p.audienceHistory.filter((h) => h.from < settings.asOf);
      const next: Policy = {
        ...p,
        ...options,
        audienceHistory: [...history, { from: settings.asOf, audience, by: settings.actingAs }],
      };
      await db.policies.put(next);
      setPolicies((list) => list.map((x) => (x.id === policyId ? next : x)));
      return { ok: true, value: undefined };
    },
    [settings.actingAs, settings.asOf, policyById],
  );

  const requestException: StoreValue['requestException'] = useCallback(
    async (input) => {
      const ex = createRequest(input, nextExceptionId(exceptions, settings.asOf), settings.asOf);
      await db.exceptions.put(ex);
      setExceptions((list) => [ex, ...list]);
      return { ok: true, value: ex };
    },
    [exceptions, settings.asOf],
  );

  const replaceException = useCallback(async (ex: ExceptionRequest) => {
    await db.exceptions.put(ex);
    setExceptions((list) => list.map((x) => (x.id === ex.id ? ex : x)));
  }, []);

  const decideException: StoreValue['decideException'] = useCallback(
    async (id, d) => {
      const ex = exceptions.find((x) => x.id === id);
      if (!ex) return { ok: false, error: 'Unknown exception.' };
      const r = decide(ex, { ...d, by: settings.actingAs, on: settings.asOf }, approversFor(ex.policyId));
      if (!r.ok) return r;
      await replaceException(r.exception);
      return { ok: true, value: r.exception };
    },
    [exceptions, settings.actingAs, settings.asOf, approversFor, replaceException],
  );

  const revokeException: StoreValue['revokeException'] = useCallback(
    async (id, note) => {
      const ex = exceptions.find((x) => x.id === id);
      if (!ex) return { ok: false, error: 'Unknown exception.' };
      const r = revoke(ex, settings.actingAs, settings.asOf, note, approversFor(ex.policyId));
      if (!r.ok) return r;
      await replaceException(r.exception);
      return { ok: true, value: r.exception };
    },
    [exceptions, settings.actingAs, settings.asOf, approversFor, replaceException],
  );

  const sendReminders: StoreValue['sendReminders'] = useCallback(
    async (drafts) => {
      const start = reminders.length;
      const records = drafts.map((d, i) =>
        toRecord(d, `R-${String(start + i + 1).padStart(4, '0')}-${Date.now().toString(36)}`, settings.asOf),
      );
      await db.reminders.bulkPut(records);
      setReminders((list) => [...records, ...list]);
      return records.length;
    },
    [reminders.length, settings.asOf],
  );

  const resetDemo = useCallback(async () => {
    await seedDatabase();
    await db.settings.bulkPut([
      { key: 'asOf', value: SEED_DATE },
      { key: 'actingAs', value: KEY_PEOPLE.security },
    ]);
    await readAll();
  }, [readAll]);

  const value: StoreValue = {
    load,
    people,
    peopleById,
    policies,
    policyById,
    versionsByPolicy,
    attestations,
    exceptions,
    reminders,
    settings,
    rows,
    rowFor,
    current,
    actor,
    isAdmin,
    approversFor,
    setSetting,
    sign,
    publish,
    saveAudience,
    requestException,
    decideException,
    revokeException,
    sendReminders,
    resetDemo,
  };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function buildOrder(policies: Policy[]): [string, number][] {
  return policies.map((p) => [p.id, Number(p.id.replace(/\D/g, '')) || 0]);
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}
