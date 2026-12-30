import { audience, EVERYONE } from '../audience';
import { CLINICS } from '../org';
import { CC14, CC22, CC53, COMMITTEE, hipaa, soc2, type PolicySource } from './source';

export const POL11: PolicySource = {
  id: 'POL-11',
  title: 'Data Retention and Disposal Policy',
  category: 'Information',
  ownerId: 'p003',
  approver: COMMITTEE,
  graceDays: 30,
  annual: false,
  reviewMonths: 12,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.316(b)(2)(i)', 'Documentation: time limit (six years)'),
    hipaa('164.310(d)(2)(i)', 'Disposal'),
    hipaa('164.310(d)(2)(ii)', 'Media re-use'),
    hipaa('164.530(j)', 'Documentation retention (Privacy Rule)'),
    soc2('C1.2', 'Disposes of confidential information'),
    CC53,
  ],
  audience: audience({ departments: ['hr', 'finance', 'billing', 'it', 'leadership'] }),
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2023-03-06',
      author: 'Renée Castellanos',
      summary: 'First issue.',
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2025-11-03',
      author: 'Renée Castellanos',
      summary:
        'Media must be sanitised to NIST SP 800-88. Outside destruction needs a certificate, kept six years.',
      back: [
        [
          '- **Media sanitisation.** Electronic media must be sanitised to NIST SP 800-88 before reuse or disposal: cleared for reuse inside Cedarline, purged or destroyed when it leaves.',
          '- **Wipe old media.** Electronic media must be wiped before reuse or disposal.',
        ],
        [
          '- **Certificates.** Every destruction by an outside vendor must produce a certificate of destruction, kept for six years.\n',
          '',
        ],
      ],
    },
    {
      version: '2.1',
      kind: 'editorial',
      publishedOn: '2026-05-04',
      author: 'Renée Castellanos',
      summary: 'Wording fix in the review section.',
      back: [['and the schedule every year.', 'and the schedule annually.']],
    },
  ],
  body: `## Purpose

Keeping records for the right time, and destroying them properly afterwards, protects patients and meets federal and state law. This policy sets how long Cedarline keeps its records and how it disposes of them.

## Scope

All Cedarline records in any form (paper, electronic, backups, removable media and devices) and the people who create, manage or dispose of them.

## Policy statements

- **Follow the schedule.** Records must be kept for the period in the Records Retention Schedule (Appendix A), which follows the longest federal or state requirement for each record type and each clinic's state.
- **HIPAA documentation.** Policies, risk analyses, attestations, training records and other HIPAA documentation must be kept for at least six years from the date they were created or were last in effect, whichever is later.
- **Legal holds.** When the Privacy and Compliance Officer issues a legal hold, the records it covers must not be destroyed, whatever the schedule says.
- **Destroying paper.** Paper records must be destroyed by cross-cut shredding or through the contracted shredding service, and never put in ordinary recycling.
- **Media sanitisation.** Electronic media must be sanitised to NIST SP 800-88 before reuse or disposal: cleared for reuse inside Cedarline, purged or destroyed when it leaves.
- **Certificates.** Every destruction by an outside vendor must produce a certificate of destruction, kept for six years.
- **No private copies.** Keeping personal copies of Cedarline records after they are due for destruction, or after you leave, is prohibited.

## Roles and responsibilities

- **Record owners** (department managers) know which schedule applies to their records and arrange disposal.
- **The IT team** sanitises and disposes of electronic media and keeps the asset disposal log.
- **The Privacy and Compliance Officer** owns this policy, keeps the schedule up to date and issues legal holds.

## Enforcement

Destroying records early, or keeping them without a reason, can lead to disciplinary action and can expose Cedarline to legal penalties.

## Review

The Privacy and Compliance Officer reviews this policy and the schedule every year. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL12: PolicySource = {
  id: 'POL-12',
  title: 'Access Control Policy',
  category: 'Devices and access',
  ownerId: 'p004',
  approver: COMMITTEE,
  graceDays: 30,
  annual: false,
  reviewMonths: 12,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.308(a)(4)(ii)(B)', 'Access authorization'),
    hipaa('164.308(a)(4)(ii)(C)', 'Access establishment and modification'),
    hipaa('164.308(a)(3)(ii)(C)', 'Termination procedures'),
    hipaa('164.312(a)(1)', 'Access control'),
    hipaa('164.312(a)(2)(ii)', 'Emergency access procedure'),
    soc2('CC6.1', 'Logical access security'),
    soc2('CC6.2', 'Registers and authorizes users'),
    soc2('CC6.3', 'Role-based access, modification and removal'),
    CC53,
  ],
  audience: audience({ managersOnly: true, include: ['p005', 'p006'] }),
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2023-02-06',
      author: 'Jamal Whitfield',
      summary: 'First issue.',
    },
    {
      version: '1.1',
      kind: 'minor',
      publishedOn: '2024-04-01',
      author: 'Priya Raman',
      summary: 'Describes how break-glass EHR accounts are handled.',
      back: [
        [
          '- **Emergency access.** Break-glass EHR accounts are kept sealed, every use is reviewed within one working day, and the password is changed after each use.\n',
          '',
        ],
      ],
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2025-09-08',
      author: 'Jamal Whitfield',
      summary:
        'Leavers lose access on their last day (one hour for dismissals). Access reviews are quarterly.',
      back: [
        [
          "All access must be removed on the person's last working day, and within one hour when someone is dismissed.",
          'All access must be removed within five working days of the person leaving.',
        ],
        [
          "- **Quarterly reviews.** Managers must review their team's access to ChartWell EHR, billing systems and shared drives every quarter and confirm or remove each entry.",
          "- **Annual reviews.** Managers must review their team's access to ChartWell EHR once a year.",
        ],
      ],
    },
  ],
  body: `## Purpose

