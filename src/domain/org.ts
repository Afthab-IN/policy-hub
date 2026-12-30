/** Cedarline Health, the fictional clinic group: departments, sites and 162 staff, generated from a fixed seed. */
import { addDays, type IsoDate } from './dates';
import { intBetween, mulberry32, pick, type Rng } from './prng';
import type { Department, DeptId, Location, LocationId, Person } from './types';

export const ORG_NAME = 'Cedarline Health';
export const ORG_DOMAIN = 'cedarlinehealth.example';

export const DEPARTMENTS: Department[] = [
  { id: 'clinical', name: 'Clinical' },
  { id: 'front-desk', name: 'Front Desk' },
  { id: 'billing', name: 'Billing and Revenue Cycle' },
  { id: 'care', name: 'Care Coordination' },
  { id: 'hr', name: 'HR' },
  { id: 'finance', name: 'Finance' },
  { id: 'it', name: 'IT' },
  { id: 'leadership', name: 'Leadership' },
];

export const LOCATIONS: Location[] = [
  { id: 'asheville', name: 'Asheville (HQ)' },
  { id: 'charlotte', name: 'Charlotte' },
  { id: 'durham', name: 'Durham' },
  { id: 'greenville', name: 'Greenville SC' },
  { id: 'knoxville', name: 'Knoxville' },
  { id: 'roanoke', name: 'Roanoke' },
  { id: 'chattanooga', name: 'Chattanooga' },
  { id: 'spartanburg', name: 'Spartanburg' },
  { id: 'boone', name: 'Boone' },
  { id: 'remote', name: 'Remote' },
];

export const CLINICS: LocationId[] = [
  'asheville',
  'charlotte',
  'durham',
  'greenville',
  'knoxville',
  'roanoke',
  'chattanooga',
  'spartanburg',
  'boone',
];

export const deptName = (id: DeptId) => DEPARTMENTS.find((d) => d.id === id)?.name ?? id;
export const locationName = (id: LocationId) => LOCATIONS.find((l) => l.id === id)?.name ?? id;

/** People with fixed IDs, because policies, approvals and the demo refer to them. */
export const KEY_PEOPLE = {
  ceo: 'p001',
  cmo: 'p002',
  privacy: 'p003',
  security: 'p004',
  sysadmin: 'p005',
  support: 'p006',
  hr: 'p007',
  cfo: 'p008',
  coo: 'p009',
  revenue: 'p010',
  care: 'p011',
} as const;

type Fixed = Omit<Person, 'email' | 'managerId'> & { managerId?: string };

const FIXED: Fixed[] = [
  {
    id: 'p001',
    name: 'Laurel Bennett-Sato',
    dept: 'leadership',
    location: 'asheville',
    title: 'Chief Executive Officer',
    isManager: true,
    startDate: '2016-04-04',
  },
  {
    id: 'p002',
    name: 'Miriam Achterberg',
    dept: 'leadership',
    location: 'asheville',
    title: 'Chief Medical Officer',
    isManager: true,
    startDate: '2017-09-11',
    managerId: 'p001',
  },
  {
    id: 'p003',
    name: 'Renée Castellanos',
    dept: 'leadership',
    location: 'asheville',
    title: 'Privacy and Compliance Officer',
    isManager: true,
    startDate: '2019-02-18',
    managerId: 'p001',
  },
  {
    id: 'p004',
    name: 'Jamal Whitfield',
    dept: 'it',
    location: 'asheville',
    title: 'IT Manager and HIPAA Security Officer',
    isManager: true,
    startDate: '2020-06-01',
    managerId: 'p009',
  },
  {
    id: 'p005',
    name: 'Priya Raman',
    dept: 'it',
    location: 'asheville',
    title: 'Systems Administrator',
    isManager: false,
    startDate: '2021-10-04',
    managerId: 'p004',
  },
  {
    id: 'p006',
    name: 'Owen Gallagher',
    dept: 'it',
    location: 'charlotte',
    title: 'IT Support Specialist',
    isManager: false,
    startDate: '2023-03-13',
    managerId: 'p004',
  },
  {
    id: 'p007',
    name: 'Theo Marchetti',
    dept: 'hr',
    location: 'asheville',
    title: 'HR Director',
    isManager: true,
    startDate: '2018-08-20',
    managerId: 'p009',
  },
  {
    id: 'p008',
    name: 'Grace Adeyemi',
    dept: 'finance',
    location: 'asheville',
    title: 'Chief Financial Officer',
    isManager: true,
    startDate: '2019-11-04',
    managerId: 'p001',
  },
  {
    id: 'p009',
    name: 'Desmond Ishikawa',
    dept: 'leadership',
    location: 'asheville',
    title: 'Chief Operating Officer',
    isManager: true,
    startDate: '2018-01-08',
    managerId: 'p001',
  },
  {
    id: 'p010',
    name: 'Hollis Varga',
    dept: 'billing',
    location: 'remote',
    title: 'Director of Revenue Cycle',
    isManager: true,
    startDate: '2020-01-13',
    managerId: 'p008',
  },
  {
    id: 'p011',
    name: 'Nadia Farouk',
    dept: 'care',
    location: 'asheville',
    title: 'Director of Care Coordination',
    isManager: true,
    startDate: '2021-05-17',
    managerId: 'p002',
  },
  {
    id: 'p012',
    name: 'Kwame Asante',
    dept: 'leadership',
    location: 'asheville',
    title: 'Director of Nursing',
    isManager: true,
    startDate: '2019-07-22',
    managerId: 'p002',
  },
  {
    id: 'p013',
    name: 'Beatriz Olmedo',
    dept: 'leadership',
    location: 'asheville',
    title: 'Director of Clinic Operations',
    isManager: true,
    startDate: '2020-09-14',
    managerId: 'p009',
  },
  {
    id: 'p014',
    name: 'Harold Pruitt',
    dept: 'leadership',
    location: 'asheville',
    title: 'Quality and Patient Safety Director',
    isManager: true,
    startDate: '2022-02-07',
    managerId: 'p002',
  },
  {
    id: 'p015',
    name: 'Sunita Krishnaswamy',
    dept: 'leadership',
    location: 'durham',
    title: 'Medical Director, Primary Care',
    isManager: true,
    startDate: '2021-01-25',
    managerId: 'p002',
  },
];

