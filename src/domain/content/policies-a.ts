import { audience, EVERYONE } from '../audience';
import { CC14, CC15, CC22, CC53, COMMITTEE, hipaa, soc2, type PolicySource } from './source';

const ENFORCEMENT_GENERAL =
  'Breaking this policy can lead to disciplinary action up to and including dismissal, under the Cedarline sanctions procedure, and to removal of system access. Contractors can lose their engagement. Breaches that involve patient information are also assessed under the HIPAA breach notification rules.';

export const POL01: PolicySource = {
  id: 'POL-01',
  title: 'Information Security Policy',
  category: 'Governance',
  ownerId: 'p004',
  approver: COMMITTEE,
  graceDays: 30,
  annual: true,
  reviewMonths: 12,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.308(a)(1)(i)', 'Security management process'),
    hipaa('164.308(a)(2)', 'Assigned security responsibility'),
    hipaa('164.308(a)(1)(ii)(C)', 'Sanction policy'),
    hipaa('164.316(a)', 'Policies and procedures'),
    hipaa('164.316(b)(2)(iii)', 'Documentation: updates'),
    CC22,
    CC53,
    CC15,
  ],
  audience: EVERYONE,
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2023-01-16',
      author: 'Jamal Whitfield',
      summary: 'First issue of the parent security policy.',
    },
    {
      version: '1.1',
      kind: 'minor',
      publishedOn: '2024-02-05',
      author: 'Jamal Whitfield',
      summary: 'Names the members of the Security and Privacy Committee.',
      back: [
        [
          ' (the CEO, COO, Chief Medical Officer, Privacy and Compliance Officer and Security Officer)',
          '',
        ],
      ],
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2025-01-13',
      author: 'Jamal Whitfield',
      summary: 'Policies must now be signed within 30 days, not 60. Adds the written exception process.',
      back: [
        ['more than 60,000 patients', 'more than 55,000 patients'],
        ['within 30 days of starting', 'within 60 days of starting'],
        [
          '- **Exceptions.** Any exception to a security policy must be requested in writing, risk assessed, approved by the policy owner and time limited.\n',
          '',
        ],
      ],
    },
    {
      version: '2.1',
      kind: 'editorial',
      publishedOn: '2026-01-12',
      author: 'Jamal Whitfield',
      summary: 'Grammar fix in clause 3.1.',
      back: [['Cedarline maintains a security programme', 'Cedarline maintain a security programme']],
    },
  ],
  body: `## Purpose

Cedarline Health holds the health records of more than 60,000 patients. This policy sets out how we protect the confidentiality, integrity and availability of that information and of the systems that hold it, and who is responsible for doing so. It is the parent of every other security policy in this register.

## Scope

All Cedarline staff, contractors, students, volunteers and locum clinicians; every clinic, the Asheville head office and remote workers; and every system, device and service used for Cedarline work, whether Cedarline owns it or not.

## Policy statements

- **Risk-based security.** Cedarline maintains a security programme based on a documented risk analysis, updated at least once a year and whenever a major system changes.
- **Policies are binding.** Every member of staff must read and sign the policies assigned to them within 30 days of starting and whenever a major version is published.
- **Least privilege.** Access to patient information is given only to the people who need it for their role, and only to the extent they need it.
- **Approved systems only.** Patient information must only be stored and processed in systems approved by the IT team and covered by a business associate agreement where one is needed.
- **Report, don't hide.** Anyone who suspects a security incident must report it at once under the Security Incident Reporting Policy. Nobody is punished for reporting in good faith.
- **Exceptions.** Any exception to a security policy must be requested in writing, risk assessed, approved by the policy owner and time limited.

## Roles and responsibilities

- **The HIPAA Security Officer** (the IT Manager) leads the security programme and owns this policy.
- **The Privacy and Compliance Officer** leads privacy, breach assessment and patient rights.
- **The Security and Privacy Committee** (the CEO, COO, Chief Medical Officer, Privacy and Compliance Officer and Security Officer) approves policies and accepts risks on behalf of Cedarline.
- **Managers** make sure their teams have read their policies and know how to report problems.
- **Everyone** protects the information they handle and follows these policies.

## Enforcement

${ENFORCEMENT_GENERAL}

## Review

The HIPAA Security Officer reviews this policy at least once a year and after any significant incident. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL02: PolicySource = {
  id: 'POL-02',
  title: 'Acceptable Use Policy',
  category: 'People and conduct',
  ownerId: 'p004',
  approver: COMMITTEE,
  graceDays: 30,
  annual: true,
  reviewMonths: 12,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.310(b)', 'Workstation use'),
    hipaa('164.308(a)(5)(ii)(B)', 'Protection from malicious software'),
    hipaa('164.308(a)(4)(i)', 'Information access management'),
    soc2('CC1.1', 'Commitment to integrity and ethical values'),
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
      version: '2.0',
      kind: 'major',
      publishedOn: '2025-03-03',
      author: 'Jamal Whitfield',
      summary: 'Bans patient information in public AI tools and brings AI tools under software approval.',
      back: [
        ['software, browser extensions or AI tools on', 'software or browser extensions on'],
        [
          '- **No patient information in public AI tools.** Pasting patient information into a public chatbot, translation site or file converter is prohibited.\n',
          '',
        ],
      ],
    },
    {
      version: '2.1',
      kind: 'minor',
      publishedOn: '2026-06-08',
      author: 'Jamal Whitfield',
      summary: 'Adds examples of reasonable personal use and points people to the Service Desk.',
      back: [
        [' (checking the news at lunch, a quick personal email)', ''],
        [' and ask the IT Service Desk when they are unsure', ''],
      ],
    },
  ],
  body: `## Purpose

