# Policy + Attestation Hub

A policy register for a 160-person clinic group: fifteen versioned security policies with word-level redlines, staff attestation tied to the exact text signed, reminders, exceptions and an evidence package an auditor can check for themselves.

**Live demo:** https://afthab-policy-hub.vercel.app

Cedarline Health is a fictional outpatient group with 9 clinics and 162 staff. Every person, policy and record in the demo is made up, and the data never leaves your browser.

![Register: the headline figure, the attestation rule, and completion by department and policy](docs/screenshots/register.png)

## The problem

Every HIPAA risk assessment and SOC 2 audit asks for the same two things about policies: show that they are current and reviewed, and show that each person read the version that applies to them. In a small clinic group that usually means a shared folder of Word documents and a spreadsheet of who ticked a box, which falls apart as soon as someone asks:

- Which version did this nurse sign? Was it the one before or after we made MFA mandatory on site?
- We fixed a typo last week. Does everyone have to sign again?
- The new hires at the Boone clinic started in December. Have they signed, and when are they due?
- Which departments are behind, and who has already been chased?
- Who approved the lab analyser exception, and has it expired?
- Can you send me every signature for the last year, with proof that the text was not changed afterwards?

## What it does

- **Fifteen real policies** written in plain English for a clinic group: information security, acceptable use, password and authentication, device and endpoint, remote work, BYOD, email and phishing, incident reporting, PHI handling and minimum necessary, clean desk, data retention, access control, physical security, vendors and business associates, and security awareness. Each has a purpose, scope, numbered policy statements, roles, enforcement and review cadence, an owner and an approver, and two to four versions. They carry the rules staff are actually asked about: never let the browser save a work password, use the password manager, MFA everywhere, deny MFA prompts you did not start, report suspicious email with the Report button, lock your screen, no exporting or printing patient data without approval, and no personal cloud storage for PHI.
- **A reader with margin notes.** Each clause is numbered (3.4, 3.7) and the margin says which version added or amended it, with a change bar beside it, and shows clauses removed in the latest version struck through. The metadata shows owner, approver, audience, signing rules, next review date and the SHA-256 hash of the text.
- **History and redline.** A version ledger with kind, date, author, summary and hash, and a two-level diff between any two versions: passages are matched first, then words inside each changed passage. A summary says what changed ("3 passages amended, 2 passages added, 1 passage removed in Policy statements; 101 words in, 45 words out. 6 obligations changed.") and lists every sentence with _must_, _never_, _required_ or _prohibited_ that was added, removed or reworded.
- **The attestation rule, made explicit.** A major version (2.1 to 3.0) changes what people must do, so every earlier signature stops counting. A minor or editorial version (3.0 to 3.1) keeps every signature. When drafting a revision, the register suggests the kind from the text itself, explains why, shows how many people would have to sign again and by when, and asks for an acknowledgement if you pick a kind that does not match the change.
- **Staff attestation.** Pick anyone under "Acting as", read the policy (changes since the version they last signed are marked in the margin), answer a short quiz where required (a wrong answer points to the clause to read again), and sign by ticking the statement and typing their name. The record keeps the version, the content hash, the typed name, the time and the quiz score, and the receipt shows all of it.
- **Audiences.** Everyone, or departments AND sites AND managers only, plus named people always included or excluded (exclusion wins). Changes are dated, so the history of who a policy applied to is kept, and people who join an audience get a full grace period from the day they join. A live preview lists who would be added or removed.
- **Due dates and annual re-attestation.** A requirement starts at the latest of the major version's publication, the person's start date and the day they joined the audience, and is due after the policy's grace period. Annual policies need a fresh signature a year to the day after the last one, with renewal opening 30 days before. A signature whose hash does not match the published text never counts.
- **Compliance report.** Filter by policy, department, site, status or name; completion by department with people clear and overdue; every outstanding signature with the reason (new starter, new major version, annual renewal, joined the audience); CSV export and a print layout.
- **Reminders.** One message per person listing everything they owe, at 14 days, at 3 days, weekly once overdue, and copied to their line manager after 7 days overdue. Review the drafts, send, and they land in an outbox; nobody is reminded twice at the same stage.
- **Exceptions.** Request a time-limited permission not to follow one clause, with justification, compensating controls and a risk level that caps the length (low 365 days, medium 180, high 90). The policy owner, the Security Officer or the Privacy and Compliance Officer decides; nobody can approve their own request, rejection and revocation need a reason, and exceptions show as expiring 30 days out and expired after.
- **Evidence for auditors.** Choose policies and a date range and download every signature as CSV (record, time, person, department, policy, version, kind, content hash, hash check, typed signature, quiz, whether it counts now) or as a JSON package that also contains the full text and hash of every version, the status tally per policy and the exception register, sealed with a manifest hash. The page can check a package: it re-hashes every version and the manifest in the browser and reports any tampering.
- **Demo clock** to move the date forward 30, 90, 180 or 365 days and watch annual renewals fall due, a **Start here** panel, and a **Reset demo data** button.

