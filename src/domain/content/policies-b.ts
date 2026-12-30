import { audience, EVERYONE } from '../audience';
import { CLINICS } from '../org';
import { CC14, CC22, CC53, COMMITTEE, hipaa, soc2, type PolicySource } from './source';

export const POL06: PolicySource = {
  id: 'POL-06',
  title: 'Bring Your Own Device Policy',
  category: 'Devices and access',
  ownerId: 'p004',
  approver: COMMITTEE,
  graceDays: 30,
  annual: false,
  reviewMonths: 12,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.310(d)(1)', 'Device and media controls'),
    hipaa('164.312(a)(2)(iv)', 'Encryption and decryption'),
    hipaa('164.312(e)(1)', 'Transmission security'),
    soc2('CC6.7', 'Restricts the transmission and movement of information'),
    soc2('CC6.8', 'Prevents or detects unauthorized or malicious software'),
    CC53,
  ],
  audience: EVERYONE,
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2024-01-08',
      author: 'Jamal Whitfield',
      summary: 'First issue: personal phones and tablets allowed once enrolled.',
    },
    {
      version: '1.1',
      kind: 'minor',
      publishedOn: '2025-04-07',
      author: 'Priya Raman',
      summary: 'Explains what Cedarline can and cannot see on an enrolled personal device.',
      back: [
        [
          '- **What IT can see.** Cedarline can see the device model, the operating system version and the work apps. It cannot see your personal email, photos, messages, browsing or location.\n',
          '',
        ],
      ],
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2026-06-01',
      author: 'Jamal Whitfield',
      summary:
        'Clinical photos only through the ChartWell mobile app. Copying work data to personal apps is now prohibited. Six-digit screen lock.',
      back: [
        [
          'Copying it into personal apps, personal notes or personal cloud storage is blocked and prohibited.',
          'Copying it into personal apps is blocked where possible.',
        ],
        [
          '- **No patient photos on personal camera rolls.** Clinical photos must be taken in the ChartWell mobile app, which saves them to the patient record and not to the phone. Taking patient photos with the personal camera app is prohibited.\n',
          '',
        ],
        ['a screen lock of at least six digits', 'a screen lock of at least four digits'],
      ],
    },
  ],
  body: `## Purpose

Many staff prefer to read work email or answer on-call messages on their own phone. This policy allows that safely: Cedarline data stays inside a managed work container that IT can wipe without touching personal photos or apps.

## Scope

Any personal phone or tablet used for Cedarline email, chat, the on-call app or any other Cedarline service. Personal laptops and desktops are not used for Cedarline work (see the Remote Work Policy).

## Policy statements

- **Enrol first.** A personal device must be enrolled in Cedarline device management before it is used for any Cedarline service.
- **Work apps only.** Cedarline data must only be opened in the managed work apps. Copying it into personal apps, personal notes or personal cloud storage is blocked and prohibited.
- **No patient photos on personal camera rolls.** Clinical photos must be taken in the ChartWell mobile app, which saves them to the patient record and not to the phone. Taking patient photos with the personal camera app is prohibited.
- **No patient information in personal texts.** Patient information must never be sent by personal SMS or consumer messaging apps. Use Cedarline secure chat instead.
- **Basic protection.** Your device must have a screen lock of at least six digits or biometrics and a supported operating system version, and must not be jailbroken or rooted.
- **Lost devices.** You must report a lost or stolen enrolled device to the IT Service Desk within one hour. The IT team wipes the work container; your personal data is not touched.
- **What IT can see.** Cedarline can see the device model, the operating system version and the work apps. It cannot see your personal email, photos, messages, browsing or location.
- **Leaving Cedarline.** The work container is removed on your last day.

## Roles and responsibilities

- **Device owners** keep their device updated and protected and follow this policy.
- **The IT team** manages enrolment, the work container and the remote wipe of work data.
- **The HIPAA Security Officer** owns this policy and decides exceptions.

## Enforcement

Devices that fall out of compliance lose access to Cedarline services until they are fixed. Moving patient information into personal apps can lead to disciplinary action and is handled as a security incident.

## Review

The HIPAA Security Officer reviews this policy every year and whenever the device management platform changes. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL07: PolicySource = {
  id: 'POL-07',
  title: 'Email and Phishing Policy',
  category: 'People and conduct',
  ownerId: 'p004',
  approver: COMMITTEE,
  graceDays: 30,
  annual: true,
  reviewMonths: 12,
  quizRequired: true,
  quiz: [
    {
      id: 'q1',
      prompt: 'An email asks you to update a supplier’s bank details before Friday. What do you do?',
      options: [
        'Update them, because the sender’s address looks right',
        'Call the supplier on a number from Cedarline records to confirm',
        'Reply to the email and ask whether it is genuine',
      ],
      answer: 1,
      clause: '3.3',
    },
    {
      id: 'q2',
      prompt: 'You think an email is a phishing attempt. What is the right way to report it?',
      options: ['Forward it to the IT Service Desk', 'Delete it', 'Use the Report button'],
      answer: 2,
      clause: '3.1',
    },
    {
      id: 'q3',
      prompt: 'You need to email lab results to a specialist outside Cedarline. How?',
      options: [
        'Add [secure] to the subject line and send only what is needed',
        'Send it from your personal email so it is not blocked',
        'Attach it as a zip file',
      ],
      answer: 0,
      clause: '3.5',
    },
  ],
  frameworks: [
    hipaa('164.308(a)(5)(ii)(B)', 'Protection from malicious software'),
    hipaa('164.308(a)(5)(ii)(A)', 'Security reminders'),
    hipaa('164.312(e)(1)', 'Transmission security'),
    hipaa('164.312(e)(2)(ii)', 'Encryption (transmission)'),
    CC14,
    CC22,
    CC53,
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
      publishedOn: '2024-09-09',
      author: 'Owen Gallagher',
      summary: 'Explains the EXTERNAL banner and that reporters hear back.',
      back: [
        [
          '- **Look at the sender.** Messages from outside Cedarline carry an EXTERNAL banner. Treat any message that claims to come from a colleague but shows the banner with suspicion.\n',
          '',
        ],
        [' and tells the reporter the outcome', ''],
      ],
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2026-11-02',
      author: 'Jamal Whitfield',
      summary:
        'Report suspicious email with the Report button instead of forwarding it. Monthly phishing simulations.',
      back: [
        [
          '- **Report with the button.** If an email looks suspicious, you must report it with the Report button in your email toolbar (or the Report option in the mobile app). This removes it from every inbox at once and alerts the IT team. Do not forward it, reply to it or delete it first.',
          '- **Report suspicious email.** If an email looks suspicious, you must forward it as an attachment to phishing@cedarlinehealth.example and then delete it.',
        ],
        [
          'Reporting them with the Report button is the right response',
          'Forwarding them to the phishing address is the right response',
        ],
        ['simulated phishing emails every month', 'simulated phishing emails every quarter'],
      ],
    },
  ],
  body: `## Purpose