Cedarline gives staff computers, accounts, phones and internet access so they can care for patients and run the clinics. This policy says what acceptable use of those resources looks like, so patient information stays safe and nobody is caught out by a rule they did not know.

## Scope

All Cedarline staff, contractors, students and locum clinicians, and every Cedarline device, account, network and service, including personal devices when they are used for Cedarline work.

## Policy statements

- **Work first.** Cedarline systems are for Cedarline work. Light personal use (checking the news at lunch, a quick personal email) is fine if it does not get in the way of work, break the law or put information at risk.
- **Look only when you need to.** You must only open a patient's record when you need it for your job. Looking up yourself, family, friends, colleagues or anyone in the news is prohibited, and every access to ChartWell EHR is logged and reviewed.
- **No unapproved software.** You must not install software, browser extensions or AI tools on Cedarline devices, or connect them to Cedarline accounts, unless the IT team has approved them.
- **No patient information in public AI tools.** Pasting patient information into a public chatbot, translation site or file converter is prohibited.
- **No personal cloud storage.** Cedarline files must never be stored in personal cloud storage, personal email or personal messaging apps.
- **Protect the network.** You must not try to get around security controls, share Wi-Fi passwords with visitors, or plug personal network equipment into Cedarline networks.
- **Be professional.** Offensive, harassing or illegal content must never be created, stored or sent with Cedarline systems.
- **Expect monitoring.** Cedarline monitors its systems to protect patients and staff. Within the limits of the law, there is no expectation of privacy when using them.

## Roles and responsibilities

- **All staff** use Cedarline resources as this policy describes and ask the IT Service Desk when they are unsure.
- **Managers** make sure their teams know these rules and raise concerns with HR or IT.
- **The IT team** keeps the list of approved software and monitors for misuse.
- **HR** handles breaches together with the employee's manager.

## Enforcement

Breaking this policy can lead to disciplinary action up to and including dismissal, and to removal of system access. Looking at patient records without a work reason is treated as a serious breach and is assessed under the HIPAA breach notification rules.

## Review