People should reach exactly the systems and records their job needs, from the day they start to the day they leave, and no more. This policy sets how access is requested, approved, reviewed and removed.

## Scope

Every Cedarline system that holds or protects patient or business information; every staff, contractor, vendor, service and administrator account; and the managers who approve access.

## Policy statements

- **Role-based access.** Access is granted from standard role profiles. Anything beyond the profile must be requested through the IT Service Desk and approved by the person's manager and the system owner.
- **Unique accounts.** Every person must have their own account. Shared or generic accounts are prohibited, except the documented clinical kiosk accounts.
- **Joiners.** Accounts are created only after HR confirms the start date, and are switched on on the first day.
- **Movers.** When someone changes role, their manager must request the new access and confirm removal of access no longer needed within five working days.
- **Leavers.** All access must be removed on the person's last working day, and within one hour when someone is dismissed.
- **Quarterly reviews.** Managers must review their team's access to ChartWell EHR, billing systems and shared drives every quarter and confirm or remove each entry.
- **Privileged access.** Administrator rights are limited to the IT team and named vendor engineers. Every grant is logged and reviewed monthly by the HIPAA Security Officer.
- **Emergency access.** Break-glass EHR accounts are kept sealed, every use is reviewed within one working day, and the password is changed after each use.

## Roles and responsibilities

- **Managers** request and approve access for their team and complete the quarterly reviews.
- **HR** tells IT about every joiner, mover and leaver on time.
- **System owners** approve access to their system beyond the standard profiles.
- **The IT team** creates, changes and removes access and keeps the evidence.
- **The HIPAA Security Officer** owns this policy and reviews privileged access.

## Enforcement

Managers who do not complete access reviews are reported to the Security and Privacy Committee. Granting or using access without approval can lead to disciplinary action.

## Review