Email is the most common way attackers reach healthcare staff. This policy sets how to spot and report suspicious messages and how to send patient information by email safely.

## Scope

Everyone with a Cedarline email account, on any device.

## Policy statements

- **Report with the button.** If an email looks suspicious, you must report it with the Report button in your email toolbar (or the Report option in the mobile app). This removes it from every inbox at once and alerts the IT team. Do not forward it, reply to it or delete it first.
- **Clicked or replied? Say so.** If you clicked a link, opened an attachment or entered your password after a suspicious email, you must tell the IT Service Desk at once. Quick reports limit the damage, and nobody is disciplined for an honest mistake.
- **Check before you pay.** Requests to change bank details, pay an invoice urgently or buy gift cards must be confirmed by phone, using a number from Cedarline records and never one from the email.
- **Look at the sender.** Messages from outside Cedarline carry an EXTERNAL banner. Treat any message that claims to come from a colleague but shows the banner with suspicion.
- **Sending patient information outside Cedarline.** Email with patient information to anyone outside cedarlinehealth.example must be encrypted by adding [secure] to the subject line. Send only the minimum needed.
- **No automatic forwarding.** Rules that forward Cedarline email to outside addresses are prohibited, and the mail system blocks them.
- **No personal email for work.** Cedarline business, and patient information above all, must never be sent from or to a personal email account.
- **Phishing tests.** Cedarline sends simulated phishing emails every month. Reporting them with the Report button is the right response; clicking one leads to a short refresher, not a penalty.

## Roles and responsibilities

- **All staff** report suspicious messages and protect the information they send.
- **The IT team** runs the mail filters, looks at every report within one working day and tells the reporter the outcome.
- **The HIPAA Security Officer** owns this policy and runs the phishing simulation programme.

## Enforcement

Sending patient information insecurely or to the wrong person is handled as a security incident and can require breach notification. Repeated careless handling can lead to disciplinary action. Reporting a real or suspected phish is never punished.

## Review