![Password and Authentication Policy with margin notes showing which version added or amended each clause](docs/screenshots/policy-margin-notes.png)

### The policies and what they map to

| Policy                                    | Versions           | HIPAA (45 CFR)                                                                                         | SOC 2                      |
| ----------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------ | -------------------------- |
| POL-01 Information Security               | 1.0, 1.1, 2.0, 2.1 | 164.308(a)(1)(i); 164.308(a)(1)(ii)(C); 164.308(a)(2); 164.316(a); 164.316(b)(2)(iii)                  | CC1.5; CC2.2; CC5.3        |
| POL-02 Acceptable Use                     | 1.0, 2.0, 2.1      | 164.308(a)(4)(i); 164.308(a)(5)(ii)(B); 164.310(b)                                                     | CC1.1; CC2.2; CC5.3        |
| POL-03 Password and Authentication        | 1.0, 2.0, 2.1, 3.0 | 164.308(a)(5)(ii)(D); 164.312(a)(2)(i); 164.312(d)                                                     | CC2.2; CC5.3; CC6.1        |
| POL-04 Device and Endpoint Security       | 1.0, 1.1, 2.0      | 164.308(a)(5)(ii)(B); 164.310(b); 164.310(c); 164.310(d)(2)(ii); 164.312(a)(2)(iii); 164.312(a)(2)(iv) | CC5.3; CC6.8               |
| POL-05 Remote Work                        | 1.0, 2.0, 2.1      | 164.310(b); 164.310(c); 164.312(e)(1)                                                                  | CC1.4; CC5.3; CC6.6        |
| POL-06 Bring Your Own Device              | 1.0, 1.1, 2.0      | 164.310(d)(1); 164.312(a)(2)(iv); 164.312(e)(1)                                                        | CC5.3; CC6.7; CC6.8        |
| POL-07 Email and Phishing                 | 1.0, 1.1, 2.0      | 164.308(a)(5)(ii)(A); 164.308(a)(5)(ii)(B); 164.312(e)(1); 164.312(e)(2)(ii)                           | CC1.4; CC2.2; CC5.3        |
| POL-08 Security Incident Reporting        | 1.0, 2.0, 2.1      | 164.308(a)(6)(i); 164.308(a)(6)(ii); 164.404                                                           | CC2.2; CC7.3; CC7.4        |
| POL-09 PHI Handling and Minimum Necessary | 1.0, 2.0, 2.1      | 164.308(a)(4)(i); 164.310(d)(1); 164.312(c)(1); 164.502(b); 164.530(c)                                 | C1.1; CC5.3; CC6.7         |
| POL-10 Clean Desk and Clear Screen        | 1.0, 1.1, 1.2      | 164.310(b); 164.310(c); 164.530(c)                                                                     | CC5.3; CC6.4               |
| POL-11 Data Retention and Disposal        | 1.0, 2.0, 2.1      | 164.310(d)(2)(i); 164.310(d)(2)(ii); 164.316(b)(2)(i); 164.530(j)                                      | C1.2; CC5.3                |
| POL-12 Access Control                     | 1.0, 1.1, 2.0      | 164.308(a)(3)(ii)(C); 164.308(a)(4)(ii)(B); 164.308(a)(4)(ii)(C); 164.312(a)(1); 164.312(a)(2)(ii)     | CC5.3; CC6.1; CC6.2; CC6.3 |
| POL-13 Physical Security and Visitor      | 1.0, 1.1, 2.0      | 164.310(a)(1); 164.310(a)(2)(iii); 164.310(c)                                                          | CC5.3; CC6.4               |
| POL-14 Vendor and Business Associate      | 1.0, 2.0           | 164.308(b)(1); 164.314(a); 164.502(e)                                                                  | CC5.3; CC9.2               |
| POL-15 Security Awareness and Training    | 1.0, 1.1, 2.0      | 164.308(a)(5)(i); 164.308(a)(5)(ii)(A); 164.530(b)                                                     | CC1.4; CC1.5; CC2.2        |

Each version's kind (major, minor or editorial) is checked by a unit test against what the classifier suggests from the text, so the seeded history follows the same rule the app enforces.

![Redline from v2.1 to v3.0 with the summary and the obligations that changed](docs/screenshots/redline.png)

## How it works