The HIPAA Security Officer reviews this policy every year. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL13: PolicySource = {
  id: 'POL-13',
  title: 'Physical Security and Visitor Policy',
  category: 'People and conduct',
  ownerId: 'p004',
  approver: COMMITTEE,
  graceDays: 30,
  annual: false,
  reviewMonths: 12,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.310(a)(1)', 'Facility access controls'),
    hipaa('164.310(a)(2)(iii)', 'Access control and validation procedures'),
    hipaa('164.310(c)', 'Workstation security'),
    soc2('CC6.4', 'Restricts physical access'),
    CC53,
  ],
  audience: audience({ locations: [...CLINICS] }),
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2023-05-01',
      author: 'Jamal Whitfield',
      summary: 'First issue.',
    },
    {
      version: '1.1',
      kind: 'minor',
      publishedOn: '2024-11-04',
      author: 'Beatriz Olmedo',
      summary: 'What to do when someone follows you through a staff door.',
      back: [
        [
          '- **Tailgating.** If someone without a badge follows you through a staff door, politely ask who they are visiting and walk them to the front desk.\n',
          '',
        ],
      ],
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2026-02-02',
      author: 'Jamal Whitfield',
      summary: 'Staff doors are never propped open, at any time. Closet keys reviewed quarterly.',
      back: [
        [
          'Doors to staff-only areas must be kept closed and must never be propped open. Badge readers log every entry.',
          'Doors to staff-only areas must be kept closed during clinic hours.',
        ],
        [
          ' Only the IT team and named facilities staff hold keys, and the key list is reviewed every quarter.',
          ' Only the IT team holds keys.',
        ],
      ],
    },
  ],
  body: `## Purpose

Getting into a clinic's back office gives access to records, workstations and network equipment. This policy sets how Cedarline sites control who can go where.

## Scope

All Cedarline clinics and the Asheville head office, and everyone who works at or visits them.

## Policy statements

- **Badges.** Staff must wear their Cedarline badge where it can be seen at all times on site, and must never lend it to anyone.
- **Staff-only areas.** Doors to staff-only areas must be kept closed and must never be propped open. Badge readers log every entry.
- **Visitors.** Vendors, contractors and other visitors who are not patients must sign in at the front desk, wear a visitor badge and be escorted in staff-only areas.
- **Tailgating.** If someone without a badge follows you through a staff door, politely ask who they are visiting and walk them to the front desk.
- **Network and server closets.** Network and server closets must stay locked. Only the IT team and named facilities staff hold keys, and the key list is reviewed every quarter.
- **After hours.** The last person out sets the alarm and checks that exam rooms and back offices are locked.
- **Lost badges and keys.** Report a lost badge or key to the IT Service Desk on the same day so it can be switched off.

## Roles and responsibilities

- **Front Desk Leads** keep the visitor log and the clinic key list.
- **The IT team** manages badge access and the closet key list.
- **The HIPAA Security Officer** owns this policy and reviews badge access each quarter.

## Enforcement

Repeated breaches, such as lending a badge, can lead to disciplinary action.

## Review

The HIPAA Security Officer reviews this policy every year together with the Director of Clinic Operations. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL14: PolicySource = {
  id: 'POL-14',
  title: 'Vendor and Business Associate Policy',
  category: 'Governance',
  ownerId: 'p003',
  approver: COMMITTEE,
  graceDays: 30,
  annual: false,
  reviewMonths: 12,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.308(b)(1)', 'Business associate contracts'),
    hipaa('164.314(a)', 'Business associate contract requirements'),
    hipaa('164.502(e)', 'Disclosures to business associates (Privacy Rule)'),
    soc2('CC9.2', 'Assesses and manages vendor risk'),
    CC53,
  ],
  audience: audience({ departments: ['finance', 'it', 'leadership'] }),
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2023-07-03',
      author: 'Renée Castellanos',
      summary: 'First issue.',
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2026-04-06',
      author: 'Renée Castellanos',
      summary:
        'Security review before any contract is signed, vendor risk tiers with yearly reassessment, incidents reported within 48 hours.',
      back: [
        [
          '- **Security review before signing.** Vendors that will handle PHI or connect to Cedarline systems must complete the Cedarline security questionnaire and be reviewed by the HIPAA Security Officer before a contract is signed.\n',
          '',
        ],
        [
          '- **Risk tiers.** Vendors are tiered high, medium or low by the PHI and access they hold. High-risk vendors are reassessed every year and medium-risk vendors every two years.',
          '- **Reassessment.** Vendors are reassessed when their contract is renewed.',
        ],
        ['involving Cedarline data within 48 hours.', 'involving Cedarline data promptly.'],
      ],
    },
  ],
  body: `## Purpose

Cedarline relies on outside companies, such as Northgate Billing Services and Pinecrest Labs, to run its clinics. This policy makes sure any vendor that touches patient information or Cedarline systems is checked first and held to the same standard as Cedarline.

## Scope

Everyone who chooses, buys from or manages a vendor, and every vendor that creates, receives, keeps or sends PHI for Cedarline or has access to Cedarline systems.

## Policy statements