const FIRST = [
  'Aaliyah',
  'Adrian',
  'Aiko',
  'Alejandro',
  'Amara',
  'Anders',
  'Anjali',
  'Ayesha',
  'Bao',
  'Bianca',
  'Brendan',
  'Callum',
  'Camila',
  'Carmen',
  'Chidi',
  'Chloe',
  'Connor',
  'Dalia',
  'Darnell',
  'Deepa',
  'Diego',
  'Dmitri',
  'Ebony',
  'Elif',
  'Emeka',
  'Esther',
  'Farah',
  'Felipe',
  'Fiona',
  'Gabriel',
  'Hana',
  'Hector',
  'Imani',
  'Ines',
  'Isaac',
  'Jada',
  'Javier',
  'Jin',
  'Joanna',
  'Jonah',
  'Kai',
  'Keisha',
  'Kenji',
  'Lakshmi',
  'Lena',
  'Leon',
  'Lucia',
  'Malik',
  'Mariana',
  'Mateo',
  'Maya',
  'Mehmet',
  'Mira',
  'Nathaniel',
  'Nia',
  'Nikolai',
  'Noor',
  'Olivia',
  'Omar',
  'Paloma',
  'Quinn',
  'Rafael',
  'Rania',
  'Reggie',
  'Rosa',
  'Ruth',
  'Samir',
  'Sienna',
  'Siobhan',
  'Soo-ah',
  'Tariq',
  'Tessa',
  'Thanh',
  'Tobias',
  'Uma',
  'Valeria',
  'Wesley',
  'Xavier',
  'Yara',
  'Yusuf',
  'Zainab',
  'Zoe',
  'Ruben',
  'Marisol',
];

const LAST = [
  'Abernathy',
  'Acosta',
  'Adebayo',
  'Alvarez',
  'Bjornsen',
  'Boateng',
  'Brennan',
  'Caldwell',
  'Chaudhry',
  'Chen',
  'Coleman',
  'Dasgupta',
  'Delgado',
  'Donnelly',
  'Duarte',
  'Eriksen',
  'Esposito',
  'Fairbanks',
  'Fitzgerald',
  'Fonseca',
  'Gutierrez',
  'Haddad',
  'Hargrove',
  'Holloway',
  'Ibarra',
  'Iyer',
  'Jablonski',
  'Jefferson',
  'Kaminski',
  'Kapoor',
  'Kowalczyk',
  'Lindgren',
  'Lockhart',
  'Mbeki',
  'McAllister',
  'Medina',
  'Mendoza',
  'Montgomery',
  'Nakamura',
  'Navarro',
  'Nguyen',
  'Novak',
  'Obi',
  'Okonjo',
  'Ortega',
  'Park',
  'Petrov',
  'Quintero',
  'Ramirez',
  'Rasmussen',
  'Reyes',
  'Rinaldi',
  'Sandoval',
  'Schaefer',
  'Sharma',
  'Silva',
  'Sorensen',
  'Takahashi',
  'Thornton',
  'Toussaint',
  'Underwood',
  'Valdez',
  'Vance',
  'Wainwright',
  'Washington',
  'Whitaker',
  'Yamamoto',
  'Yilmaz',
  'Zielinski',
  'Zhou',
];

interface Slot {
  dept: DeptId;
  location: LocationId;
  title: string;
  isManager: boolean;
}