The HIPAA Security Officer reviews this policy every year together with HR. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL03: PolicySource = {
  id: 'POL-03',
  title: 'Password and Authentication Policy',
  category: 'Devices and access',
  ownerId: 'p004',
  approver: COMMITTEE,
  graceDays: 30,
  annual: true,
  reviewMonths: 12,
  quizRequired: true,
  quiz: [
    {
      id: 'q1',
      prompt: 'Your web browser offers to save your ChartWell EHR password. What do you do?',
      options: [
        'Save it, because the computer is assigned to me',
        'Decline, and keep the password in the Cedarline password manager',
        'Save it only on clinic computers',
      ],
      answer: 1,
      clause: '3.3',
    },
    {
      id: 'q2',
      prompt: 'Your phone shows an MFA prompt that you did not start. What do you do?',
      options: [
        'Approve it so it stops',
        'Ignore it and carry on',
        'Deny it and report it to the IT Service Desk',
      ],
      answer: 2,
      clause: '3.7',
    },
    {
      id: 'q3',
      prompt: 'How long must a password you create be?',
      options: [
        'Eight characters with a symbol',
        'At least 14 characters',
        'Any length, as long as it changes every 90 days',
      ],
      answer: 1,
      clause: '3.4',
    },
  ],
  frameworks: [
    hipaa('164.308(a)(5)(ii)(D)', 'Password management'),
    hipaa('164.312(d)', 'Person or entity authentication'),
    hipaa('164.312(a)(2)(i)', 'Unique user identification'),
    soc2('CC6.1', 'Logical access security'),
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
      version: '2.0',
      kind: 'major',
      publishedOn: '2025-02-03',
      author: 'Jamal Whitfield',
      summary:
        'Moves to the password manager and 12-character passphrases, drops 90-day rotation and extends MFA to the VPN and remote EHR use.',
      back: [
        [
          'so that a password on its own is never enough to get in.',
          'and how passwords must be chosen and protected.',
        ],
        [
          '- **Use the password manager.** Every work password must be kept in the Cedarline password manager. Passwords on sticky notes, in notebooks, in phone notes or in spreadsheets are prohibited.',
          '- **Keep passwords secret.** Passwords must not be written down or kept in plain text files.',
        ],
        [
          "- **Browsers.** We recommend turning down your browser's offer to save a work password. The password manager fills passwords in for you instead.\n",
          '',
        ],
        [
          '- **Long passphrases.** Passwords you create must be at least 12 characters. Let the password manager generate them, or use three or more unrelated words.',
          '- **Complex passwords.** Passwords must be at least 8 characters and include upper and lower case letters, a number and a symbol.',
        ],
        [
          '- **Change on suspicion, not on a schedule.** Passwords do not expire on a timer. You must change a password at once if it may have been seen, phished or exposed in a breach.',
          '- **Regular changes.** Passwords must be changed every 90 days and must not repeat any of your last 10 passwords.',
        ],
        [
          '- **MFA for email and remote access.** Multi-factor authentication is required for email, the VPN, the password manager and any use of ChartWell EHR from outside a Cedarline clinic.',
          '- **MFA for remote email.** Multi-factor authentication is required when you read Cedarline email away from a clinic.',
        ],
      ],
    },
    {
      version: '2.1',
      kind: 'minor',
      publishedOn: '2025-08-11',
      author: 'Priya Raman',
      summary: 'Describes tap-badge sign-in on shared clinical workstations and the daily sign-in alert review.',
      back: [
        [
          '- **Shared clinical workstations.** Tap-badge sign-in is used on shared workstations where it is installed. Your badge PIN is personal, like a password.\n',
          '',
        ],
        ['reviews risky sign-in alerts every working day', 'reviews risky sign-in alerts'],
      ],
    },
    {
      version: '3.0',
      kind: 'major',
      publishedOn: '2026-12-01',
      author: 'Jamal Whitfield',
      summary:
        'MFA on every system, on site too. Never save passwords in the browser (was a recommendation). 14-character minimum. Deny and report unexpected MFA prompts. Security keys for admins.',
      back: [
        [
          '- **Never save passwords in the browser.** You must decline every offer from a web browser to save or remember a work password. Browser-saved passwords can be stolen by malware and used by anyone at your unlocked computer.',
          "- **Browsers.** We recommend turning down your browser's offer to save a work password. The password manager fills passwords in for you instead.",
        ],
        [
          'at least 14 characters. Let the password manager generate them, or use four',
          'at least 12 characters. Let the password manager generate them, or use three',
        ],
        [
          '- **MFA everywhere.** Multi-factor authentication is required on every system that supports it, on site and remote, including ChartWell EHR, email, the VPN and the password manager.',
          '- **MFA for email and remote access.** Multi-factor authentication is required for email, the VPN, the password manager and any use of ChartWell EHR from outside a Cedarline clinic.',
        ],
        [
          '- **Approve only what you started.** You must deny any MFA prompt you did not start and report it to the IT Service Desk as a security incident. Number matching is switched on to make this easy.\n',
          '',
        ],
        [
          'must use a separate admin account, signed in with a hardware security key, and must never',
          'must use a separate admin account and must never',
        ],
      ],
    },
  ],
  body: `## Purpose

Most break-ins at healthcare organisations start with a stolen or guessed password. This policy sets how everyone at Cedarline signs in to the systems that hold or protect patient information, so that a password on its own is never enough to get in.

## Scope

Everyone with a Cedarline account (staff, contractors, students and locum clinicians) and every system they sign in to, including ChartWell EHR, email and files, the VPN, the phone system, payroll and any cloud service used for work.

## Policy statements

- **One person, one account.** You must never share your account, password or MFA device, and you must never sign in as someone else, even to help a busy colleague.
- **Use the password manager.** Every work password must be kept in the Cedarline password manager. Passwords on sticky notes, in notebooks, in phone notes or in spreadsheets are prohibited.
- **Never save passwords in the browser.** You must decline every offer from a web browser to save or remember a work password. Browser-saved passwords can be stolen by malware and used by anyone at your unlocked computer.
- **Long passphrases.** Passwords you create must be at least 14 characters. Let the password manager generate them, or use four or more unrelated words.
- **Change on suspicion, not on a schedule.** Passwords do not expire on a timer. You must change a password at once if it may have been seen, phished or exposed in a breach.
- **MFA everywhere.** Multi-factor authentication is required on every system that supports it, on site and remote, including ChartWell EHR, email, the VPN and the password manager.
- **Approve only what you started.** You must deny any MFA prompt you did not start and report it to the IT Service Desk as a security incident. Number matching is switched on to make this easy.
- **Separate admin accounts.** Anyone with administrator rights must use a separate admin account, signed in with a hardware security key, and must never use it for email or browsing.
- **Shared clinical workstations.** Tap-badge sign-in is used on shared workstations where it is installed. Your badge PIN is personal, like a password.

## Roles and responsibilities

- **All staff** follow these rules and report any sign-in prompt or password reset they did not expect.
- **The IT team** configures MFA, the password manager and sign-in rules, and reviews risky sign-in alerts every working day.
- **The HIPAA Security Officer** owns this policy, decides exceptions and reports sign-in risks to the Security and Privacy Committee.

## Enforcement

Breaking this policy can lead to disciplinary action up to and including dismissal and to suspension of the account involved. Shared or exposed credentials are reset at once, whatever the reason.

## Review

The HIPAA Security Officer reviews this policy at least once a year and after any incident involving a stolen or guessed password. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL04: PolicySource = {
  id: 'POL-04',
  title: 'Device and Endpoint Security Policy',
  category: 'Devices and access',
  ownerId: 'p004',
  approver: COMMITTEE,
  graceDays: 30,
  annual: false,
  reviewMonths: 12,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.310(b)', 'Workstation use'),
    hipaa('164.310(c)', 'Workstation security'),
    hipaa('164.312(a)(2)(iii)', 'Automatic logoff'),
    hipaa('164.312(a)(2)(iv)', 'Encryption and decryption'),
    hipaa('164.308(a)(5)(ii)(B)', 'Protection from malicious software'),
    hipaa('164.310(d)(2)(ii)', 'Media re-use'),
    soc2('CC6.8', 'Prevents or detects unauthorized or malicious software'),
    CC53,
  ],
  audience: EVERYONE,
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2023-04-03',
      author: 'Jamal Whitfield',
      summary: 'First issue.',
    },
    {
      version: '1.1',
      kind: 'minor',
      publishedOn: '2024-05-06',
      author: 'Priya Raman',
      summary: 'Explains why devices matter and that encryption is now checked daily.',
      back: [
        [
          'Laptops, desktops and phones are where patient information is most often lost or exposed. ',
          '',
        ],
        [
          'The IT team checks this every day and blocks devices that fail.',
          'The IT team checks this regularly.',
        ],
        ['and checks compliance every day', 'and reports on compliance'],
      ],
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2026-03-02',
      author: 'Jamal Whitfield',
      summary:
        'Shorter automatic lock (5 minutes on shared clinical workstations, 10 elsewhere). Restart within 3 days of an update prompt.',
      back: [
        [
          'Shared clinical workstations must lock after 5 minutes without use, and all other computers after 10 minutes.',
          'All computers must lock after 15 minutes without use.',
        ],
        [
          'You must restart when prompted within 3 days, and devices more than 14 days behind',
          'You must restart when prompted within 7 days, and devices more than 30 days behind',
        ],
      ],
    },
  ],
  body: `## Purpose