The HIPAA Security Officer reviews this policy every year. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL08: PolicySource = {
  id: 'POL-08',
  title: 'Security Incident Reporting Policy',
  category: 'Governance',
  ownerId: 'p004',
  approver: COMMITTEE,
  graceDays: 30,
  annual: true,
  reviewMonths: 12,
  quizRequired: true,
  quiz: [
    {
      id: 'q1',
      prompt: 'You leave a Cedarline laptop on a train at 6 pm. When must you report it?',
      options: ['Within one hour, by phone', 'The next working day', 'Within 24 hours'],
      answer: 0,
      clause: '3.1',
    },
    {
      id: 'q2',
      prompt: 'You emailed a referral letter to the wrong address. Is that a security incident?',
      options: ['No, it was an accident', 'Yes, report it', 'Only if the patient complains'],
      answer: 1,
      clause: '3.2',
    },
    {
      id: 'q3',
      prompt: 'You think your computer has ransomware. What do you do?',
      options: [
        'Try to restore the files from a backup yourself',
        'Report it at once and leave the device on until IT tells you what to do',
        'Switch it off and take it home',
      ],
      answer: 1,
      clause: '3.4',
    },
  ],
  frameworks: [
    hipaa('164.308(a)(6)(i)', 'Security incident procedures'),
    hipaa('164.308(a)(6)(ii)', 'Response and reporting'),
    hipaa('164.404', 'Breach notification to individuals'),
    CC22,
    soc2('CC7.3', 'Evaluates security events'),
    soc2('CC7.4', 'Responds to security incidents'),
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
      version: '2.0',
      kind: 'major',
      publishedOn: '2024-10-07',
      author: 'Jamal Whitfield',
      summary: 'Report within one hour, not 24. Do not investigate incidents yourself.',
      back: [
        [
          'within one hour of noticing it, by phone outside working hours.',
          'within 24 hours of noticing it.',
        ],
        ['an MFA prompt you did not start; ', ''],
        [
          '- **Do not investigate yourself.** You must not try to investigate, delete evidence or contact a suspected attacker. Leave the device on, and disconnect it from the network only if the IT team asks you to.\n',
          '',
        ],
      ],
    },
    {
      version: '2.1',
      kind: 'minor',
      publishedOn: '2025-10-06',
      author: 'Owen Gallagher',
      summary: 'New out-of-hours number and the intranet report form. IT triage target added.',
      back: [
        [
          'Call the IT Service Desk on extension 4357 (HELP), or 828-555-0143 from outside a clinic, or use the Report an incident form on the intranet.',
          'Call the IT Service Desk on extension 4357, or 828-555-0118 from outside a clinic.',
        ],
        ['triages every report within one working hour,', 'triages every report,'],
      ],
    },
  ],
  body: `## Purpose

The sooner a problem is reported, the less harm it does. This policy says what to report, how fast and to whom, so Cedarline can contain incidents and meet its HIPAA breach notification duties.

## Scope

All staff, contractors, students, volunteers and locum clinicians, at work or away from it.

## Policy statements

- **Report within one hour.** You must report any actual or suspected security incident to the IT Service Desk within one hour of noticing it, by phone outside working hours.
- **What counts.** Lost or stolen devices or paper records; patient information sent to the wrong person; a phishing email you clicked or replied to; an MFA prompt you did not start; someone using another person's account; a stranger in a staff-only area; ransom notes or files that suddenly will not open.
- **How to report.** Call the IT Service Desk on extension 4357 (HELP), or 828-555-0143 from outside a clinic, or use the Report an incident form on the intranet. For privacy concerns that are not technical, contact the Privacy and Compliance Officer.
- **Do not investigate yourself.** You must not try to investigate, delete evidence or contact a suspected attacker. Leave the device on, and disconnect it from the network only if the IT team asks you to.
- **Keep it confidential.** Do not discuss an incident outside the people handling it. Only the Privacy and Compliance Officer decides whether patients, regulators or the media are told.
- **No blame for reporting.** Nobody is disciplined for reporting an incident in good faith, including their own mistake. Failing to report a known incident is itself a breach of this policy.

## Roles and responsibilities

- **Everyone** reports incidents quickly and helps the investigation.
- **The IT team** triages every report within one working hour, contains the incident and keeps the incident log.
- **The HIPAA Security Officer** leads the response and the post-incident review.
- **The Privacy and Compliance Officer** carries out the breach risk assessment and makes any notifications within the 60-day HIPAA limit.

## Enforcement

Failing to report a known incident, or hiding one, can lead to disciplinary action up to and including dismissal.

## Review

The HIPAA Security Officer and the Privacy and Compliance Officer review this policy every year and after every significant incident. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL09: PolicySource = {
  id: 'POL-09',
  title: 'PHI Handling and Minimum Necessary Policy',
  category: 'Information',
  ownerId: 'p003',
  approver: COMMITTEE,
  graceDays: 30,
  annual: true,
  reviewMonths: 12,
  quizRequired: true,
  quiz: [
    {
      id: 'q1',
      prompt:
        'A health plan asks for a spreadsheet of every diabetic patient at your clinic. What do you need before exporting it?',
      options: [
        'Nothing, health plans may receive PHI',
        'Written approval from your manager and the Privacy and Compliance Officer',
        'A password on the spreadsheet',
      ],
      answer: 1,
      clause: '3.2',
    },
    {
      id: 'q2',
      prompt: 'Where can you keep a scanned referral letter you need to work on?',
      options: [
        'In your personal cloud storage, if it has a strong password',
        'On a USB drive you keep with you',
        'Only in ChartWell EHR or the Cedarline shared drives',
      ],
      answer: 2,
      clause: '3.4',
    },
    {
      id: 'q3',
      prompt: 'A caller says they are a patient and asks for their test results. What comes first?',
      options: [
        'Confirm their identity with two identifiers',
        'Read the results, since they know the patient’s address',
        'Ask them to email the request instead',
      ],
      answer: 0,
      clause: '3.5',
    },
  ],
  frameworks: [
    hipaa('164.502(b)', 'Minimum necessary (Privacy Rule)'),
    hipaa('164.530(c)', 'Administrative, technical and physical safeguards (Privacy Rule)'),
    hipaa('164.308(a)(4)(i)', 'Information access management'),
    hipaa('164.310(d)(1)', 'Device and media controls'),
    hipaa('164.312(c)(1)', 'Integrity'),
    soc2('CC6.7', 'Restricts the transmission and movement of information'),
    soc2('C1.1', 'Identifies and maintains confidential information'),
    CC53,
  ],
  audience: EVERYONE,
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2023-01-16',
      author: 'Renée Castellanos',
      summary: 'First issue.',
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2025-05-05',
      author: 'Renée Castellanos',
      summary:
        'Exporting or bulk printing PHI now needs written approval. USB drives and personal devices added to the storage ban.',
      back: [
        [
          '- **No exporting or printing without approval.** Exporting PHI from ChartWell EHR or any other system (reports, spreadsheets, downloads) or printing it in bulk requires written approval from your manager and the Privacy and Compliance Officer, recorded in the service desk ticket.',
          '- **Take care with exports.** Exports of PHI from ChartWell EHR and bulk printing should be kept to what the task needs.',
        ],
        [
          'PHI must never be stored in personal cloud storage, personal email, USB drives or on personal devices outside the managed work container.',
          'PHI must never be stored in personal cloud storage or personal email.',
        ],
        [
          'Managers** decide export and print requests on the basis of minimum necessary and record their decision.',
          'Managers** remind their teams of the minimum necessary rule.',
        ],
      ],
    },
    {
      version: '2.1',
      kind: 'minor',
      publishedOn: '2026-10-05',
      author: 'Renée Castellanos',
      summary:
        'Defines PHI more fully and makes clear a single printout for a patient in the room needs no approval.',
      back: [
        [
          'relates to their health, their care or payment for their care.',
          'relates to their health or care.',
        ],
        [' Printing a single document for a patient who is in front of you does not need approval.', ''],
        [
          ', approves exports, keeps the approved systems register and answers questions about PHI',
          ', approves exports and keeps the approved systems register',
        ],
      ],
    },
  ],
  body: `## Purpose

