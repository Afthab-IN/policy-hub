/**
 * The seeded state of the demo on 30 December 2026: three years of signatures, a set of exception
 * requests and the reminder runs of the last three weeks. Deterministic: the same seed always gives
 * the same records with the same IDs.
 */
import { inAudience } from './audience';
import { buildCatalogue } from './catalogue';
import { computeStatuses } from './completion';
import { addDays, addYears, dayNumber, fromDayNumber, type IsoDate } from './dates';
import { buildPeople, KEY_PEOPLE, SEED_DATE } from './org';
import { intBetween, rngFor, type Rng } from './prng';
import { pendingReminders, toRecord } from './reminders';
import type { Attestation, ExceptionRequest, Person, Policy, PolicyVersion, ReminderRecord } from './types';
import { majorOf, sortVersions } from './versioning';

export interface SeedData {
  people: Person[];
  policies: Policy[];
  versions: PolicyVersion[];
  attestations: Attestation[];
  exceptions: ExceptionRequest[];
  reminders: ReminderRecord[];
}

type Habit = 'prompt' | 'normal' | 'slow';

function habitOf(person: Person, rng: Rng): Habit {
  if (person.dept === 'it' || person.id === KEY_PEOPLE.privacy) return 'prompt';
  let slowOdds = 0.12;
  let promptOdds = 0.35;
  // Two clinics run short-staffed front desks and fall behind; leadership and HR are quick.
  if (person.dept === 'front-desk' && (person.location === 'knoxville' || person.location === 'chattanooga'))
    slowOdds = 0.55;
  if (person.dept === 'clinical' && person.location === 'chattanooga') slowOdds = 0.3;
  if (person.dept === 'leadership' || person.dept === 'hr') {
    slowOdds = 0.04;
    promptOdds = 0.6;
  }
  const r = rng();
  if (r < slowOdds) return 'slow';
  return r < slowOdds + promptOdds ? 'prompt' : 'normal';
}

function delayFor(habit: Habit, rng: Rng): number {
  if (habit === 'prompt') return intBetween(rng, 0, 9);
  if (habit === 'normal') return rng() < 0.82 ? intBetween(rng, 2, 26) : intBetween(rng, 27, 48);
  return intBetween(rng, 12, 70);
}

/** Moves a Saturday or Sunday to the following Monday. */
function weekday(date: IsoDate): IsoDate {
  const n = dayNumber(date);
  const dow = (((n + 4) % 7) + 7) % 7; // 0 = Sunday
  if (dow === 6) return fromDayNumber(n + 2);
  if (dow === 0) return fromDayNumber(n + 1);
  return date;
}