Laptops, desktops and phones are where patient information is most often lost or exposed. This policy sets the minimum protection for every device used for Cedarline work.

## Scope

Every Cedarline-owned computer, laptop, tablet and phone, shared clinical workstations, and any personal device enrolled under the Bring Your Own Device Policy.

## Policy statements

- **Lock it when you leave it.** You must lock your screen (Windows key and L, or Control, Command and Q on a Mac) every time you step away, even for a moment.
- **Automatic lock.** Shared clinical workstations must lock after 5 minutes without use, and all other computers after 10 minutes. These settings are enforced by device management and must not be changed.
- **Managed devices only.** Only devices enrolled in Cedarline device management may connect to ChartWell EHR, email or file storage.
- **Encryption.** Every laptop, desktop, tablet and phone must have full-disk encryption switched on. The IT team checks this every day and blocks devices that fail.
- **Updates.** Security updates install automatically. You must restart when prompted within 3 days, and devices more than 14 days behind are blocked from Cedarline systems until they are updated.
- **Malware protection.** The endpoint protection agent must stay installed and running. Never switch it off, even to install something.
- **Lost or stolen devices.** You must report a lost or stolen device to the IT Service Desk within one hour so it can be locked and wiped.
- **Leaving Cedarline.** Devices must be returned on or before your last day. The IT team wipes them to the NIST SP 800-88 standard before reuse.