Protected health information (PHI) is any information that identifies a patient and relates to their health, their care or payment for their care. This policy sets the everyday rules for handling it, so that it is used only as needed and never leaves Cedarline's control without approval.

## Scope

All staff, contractors, students and locum clinicians, and PHI in every form: in ChartWell EHR, in email and files, on paper, in photos and in conversation.

## Policy statements

- **Minimum necessary.** You must use and share only the PHI needed for the task in front of you. Treatment between clinicians is the exception: share what the patient's care needs.
- **No exporting or printing without approval.** Exporting PHI from ChartWell EHR or any other system (reports, spreadsheets, downloads) or printing it in bulk requires written approval from your manager and the Privacy and Compliance Officer, recorded in the service desk ticket. Printing a single document for a patient who is in front of you does not need approval.
- **No personal cloud storage.** PHI must never be stored in personal cloud storage, personal email, USB drives or on personal devices outside the managed work container.
- **Approved places only.** PHI must only be stored in ChartWell EHR, the Cedarline shared drives and the other systems in the approved systems register.
- **Check who you are talking to.** Confirm a caller's identity with two identifiers (full name and date of birth) before discussing any patient information on the phone.
- **Paper.** Paper with PHI goes in the locked shred bins and must never go in ordinary recycling or be left on printers, desks or in cars.
- **Conversations.** Discuss patients where other patients and visitors cannot overhear, and never in lifts, waiting rooms or public places.
- **Report mistakes.** PHI sent, shown or given to the wrong person is a security incident and must be reported within one hour under the Security Incident Reporting Policy.

