// ============================================================
// FULL WORKFLOW E2E — All app spaces with seeded documents
// Prerequisite: Run seed_presentation.py (or seed_whispering_pines + seed_whispering_pines_extended)
// so every section has at least one Whispering Pines sample.
// Run: npx playwright test tests/full_workflow_e2e.spec.js --reporter=line
// ============================================================

import { test, expect } from '@playwright/test'

const BASE = process.env.BASE_URL || 'http://localhost:5173'
const API = process.env.API_URL || 'http://localhost:8000'

function nav(page, testId) {
  return page.click(`[data-testid="nav-${testId}"]`)
}

test.describe('Full workflow E2E with seeded data', () => {

  test('all workflows run end-to-end with seeded documents in every space', async ({ page, request }) => {
    test.setTimeout(120000)

    // ─── 0. API has seed data ─────────────────────────────────────
    const [projectsRes, reportsRes, rfisRes, plansRes] = await Promise.all([
      request.get(`${API}/api/projects`),
      request.get(`${API}/api/daily-reports`),
      request.get(`${API}/api/rfis`),
      request.get(`${API}/api/plans`),
    ])
    const projects = projectsRes.ok() ? await projectsRes.json() : []
    const reports = reportsRes.ok() ? await reportsRes.json() : []
    const rfis = rfisRes.ok() ? await rfisRes.json() : []
    const plans = plansRes.ok() ? await plansRes.json() : []

    const hasWP = projects.some(p => (p.name || '').includes('Whispering Pines'))
    expect(hasWP, 'Seed data: at least one Whispering Pines project').toBe(true)

    await page.goto(BASE)
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-testid="sidebar"]')).toBeVisible({ timeout: 15000 })
    await expect(page.locator('text=MasterBuilder')).toBeVisible()

    // ─── 1. Dashboard ────────────────────────────────────────────
    await expect(page.locator('[data-testid="page-dashboard"]')).toBeVisible({ timeout: 8000 })
    await expect(page.locator('[data-testid="stat-projects"]')).toBeVisible()
    await expect(page.locator('[data-testid="page-dashboard"]').getByText(/Whispering Pines|Active Projects/i).first()).toBeVisible()

    // ─── 2. Projects ────────────────────────────────────────────
    await nav(page, 'projects')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-projects"]')).toBeVisible()
    await expect(page.locator('[data-testid="page-projects"]').getByRole('cell', { name: /Whispering Pines/ })).toBeVisible()

    // ─── 3. Tasks ───────────────────────────────────────────────
    await nav(page, 'tasks')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-tasks"]')).toBeVisible()

    // ─── 4. RFIs ────────────────────────────────────────────────
    await nav(page, 'rfis')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-rfis"]')).toBeVisible()
    if (rfis.length > 0) {
      await expect(page.locator('[data-testid="rfis-table"]')).toBeVisible()
    }

    // ─── 5. Change Orders ────────────────────────────────────────
    await nav(page, 'changeorders')
    await page.waitForTimeout(500)
    await expect(page.getByText(/Change Order|change order/i).first()).toBeVisible()

    // ─── 6. Time Entries ─────────────────────────────────────────
    await nav(page, 'time')
    await page.waitForTimeout(500)
    await expect(page.getByText(/Time|Clock|hour/i).first()).toBeVisible()

    // ─── 7. Safety ───────────────────────────────────────────────
    await nav(page, 'safety')
    await page.waitForTimeout(500)
    await expect(page.getByText(/Safety|incident/i).first()).toBeVisible()

    // ─── 8. Plans ────────────────────────────────────────────────
    await nav(page, 'plans')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-plans"]')).toBeVisible()
    await expect(page.getByText(/Plans|Blueprint|Upload Plan/i).first()).toBeVisible()
    if (plans.length > 0) {
      await expect(page.locator('[data-testid="plans-grid"]')).toBeVisible()
      const firstCard = page.locator('[data-testid^="plan-card-"]').first()
      if (await firstCard.isVisible()) {
        await firstCard.click()
        await page.waitForTimeout(500)
        await expect(page.locator('[data-testid="plan-canvas"], [data-testid="plan-iframe"], [data-testid="plan-image"]').first()).toBeVisible({ timeout: 6000 })
        await page.locator('[data-testid="btn-close-plan"]').click()
        await page.waitForTimeout(300)
      }
    }
    const planUploadBtn = page.locator('[data-testid="btn-upload-plan"]')
    if (await planUploadBtn.isVisible()) {
      await planUploadBtn.click()
      await page.waitForTimeout(300)
      await expect(page.getByRole('heading', { name: 'Upload Plan' })).toBeVisible()
      await page.locator('[data-testid="modal-close"]').click().catch(() => page.keyboard.press('Escape'))
      await page.waitForTimeout(200)
    }

    // ─── 9. Daily Reports ───────────────────────────────────────
    await nav(page, 'reports')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-reports"]')).toBeVisible()
    if (reports.length > 0) {
      const firstReport = page.locator('[data-testid^="report-row-"]').first()
      await firstReport.click()
      await page.waitForTimeout(500)
      await expect(page.locator('[data-testid="report-document-panel"]')).toBeVisible({ timeout: 5000 })
      await expect(page.getByText(/Work performed|Daily Report|Edit/i).first()).toBeVisible()
      await page.locator('[data-testid="btn-edit-report"]').click().catch(() => {})
      await page.waitForTimeout(300)
      await page.locator('[data-testid="btn-cancel-report"]').click().catch(() => page.keyboard.press('Escape'))
      await page.waitForTimeout(200)
    }

    // ─── 10. Photos ──────────────────────────────────────────────
    await nav(page, 'photos')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-photos"]')).toBeVisible()

    // ─── 11. Estimating ──────────────────────────────────────────
    await nav(page, 'estimating')
    await page.waitForTimeout(500)
    await expect(page.getByText(/Estimate|Estimating/i).first()).toBeVisible()

    // ─── 12. Submittals ─────────────────────────────────────────
    await nav(page, 'submittals')
    await page.waitForTimeout(500)
    await expect(page.getByText(/Submittal|submittal/i).first()).toBeVisible()

    // ─── 13. Materials ────────────────────────────────────────────
    await nav(page, 'materials')
    await page.waitForTimeout(500)
    await expect(page.getByText(/Material|materials/i).first()).toBeVisible()

    // ─── 14. Accounting (Invoices) ──────────────────────────────
    await nav(page, 'accounting')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-accounting"]')).toBeVisible()

    // ─── 15. Employees ──────────────────────────────────────────
    await nav(page, 'employees')
    await page.waitForTimeout(500)
    await expect(page.getByText(/Employee|employees/i).first()).toBeVisible()

    // ─── 16. Back to Dashboard ───────────────────────────────────
    await nav(page, 'dashboard')
    await page.waitForTimeout(400)
    await expect(page.locator('[data-testid="page-dashboard"]')).toBeVisible()
  })
})