- **Business associate agreement first.** A signed business associate agreement must be in place before a vendor receives any PHI. No PHI may be shared on a trial, a pilot or a free account.
- **Security review before signing.** Vendors that will handle PHI or connect to Cedarline systems must complete the Cedarline security questionnaire and be reviewed by the HIPAA Security Officer before a contract is signed.
- **Risk tiers.** Vendors are tiered high, medium or low by the PHI and access they hold. High-risk vendors are reassessed every year and medium-risk vendors every two years.
- **Least access.** Vendor accounts must be named, time-limited and limited to the systems the contract needs. Remote support sessions must be started by Cedarline staff.
- **Incidents.** Contracts must require vendors to report security incidents involving Cedarline data within 48 hours.
- **Ending a contract.** When a contract ends, vendor access must be removed the same day, and the vendor must return or destroy Cedarline data and confirm it in writing.
- **The vendor register.** The Privacy and Compliance Officer keeps the vendor register with each vendor's tier, agreement dates and last review.

## Roles and responsibilities

- **Budget holders** involve the Privacy and Compliance Officer and the HIPAA Security Officer before choosing a vendor.
- **Finance** does not pay a new vendor that handles PHI until the agreement is on file.
- **The Privacy and Compliance Officer** owns this policy and the vendor register.
- **The HIPAA Security Officer** runs security reviews and manages vendor access.

## Enforcement

Contracts signed without this process can be suspended until it is complete. Staff who share PHI with a vendor that has no agreement face disciplinary action.

## Review

The Privacy and Compliance Officer reviews this policy every year. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL15: PolicySource = {
  id: 'POL-15',
  title: 'Security Awareness and Training Policy',
  category: 'People and conduct',
  ownerId: 'p004',
  approver: COMMITTEE,
  graceDays: 30,
  annual: true,
  reviewMonths: 12,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.308(a)(5)(i)', 'Security awareness and training'),
    hipaa('164.308(a)(5)(ii)(A)', 'Security reminders'),
    hipaa('164.530(b)', 'Training (Privacy Rule)'),
    CC14,
    CC22,
    soc2('CC1.5', 'Holds individuals accountable'),
  ],
  audience: EVERYONE,
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2023-01-16',
      author: 'Jamal Whitfield',
      summary: 'First issue.',
    },
    {
      version: '1.1',
      kind: 'minor',
      publishedOn: '2024-01-15',
      author: 'Owen Gallagher',
      summary: 'Security reminders at least monthly and after major threats.',
      back: [
        [
          'The IT team sends a short security reminder to all staff at least once a month and after any significant threat.',
          'The IT team sends security reminders to all staff.',
        ],
      ],
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2025-12-01',
      author: 'Jamal Whitfield',
      summary:
        'Role-based training each year for IT, billing and administrators. Monthly phishing simulations.',
      back: [
        [
          '- **Role-based training.** Staff in IT, Billing and Revenue Cycle and anyone with administrator rights must complete extra training for their role each year.\n',
          '',
        ],
        [
          'simulated phishing emails every month. Anyone who clicks gets a short refresher straight away, and a second click within twelve months is followed up by their manager.',
          'simulated phishing emails every quarter. Anyone who clicks gets a short refresher.',
        ],
      ],
    },
  ],
  body: `## Purpose

Most security incidents in healthcare start with a person being tricked or rushed. This policy makes sure everyone at Cedarline knows the risks and the rules, starting on their first day.

## Scope

All staff, contractors, students and locum clinicians with a Cedarline account.

## Policy statements

- **New starter training.** Everyone must complete HIPAA privacy and security training within 30 days of starting, and before they get access to ChartWell EHR wherever possible.
- **Annual refresher.** Everyone must complete the security and privacy refresher each year, by the anniversary of their last completion.
- **Phishing simulations.** Cedarline sends simulated phishing emails every month. Anyone who clicks gets a short refresher straight away, and a second click within twelve months is followed up by their manager.
- **Role-based training.** Staff in IT, Billing and Revenue Cycle and anyone with administrator rights must complete extra training for their role each year.
- **Security reminders.** The IT team sends a short security reminder to all staff at least once a month and after any significant threat.
- **Policy attestation.** Signing the policies in this register is part of training: it confirms you have read the rules that apply to you.
- **Records.** Training completion and policy signatures are kept for six years as HIPAA documentation.

## Roles and responsibilities

- **Everyone** completes their training on time.
- **Managers** make time for training and follow up with anyone overdue.
- **HR** includes training in onboarding and tracks completion.
- **The HIPAA Security Officer** owns this policy, the training content and the phishing simulation programme.

## Enforcement

Overdue training is escalated to the person's manager after seven days. ChartWell EHR access can be suspended for anyone more than 30 days overdue.

## Review

The HIPAA Security Officer reviews this policy and the training content every year. Changes are approved by the Security and Privacy Committee.
`,
};