function timeOfDay(rng: Rng): string {
  // Office hours in US Eastern (UTC-5 in winter, UTC-4 in summer); stored in UTC.
  const h = intBetween(rng, 13, 21);
  const m = intBetween(rng, 0, 59);
  const s = intBetween(rng, 0, 59);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}Z`;
}

function simulateSignatures(
  people: Person[],
  policies: Policy[],
  versions: PolicyVersion[],
): Omit<Attestation, 'id'>[] {
  const out: Omit<Attestation, 'id'>[] = [];
  for (const policy of policies) {
    const vs = sortVersions(versions.filter((v) => v.policyId === policy.id));
    const baselines = vs.filter(
      (v, i) => i === 0 || majorOf(v.version) !== majorOf((vs[i - 1] as PolicyVersion).version),
    );
    const audience = policy.audienceHistory[policy.audienceHistory.length - 1]?.audience;
    if (!audience) continue;
    for (const person of people) {
      if (!inAudience(person, audience)) continue;
      const rng = rngFor(`${person.id}|${policy.id}`);
      const habit = habitOf(person, rngFor(person.id));
      baselines.forEach((base, k) => {
        const next = baselines[k + 1];
        const end = next ? next.publishedOn : addDays(SEED_DATE, 1);
        const start = base.publishedOn > person.startDate ? base.publishedOn : person.startDate;
        if (start >= end) return;
        let t = start;
        for (let guard = 0; guard < 6; guard++) {
          // A few slow signers simply have not got round to a requirement that started recently.
          const recent = !next && t >= addDays(SEED_DATE, -120);
          if (recent && habit === 'slow' && rng() < 0.3) break;
          const signOn = weekday(addDays(t, delayFor(habit, rng)));
          if (signOn >= end || signOn > SEED_DATE) break;
          const signed = [...vs]
            .reverse()
            .find((v) => majorOf(v.version) === majorOf(base.version) && v.publishedOn <= signOn);
          if (!signed) break;
          const quiz = policy.quizRequired && policy.quiz.length ? policy.quiz.length : undefined;
          out.push({
            personId: person.id,
            policyId: policy.id,
            version: signed.version,
            hash: signed.hash,
            signedName: person.name,
            signedAt: `${signOn}T${timeOfDay(rng)}`,
            quizScore: quiz,
            quizTotal: quiz,
          });
          if (!policy.annual) break;
          // Annual renewal: most people renew inside the 30-day window before the anniversary.
          t = addDays(addYears(signOn, 1), -intBetween(rng, 5, 28));
          if (t >= end) break;
        }
      });
    }
  }
  return out.sort((a, b) => a.signedAt.localeCompare(b.signedAt) || a.personId.localeCompare(b.personId));
}

function seedExceptions(people: Person[]): ExceptionRequest[] {
  const byTitle = (title: string, location?: string) =>
    people.find((p) => p.title === title && (!location || p.location === location))?.id ?? KEY_PEOPLE.coo;
  const labLead = byTitle('Clinical Lead Physician', 'asheville');
  const booneLead = byTitle('Clinical Lead Physician', 'boone');
  const spartanburgLead = byTitle('Clinical Lead Physician', 'spartanburg');
  const analyst = byTitle('Revenue Cycle Analyst');
  const charlotteDesk = byTitle('Front Desk Lead', 'charlotte');
  return [
    {
      id: 'EX-2026-001',
      policyId: 'POL-04',
      clause: '3.2',
      requesterId: labLead,
      title: 'Lab analyser workstations stay signed in',
      justification:
        'The chemistry and haematology analysers at Asheville and Durham run overnight batches. If the attached workstation locks, the run queue stops and samples have to be re-drawn.',
      compensatingControls:
        'Both workstations are in the locked lab, show only the run queue, cannot open ChartWell EHR, and sit on an isolated network segment.',
      risk: 'medium',
      requestedOn: '2026-03-09',
      requestedDays: 180,
      status: 'approved',
      decidedBy: KEY_PEOPLE.security,
      decidedOn: '2026-03-16',
      decisionNote: 'Approved for the run time of the current analysers. Revisit when they are replaced.',
      expiresOn: '2026-09-12',
    },
    {
      id: 'EX-2026-002',
      policyId: 'POL-05',
      clause: '3.7',
      requesterId: analyst,
      title: 'Three weeks working from Toronto',
      justification:
        'Family emergency in Toronto. The analyst would like to keep working on denial follow-up remotely rather than take unpaid leave.',
      compensatingControls:
        'Cedarline laptop only, always-on VPN, no printing, and access limited to the billing system and email for the period.',
      risk: 'medium',
      requestedOn: '2026-06-29',
      requestedDays: 21,
      status: 'approved',
      decidedBy: KEY_PEOPLE.security,
      decidedOn: '2026-07-01',
      decisionNote: 'Approved. VPN geo-restriction lifted for Canada until the expiry date only.',
      expiresOn: '2026-07-22',
    },
    {
      id: 'EX-2026-003',
      policyId: 'POL-07',
      clause: '3.6',
      requesterId: KEY_PEOPLE.revenue,
      title: 'Forward the billing mailbox to Northgate Billing Services',
      justification:
        'Northgate works our claim denials. Forwarding the billing@ mailbox to their team would save them logging in to a second mailbox every day.',
      compensatingControls: 'Northgate has a signed business associate agreement.',
      risk: 'high',
      requestedOn: '2026-08-17',
      requestedDays: 90,
      status: 'rejected',
      decidedBy: KEY_PEOPLE.security,
      decidedOn: '2026-08-19',
      decisionNote:
        'Rejected. Automatic forwarding of PHI outside Cedarline is the pattern attackers use. Northgate staff have been given delegated access to the shared mailbox instead.',
    },
    {
      id: 'EX-2026-004',
      policyId: 'POL-10',
      clause: '3.5',
      requesterId: booneLead,
      title: 'First names on the paediatric room board in Boone',
      justification:
        'Children respond to their first name and staff use the room board to call them in. First name and last initial has led to two near-misses with siblings.',
      compensatingControls:
        'No diagnosis or date of birth on the board. The board faces away from the waiting room.',
      risk: 'low',
      requestedOn: '2026-07-27',
      requestedDays: 180,
      status: 'approved',
      decidedBy: KEY_PEOPLE.privacy,
      decidedOn: '2026-08-03',
      decisionNote: 'Approved for the paediatric rooms only.',
      expiresOn: '2027-01-30',
    },
    {
      id: 'EX-2026-005',
      policyId: 'POL-04',
      clause: '3.2',
      requesterId: labLead,
      title: 'Lab analyser workstations stay signed in (renewal)',
      justification:
        'Renewal of EX-2026-001. The analyser replacement has moved to the second quarter of 2027, so the overnight batch problem remains.',
      compensatingControls:
        'Unchanged: locked lab, run queue only, no EHR access, isolated network segment. Quarterly check added by IT.',
      risk: 'medium',
      requestedOn: '2026-09-04',
      requestedDays: 180,
      status: 'approved',
      decidedBy: KEY_PEOPLE.security,
      decidedOn: '2026-09-10',
      decisionNote: 'Renewed with a quarterly check of the network isolation.',
      expiresOn: '2027-03-09',
    },
    {
      id: 'EX-2026-006',
      policyId: 'POL-13',
      clause: '3.2',
      requesterId: charlotteDesk,
      title: 'Charlotte back door held open during HVAC replacement',
      justification:
        'The contractor replacing the rooftop units needs to carry equipment through the staff entrance several times an hour for about four weeks.',
      compensatingControls:
        'A Cedarline staff member is stationed at the door while it is open, and it is closed at lunch and at the end of each day.',
      risk: 'medium',
      requestedOn: '2026-10-28',
      requestedDays: 30,
      status: 'revoked',
      decidedBy: KEY_PEOPLE.security,
      decidedOn: '2026-11-12',
      decisionNote:
        'Revoked early: the contractor finished ahead of schedule and the badge reader is back in service.',
      expiresOn: '2026-11-12',
    },
    {
      id: 'EX-2026-007',
      policyId: 'POL-09',
      clause: '3.2',
      requesterId: 'p014',
      title: 'Monthly quality measures export to Pinecrest Labs',
      justification:
        'The quality programme sends Pinecrest Labs a monthly extract of HbA1c results for diabetic patients to calculate the quality measures in our payer contracts.',
      compensatingControls:
        'Business associate agreement on file. Extract limited to the fields the measure needs, sent through the encrypted portal, deleted from the share after upload.',
      risk: 'low',
      requestedOn: '2026-01-12',
      requestedDays: 365,
      status: 'approved',
      decidedBy: KEY_PEOPLE.privacy,
      decidedOn: '2026-01-20',
      decisionNote: 'Approved as a standing export. Each monthly run is logged on the service desk ticket.',
      expiresOn: '2027-01-20',
    },
    {
      id: 'EX-2026-008',
      policyId: 'POL-03',
      clause: '3.8',
      requesterId: KEY_PEOPLE.sysadmin,
      title: 'Interface engineer signs in with an authenticator app until keys arrive',
      justification:
        'The ChartWell EHR interface engineer at Pinecrest Labs needs admin access to the lab interface server. The hardware security keys we ordered are back-ordered until February.',
      compensatingControls:
        'Admin account limited to the interface server, sessions recorded, access only between 7 am and 7 pm Eastern, number-matching MFA.',
      risk: 'high',
      requestedOn: '2026-12-21',
      requestedDays: 60,
      status: 'pending',
    },
    {
      id: 'EX-2026-009',
      policyId: 'POL-12',
      clause: '3.2',
      requesterId: spartanburgLead,
      title: 'Shared sign-in on the Spartanburg X-ray console',
      justification:
        'The X-ray modality console only supports one local account. Radiographers rotate between sites and the vendor cannot add named accounts until the next software release.',
      compensatingControls:
        'Console is in the imaging room, which is badge-controlled. Every exam is tied to the ordering clinician in ChartWell EHR.',
      risk: 'medium',
      requestedOn: '2026-12-28',
      requestedDays: 120,
      status: 'pending',
    },
  ];
}

export function buildSeed(): SeedData {
  const people = buildPeople();
  const { policies, versions } = buildCatalogue();
  const attestations: Attestation[] = simulateSignatures(people, policies, versions).map((a, i) => ({
    id: `A-${String(i + 1).padStart(5, '0')}`,
    ...a,
  }));
  const exceptions = seedExceptions(people);

  // The Security Officer sends reminders every Wednesday. Replay the last three runs.
  const byId = new Map(people.map((p) => [p.id, p]));
  const sender = byId.get(KEY_PEOPLE.security) as Person;
  const versionMap = new Map<string, PolicyVersion[]>();
  for (const v of versions) versionMap.set(v.policyId, [...(versionMap.get(v.policyId) ?? []), v]);
  const reminders: ReminderRecord[] = [];
  for (const runOn of ['2026-12-09', '2026-12-16', '2026-12-23']) {
    const rows = computeStatuses(people, policies, versionMap, attestations, runOn);
    for (const draft of pendingReminders(rows, reminders, runOn, byId, sender))
      reminders.push(toRecord(draft, `R-${String(reminders.length + 1).padStart(4, '0')}`, runOn));
  }
  return { people, policies, versions, attestations, exceptions, reminders };
}