function slots(rng: Rng): Slot[] {
  const out: Slot[] = [];
  const clinicalTitles = [
    'Physician',
    'Nurse Practitioner',
    'Physician Assistant',
    'Registered Nurse',
    'Registered Nurse',
    'Licensed Practical Nurse',
    'Medical Assistant',
    'Medical Assistant',
    'Medical Assistant',
  ];
  // Clinical: 72, a clinical lead at each clinic.
  const clinicalPerClinic = [12, 8, 8, 7, 8, 7, 8, 7, 7];
  CLINICS.forEach((loc, k) => {
    out.push({ dept: 'clinical', location: loc, title: 'Clinical Lead Physician', isManager: true });
    for (let i = 1; i < (clinicalPerClinic[k] as number); i++)
      out.push({ dept: 'clinical', location: loc, title: pick(rng, clinicalTitles), isManager: false });
  });
  // Front Desk: 29, a lead at each clinic.
  const deskPerClinic = [5, 3, 3, 3, 3, 3, 3, 3, 3];
  CLINICS.forEach((loc, k) => {
    out.push({ dept: 'front-desk', location: loc, title: 'Front Desk Lead', isManager: true });
    for (let i = 1; i < (deskPerClinic[k] as number); i++)
      out.push({
        dept: 'front-desk',
        location: loc,
        title: 'Patient Services Representative',
        isManager: false,
      });
  });
  // Billing and Revenue Cycle: 22 including the director (fixed). Mostly the remote team.
  out.push({ dept: 'billing', location: 'remote', title: 'Billing Supervisor', isManager: true });
  const billingTitles = [
    'Medical Coder',
    'Billing Specialist',
    'Billing Specialist',
    'Revenue Cycle Analyst',
    'Claims Follow-up Specialist',
  ];
  for (let i = 0; i < 16; i++)
    out.push({ dept: 'billing', location: 'remote', title: pick(rng, billingTitles), isManager: false });
  for (let i = 0; i < 4; i++)
    out.push({ dept: 'billing', location: 'asheville', title: pick(rng, billingTitles), isManager: false });
  // Care Coordination: 15 including the director (fixed).
  const careTitles = ['Care Coordinator', 'Care Coordinator', 'Referral Specialist', 'Social Worker'];
  const careSites: LocationId[] = [
    'asheville',
    'asheville',
    'charlotte',
    'charlotte',
    'durham',
    'greenville',
    'knoxville',
    'roanoke',
    'chattanooga',
    'spartanburg',
    'boone',
    'remote',
    'remote',
    'durham',
  ];
  for (const loc of careSites)
    out.push({ dept: 'care', location: loc, title: pick(rng, careTitles), isManager: false });
  // HR: 6 including the director. Finance: 7 including the CFO.
  for (const t of [
    'HR Generalist',
    'HR Generalist',
    'Recruiter',
    'Benefits Specialist',
    'Payroll Specialist',
  ])
    out.push({ dept: 'hr', location: 'asheville', title: t, isManager: false });
  for (const t of [
    'Controller',
    'Staff Accountant',
    'Staff Accountant',
    'Accounts Payable Specialist',
    'Financial Analyst',
    'Procurement Coordinator',
  ])
    out.push({
      dept: 'finance',
      location: t === 'Financial Analyst' ? 'remote' : 'asheville',
      title: t,
      isManager: t === 'Controller',
    });
  return out;
}

function emailFor(name: string, taken: Set<string>): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s-]/g, '')
    .trim()
    .split(/\s+/);
  let local = `${base[0]}.${base[base.length - 1]}`;
  let n = 2;
  while (taken.has(local)) local = `${base[0]}.${base[base.length - 1]}${n++}`;
  taken.add(local);
  return `${local}@${ORG_DOMAIN}`;
}

/** The demo's "today". Everything seeded is dated on or before it. */
export const SEED_DATE: IsoDate = '2026-12-30';

export function buildPeople(): Person[] {
  const rng = mulberry32(20261230);
  const taken = new Set<string>();
  const usedNames = new Set(FIXED.map((p) => p.name));
  const people: Person[] = FIXED.map((p) => ({ ...p, email: emailFor(p.name, taken) }));

  const list = slots(rng);
  list.forEach((slot, k) => {
    let name: string;
    do name = `${pick(rng, FIRST)} ${pick(rng, LAST)}`;
    while (usedNames.has(name));
    usedNames.add(name);
    // Most staff joined years ago; about one in sixteen joined in the last ten weeks.
    const recent = rng() < 0.065;
    const startDate = recent
      ? addDays('2026-10-19', intBetween(rng, 0, 60))
      : addDays('2015-03-02', intBetween(rng, 0, 4140));
    people.push({
      id: `p${String(FIXED.length + k + 1).padStart(3, '0')}`,
      name,
      email: emailFor(name, taken),
      ...slot,
      startDate,
    });
  });

  // Line managers: the manager in the same department and site, else the department head.
  const heads: Partial<Record<DeptId, string>> = {
    clinical: 'p012',
    'front-desk': 'p013',
    billing: 'p010',
    care: 'p011',
    hr: 'p007',
    finance: 'p008',
    it: 'p004',
    leadership: 'p001',
  };
  for (const p of people) {
    if (p.managerId || p.id === 'p001') continue;
    const local = people.find(
      (m) =>
        m.isManager &&
        m.id !== p.id &&
        m.dept === p.dept &&
        m.location === p.location &&
        !FIXED.some((f) => f.id === m.id),
    );
    p.managerId = p.isManager || !local ? heads[p.dept] : local.id;
    if (p.managerId === p.id) p.managerId = 'p001';
  }
  return people;
}