## Roles and responsibilities

- **All staff** follow these rules every day.
- **Managers** decide export and print requests on the basis of minimum necessary and record their decision.
- **The Privacy and Compliance Officer** owns this policy, approves exports, keeps the approved systems register and answers questions about PHI.

## Enforcement

Breaking this policy can lead to disciplinary action up to and including dismissal, and may have to be reported to the patient and to the Department of Health and Human Services. Deliberate misuse of PHI can also be a federal crime.

## Review

The Privacy and Compliance Officer reviews this policy every year. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL10: PolicySource = {
  id: 'POL-10',
  title: 'Clean Desk and Clear Screen Policy',
  category: 'People and conduct',
  ownerId: 'p003',
  approver: COMMITTEE,
  graceDays: 30,
  annual: false,
  reviewMonths: 24,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.310(b)', 'Workstation use'),
    hipaa('164.310(c)', 'Workstation security'),
    hipaa('164.530(c)', 'Safeguards (Privacy Rule)'),
    soc2('CC6.4', 'Restricts physical access'),
    CC53,
  ],
  audience: audience({ locations: [...CLINICS] }),
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2023-09-04',
      author: 'Renée Castellanos',
      summary: 'First issue.',
    },
    {
      version: '1.1',
      kind: 'minor',
      publishedOn: '2025-07-07',
      author: 'Renée Castellanos',
      summary: 'Closing-time walk-round by clinic leads; spot checks now quarterly with results shared.',
      back: [
        ['- **Front Desk Leads and Clinical Leads** do a short walk-round at closing time.\n', ''],
        [
          'runs quarterly clean desk spot checks and shares the results with each clinic',
          'runs clean desk spot checks',
        ],
      ],
    },
    {
      version: '1.2',
      kind: 'editorial',
      publishedOn: '2026-07-13',
      author: 'Renée Castellanos',
      summary: 'Apostrophe fix in the scope.',
      back: [["counters, nurses' stations, exam rooms", "counters, nurse's stations, exam rooms"]],
    },
  ],
  body: `## Purpose

Patient lists, schedules and sticky notes left in view are some of the easiest ways for PHI to be seen by the wrong person. This policy keeps desks, screens and shared spaces clear at Cedarline sites.

## Scope

Everyone who works at a Cedarline clinic or the Asheville head office, including front desk counters, nurses' stations, exam rooms, back offices and shared printers.

## Policy statements

- **Clear at the end of the day.** Paper with patient information must be locked away or shredded at the end of every shift.
- **Screens face away from the public.** Monitors at front desks and nurses' stations must be placed or fitted with privacy filters so that patients and visitors cannot read them.
- **Lock before you turn away.** Screens must be locked whenever you leave them, even inside the clinic.
- **Collect printing at once.** Use secure print release where it is installed and collect printouts straight away. Uncollected printouts are shredded at the end of the day.
- **Whiteboards.** Patient whiteboards show only the minimum: first name and last initial, and never a diagnosis.
- **No passwords on display.** Passwords must never be written on sticky notes, keyboards, monitors or under desk mats.
- **Keys and badges.** Keys, badges and fobs must never be left unattended on a desk.

## Roles and responsibilities

- **All staff** keep their own space clear.
- **Front Desk Leads and Clinical Leads** do a short walk-round at closing time.
- **The Privacy and Compliance Officer** owns this policy and runs quarterly clean desk spot checks and shares the results with each clinic.

## Enforcement

Spot check findings are discussed with the person and their manager. Repeated findings can lead to disciplinary action.

## Review

The Privacy and Compliance Officer reviews this policy every two years. Changes are approved by the Security and Privacy Committee.
`,
};
