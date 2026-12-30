import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { buildCatalogue } from '../src/domain/catalogue';

// Every test runs against `vite preview`, which serves the same headers as vercel.json, so the app
// is exercised under the production Content Security Policy. Any console error, page error or CSP
// violation fails the test.

type Watched = Page & { __errors: string[] };

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => {
      console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  (page as Watched).__errors = errors;
});

test.afterEach(async ({ page }) => {
  expect((page as Watched).__errors).toEqual([]);
});

const lead = (page: Page) => page.locator('main h1').first();
const actAs = (page: Page, name: string) => page.getByLabel('Acting as').selectOption({ label: name });
const catalogue = buildCatalogue();
const quizFor = (id: string) => catalogue.policies.find((p) => p.id === id)?.quiz ?? [];

test('register leads with the headline figure and explains itself', async ({ page }) => {
  await page.goto('/');
  await expect(lead(page)).toHaveText('1,824 of 1,900 required signatures are current.');
  await expect(page.getByText(/39 signatures are overdue across 29 people/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Start here' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'The attestation rule' })).toBeVisible();
  await expect(page.getByText(/Every earlier signature stops counting/)).toBeVisible();

  await page.getByRole('button', { name: 'Got it, hide this' }).click();
  await expect(page.getByRole('heading', { name: 'Start here' })).toHaveCount(0);
  await page.waitForTimeout(300);
  await page.reload();
  await expect(lead(page)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Start here' })).toHaveCount(0);
  await page.getByRole('button', { name: 'What is this?' }).click();
  await expect(page.getByRole('heading', { name: 'Start here' })).toBeVisible();
});

test('a policy reads with margin notes, frameworks and its content hash', async ({ page }) => {
  await page.goto('/policies');
  await page.getByRole('link', { name: 'Password and Authentication Policy' }).click();
  await expect(lead(page)).toHaveText('Password and Authentication Policy');
  await expect(page.getByText(/sha256:65d75f20c4af/).first()).toBeVisible();
  const clause = page.locator('#s-3\\.7');
  await expect(clause).toContainText('You must deny any MFA prompt you did not start');
  await expect(page.locator('.doc-note').filter({ hasText: 'Added in v3.0' }).first()).toBeVisible();
  await expect(page.getByText('§164.308(a)(5)(ii)(D)')).toBeVisible();
  await expect(page.getByText('CC5.3', { exact: true })).toBeVisible();

  await page.getByLabel('Show margin notes for changes').uncheck();
  await expect(page.locator('.doc-note')).toHaveCount(0);
});

test('history shows a word-level redline with a summary of changed obligations', async ({ page }) => {
  await page.goto('/policies/POL-03/history');
  await expect(page.getByRole('heading', { name: 'Changes from v2.1 to v3.0' })).toBeVisible();
  await expect(page.locator('.summary-headline')).toContainText('6 obligations changed');
  await expect(page.locator('.redline ins').filter({ hasText: '14' }).first()).toBeVisible();
  await expect(page.locator('.redline del').filter({ hasText: '12' }).first()).toBeVisible();

  await page.getByRole('combobox', { name: 'From' }).selectOption('1.0');
  await expect(page.getByRole('heading', { name: 'Changes from v1.0 to v3.0' })).toBeVisible();
  await expect(page).toHaveURL(/from=1\.0/);
  await page.getByLabel('Changes only').check();
  await expect(page.locator('.redline-skip').first()).toBeVisible();
});

test('a member of staff reads, passes the quiz and signs the exact version', async ({ page }) => {
  await page.goto('/my');
  await actAs(page, 'Rania Reyes');
  await expect(lead(page)).toHaveText(/Rania Reyes: \d+ to sign/);
  const before = Number((await lead(page).innerText()).match(/(\d+) to sign/)?.[1]);

  await page.getByRole('link', { name: 'Password and Authentication Policy' }).click();
  await expect(page.getByRole('button', { name: 'Continue to the quiz' })).toBeDisabled();
  await page.getByLabel('I have read the whole of version 3.0').check();
  await page.getByRole('button', { name: 'Continue to the quiz' }).click();

  const quiz = quizFor('POL-03');
  expect(quiz.length).toBeGreaterThan(0);
  // First attempt: one wrong answer, which points back to the clause.
  for (const [i, q] of quiz.entries()) {
    const choice = i === 0 ? (q.answer + 1) % q.options.length : q.answer;
    await page.getByRole('group', { name: q.prompt }).getByRole('radio', { name: q.options[choice] }).check();
  }
  await page.getByRole('button', { name: 'Check my answers' }).click();
  await expect(page.getByRole('button', { name: `clause ${quiz[0]!.clause}` })).toBeVisible();
  await page
    .getByRole('group', { name: quiz[0]!.prompt })
    .getByRole('radio', { name: quiz[0]!.options[quiz[0]!.answer] })
    .check();
  await page.getByRole('button', { name: 'Check my answers' }).click();

  await expect(page.getByRole('heading', { name: 'Sign', exact: true })).toBeVisible();
  await page.getByLabel('I agree with the statement above').check();
  await page.getByLabel('Type your full name to sign').fill('Someone Else');
  await page.getByRole('button', { name: 'Sign version 3.0' }).click();
  await expect(page.getByRole('alert')).toContainText('Type your full name exactly as it appears');

  await page.getByLabel('Type your full name to sign').fill('rania reyes');
  await page.getByRole('button', { name: 'Sign version 3.0' }).click();
  await expect(page.getByRole('heading', { name: 'Signed' })).toBeVisible();
  await expect(page.getByText(/sha256:65d75f20c4af/)).toBeVisible();

  await page.getByRole('link', { name: 'My policies' }).first().click();
  await expect(lead(page)).toHaveText(`Rania Reyes: ${before - 1} to sign`);
});

test('a minor revision keeps signatures and a major one asks everyone again', async ({ page }) => {
  await page.goto('/policies/POL-02');
  const standing = page.locator('.reader-sign a');
  await expect(standing).toHaveText(/\d+% signed/);
  const before = await standing.innerText();
  expect(before).not.toMatch(/^0% signed/);

  await page.getByRole('link', { name: 'Draft a revision' }).click();
  await page.getByRole('button', { name: 'Add a clarification' }).click();
  await expect(page.locator('.classify')).toContainText('minor');
  await expect(page.getByLabel(/Minor \(v2\.2\)/)).toBeChecked();
  await expect(page.getByText(/Existing signatures stay valid/).first()).toBeVisible();
  await page.getByLabel('One-line summary for the history').fill('Adds where to send questions');
  await page.getByRole('button', { name: 'Publish revision' }).click();
  await expect(page.getByText('Published v2.2 (minor).')).toBeVisible();
  await page.getByRole('link', { name: 'Text', exact: true }).click();
  await expect(standing).toHaveText(before);

  await page.getByRole('link', { name: 'Draft a revision' }).click();
  await page.getByRole('button', { name: 'Add an obligation' }).click();
  await expect(page.getByLabel(/Major \(v3\.0\)/)).toBeChecked();
  await expect(page.getByText(/will be asked to sign v3\.0 by/)).toBeVisible();
  await page.getByLabel('One-line summary for the history').fill('Managers confirm their team has read it');
  await page.getByRole('button', { name: 'Publish revision' }).click();
  await expect(page.getByText('Published v3.0 (major).')).toBeVisible();
  await page.getByRole('link', { name: 'Text', exact: true }).click();
  await expect(standing).toHaveText('0% signed · 0 overdue · 162 due');
});

test('choosing a kind that does not match the change needs an acknowledgement', async ({ page }) => {
  await page.goto('/policies/POL-02/revise');
  await page.getByRole('button', { name: 'Add an obligation' }).click();
  await page.getByLabel(/Editorial \(v2\.2\)/).check();
  await expect(page.getByText('Check the kind')).toBeVisible();
  await page.getByLabel('One-line summary for the history').fill('Trying to slip a rule through');
  await page.getByRole('button', { name: 'Publish revision' }).click();
  await expect(page.getByRole('alert')).toContainText('Tick the box');
});

test('only a policy administrator can publish', async ({ page }) => {
  await page.goto('/policies/POL-02/revise');
  await actAs(page, 'Rania Reyes');
  await expect(page.getByText('Rania Reyes cannot publish')).toBeVisible();
  await page.getByRole('button', { name: 'Fix a word' }).click();
  await expect(page.getByRole('button', { name: 'Publish revision' })).toBeDisabled();
});

test('policy text is shown, never run: HTML and script links stay inert', async ({ page }) => {
  await page.goto('/policies/POL-02/revise');
  const editor = page.getByLabel('Policy text in Markdown');
  await editor.fill(
    '## Purpose\n\n<script>window.ownedBy = 1</script> <img src=x onerror="window.ownedBy = 2"> [click me](javascript:alert(1)) and [ok](https://example.org).\n',
  );
  await page.getByRole('button', { name: 'Preview' }).click();
  const preview = page.locator('.section .doc');
  await expect(preview).toContainText('<script>window.ownedBy = 1</script>');
  await expect(preview.locator('script, img')).toHaveCount(0);
  await expect(preview.locator('a[href^="javascript"]')).toHaveCount(0);
  await expect(preview.getByRole('link', { name: 'ok' })).toHaveAttribute('href', 'https://example.org');
  expect(await page.evaluate(() => (window as unknown as { ownedBy?: number }).ownedBy)).toBeUndefined();
});

test('widening an audience previews who is added and saves', async ({ page }) => {
  await page.goto('/policies/POL-10/audience');
  await expect(page.getByRole('heading', { name: 'Who this reaches' })).toBeVisible();
  await page.getByLabel('Remote', { exact: true }).check();
  await expect(page.getByText(/people added\./)).toBeVisible();
  await page.getByRole('button', { name: 'Save audience and schedule' }).click();
  await expect(page.getByText('Saved. The change is dated today on the demo clock.')).toBeVisible();
  await expect(page.locator('.audience-preview .ledger li')).toHaveCount(2);
});

test('exceptions: a requester cannot approve their own, an approver can', async ({ page }) => {
  await page.goto('/exceptions/EX-2026-008');
  await actAs(page, 'Priya Raman');
  await expect(page.getByText('You asked for this exception')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);

  await actAs(page, 'Jamal Whitfield, IT Manager and HIPAA Security Officer');
  await page.getByRole('button', { name: 'Reject' }).click();
  await expect(page.getByRole('alert')).toContainText('Say why the request is rejected');
  await page.getByLabel(/Approve for/).fill('60');
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.locator('.kicker .pill')).toHaveText('Active');
  await expect(page.getByText(/28 February 2027/)).toBeVisible();
});

test('a new exception request is checked before it is filed', async ({ page }) => {
  await page.goto('/exceptions/new?policy=POL-07');
  await page.getByRole('button', { name: 'Submit for decision' }).click();
  await expect(page.locator('.field-error').first()).toBeVisible();
  await page.getByLabel('Clause').selectOption({ index: 1 });
  await page.getByLabel('Short title').fill('Shared inbox for lab results');
  await page
    .getByLabel('Why it is needed')
    .fill('The lab sends results to a shared inbox that the whole front desk team reads every morning.');
  await page
    .getByLabel('Compensating controls')
    .fill('Inbox limited to five named people, reviewed monthly.');
  await page.getByLabel('For how many days').fill('400');
  await page.getByRole('button', { name: 'Submit for decision' }).click();
  await expect(page.locator('.field-error')).toContainText('180');
  await page.getByLabel('For how many days').fill('90');
  await page.getByRole('button', { name: 'Submit for decision' }).click();
  await expect(lead(page)).toHaveText('Shared inbox for lab results');
  await expect(page.locator('.kicker .pill')).toHaveText('Awaiting decision');
});

test('reminders are previewed, sent once and land in the outbox', async ({ page }) => {
  await page.goto('/compliance');
  await expect(lead(page)).toHaveText('96% signed');
  await page.getByRole('button', { name: 'Review reminders' }).click();
  const send = page.getByRole('button', { name: /^Send \d+ reminders$/ });
  const count = Number((await send.innerText()).match(/\d+/)?.[0]);
  expect(count).toBeGreaterThan(0);
  await send.click();
  await expect(page.getByText(`${count} reminders recorded in the outbox`)).toBeVisible();
  await expect(page.getByText(/Nobody in this scope needs a reminder today/)).toBeVisible();
});

test('compliance filters by department and exports CSV', async ({ page }) => {
  await page.goto('/compliance');
  await page.getByRole('combobox', { name: 'Department' }).selectOption('front-desk');
  await expect(page).toHaveURL(/dept=front-desk/);
  await page.getByRole('combobox', { name: 'Status' }).selectOption('overdue');
  await expect(page.getByRole('heading', { name: /signatures · overdue/ })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('cedarline-attestation-status-2026-12-30.csv');
  const text = readFileSync(await file.path(), 'utf8');
  expect(text.split('\r\n')[0]).toBe(
    'person,email,department,site,manager,policy_id,policy,status,reason,due_on,days_overdue,signed_version,signed_at_utc',
  );
  expect(text).toContain('Front Desk');
  expect(text).not.toContain('Clinical,');
});

test('evidence exports CSV and a JSON package that verifies, and spots tampering', async ({ page }) => {
  await page.goto('/evidence');
  const csvDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV' }).click();
  const csv = readFileSync(await (await csvDownload).path(), 'utf8');
  expect(csv.split('\r\n')[0]).toContain('record_id,signed_at_utc,person_id');
  expect(csv).toContain('content_sha256');

  const jsonDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download JSON package' }).click();
  const jsonFile = await jsonDownload;
  expect(jsonFile.suggestedFilename()).toBe('cedarline-policy-evidence-2026-12-30.json');
  const raw = readFileSync(await jsonFile.path(), 'utf8');
  const parsed = JSON.parse(raw) as { package: { signatures: { version: string }[] } };
  expect(parsed.package.signatures.length).toBeGreaterThan(1000);

  await page
    .getByLabel('Evidence package (.json)')
    .setInputFiles({ name: 'package.json', mimeType: 'application/json', buffer: Buffer.from(raw) });
  await expect(page.getByText('package.json checks out')).toBeVisible();

  parsed.package.signatures[0]!.version = '9.9';
  await page.getByLabel('Evidence package (.json)').setInputFiles({
    name: 'edited.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(parsed)),
  });
  await expect(page.getByText('edited.json has been altered')).toBeVisible();
});

test('moving the demo clock forward makes annual renewals fall due, and reset restores the seed', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Demo clock').selectOption({ index: 4 });
  await expect(lead(page)).not.toHaveText('1,824 of 1,900 required signatures are current.');
  await page.getByRole('button', { name: 'Reset demo data' }).click();
  await page.getByRole('button', { name: 'Click again to reset' }).click();
  await expect(page.getByText('Demo data reset to 30 December 2026.')).toBeVisible();
  await expect(lead(page)).toHaveText('1,824 of 1,900 required signatures are current.');
});

test('printing a policy hides the controls and keeps the text', async ({ page }) => {
  await page.goto('/policies/POL-09');
  await expect(lead(page)).toHaveText('PHI Handling and Minimum Necessary Policy');
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeHidden();
  await expect(page.getByLabel('Acting as')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Print this policy' })).toBeHidden();
  await expect(page.locator('#s-3\\.1')).toBeVisible();
  await expect(page.locator('.doc-note').first()).toBeVisible();
  const pdf = await page.pdf({ format: 'Letter' });
  expect(pdf.byteLength).toBeGreaterThan(10_000);
});

test('keyboard users can skip to content, and unknown pages say so', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(lead(page)).toHaveText('This page is not in the register');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.goto('/policies/POL-99');
  await expect(lead(page)).toHaveText('No policy with the ID POL-99');
});

test.describe('phone width', () => {
  test.use({ viewport: { width: 375, height: 812 } });
  const routes = [
    '/',
    '/policies',
    '/policies/POL-03',
    '/policies/POL-03/history',
    '/policies/POL-03/revise',
    '/policies/POL-12/audience',
    '/my',
    '/my/POL-03',
    '/compliance',
    '/people/p004',
    '/exceptions',
    '/exceptions/EX-2026-009',
    '/exceptions/new',
    '/evidence',
  ];
  for (const route of routes) {
    test(`no sideways scroll on ${route}`, async ({ page }) => {
      await page.goto(route);
      await expect(lead(page)).toBeVisible();
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(375);
    });
  }
});

test('the server sends a strict Content Security Policy and the build has no inline code', async ({
  request,
}) => {
  const res = await request.get('/policies/POL-01');
  const csp = res.headers()['content-security-policy'] ?? '';
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("style-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).not.toContain('unsafe-inline');
  expect(res.headers()['x-content-type-options']).toBe('nosniff');
  expect(res.headers()['referrer-policy']).toBe('no-referrer');

  const html = readFileSync('dist/index.html', 'utf8');
  expect(html).not.toMatch(/<script(?![^>]*\bsrc=)[^>]*>/);
  expect(html).not.toMatch(/<style|style="/);
});