## Roles and responsibilities

- **All staff** look after their devices as this policy describes.
- **The IT team** enrols devices, enforces these settings through device management, and checks compliance every day.
- **Managers** make sure devices come back when someone leaves.
- **The HIPAA Security Officer** owns this policy and decides exceptions, for example for medical equipment that cannot lock automatically.

## Enforcement

Devices that do not meet this policy are blocked automatically until they are fixed. Deliberately switching off a control can lead to disciplinary action up to and including dismissal.

## Review

The HIPAA Security Officer reviews this policy every year. Changes are approved by the Security and Privacy Committee.
`,
};

export const POL05: PolicySource = {
  id: 'POL-05',
  title: 'Remote Work Policy',
  category: 'People and conduct',
  ownerId: 'p007',
  approver: COMMITTEE,
  graceDays: 30,
  annual: false,
  reviewMonths: 12,
  quizRequired: false,
  quiz: [],
  frameworks: [
    hipaa('164.310(b)', 'Workstation use'),
    hipaa('164.312(e)(1)', 'Transmission security'),
    hipaa('164.310(c)', 'Workstation security'),
    soc2('CC6.6', 'Protects against threats from outside system boundaries'),
    CC53,
    CC14,
  ],
  audience: audience({ departments: ['billing', 'care', 'hr', 'finance', 'it', 'leadership'] }),
  versions: [
    {
      version: '1.0',
      kind: 'major',
      publishedOn: '2023-06-05',
      author: 'Theo Marchetti',
      summary: 'First issue.',
    },
    {
      version: '2.0',
      kind: 'major',
      publishedOn: '2026-09-14',
      author: 'Theo Marchetti',
      summary:
        'Cedarline laptops only, always-on VPN, no printing patient information at home, and approval for working abroad.',
      back: [
        [
          '- **Cedarline devices only.** Remote work must be done on a Cedarline-managed laptop. Personal computers must never be used to reach ChartWell EHR, email or Cedarline files.',
          '- **Approved devices.** Remote work should be done on a Cedarline laptop where one has been issued.',
        ],
        [
          '- **Always on the VPN.** The VPN connects automatically and must stay on whenever you work. Public Wi-Fi is only allowed with the VPN connected.',
          '- **Use the VPN.** Connect to the VPN when you open ChartWell EHR or Cedarline files from home.',
        ],
        [
          '- **No printing at home.** Printing patient information at home is prohibited. If you need a paper copy, ask your manager to arrange it at a clinic.\n',
          '',
        ],
        [
          '- **Travel abroad.** Working from outside the United States requires written approval from the HIPAA Security Officer in advance.\n',
          '',
        ],
      ],
    },
    {
      version: '2.1',
      kind: 'editorial',
      publishedOn: '2026-11-09',
      author: 'Theo Marchetti',
      summary: 'Typo fix in clause 3.6.',
      back: [['keep its software up to date', "keep it's software up to date"]],
    },
  ],
  body: `## Purpose

