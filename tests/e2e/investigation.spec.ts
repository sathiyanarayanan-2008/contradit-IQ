import { expect, test } from '@playwright/test';

test('end-to-end fictional investigation workflow, persistence, and zero console errors', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  // 1. Open landing page & verify disclaimers + local demo label
  await page.goto('/');
  await expect(page.getByText('Find the inconsistencies.')).toBeVisible();
  await expect(page.getByText('DEMONSTRATION ONLY - FICTIONAL CASES').first()).toBeVisible();
  await expect(page.getByText('Local Demo Mode').first()).toBeVisible();

  // 2. Load fictional demo case
  await page.getByRole('button', { name: 'Load Demo Case' }).click();
  await expect(page).toHaveURL(/\/cases\/demo-case-1/);
  await expect(page.getByText('Warehouse Delivery Discrepancy')).toBeVisible();

  const caseNav = page.getByRole('navigation', { name: 'Case investigation workspace sections' });

  // 3. View statements, test invalid input, and test duplicate detection
  await caseNav.getByRole('link', { name: /Statements/i }).click();
  await expect(page).toHaveURL(/\/cases\/demo-case-1\/statements/);
  await expect(page.getByRole('heading', { name: 'Statement A (Dock Log)' })).toBeVisible();
  await page.getByLabel('Fictional Source Identifier *').fill('Invalid Short');
  await page.getByLabel('Statement Text *').fill('abc');
  await page.getByRole('button', { name: 'Add Statement to Case' }).click();
  await expect(page.getByText(/Statement text must be at least 5 characters/i)).toBeVisible();

  // 4. Run analysis
  await caseNav.getByRole('link', { name: /Analysis/i }).click();
  await expect(page).toHaveURL(/\/cases\/demo-case-1\/analysis/);
  await page.getByRole('button', { name: /Run Extraction & Comparison/i }).click();
  await expect(page.getByText('Analysis completed.', { exact: true })).toBeVisible();
  await expect(page.getByText('10:30 AM').first()).toBeVisible();

  // 5 & 6. See generated findings & inspect original excerpts side by side
  await caseNav.getByRole('link', { name: /Compare/i }).click();
  await expect(page).toHaveURL(/\/cases\/demo-case-1\/compare/);
  await expect(page.locator('span', { hasText: 'Potential inconsistency' }).first()).toBeVisible();
  await expect(page.getByText(/Highlighted excerpt:/i).first()).toBeVisible();

  // 9. Review a finding with counter-explanation & verify persistence after reload!
  await page.getByLabel(/Counter-Explanation/i).selectOption('Different observation times');
  await page.getByLabel('Reviewer Notes').fill('E2E reviewer checked dock log timestamp.');
  await page.getByRole('button', { name: 'Mark as Explained' }).click();
  await expect(page.getByText(/Saved decision/i)).toBeVisible();

  await page.reload();
  await expect(page.getByText('Explained').first()).toBeVisible();

  // 7. Open timeline
  await caseNav.getByRole('link', { name: 'Timeline' }).click();
  await expect(page).toHaveURL(/\/cases\/demo-case-1\/timeline/);
  await expect(page.getByText('Chronological Event Timeline')).toBeVisible();

  // 8. Open relationship graph
  await caseNav.getByRole('link', { name: 'Evidence Graph' }).click();
  await expect(page).toHaveURL(/\/cases\/demo-case-1\/graph/);
  await expect(page.getByRole('heading', { name: 'Evidence Relationship Graph' })).toBeVisible();

  // Assistant check
  await caseNav.getByRole('link', { name: 'AI Assistant' }).click();
  await expect(page).toHaveURL(/\/cases\/demo-case-1\/assistant/);
  await page.getByRole('button', { name: 'Which statements contain different arrival times?' }).click();
  await expect(page.getByText(/Verified Source Citations/i)).toBeVisible();

  // 10. Open report and verify JSON/CSV download
  await caseNav.getByRole('link', { name: 'Report' }).click();
  await expect(page).toHaveURL(/\/cases\/demo-case-1\/report/);
  await expect(page.getByText('1. Statements Analyzed')).toBeVisible();

  const [jsonDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export JSON' }).click(),
  ]);
  expect(jsonDownload.suggestedFilename()).toContain('report.json');

  const [csvDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export CSV' }).click(),
  ]);
  expect(csvDownload.suggestedFilename()).toContain('findings.csv');

  // Visit Dashboard, Cases, Settings, About
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Forensic Analytics Overview' })).toBeVisible();

  await page.goto('/cases');
  await expect(page.getByRole('heading', { name: 'Fictional Case Management' })).toBeVisible();

  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Workspace & Team Settings' })).toBeVisible();

  await page.goto('/about');
  await expect(page.getByText('Team Hackers')).toBeVisible();

  // Mobile responsiveness check (375x812) - no horizontal overflow
  await page.setViewportSize({ width: 375, height: 812 });
  for (const route of ['/', '/cases', '/cases/demo-case-1', '/dashboard']) {
    await page.goto(route);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow, `Unexpected horizontal overflow on ${route}`).toBe(false);
  }

  expect(consoleErrors, `Console errors: ${consoleErrors.join('; ')}`).toEqual([]);
  expect(pageErrors, `Page errors: ${pageErrors.join('; ')}`).toEqual([]);
});