```mermaid
flowchart LR
  S[Policy sources<br/>latest text + edits back<br/>to each earlier version] ==> C[Catalogue<br/>versions with SHA-256]
  C ==> SD[Seed<br/>162 staff, 6,000+ signatures,<br/>exceptions, reminders]
  SD ==> DB[(IndexedDB<br/>via Dexie)]
  DB ==> ST[Status engine<br/>audience, baseline major,<br/>grace, annual, hash check]
  K[Demo clock] ==> ST
  ST ==> UI[Register, compliance,<br/>my policies, person pages]
  C ==> D[Diff: passages, then words<br/>obligation detection]
  D ==> UI2[Margin notes, redline,<br/>revision classifier]
  ST ==> R[Reminder planner]
  ST ==> EV[Evidence: CSV and<br/>sealed JSON package]
```

Each policy is written once as its latest text plus a list of exact edits that turn each version into the one before it; an edit that does not match exactly once fails the build's tests, so history cannot drift. The catalogue hashes every version after canonicalising it (Unicode NFC, line endings, trailing spaces), and the seed signs people up against those hashes on a fixed random stream, so the same data comes back on every reset.

Status is never stored. It is computed from the people, the dated audience history, the versions and the signatures for the date on the demo clock, which is why moving the clock or publishing a version updates every page at once.

Markdown is parsed into a small syntax tree (headings, paragraphs, lists, quotes, bold, italic, code, links) and rendered as React elements. There is no HTML output and no `dangerouslySetInnerHTML`; links are kept only for `http`, `https`, `mailto`, site paths and in-page anchors.

### Project layout

```
src/domain/          dates, SHA-256, hashing, markdown, diff, versioning, margin-note lineage,
                     audiences, attestation status, completion, quiz, reminders, exceptions,
                     evidence, CSV, the organisation and the seed
src/domain/content/  the fifteen policies and their version history
src/state/           Dexie (IndexedDB) storage and the React store
src/views/           register, library, reader, history, revise, audience, my policies, sign,
                     compliance, person, exceptions, evidence
src/components/      shell, document renderer, redline and shared marks
e2e/                 Playwright smoke tests and the screenshot script
```

![Drafting a revision: the classifier suggests major, explains why, and shows who would have to sign again](docs/screenshots/revision.png)

## Framework mapping

| Feature                                                                             | HIPAA (45 CFR)                                                                                    | SOC 2 (2017 TSC)                                                                                      | ISO/IEC 27001:2022                                                              | NIST CSF 2.0                                                      |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Written, owned, approved policies with version history and review dates             | 164.316(a) Policies and procedures; 164.316(b)(1) Documentation; 164.316(b)(2)(iii) Updates       | CC5.3 Deploys control activities through policies and procedures; CC2.2 Communicates responsibilities | A.5.1 Policies for information security; A.5.37 Documented operating procedures | GV.PO-01 Policy established; GV.PO-02 Policy reviewed and updated |
| Staff attestation to the exact version, quizzes and annual re-attestation           | 164.308(a)(5)(i) Security awareness and training; 164.316(b)(2)(ii) Availability of documentation | CC1.4 Commitment to competence; CC2.2                                                                 | A.6.3 Awareness, education and training; A.5.4 Management responsibilities      | PR.AT-01 Personnel aware and trained                              |
| Audiences by department, site and role, with new starters picked up automatically   | 164.308(a)(3)(ii)(A) Authorisation and supervision; 164.308(a)(5)(i)                              | CC1.4; CC2.2                                                                                          | A.6.2 Terms and conditions of employment; A.6.3                                 | GV.RR-04 Cybersecurity in human resources                         |
| Overdue reports by department and escalating reminders to managers                  | 164.308(a)(1)(ii)(C) Sanction policy; 164.308(a)(5)(i)                                            | CC1.5 Accountability; CC2.2                                                                           | A.6.4 Disciplinary process; A.5.4                                               | GV.RR-04; PR.AT-01                                                |
| Exceptions with compensating controls, risk-capped expiry and segregation of duties | 164.308(a)(1)(ii)(B) Risk management                                                              | CC3.2 Identifies and analyses risk; CC5.3                                                             | A.5.1 (approved deviations); A.5.3 Segregation of duties                        | GV.RM-04 Risk response; ID.RA-06                                  |
| Evidence export: who signed which version when, with hashes an auditor can verify   | 164.316(b)(1) Documentation; 164.316(b)(2)(i) Retention (6 years)                                 | CC2.2; CC4.1 Ongoing evaluations                                                                      | A.5.33 Protection of records; A.5.35 Independent review                         | GV.OV-01; ID.IM-01                                                |

The mapping is a practical reading of which control each feature gives evidence for. It is not legal advice and does not make an organisation compliant on its own.

## Run it locally

Requires Node 22 and pnpm.

```sh
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 pnpm install
pnpm dev          # http://localhost:5402
```

Other scripts:

| Script             | What it does                                                                       |
| ------------------ | ---------------------------------------------------------------------------------- |
| `pnpm build`       | Typecheck and build the static site into `dist/`                                   |
| `pnpm preview`     | Serve the build on port 5402 with the same security headers as production          |
| `pnpm lint`        | ESLint and Prettier check                                                          |
| `pnpm typecheck`   | TypeScript in strict mode, no emit                                                 |
| `pnpm test`        | Unit tests (Vitest)                                                                |
| `pnpm test:e2e`    | Builds, serves and runs the Playwright smoke tests in your installed Google Chrome |
| `pnpm screenshots` | Regenerates the README screenshots                                                 |

No environment variables, keys or accounts are needed.

## Tests

- **190 unit tests** in `src/domain/` cover:
  - SHA-256 against the NIST vectors, canonical hashing (line endings, trailing spaces, Unicode normalisation), canonical JSON and short hashes;
  - the markdown dialect: every block and inline form, numbering of sections and clauses, escapes, and unsafe links (`javascript:`, `data:`, protocol-relative, nested parentheses) dropped while their text is kept;
  - the diff: word tokenising, prefix and suffix trimming, passage pairing, added, removed and amended passages, sentence splitting, obligation detection and the summary headline;
  - version rules: parsing, ordering, the next number for each kind, which kinds reset attestation, the classifier on obligation, explanation and wording changes, the warning when the chosen kind does not match, and every seeded version transition;
  - margin-note lineage across versions, and changes since the version a person last signed;
  - audiences: every filter, AND between filters, include and exclude, dated history, membership start and the added and removed preview;
  - attestation status: new starters, new majors, minor versions keeping signatures, joining an audience, grace periods, annual renewal a year to the day (including 29 February), the renewal window, signatures dated in the future, and a hash that does not match;
  - department completion rates, people clear and overdue, the department and policy grid, and empty departments;
  - reminders at each stage, one per person, manager copies, and no repeats; exceptions: validation, risk caps, self-approval refused, reasons required, expiry and IDs;
  - evidence rows, CSV columns and formula-injection guards, the JSON package, its manifest after a JSON round trip, tamper detection, and filtering by date and by signatures that count now;
  - the seed and the policy text itself: fifteen policies with every required section, owners and frameworks, the healthcare rules listed above, no em dashes, only `.example` domains.
- **32 Playwright smoke tests** run against the production build served with the production Content Security Policy. They cover the register and Start here panel, the reader's margin notes and hash, the redline and its summary, a full signing flow with a wrong quiz answer and a wrong typed name, a minor revision keeping signatures and a major one resetting them, the mismatch acknowledgement, non-admins blocked from publishing, HTML and `javascript:` links in policy text staying inert, widening an audience, exception approval and refused self-approval, exception validation, sending reminders, compliance filters and CSV, evidence CSV and JSON with the tamper check, the demo clock and reset, printing a policy (including a PDF render), the skip link, not-found pages, no sideways scrolling at 375px on fourteen pages, the response headers, and a check that the built HTML has no inline scripts or styles. Any console error or CSP violation fails the test.
- CI (`.github/workflows/ci.yml`) runs install, lint, typecheck, unit tests, build and the smoke tests on every push.

## Security notes

- **No server, no data leaves the browser.** Policies, people and signatures are built from a seed and stored in this browser's IndexedDB. There is no analytics, tracking or third-party request.
- **Strict headers** (see `vercel.json`, also applied by `pnpm preview`):
  - `Content-Security-Policy` with `default-src 'self'`, `script-src 'self'` and `style-src 'self'` (no `unsafe-inline`, no `unsafe-eval`), `worker-src 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`, `frame-ancestors 'none'`.
  - `Strict-Transport-Security` (two years, preload), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`.
  - `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy` set to `same-origin`.
  - `Permissions-Policy` disabling camera, microphone, geolocation, payment, USB, serial and Bluetooth.
- **No inline scripts or style attributes.** Progress bars and the seal are SVG drawn with attributes and class names, so the strict `style-src` holds.
- **Policy text is never run.** Markdown becomes React elements; HTML in a policy is shown as text, and links are restricted to safe schemes.
- **Signatures are bound to text.** Each signature stores the SHA-256 of the canonical text signed, and a signature whose hash does not match the published version never counts. The evidence package carries every version's text so the hashes can be checked independently.
- **CSV exports guard against formula injection**: cells starting with `=`, `+`, `-`, `@`, tab or carriage return are prefixed so spreadsheet apps treat them as text.
- **Fonts are self-hosted** (EB Garamond and IBM Plex Mono via Fontsource). No font CDN.
- **Honest limits.** This is a single-user demo with no sign-in. "Acting as" is a picker, so a typed name shows intent but does not prove identity, and anyone with the browser can reset the data. A real deployment would sign people in through the identity provider, record the signature server-side with an append-only log, and keep the records for the six years HIPAA requires.

## Built by

Built by [Syed Afthab](https://afthab-in.github.io/).

MIT licensed. See [LICENSE](LICENSE).