Part of Cedarline works from home, including most of the revenue-cycle team. This policy makes sure patient information is as safe at a kitchen table as it is in a clinic.

## Scope

Staff approved by their manager to work remotely all or part of the time, and anyone who works away from a Cedarline site, including clinicians on call.

## Policy statements

- **Cedarline devices only.** Remote work must be done on a Cedarline-managed laptop. Personal computers must never be used to reach ChartWell EHR, email or Cedarline files.
- **Always on the VPN.** The VPN connects automatically and must stay on whenever you work. Public Wi-Fi is only allowed with the VPN connected.
- **A private workspace.** You must work where others in your home cannot see your screen or overhear patient calls. Use a headset for calls that involve patients.
- **No printing at home.** Printing patient information at home is prohibited. If you need a paper copy, ask your manager to arrange it at a clinic.
- **Lock up.** Lock your laptop when you step away, and keep it out of sight in the car or at home when it is not in use.
- **Your home network.** Change the default password on your home router and keep its software up to date. The IT Service Desk can talk you through it.
- **Travel abroad.** Working from outside the United States requires written approval from the HIPAA Security Officer in advance.

## Roles and responsibilities

- **Remote workers** follow this policy and report problems with their equipment or connection to the IT Service Desk.
- **Managers** approve remote work, confirm each remote worker has a suitable workspace, and review the arrangement every year.
- **HR** keeps the record of remote work agreements.
- **The IT team** supplies and manages the equipment and the VPN.

## Enforcement

Breaking this policy can end a remote work arrangement and can lead to disciplinary action. Patient information exposed at home is handled as a security incident.

## Review

The HR Director and the HIPAA Security Officer review this policy every year. Changes are approved by the Security and Privacy Committee.
`,
};
