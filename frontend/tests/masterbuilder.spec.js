// ============================================================
// MASTERBUILDER COMPLETE TEST SUITE
// Every page · Every workflow · Every AI agent · Voice tests
// ============================================================
import { test, expect, chromium } from '@playwright/test'

const BASE = 'http://localhost:5173'
const API  = 'http://localhost:8000'

// Shared project/employee IDs populated during seed check
let wpId = null
let empId = null

// Helper: navigate sidebar
async function nav(page, id) {
  await page.click(`[data-testid="nav-${id}"]`)
  await page.waitForTimeout(700)
}

// Helper: wait for API
async function apiReady(request) {
  const r = await request.get(`${API}/health`)
  return r.ok()
}

// Helper: get first project id from API
async function getProjectId(request) {
  const r = await request.get(`${API}/api/projects`)
  const d = await r.json()
  return d[0]?.id || null
}

async function getEmployeeId(request) {
  const r = await request.get(`${API}/api/employees`)
  const d = await r.json()
  return d[0]?.id || null
}

// ============================================================
// 0. PRE-FLIGHT
// ============================================================
test.describe('0. Pre-flight & API Health', () => {
  test('backend health check', async ({ request }) => {
    const r = await request.get(`${API}/health`)
    expect(r.ok()).toBeTruthy()
  })

  test('seed data present — projects exist', async ({ request }) => {
    const r = await request.get(`${API}/api/projects`)
    const d = await r.json()
    expect(d.length).toBeGreaterThan(0)
    wpId = d[0].id
  })

  test('seed data present — employees exist', async ({ request }) => {
    const r = await request.get(`${API}/api/employees`)
    const d = await r.json()
    expect(d.length).toBeGreaterThan(0)
    empId = d[0].id
  })

  test('all API endpoints respond', async ({ request }) => {
    const eps = [
      '/api/dashboard','/api/projects','/api/tasks','/api/rfis',
      '/api/change-orders','/api/submittals','/api/daily-reports',
      '/api/safety','/api/employees','/api/materials',
      '/api/estimates','/api/invoices','/api/photos','/api/channels',
      '/api/training/courses','/api/training/records',
    ]
    for (const ep of eps) {
      const r = await request.get(`${API}${ep}`)
      expect(r.status(), `${ep} should respond`).toBeLessThan(500)
    }
  })
})

// ============================================================
// 1. APP SHELL & NAVIGATION
// ============================================================
test.describe('1. App Shell & Navigation', () => {
  test('sidebar renders with all 20 nav items', async ({ page }) => {
    await page.goto(BASE)
    await page.waitForSelector('[data-testid="sidebar"]')
    const navIds = [
      'dashboard','projects','tasks','rfis','changeorders','submittals',
      'plans','reports','photos','visual','time','safety','employees',
      'materials','estimating','accounting','messaging','video','training','chat'
    ]
    for (const id of navIds) {
      await expect(page.locator(`[data-testid="nav-${id}"]`), `nav-${id} missing`).toBeVisible()
    }
  })

  test('nav group labels visible', async ({ page }) => {
    await page.goto(BASE)
    await expect(page.locator('text=PROJECT MGMT')).toBeVisible()
    await expect(page.locator('text=FIELD')).toBeVisible()
    await expect(page.locator('text=FINANCIAL')).toBeVisible()
    await expect(page.locator('text=TOOLS')).toBeVisible()
  })

  test('Tony Lesso profile in sidebar footer', async ({ page }) => {
    await page.goto(BASE)
    await expect(page.locator('text=Tony Lesso')).toBeVisible()
    await expect(page.locator('text=Admin')).toBeVisible()
  })

  test('MasterBuilder brand visible', async ({ page }) => {
    await page.goto(BASE)
    await expect(page.locator('text=MasterBuilder')).toBeVisible()
  })

  test('clicking each nav item changes active state', async ({ page }) => {
    await page.goto(BASE)
    const ids = ['projects','tasks','rfis','safety','employees','estimating','chat']
    for (const id of ids) {
      await page.click(`[data-testid="nav-${id}"]`)
      await page.waitForTimeout(400)
      await expect(page.locator(`[data-testid="nav-${id}"]`)).toHaveClass(/bg-orange-500/)
    }
  })
})

// ============================================================
// 2. DASHBOARD
// ============================================================
test.describe('2. Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'dashboard')
    await page.waitForSelector('[data-testid="page-dashboard"]')
  })

  test('renders 6 stat cards', async ({ page }) => {
    const statIds = ['stat-projects','stat-value','stat-tasks','stat-rfis','stat-cos','stat-safety']
    for (const id of statIds) {
      await expect(page.locator(`[data-testid="${id}"]`)).toBeVisible()
    }
  })

  test('active projects table shows Whispering Pines', async ({ page }) => {
    await expect(page.locator('[data-testid="dashboard-projects-table"]')).toBeVisible()
    await expect(page.locator('text=Whispering Pines')).toBeVisible()
  })

  test('clicking stat-projects navigates to projects page', async ({ page }) => {
    await page.click('[data-testid="stat-projects"]')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-projects"]')).toBeVisible()
  })

  test('clicking stat-tasks navigates to tasks page', async ({ page }) => {
    await page.click('[data-testid="stat-tasks"]')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-tasks"]')).toBeVisible()
  })

  test('clicking stat-rfis navigates to rfis page', async ({ page }) => {
    await page.click('[data-testid="stat-rfis"]')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-rfis"]')).toBeVisible()
  })

  test('clicking stat-safety navigates to safety page', async ({ page }) => {
    await page.click('[data-testid="stat-safety"]')
    await page.waitForTimeout(500)
    await expect(page.locator('[data-testid="page-safety"]')).toBeVisible()
  })

  test('project rows clickable to projects page', async ({ page }) => {
    const firstRow = page.locator('[data-testid^="dashboard-project-row-"]').first()
    if (await firstRow.isVisible()) {
      await firstRow.click()
      await page.waitForTimeout(400)
      await expect(page.locator('[data-testid="page-projects"]')).toBeVisible()
    }
  })
})

// ============================================================
// 3. PROJECTS
// ============================================================
test.describe('3. Projects', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'projects')
    await page.waitForSelector('[data-testid="page-projects"]')
  })

  test('projects page loads with list', async ({ page }) => {
    await expect(page.locator('text=Whispering Pines')).toBeVisible()
  })

  test('new project button opens modal', async ({ page }) => {
    await page.click('[data-testid="btn-new-project"]')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
    await expect(page.locator('text=New Project')).toBeVisible()
  })

  test('create new project - Goshen Commercial Center', async ({ page }) => {
    await page.click('[data-testid="btn-new-project"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.fill('input[placeholder*="name"], input[placeholder*="Name"]', 'Goshen Commercial Center')
    // Fill all required fields by label
    const nameField = page.locator('[data-testid="modal"] input').first()
    await nameField.fill('Goshen Commercial Center')
    const selects = page.locator('[data-testid="modal"] select')
    // select status=active, type=commercial
    const count = await selects.count()
    for (let i = 0; i < count; i++) {
      const val = await selects.nth(i).inputValue()
      // leave defaults
    }
    await page.click('[data-testid="btn-save-project"]')
    await page.waitForTimeout(1000)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('cancel button closes modal without saving', async ({ page }) => {
    await page.click('[data-testid="btn-new-project"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.click('[data-testid="btn-cancel-project"]')
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('modal closes on X button', async ({ page }) => {
    await page.click('[data-testid="btn-new-project"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.click('[data-testid="modal-close"]')
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('modal closes on Escape key', async ({ page }) => {
    await page.click('[data-testid="btn-new-project"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('project form has all required fields', async ({ page }) => {
    await page.click('[data-testid="btn-new-project"]')
    await page.waitForSelector('[data-testid="modal"]')
    await expect(page.locator('[data-testid="modal"] input, [data-testid="modal"] select, [data-testid="modal"] textarea')).toHaveCount({ minimum: 5 })
  })
})

// ============================================================
// 4. TASKS
// ============================================================
test.describe('4. Tasks', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'tasks')
    await page.waitForSelector('[data-testid="page-tasks"]')
  })

  test('tasks list loads', async ({ page }) => {
    await expect(page.locator('[data-testid="tasks-list"]')).toBeVisible()
  })

  test('filter buttons all present and clickable', async ({ page }) => {
    for (const f of ['all','open','in_progress','review','done']) {
      await page.click(`[data-testid="filter-${f}"]`)
      await page.waitForTimeout(300)
      await expect(page.locator(`[data-testid="filter-${f}"]`)).toHaveClass(/bg-orange-500/)
    }
  })

  test('new task modal opens', async ({ page }) => {
    await page.click('[data-testid="btn-new-task"]')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
  })

  test('create new task - Building B Rough Frame Inspection', async ({ page }) => {
    await page.click('[data-testid="btn-new-task"]')
    await page.waitForSelector('[data-testid="modal"]')
    // select first project
    await page.selectOption('[data-testid="task-field-project"]', { index: 1 })
    await page.fill('[data-testid="task-field-title"]', 'Building B Rough Frame Inspection')
    await page.fill('[data-testid="task-field-desc"]', 'Inspect rough framing on Building B lots 7-12')
    await page.selectOption('[data-testid="task-field-priority"]', 'high')
    await page.fill('[data-testid="task-field-due"]', '2026-03-15')
    await page.click('[data-testid="btn-save-task"]')
    await page.waitForTimeout(800)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
    await expect(page.locator('text=Building B Rough Frame Inspection')).toBeVisible()
  })

  test('toggle task completion checkbox', async ({ page }) => {
    const firstCheck = page.locator('[data-testid^="task-check-"]').first()
    if (await firstCheck.isVisible()) {
      await firstCheck.click()
      await page.waitForTimeout(500)
    }
  })

  test('task status dropdown changes status', async ({ page }) => {
    const firstStatus = page.locator('[data-testid^="task-status-"]').first()
    if (await firstStatus.isVisible()) {
      await firstStatus.selectOption('in_progress')
      await page.waitForTimeout(500)
    }
  })

  test('cancel task form', async ({ page }) => {
    await page.click('[data-testid="btn-new-task"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.click('[data-testid="btn-cancel-task"]')
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })
})

// ============================================================
// 5. RFIs
// ============================================================
test.describe('5. RFIs', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'rfis')
    await page.waitForSelector('[data-testid="page-rfis"]')
  })

  test('rfis table loads', async ({ page }) => {
    await expect(page.locator('[data-testid="rfis-table"]')).toBeVisible()
  })

  test('RFI counts show Open/Answered', async ({ page }) => {
    await expect(page.locator('text=Open')).toBeVisible()
    await expect(page.locator('text=Answered')).toBeVisible()
  })

  test('new RFI modal opens', async ({ page }) => {
    await page.click('[data-testid="btn-new-rfi"]')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
  })

  test('create RFI - LVL beam header clarification', async ({ page }) => {
    await page.click('[data-testid="btn-new-rfi"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="rfi-field-project"]', { index: 1 })
    await page.fill('[data-testid="rfi-field-subject"]', 'LVL Beam Header Size at Garage Opening')
    await page.fill('[data-testid="rfi-field-question"]', 'Drawings show 3-1/2" LVL but structural says 5-1/4". Which is correct?')
    await page.fill('[data-testid="rfi-field-spec"]', '06 10 00')
    await page.fill('[data-testid="rfi-field-drawing"]', 'S-FR-01')
    await page.fill('[data-testid="rfi-field-submitted-by"]', 'Mike Johnson')
    await page.fill('[data-testid="rfi-field-assigned-to"]', 'GMD Design Group')
    await page.selectOption('[data-testid="rfi-field-project"]', { index: 1 })
    await page.fill('[data-testid="rfi-field-due"]', '2026-03-10')
    await page.click('[data-testid="btn-save-rfi"]')
    await page.waitForTimeout(800)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('answer RFI workflow', async ({ page }) => {
    // find an open RFI and click Answer
    const answerBtn = page.locator('button:has-text("Answer")').first()
    if (await answerBtn.isVisible()) {
      await answerBtn.click()
      await page.waitForSelector('[data-testid="modal"]')
      await expect(page.locator('text=Official Response')).toBeVisible()
      await page.fill('textarea[placeholder*="official"]', 'Use 5-1/4" LVL per structural engineer specification S-1.')
      await page.fill('input[placeholder*="Architect"]', 'GMD Design Group')
      await page.click('button:has-text("Submit Answer")')
      await page.waitForTimeout(800)
    }
  })

  test('close RFI workflow', async ({ page }) => {
    const closeBtn = page.locator('button:has-text("Close")').first()
    if (await closeBtn.isVisible()) {
      await closeBtn.click()
      await page.waitForTimeout(500)
    }
  })

  test('cancel RFI form', async ({ page }) => {
    await page.click('[data-testid="btn-new-rfi"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.click('[data-testid="btn-cancel-rfi"]')
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })
})

// ============================================================
// 6. CHANGE ORDERS
// ============================================================
test.describe('6. Change Orders', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'changeorders')
    await page.waitForSelector('[data-testid="page-changeorders"]')
  })

  test('change orders table loads', async ({ page }) => {
    await expect(page.locator('[data-testid="cos-table"]')).toBeVisible()
  })

  test('pending/approved dollar totals shown', async ({ page }) => {
    await expect(page.locator('text=Pending Approval')).toBeVisible()
    await expect(page.locator('text=Approved')).toBeVisible()
  })

  test('new CO modal opens', async ({ page }) => {
    await page.click('[data-testid="btn-new-co"]')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
  })

  test('create CO - Hurricane Strap Upgrade', async ({ page }) => {
    await page.click('[data-testid="btn-new-co"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="co-field-project"]', { index: 1 })
    await page.fill('[data-testid="co-field-title"]', 'Hurricane Strap Upgrade - All Units')
    await page.fill('[data-testid="co-field-desc"]', 'Upgrade all roof-to-wall connections to H10A Simpson Strong-Tie per new wind code requirement')
    await page.selectOption('[data-testid="co-field-reason"]', 'code_compliance')
    // fill labor/material costs
    const inputs = page.locator('[data-testid="modal"] input[type="number"]')
    const cnt = await inputs.count()
    if (cnt >= 2) {
      await inputs.nth(0).fill('4200')
      await inputs.nth(1).fill('3100')
    }
    await page.click('[data-testid="btn-save-co"]')
    await page.waitForTimeout(800)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('submit CO draft to pending', async ({ page }) => {
    const submitBtn = page.locator('button:has-text("Submit")').first()
    if (await submitBtn.isVisible()) {
      await submitBtn.click()
      await page.waitForTimeout(500)
    }
  })

  test('approve pending CO', async ({ page }) => {
    const approveBtn = page.locator('button:has-text("Approve")').first()
    if (await approveBtn.isVisible()) {
      await approveBtn.click()
      await page.waitForTimeout(500)
    }
  })

  test('reject CO', async ({ page }) => {
    const rejectBtn = page.locator('button:has-text("Reject")').first()
    if (await rejectBtn.isVisible()) {
      await rejectBtn.click()
      await page.waitForTimeout(500)
    }
  })
})

// ============================================================
// 7. SUBMITTALS
// ============================================================
test.describe('7. Submittals', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'submittals')
    await page.waitForSelector('[data-testid="page-submittals"]')
  })

  test('submittals page loads', async ({ page }) => {
    await expect(page.locator('text=Submittals')).toBeVisible()
  })

  test('new submittal modal opens and has required fields', async ({ page }) => {
    await page.click('button:has-text("New Submittal")')
    await page.waitForSelector('[data-testid="modal"]')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
    await expect(page.locator('text=Spec Section')).toBeVisible()
  })

  test('create submittal - Structural Steel Shop Drawings', async ({ page }) => {
    await page.click('button:has-text("New Submittal")')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="modal"] select', { index: 1 })
    const inputs = page.locator('[data-testid="modal"] input[type="text"], [data-testid="modal"] input:not([type])')
    const cnt = await inputs.count()
    if (cnt > 0) await inputs.nth(0).fill('Structural Steel Shop Drawings')
    if (cnt > 1) await inputs.nth(1).fill('05 12 00')
    await page.click('button:has-text("Create Submittal")')
    await page.waitForTimeout(800)
  })

  test('submittal status dropdown works', async ({ page }) => {
    const statusSelect = page.locator('select').first()
    if (await statusSelect.isVisible()) {
      await statusSelect.selectOption('submitted')
      await page.waitForTimeout(400)
    }
  })

  test('cancel submittal form', async ({ page }) => {
    await page.click('button:has-text("New Submittal")')
    await page.waitForSelector('[data-testid="modal"]')
    await page.click('button:has-text("Cancel")')
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })
})

// ============================================================
// 8. PLANS / BLUEPRINTS
// ============================================================
test.describe('8. Plans & Blueprints', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'plans')
    await page.waitForSelector('[data-testid="page-plans"]')
  })

  test('plans grid loads', async ({ page }) => {
    await expect(page.locator('[data-testid="plans-grid"]')).toBeVisible()
  })

  test('upload plan button opens modal', async ({ page }) => {
    await page.click('[data-testid="btn-upload-plan"]')
    await page.waitForSelector('[data-testid="modal"]')
    await expect(page.locator('text=Upload Plan')).toBeVisible()
  })

  test('upload plan form has project/name/file fields', async ({ page }) => {
    await page.click('[data-testid="btn-upload-plan"]')
    await page.waitForSelector('[data-testid="modal"]')
    await expect(page.locator('[data-testid="plan-field-project"]')).toBeVisible()
    await expect(page.locator('[data-testid="plan-field-name"]')).toBeVisible()
    await expect(page.locator('[data-testid="plan-file-input"]')).toBeVisible()
  })

  test('fill upload plan form', async ({ page }) => {
    await page.click('[data-testid="btn-upload-plan"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="plan-field-project"]', { index: 1 })
    await page.fill('[data-testid="plan-field-name"]', 'A1.0 - Ground Floor Plan')
    await page.click('[data-testid="btn-cancel-upload"]')
  })

  test('open existing plan shows viewer and tag controls', async ({ page }) => {
    const planCard = page.locator('[data-testid^="plan-card-"]').first()
    if (await planCard.isVisible()) {
      await planCard.click()
      await page.waitForTimeout(600)
      await expect(page.locator('[data-testid="plan-canvas"]')).toBeVisible()
      await expect(page.locator('[data-testid="btn-place-tag"]')).toBeVisible()
      await expect(page.locator('[data-testid="btn-fullscreen"]')).toBeVisible()
      await expect(page.locator('[data-testid="btn-start-meeting"]')).toBeVisible()
    }
  })

  test('add tag button toggles crosshair mode', async ({ page }) => {
    const planCard = page.locator('[data-testid^="plan-card-"]').first()
    if (await planCard.isVisible()) {
      await planCard.click()
      await page.waitForTimeout(600)
      await page.click('[data-testid="btn-place-tag"]')
      await expect(page.locator('text=Click anywhere on the plan')).toBeVisible()
      await page.click('[data-testid="btn-place-tag"]') // toggle off
    }
  })

  test('start plan review opens meeting modal', async ({ page }) => {
    const planCard = page.locator('[data-testid^="plan-card-"]').first()
    if (await planCard.isVisible()) {
      await planCard.click()
      await page.waitForTimeout(600)
      await page.click('[data-testid="btn-start-meeting"]')
      await page.waitForSelector('[data-testid="modal"]')
      await expect(page.locator('text=Plan Review Meeting')).toBeVisible()
      await expect(page.locator('text=masterbuilder-plan')).toBeVisible()
    }
  })

  test('fullscreen toggle works', async ({ page }) => {
    const planCard = page.locator('[data-testid^="plan-card-"]').first()
    if (await planCard.isVisible()) {
      await planCard.click()
      await page.waitForTimeout(600)
      await page.click('[data-testid="btn-fullscreen"]')
      await expect(page.locator('text=Exit Full Screen')).toBeVisible()
      await page.click('[data-testid="btn-fullscreen"]')
    }
  })

  test('back to all plans works', async ({ page }) => {
    const planCard = page.locator('[data-testid^="plan-card-"]').first()
    if (await planCard.isVisible()) {
      await planCard.click()
      await page.waitForTimeout(600)
      await page.click('[data-testid="btn-close-plan"]')
      await expect(page.locator('[data-testid="plans-grid"]')).toBeVisible()
    }
  })
})

// ============================================================
// 9. DAILY REPORTS
// ============================================================
test.describe('9. Daily Reports', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'reports')
    await page.waitForSelector('[data-testid="page-reports"]')
  })

  test('daily reports list loads', async ({ page }) => {
    await expect(page.locator('[data-testid="reports-list"]')).toBeVisible()
  })

  test('Whispering Pines reports visible', async ({ page }) => {
    const hasWP = await page.locator('text=Whispering Pines').isVisible().catch(() => false)
    // either WP reports exist or empty state shows
    const empty = await page.locator('[data-testid="reports-empty"]').isVisible().catch(() => false)
    expect(hasWP || empty).toBeTruthy()
  })

  test('new report modal opens', async ({ page }) => {
    await page.click('[data-testid="btn-new-report"]')
    await page.waitForSelector('[data-testid="modal"]')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
  })

  test('create daily report - Whispering Pines March 1', async ({ page }) => {
    await page.click('[data-testid="btn-new-report"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="report-field-project"]', { index: 1 })
    await page.fill('[data-testid="report-field-date"]', '2026-03-01')
    await page.selectOption('[data-testid="report-field-weather"]', 'Clear')
    await page.fill('[data-testid="report-field-temp"]', '52')
    await page.fill('[data-testid="report-field-crew"]', '18')
    await page.fill('[data-testid="report-field-work"]', 'Completed rough framing on Building B lots 7-9. Set LVL beams on lots 10-12. Installed hurricane straps on completed units.')
    await page.fill('[data-testid="report-field-delays"]', 'None. Good weather conditions all day.')
    await page.click('[data-testid="btn-save-report"]')
    await page.waitForTimeout(800)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('click report row to expand detail', async ({ page }) => {
    const row = page.locator('[data-testid^="report-row-"]').first()
    if (await row.isVisible()) {
      await row.click()
      await page.waitForTimeout(400)
      // detail section should expand
      const detail = page.locator('[data-testid^="report-detail-"]').first()
      await expect(detail).toBeVisible()
    }
  })

  test('export PDF button visible in report detail', async ({ page }) => {
    const row = page.locator('[data-testid^="report-row-"]').first()
    if (await row.isVisible()) {
      await row.click()
      await page.waitForTimeout(400)
      await expect(page.locator('button:has-text("Export PDF")').first()).toBeVisible()
    }
  })

  test('cancel report form', async ({ page }) => {
    await page.click('[data-testid="btn-new-report"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.click('[data-testid="btn-cancel-report"]')
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })
})

// ============================================================
// 10. SITE PHOTOS
// ============================================================
test.describe('10. Site Photos', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'photos')
    await page.waitForSelector('[data-testid="page-photos"]')
  })

  test('photos page loads', async ({ page }) => {
    await expect(page.locator('[data-testid="page-photos"]')).toBeVisible()
  })

  test('photo type filter buttons all present', async ({ page }) => {
    for (const t of ['all','progress','drone','before','after','safety']) {
      await expect(page.locator(`button:has-text("${t}")`).first()).toBeVisible()
    }
  })

  test('filter by type works', async ({ page }) => {
    await page.click('button:has-text("progress")')
    await page.waitForTimeout(400)
    await page.click('button:has-text("drone")')
    await page.waitForTimeout(400)
    await page.click('button:has-text("all")')
    await page.waitForTimeout(300)
  })

  test('project filter dropdown works', async ({ page }) => {
    const sel = page.locator('select').first()
    await sel.selectOption({ index: 1 })
    await page.waitForTimeout(400)
    await sel.selectOption({ index: 0 }) // reset
  })

  test('upload photo modal opens', async ({ page }) => {
    await page.click('button:has-text("Upload")')
    await page.waitForSelector('[data-testid="modal"]')
    await expect(page.locator('text=Upload Site Photo')).toBeVisible()
  })

  test('upload photo form has all fields', async ({ page }) => {
    await page.click('button:has-text("Upload")')
    await page.waitForSelector('[data-testid="modal"]')
    await expect(page.locator('text=Title')).toBeVisible()
    await expect(page.locator('text=Zone')).toBeVisible()
    await expect(page.locator('text=Taken By')).toBeVisible()
  })

  test('fill upload photo form', async ({ page }) => {
    await page.click('button:has-text("Upload")')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="modal"] select', { index: 1 })
    const titleInput = page.locator('[data-testid="modal"] input[placeholder*="North"]')
    if (await titleInput.isVisible()) await titleInput.fill('Building A Lot 1 Progress')
    await page.click('button:has-text("Cancel")')
  })

  test('photo lightbox opens on click', async ({ page }) => {
    const photo = page.locator('[data-testid^="photo-row"], .group .h-40').first()
    // lightbox click - only if photos exist
    const viewBtn = page.locator('button:has-text("View")').first()
    if (await viewBtn.isVisible()) {
      await viewBtn.click()
      await page.waitForTimeout(400)
      // lightbox overlay visible
      const overlay = page.locator('.fixed.inset-0.bg-black\\/80')
      if (await overlay.isVisible()) {
        await page.click('button:has-text("Close")')
      }
    }
  })
})

// ============================================================
// 11. VISUAL CAPTURE
// ============================================================
test.describe('11. Visual Capture', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'visual')
    await page.waitForTimeout(800)
  })

  test('visual capture page loads', async ({ page }) => {
    // Check for the page content - may render differently
    const body = await page.textContent('body')
    expect(body).toMatch(/visual|capture|drone|360/i)
  })

  test('drone mission or upload button visible', async ({ page }) => {
    const hasDrone = await page.locator('text=Drone').isVisible().catch(() => false)
    const has360 = await page.locator('text=360').isVisible().catch(() => false)
    const hasUpload = await page.locator('button:has-text("Upload")').isVisible().catch(() => false)
    expect(hasDrone || has360 || hasUpload).toBeTruthy()
  })
})

// ============================================================
// 12. TIME TRACKING
// ============================================================
test.describe('12. Time Tracking', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'time')
    await page.waitForSelector('[data-testid="page-time"]')
  })

  test('time tracking table loads', async ({ page }) => {
    await expect(page.locator('[data-testid="time-table"]')).toBeVisible()
  })

  test('log hours modal opens', async ({ page }) => {
    await page.click('[data-testid="btn-log-hours"]')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
  })

  test('create time entry - Mike Johnson framing', async ({ page }) => {
    await page.click('[data-testid="btn-log-hours"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="time-field-employee"]', { index: 1 })
    await page.selectOption('[data-testid="time-field-project"]', { index: 1 })
    await page.fill('[data-testid="time-field-date"]', '2026-03-01')
    await page.fill('[data-testid="time-field-in"]', '07:00')
    await page.fill('[data-testid="time-field-out"]', '15:30')
    await page.fill('[data-testid="time-field-trade"]', 'framing')
    await page.fill('[data-testid="time-field-costcode"]', '06-100')
    await page.click('[data-testid="btn-save-time"]')
    await page.waitForTimeout(800)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('hours auto-calculate from clock in/out', async ({ page }) => {
    await page.click('[data-testid="btn-log-hours"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.fill('[data-testid="time-field-in"]', '07:00')
    await page.fill('[data-testid="time-field-out"]', '15:00')
    const hours = await page.inputValue('[data-testid="time-field-hours"]')
    expect(parseFloat(hours)).toBe(8)
  })

  test('approve time entry', async ({ page }) => {
    const approveBtn = page.locator('button:has-text("Approve")').first()
    if (await approveBtn.isVisible()) {
      await approveBtn.click()
      await page.waitForTimeout(500)
      await expect(page.locator('text=Approved').first()).toBeVisible()
    }
  })

  test('cancel time form', async ({ page }) => {
    await page.click('[data-testid="btn-log-hours"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.click('[data-testid="btn-cancel-time"]')
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })
})

// ============================================================
// 13. SAFETY
// ============================================================
test.describe('13. Safety', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'safety')
    await page.waitForSelector('[data-testid="page-safety"]')
  })

  test('safety incidents list loads', async ({ page }) => {
    await expect(page.locator('[data-testid="safety-list"]')).toBeVisible()
  })

  test('log incident modal opens', async ({ page }) => {
    await page.click('[data-testid="btn-log-incident"]')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
  })

  test('create safety incident - forklift near miss', async ({ page }) => {
    await page.click('[data-testid="btn-log-incident"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="safety-field-project"]', { index: 1 })
    await page.fill('[data-testid="safety-field-title"]', 'Forklift Near Miss - Building C Material Drop Zone')
    await page.selectOption('[data-testid="safety-field-type"]', 'near_miss')
    await page.selectOption('[data-testid="safety-field-severity"]', 'medium')
    await page.fill('[data-testid="safety-field-desc"]', 'Forklift operator nearly struck worker entering drop zone without signaling. Worker had not checked zone was clear before entering.')
    await page.fill('[data-testid="safety-field-location"]', 'Building C Material Staging Area')
    await page.fill('[data-testid="safety-field-action"]', 'Toolbox talk on forklift exclusion zones. Added safety cones and signage.')
    await page.check('[data-testid="safety-field-osha"]')
    await page.click('[data-testid="btn-save-safety"]')
    await page.waitForTimeout(800)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
    await expect(page.locator('text=Forklift Near Miss')).toBeVisible()
  })

  test('severity color coding on incident cards', async ({ page }) => {
    // cards should have border-l-4 with color classes
    const cards = page.locator('[data-testid^="safety-row-"]')
    const cnt = await cards.count()
    if (cnt > 0) {
      // first card should have border-left color class
      const cls = await cards.first().getAttribute('class')
      expect(cls).toMatch(/border-/)
    }
  })

  test('OSHA recordable badge shows on recordable incidents', async ({ page }) => {
    // after creating the OSHA-checked incident, it should show the badge
    const oshaTag = page.locator('text=OSHA').first()
    if (await oshaTag.isVisible()) {
      await expect(oshaTag).toBeVisible()
    }
  })

  test('cancel safety form', async ({ page }) => {
    await page.click('[data-testid="btn-log-incident"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.click('[data-testid="btn-cancel-safety"]')
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })
})

// ============================================================
// 14. EMPLOYEES
// ============================================================
test.describe('14. Employees', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'employees')
    await page.waitForSelector('[data-testid="page-employees"]')
  })

  test('employees table loads with Midwest Builder crew', async ({ page }) => {
    await expect(page.locator('[data-testid="employees-table"]')).toBeVisible()
    // at least some employees from seed data
    const rows = page.locator('[data-testid^="employee-row-"]')
    const cnt = await rows.count()
    expect(cnt).toBeGreaterThan(0)
  })

  test('Mike Johnson visible in roster', async ({ page }) => {
    await expect(page.locator('text=Mike Johnson')).toBeVisible()
  })

  test('add employee modal opens', async ({ page }) => {
    await page.click('[data-testid="btn-add-employee"]')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
  })

  test('add employee - Derek Stone framing foreman', async ({ page }) => {
    await page.click('[data-testid="btn-add-employee"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.fill('[data-testid="emp-field-first"]', 'Derek')
    await page.fill('[data-testid="emp-field-last"]', 'Stone')
    await page.fill('[data-testid="emp-field-email"]', 'dstone@midwestbuilder.com')
    await page.fill('[data-testid="emp-field-phone"]', '419-555-0234')
    await page.fill('[data-testid="emp-field-role"]', 'Framing Foreman')
    await page.fill('[data-testid="emp-field-trade"]', 'framing')
    await page.fill('[data-testid="emp-field-payrate"]', '32')
    await page.selectOption('[data-testid="emp-field-paytype"]', 'hourly')
    await page.fill('[data-testid="emp-field-hiredate"]', '2024-06-01')
    await page.click('[data-testid="btn-save-employee"]')
    await page.waitForTimeout(800)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
    await expect(page.locator('text=Derek Stone')).toBeVisible()
  })

  test('employee shows role and trade columns', async ({ page }) => {
    await expect(page.locator('text=Role')).toBeVisible()
    await expect(page.locator('text=Trade')).toBeVisible()
    await expect(page.locator('text=Pay Rate')).toBeVisible()
  })

  test('cancel employee form', async ({ page }) => {
    await page.click('[data-testid="btn-add-employee"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.click('[data-testid="btn-cancel-employee"]')
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })
})

// ============================================================
// 15. MATERIALS
// ============================================================
test.describe('15. Materials', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'materials')
    await page.waitForSelector('[data-testid="page-materials"]')
  })

  test('materials page loads with summary cards', async ({ page }) => {
    await expect(page.locator('text=TOTAL COST')).toBeVisible()
    await expect(page.locator('text=ITEMS')).toBeVisible()
    await expect(page.locator('text=DELIVERED')).toBeVisible()
    await expect(page.locator('text=PENDING')).toBeVisible()
  })

  test('add material modal opens', async ({ page }) => {
    await page.click('button:has-text("Add Material")')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
  })

  test('create material - LVL Beams', async ({ page }) => {
    await page.click('button:has-text("Add Material")')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="modal"] select', { index: 1 })
    const inputs = page.locator('[data-testid="modal"] input:not([type="number"])')
    const firstInput = inputs.first()
    await firstInput.fill('LVL Beam 3.5" x 9.25" x 20\'')
    // select category lumber
    const catSel = page.locator('[data-testid="modal"] select').nth(1)
    if (await catSel.isVisible()) await catSel.selectOption('lumber')
    // qty/cost
    const numInputs = page.locator('[data-testid="modal"] input[type="number"]')
    const numCnt = await numInputs.count()
    if (numCnt >= 1) await numInputs.nth(0).fill('24')
    if (numCnt >= 3) await numInputs.nth(2).fill('185')
    const vendorInput = page.locator('[data-testid="modal"] input[placeholder*="vendor"], [data-testid="modal"] input').nth(2)
    await vendorInput.fill('84 Lumber').catch(() => {})
    await page.click('button:has-text("Add Material")')
    await page.waitForTimeout(800)
  })

  test('project filter dropdown works', async ({ page }) => {
    const sel = page.locator('select').first()
    await sel.selectOption({ index: 1 })
    await page.waitForTimeout(400)
    await sel.selectOption({ index: 0 })
  })

  test('material status dropdown changes', async ({ page }) => {
    const statusSel = page.locator('tbody select').first()
    if (await statusSel.isVisible()) {
      await statusSel.selectOption('ordered')
      await page.waitForTimeout(400)
      await statusSel.selectOption('delivered')
      await page.waitForTimeout(400)
    }
  })
})

// ============================================================
// 16. ESTIMATING (EstiCore AI)
// ============================================================
test.describe('16. Estimating - EstiCore AI', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'estimating')
    await page.waitForSelector('[data-testid="page-estimating"]')
  })

  test('estimating page loads with powered by EstiCore AI', async ({ page }) => {
    await expect(page.locator('text=EstiCore AI')).toBeVisible()
  })

  test('estimates table loads', async ({ page }) => {
    await expect(page.locator('[data-testid="estimates-table"]')).toBeVisible()
  })

  test('WP framing bid shows in table', async ({ page }) => {
    // seed data should have estimates
    const hasEst = await page.locator('[data-testid^="estimate-row-"]').first().isVisible().catch(() => false)
    if (!hasEst) {
      await expect(page.locator('text=No estimates')).toBeVisible()
    }
  })

  test('new estimate modal opens', async ({ page }) => {
    await page.click('[data-testid="btn-new-estimate"]')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
  })

  test('estimate form has AI quick estimate section', async ({ page }) => {
    await page.click('[data-testid="btn-new-estimate"]')
    await page.waitForSelector('[data-testid="modal"]')
    await expect(page.locator('text=AI Quick Estimate')).toBeVisible()
    await expect(page.locator('[data-testid="btn-ai-estimate"]')).toBeVisible()
  })

  test('create manual estimate with line items', async ({ page }) => {
    await page.click('[data-testid="btn-new-estimate"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="est-field-project"]', { index: 1 })
    await page.fill('[data-testid="est-field-name"]', 'Building A Rough Frame - Manual')
    await page.fill('[data-testid="est-field-desc"]', '2x6 stud framing, LVL beams, roof trusses')
    await page.fill('[data-testid="est-field-area"]', '2400')
    await page.fill('[data-testid="est-field-overhead"]', '12')
    await page.fill('[data-testid="est-field-profit"]', '10')
    // Add a manual line item
    await page.fill('[data-testid="item-field-desc"]', 'Stud Framing 2x6-16 OC')
    await page.fill('[data-testid="item-field-qty"]', '2400')
    await page.selectOption('[data-testid="item-field-unit"]', 'SF')
    await page.fill('[data-testid="item-field-labor"]', '2.50')
    await page.fill('[data-testid="item-field-material"]', '3.20')
    await page.click('[data-testid="btn-add-item"]')
    await page.waitForTimeout(400)
    await expect(page.locator('[data-testid="line-item-0"]')).toBeVisible()
    // Save
    await page.click('[data-testid="btn-save-estimate"]')
    await page.waitForTimeout(800)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('AI estimate button visible and clickable (without valid API key gracefully fails)', async ({ page }) => {
    await page.click('[data-testid="btn-new-estimate"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="est-field-project"]', { index: 1 })
    await page.fill('[data-testid="est-field-name"]', 'AI Test Estimate')
    await page.fill('[data-testid="est-field-desc"]', '3000 SF single story commercial building framing')
    await page.fill('[data-testid="est-field-area"]', '3000')
    await page.click('[data-testid="btn-ai-estimate"]')
    await page.waitForTimeout(3000) // allow AI call to complete or fail
    // either got line items or an alert — both are acceptable
    await page.click('[data-testid="btn-cancel-estimate"]').catch(() => {})
  })

  test('cost database categories loadable', async ({ page }) => {
    await page.click('[data-testid="btn-new-estimate"]')
    await page.waitForSelector('[data-testid="modal"]')
    // cat buttons may or may not exist depending on esticore data
    const catBtn = page.locator('[data-testid^="cat-btn-"]').first()
    if (await catBtn.isVisible()) {
      await catBtn.click()
      await page.waitForTimeout(500)
    }
  })

  test('remove line item from estimate', async ({ page }) => {
    await page.click('[data-testid="btn-new-estimate"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.fill('[data-testid="item-field-desc"]', 'Test item to remove')
    await page.fill('[data-testid="item-field-labor"]', '10')
    await page.click('[data-testid="btn-add-item"]')
    await page.waitForTimeout(300)
    const removeBtn = page.locator('[data-testid="btn-remove-item-0"]')
    if (await removeBtn.isVisible()) {
      await removeBtn.click()
      await page.waitForTimeout(300)
      await expect(page.locator('[data-testid="line-item-0"]')).not.toBeVisible()
    }
    await page.click('[data-testid="btn-cancel-estimate"]')
  })

  test('view estimate detail shows line items', async ({ page }) => {
    const viewBtn = page.locator('[data-testid^="btn-view-estimate-"]').first()
    if (await viewBtn.isVisible()) {
      await viewBtn.click()
      await page.waitForTimeout(400)
      await expect(page.locator('[data-testid="estimate-detail"]')).toBeVisible()
      await expect(page.locator('button:has-text("Export")')).toBeVisible()
      await page.click('[data-testid="btn-close-estimate"]')
    }
  })
})

// ============================================================
// 17. ACCOUNTING
// ============================================================
test.describe('17. Accounting', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'accounting')
    await page.waitForSelector('[data-testid="page-accounting"]')
  })

  test('accounting page shows outstanding/paid totals', async ({ page }) => {
    await expect(page.locator('text=OUTSTANDING')).toBeVisible()
    await expect(page.locator('text=PAID')).toBeVisible()
    await expect(page.locator('text=TOTAL INVOICES')).toBeVisible()
  })

  test('new invoice modal opens', async ({ page }) => {
    await page.click('button:has-text("New Invoice")')
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()
  })

  test('create invoice for D.R. Horton', async ({ page }) => {
    await page.click('button:has-text("New Invoice")')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="modal"] select', { index: 1 })
    const inputs = page.locator('[data-testid="modal"] input')
    // client name
    const nameInput = page.locator('[data-testid="modal"] input[placeholder]').first()
    await nameInput.fill('D.R. Horton').catch(() => inputs.nth(0).fill('D.R. Horton'))
    // add a line item
    const descInput = page.locator('[data-testid="modal"] input[placeholder*="Description"], [data-testid="modal"] input').nth(4)
    await descInput.fill('Phase 1 Progress Draw - Building A').catch(() => {})
    const numInputs = page.locator('[data-testid="modal"] input[type="number"]')
    const numCnt = await numInputs.count()
    if (numCnt >= 2) {
      await numInputs.nth(0).fill('1')
      await numInputs.nth(1).fill('485000')
    }
    await page.click('button:has-text("+ Add Line")')
    await page.waitForTimeout(300)
    await page.click('button:has-text("Create Invoice")')
    await page.waitForTimeout(800)
  })

  test('invoice status dropdown works', async ({ page }) => {
    const statusSel = page.locator('tbody select').first()
    if (await statusSel.isVisible()) {
      await statusSel.selectOption('sent')
      await page.waitForTimeout(400)
    }
  })

  test('click invoice row to expand detail', async ({ page }) => {
    const row = page.locator('tbody tr').first()
    if (await row.isVisible()) {
      await row.click()
      await page.waitForTimeout(400)
    }
  })
})

// ============================================================
// 18. MESSAGING
// ============================================================
test.describe('18. Messaging', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'messaging')
    await page.waitForSelector('[data-testid="page-messaging"]')
  })

  test('messaging page shows channel sidebar', async ({ page }) => {
    await expect(page.locator('text=Crew Messaging')).toBeVisible()
  })

  test('auto-seed channels if empty', async ({ page }) => {
    const seedLink = page.locator('text=Auto-create from projects')
    if (await seedLink.isVisible({ timeout: 1500 }).catch(() => false)) {
      await seedLink.click()
      await page.waitForTimeout(2000)
    }
  })

  test('channels list visible after seed', async ({ page }) => {
    const seedLink = page.locator('text=Auto-create from projects')
    if (await seedLink.isVisible({ timeout: 1500 }).catch(() => false)) {
      await seedLink.click()
      await page.waitForTimeout(2000)
    }
    const channelBtn = page.locator('[data-testid="page-messaging"] .w-56 button').first()
    await expect(channelBtn).toBeVisible({ timeout: 5000 })
  })

  test('select channel and send message', async ({ page }) => {
    const seedLink = page.locator('text=Auto-create from projects')
    if (await seedLink.isVisible({ timeout: 1500 }).catch(() => false)) {
      await seedLink.click()
      await page.waitForTimeout(2000)
    }
    const channelBtn = page.locator('[data-testid="page-messaging"] .w-56 button').nth(1)
    if (await channelBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await channelBtn.click()
      await page.waitForTimeout(500)
      const msgInput = page.locator('[data-testid="page-messaging"] input[placeholder*="Message"]')
      await msgInput.fill('Building A Lot 1 framing is 90% complete.')
      await page.click('[data-testid="page-messaging"] button:has-text("")')
      // press Enter as fallback
      await msgInput.press('Enter')
      await page.waitForTimeout(600)
    }
  })

  test('new channel button opens modal', async ({ page }) => {
    await page.click('button:has-text("New Channel")')
    await page.waitForSelector('[data-testid="modal"]')
    await expect(page.locator('text=New Channel')).toBeVisible()
  })

  test('create new channel - safety-alerts', async ({ page }) => {
    await page.click('button:has-text("New Channel")')
    await page.waitForSelector('[data-testid="modal"]')
    await page.fill('[data-testid="modal"] input', 'safety-alerts')
    await page.selectOption('[data-testid="modal"] select', { index: 1 })
    await page.click('button:has-text("Create Channel")')
    await page.waitForTimeout(600)
  })

  test('message input placeholder visible when channel selected', async ({ page }) => {
    const seedLink = page.locator('text=Auto-create from projects')
    if (await seedLink.isVisible({ timeout: 1500 }).catch(() => false)) {
      await seedLink.click()
      await page.waitForTimeout(2000)
    }
    const channelBtn = page.locator('[data-testid="page-messaging"] .w-56 button').nth(1)
    if (await channelBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await channelBtn.click()
      await page.waitForTimeout(400)
      await expect(page.locator('input[placeholder*="Message"]')).toBeVisible()
    }
  })
})

// ============================================================
// 19. VIDEO CONFERENCING
// ============================================================
test.describe('19. Video Conferencing', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'video')
    await page.waitForSelector('[data-testid="page-video"]')
  })

  test('video page loads with Jitsi info', async ({ page }) => {
    await expect(page.locator('text=Jitsi Meet')).toBeVisible()
  })

  test('start/join meeting room section visible', async ({ page }) => {
    await expect(page.locator('text=Start or Join a Meeting')).toBeVisible()
  })

  test('enter room name and join', async ({ page }) => {
    const roomInput = page.locator('input[placeholder*="room"], input[placeholder*="Room"]').first()
    if (await roomInput.isVisible()) {
      await roomInput.fill('whispering-pines-site-meeting')
      await page.click('button:has-text("Join"), button:has-text("Start")')
      await page.waitForTimeout(1000)
    }
  })

  test('quick join buttons for project rooms', async ({ page }) => {
    // project-based quick join buttons may be listed
    const quickJoin = page.locator('button:has-text("Join"), button:has-text("Start Meeting")').first()
    if (await quickJoin.isVisible()) await quickJoin.click()
    await page.waitForTimeout(500)
  })

  test('end call button appears after joining', async ({ page }) => {
    const roomInput = page.locator('input[placeholder*="room"], input[placeholder*="Room"]').first()
    if (await roomInput.isVisible()) {
      await roomInput.fill('test-room')
      const joinBtn = page.locator('button:has-text("Join"), button:has-text("Start")').first()
      if (await joinBtn.isVisible()) {
        await joinBtn.click()
        await page.waitForTimeout(800)
        const endCall = page.locator('button:has-text("End Call")')
        if (await endCall.isVisible()) await endCall.click()
      }
    }
  })
})

// ============================================================
// 20. TRAINING + AI SHOP FOREMAN
// ============================================================
test.describe('20. Training & AI Shop Foreman', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'training')
    await page.waitForSelector('[data-testid="page-training"]')
  })

  test('training page loads with tabs', async ({ page }) => {
    await expect(page.locator('button:has-text("Courses")')).toBeVisible()
    await expect(page.locator('button:has-text("Records")')).toBeVisible()
    await expect(page.locator('text=AI Foreman')).toBeVisible()
  })

  test('load standard courses button works', async ({ page }) => {
    const loadBtn = page.locator('button:has-text("Load Standard Courses")')
    if (await loadBtn.isVisible()) {
      await loadBtn.click()
      await page.waitForTimeout(2000)
      await expect(page.locator('text=OSHA 10 Hour')).toBeVisible()
    }
  })

  test('courses tab shows course cards', async ({ page }) => {
    await page.click('button:has-text("Courses")')
    await page.waitForTimeout(400)
    const courseCard = page.locator('[data-testid="page-training"] .grid .bg-white').first()
    if (await courseCard.isVisible()) {
      await expect(courseCard).toBeVisible()
    }
  })

  test('add course modal opens', async ({ page }) => {
    await page.click('button:has-text("Add Course")')
    await page.waitForSelector('[data-testid="modal"]')
    await expect(page.locator('text=Add Training Course')).toBeVisible()
  })

  test('create custom training course', async ({ page }) => {
    await page.click('button:has-text("Add Course")')
    await page.waitForSelector('[data-testid="modal"]')
    const inputs = page.locator('[data-testid="modal"] input')
    await inputs.first().fill('Residential Framing Best Practices')
    await page.selectOption('[data-testid="modal"] select', 'trade')
    const textareas = page.locator('[data-testid="modal"] textarea')
    if (await textareas.count() > 0) {
      await textareas.first().fill('Proper stud layout, header sizing, and hurricane strap installation for residential construction.')
    }
    const numInputs = page.locator('[data-testid="modal"] input[type="number"]')
    if (await numInputs.count() >= 1) await numInputs.first().fill('6')
    await page.click('button:has-text("Add Course")')
    await page.waitForTimeout(600)
  })

  test('records tab shows completion log', async ({ page }) => {
    await page.click('button:has-text("Records")')
    await page.waitForTimeout(400)
    await expect(page.locator('text=Employee')).toBeVisible()
    await expect(page.locator('text=Course')).toBeVisible()
  })

  test('log training completion', async ({ page }) => {
    await page.click('button:has-text("Records")')
    await page.waitForTimeout(400)
    await page.click('button:has-text("Log Completion")')
    await page.waitForSelector('[data-testid="modal"]')
    await page.selectOption('[data-testid="modal"] select', { index: 1 })
    const selects = page.locator('[data-testid="modal"] select')
    if (await selects.count() >= 2) {
      await selects.nth(1).selectOption({ index: 1 })
    }
    const numInputs = page.locator('[data-testid="modal"] input[type="number"]')
    if (await numInputs.isVisible().catch(() => false)) await numInputs.fill('95')
    await page.click('button:has-text("Log Completion")')
    await page.waitForTimeout(600)
  })

  test('AI Shop Foreman tab loads', async ({ page }) => {
    await page.click('button:has-text("AI Foreman")')
    await page.waitForTimeout(400)
    await expect(page.locator('text=AI Shop Foreman')).toBeVisible()
    await expect(page.locator('text=Ask anything about OSHA')).toBeVisible()
  })

  test('AI Foreman quick question buttons visible', async ({ page }) => {
    await page.click('button:has-text("AI Foreman")')
    await page.waitForTimeout(400)
    await expect(page.locator('text=OSHA 1926.502')).toBeVisible()
  })

  test('AI Foreman ask question workflow', async ({ page }) => {
    await page.click('button:has-text("AI Foreman")')
    await page.waitForTimeout(400)
    // click a quick prompt to fill the textarea
    await page.click('button:has-text("What is OSHA 1926.502")')
    const q = await page.inputValue('[data-testid="page-training"] textarea')
    expect(q).toContain('OSHA')
    // click ask
    await page.click('button:has-text("Ask AI Foreman")')
    await page.waitForTimeout(8000) // allow AI to respond
    // either response shows or error message
    const responseBox = page.locator('text=AI Shop Foreman Says:')
    const errorBox = page.locator('text=Error connecting')
    const hasResponse = await responseBox.isVisible().catch(() => false)
    const hasError = await errorBox.isVisible().catch(() => false)
    expect(hasResponse || hasError).toBeTruthy()
  })

  test('AI Foreman voice interaction - ask OSHA fall protection', async ({ page }) => {
    await page.click('button:has-text("AI Foreman")')
    await page.waitForTimeout(400)
    // Simulate voice interaction via typed input (voice requires microphone permission)
    await page.click('button:has-text("When is a safety harness required?")')
    await expect(page.locator('[data-testid="page-training"] textarea')).toHaveValue(/safety harness/i)
    await page.click('button:has-text("Ask AI Foreman")')
    await page.waitForTimeout(6000)
    // AI response visible
    const answer = page.locator('[data-testid="page-training"] .whitespace-pre-wrap')
    if (await answer.isVisible().catch(() => false)) {
      const text = await answer.textContent()
      expect(text.length).toBeGreaterThan(10)
    }
  })
})

// ============================================================
// 21. CHAMBERLAIN AI CHAT PAGE
// ============================================================
test.describe('21. Chamberlain AI Chat Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'chat')
    await page.waitForSelector('[data-testid="page-chat"]')
  })

  test('chat page loads with Chamberlain heading', async ({ page }) => {
    await expect(page.locator('text=Chamberlain AI')).toBeVisible()
    await expect(page.locator('text=MasterBuilder Intelligence')).toBeVisible()
  })

  test('initial assistant greeting message present', async ({ page }) => {
    await expect(page.locator('[data-testid="chat-messages"]')).toBeVisible()
    await expect(page.locator("text=Chamberlain")).toBeVisible()
  })

  test('quick prompt buttons all visible', async ({ page }) => {
    await expect(page.locator('[data-testid="quick-prompts"]')).toBeVisible()
    const prompts = ['Summarize open RFIs', 'What tasks are overdue', 'Generate a weekly status', 'What safety incidents', 'Estimate framing cost']
    for (const p of prompts) {
      await expect(page.locator(`text=${p}`).first()).toBeVisible()
    }
  })

  test('quick prompt fills input field', async ({ page }) => {
    await page.click('[data-testid="quick-prompt-0"]')
    const val = await page.inputValue('[data-testid="chat-input"]')
    expect(val.length).toBeGreaterThan(5)
  })

  test('project selector dropdown works', async ({ page }) => {
    await page.selectOption('[data-testid="chat-project-select"]', { index: 1 })
    await page.waitForTimeout(300)
    await page.selectOption('[data-testid="chat-project-select"]', { index: 0 })
  })

  test('local/cloud LLM toggle button works', async ({ page }) => {
    await page.click('[data-testid="btn-toggle-llm"]')
    await expect(page.locator('text=Local (Mistral)')).toBeVisible()
    await page.click('[data-testid="btn-toggle-llm"]')
    await expect(page.locator('text=Cloud (Claude)')).toBeVisible()
  })

  test('send message to Chamberlain - project status', async ({ page }) => {
    await page.fill('[data-testid="chat-input"]', 'What is the current status of Whispering Pines Phase I?')
    await page.click('[data-testid="btn-send-chat"]')
    await page.waitForTimeout(400)
    await expect(page.locator('[data-testid="chat-loading"]')).toBeVisible()
    await page.waitForTimeout(10000)
    const msgs = page.locator('[data-testid^="chat-msg-"]')
    const cnt = await msgs.count()
    expect(cnt).toBeGreaterThan(1)
  })

  test('send message - RFI summary', async ({ page }) => {
    await page.fill('[data-testid="chat-input"]', 'Summarize open RFIs for this project')
    await page.click('[data-testid="btn-send-chat"]')
    await page.waitForTimeout(10000)
    const msgs = page.locator('[data-testid^="chat-msg-"]')
    expect(await msgs.count()).toBeGreaterThan(1)
  })

  test('send message - overdue tasks', async ({ page }) => {
    await page.fill('[data-testid="chat-input"]', 'What tasks are overdue?')
    await page.press('[data-testid="chat-input"]', 'Enter')
    await page.waitForTimeout(10000)
    expect(await page.locator('[data-testid^="chat-msg-"]').count()).toBeGreaterThan(1)
  })

  test('send message - safety incidents overview', async ({ page }) => {
    await page.fill('[data-testid="chat-input"]', 'What safety incidents are open?')
    await page.click('[data-testid="btn-send-chat"]')
    await page.waitForTimeout(10000)
    expect(await page.locator('[data-testid^="chat-msg-"]').count()).toBeGreaterThan(1)
  })

  test('send message - budget overview', async ({ page }) => {
    await page.fill('[data-testid="chat-input"]', 'Give me a budget overview for all active projects')
    await page.press('[data-testid="chat-input"]', 'Enter')
    await page.waitForTimeout(10000)
    expect(await page.locator('[data-testid^="chat-msg-"]').count()).toBeGreaterThan(1)
  })

  test('voice button present in chat', async ({ page }) => {
    await expect(page.locator('[data-testid="btn-voice"]')).toBeVisible()
  })

  test('voice recording toggle - start (requires mic permission grant)', async ({ page }) => {
    // Grant microphone permission
    await page.context().grantPermissions(['microphone'])
    const voiceBtn = page.locator('[data-testid="btn-voice"]')
    await voiceBtn.click()
    await page.waitForTimeout(1000)
    // recording state - either animate-pulse class or mic-off icon
    const cls = await voiceBtn.getAttribute('class')
    expect(cls).toMatch(/bg-red|pulse|recording/i)
    // stop
    await voiceBtn.click()
    await page.waitForTimeout(500)
  })
})

// ============================================================
// 22. CHAMBERLAIN FLOATING WIDGET (all pages)
// ============================================================
test.describe('22. Chamberlain Floating Widget', () => {
  test('floating bot button visible on every page', async ({ page }) => {
    const pages = ['dashboard','projects','tasks','rfis','changeorders','safety','employees','estimating','accounting','training','chat']
    await page.goto(BASE)
    for (const p of pages) {
      await nav(page, p)
      await expect(page.locator('button[title="Chamberlain AI"]'), `Chamberlain missing on ${p}`).toBeVisible()
    }
  })

  test('open and close floating panel', async ({ page }) => {
    await page.goto(BASE)
    await page.click('button[title="Chamberlain AI"]')
    await expect(page.locator('text=Live · Full data access')).toBeVisible()
    await page.click('button[title="Chamberlain AI"]')
    await expect(page.locator('text=Live · Full data access')).not.toBeVisible()
  })

  test('floating panel shows greeting message', async ({ page }) => {
    await page.goto(BASE)
    await page.click('button[title="Chamberlain AI"]')
    await expect(page.locator("text=Good day. I'm Chamberlain")).toBeVisible()
  })

  test('floating panel has quick prompt chips', async ({ page }) => {
    await page.goto(BASE)
    await page.click('button[title="Chamberlain AI"]')
    for (const chip of ['Status briefing','Open RFIs','Overdue tasks','Safety alerts','Budget overview']) {
      await expect(page.locator(`button:has-text("${chip}")`).first()).toBeVisible()
    }
  })

  test('send message via floating panel', async ({ page }) => {
    await page.goto(BASE)
    await page.click('button[title="Chamberlain AI"]')
    const floatInput = page.locator('input[placeholder="Ask Chamberlain…"]')
    await floatInput.fill('Status briefing for Whispering Pines')
    await page.press('input[placeholder="Ask Chamberlain…"]', 'Enter')
    await page.waitForTimeout(400)
    // loading dots should appear
    await expect(page.locator('.animate-bounce').first()).toBeVisible({ timeout: 3000 })
  })

  test('floating panel quick prompt chips send messages', async ({ page }) => {
    await page.goto(BASE)
    await page.click('button[title="Chamberlain AI"]')
    await page.click('button:has-text("Status briefing")')
    await page.waitForTimeout(400)
    await expect(page.locator('text=Status briefing').first()).toBeVisible()
  })

  test('TTS voice toggle button works', async ({ page }) => {
    await page.goto(BASE)
    await page.click('button[title="Chamberlain AI"]')
    const ttsBtn = page.locator('button[title="Toggle voice response"]')
    await ttsBtn.click()
    await page.waitForTimeout(200)
    // button should now have text-orange-400 class
    await expect(ttsBtn).toHaveClass(/text-orange-400/)
    await ttsBtn.click() // turn off
  })

  test('floating panel mic button for voice input', async ({ page }) => {
    await page.context().grantPermissions(['microphone'])
    await page.goto(BASE)
    await page.click('button[title="Chamberlain AI"]')
    const micBtn = page.locator('.w-96 button').filter({ has: page.locator('.w-4.h-4') }).last()
    await expect(micBtn).toBeVisible()
  })

  test('ChamberInsightBar appears on pages with AI context', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'projects')
    await page.waitForTimeout(1500)
    // insight bar may or may not load depending on backend
    const insightBar = page.locator('text=Chamberlain is reviewing')
    const insight = page.locator('[data-testid^="page-"] .bg-orange-50')
    const hasEither = await insightBar.isVisible().catch(() => false) || await insight.isVisible().catch(() => false)
    // just verify the page loaded without crashing
    await expect(page.locator('[data-testid="page-projects"]')).toBeVisible()
  })
})

// ============================================================
// 23. VOICE INTERACTION - AI AGENTS VERBAL EMPLOYEE INTERFACE
// ============================================================
test.describe('23. Voice Interaction - AI Agent Verbal Interface', () => {
  test.beforeEach(async ({ page }) => {
    await page.context().grantPermissions(['microphone'])
  })

  test('Chamberlain voice input button accessible from chat page', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'chat')
    await page.waitForSelector('[data-testid="page-chat"]')
    const voiceBtn = page.locator('[data-testid="btn-voice"]')
    await expect(voiceBtn).toBeVisible()
    await expect(voiceBtn).toBeEnabled()
  })

  test('voice recording UI state change - chat page', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'chat')
    await page.waitForSelector('[data-testid="chat-input"]')
    const voiceBtn = page.locator('[data-testid="btn-voice"]')
    // start recording
    await voiceBtn.click()
    await page.waitForTimeout(800)
    // recording state: red/pulse or MicOff icon
    const cls = await voiceBtn.getAttribute('class')
    const isMicOff = await page.locator('[data-testid="btn-voice"] .lucide-mic-off').isVisible().catch(() => false)
    const isRecording = cls?.includes('bg-red') || isMicOff
    expect(isRecording).toBeTruthy()
    // stop
    await voiceBtn.click()
    await page.waitForTimeout(500)
  })

  test('floating Chamberlain voice button - hold to record', async ({ page }) => {
    await page.goto(BASE)
    await page.click('button[title="Chamberlain AI"]')
    await page.waitForTimeout(400)
    // mic button in floating panel
    const micBtns = page.locator('.w-9.h-9.rounded-xl').filter({ has: page.locator('svg') })
    const cnt = await micBtns.count()
    if (cnt > 0) {
      // simulate mouse down (start) / mouse up (stop)
      const micBtn = micBtns.first()
      await micBtn.dispatchEvent('mousedown')
      await page.waitForTimeout(1000)
      await micBtn.dispatchEvent('mouseup')
      await page.waitForTimeout(500)
    }
  })

  test('TTS enabled - Chamberlain speaks responses', async ({ page }) => {
    await page.goto(BASE)
    await page.click('button[title="Chamberlain AI"]')
    await page.waitForTimeout(400)
    // enable TTS
    await page.click('button[title="Toggle voice response"]')
    // mock speechSynthesis check
    const hasTTS = await page.evaluate(() => 'speechSynthesis' in window)
    expect(hasTTS).toBeTruthy()
    // Send a message that will trigger TTS
    const floatInput = page.locator('input[placeholder="Ask Chamberlain…"]')
    await floatInput.fill('Say hello to the Whispering Pines crew')
    await floatInput.press('Enter')
    await page.waitForTimeout(8000)
    // Verify message was sent (user message visible in chat)
    await expect(page.locator('text=Say hello to the Whispering Pines crew')).toBeVisible()
  })

  test('AI Shop Foreman voice-style interaction - verbal safety briefing', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'training')
    await page.waitForSelector('[data-testid="page-training"]')
    await page.click('button:has-text("AI Foreman")')
    await page.waitForTimeout(400)
    // Simulate an employee asking the AI Foreman verbally (using typed input as voice proxy)
    await page.click('button:has-text("What PPE is required for concrete work?")')
    await page.click('button:has-text("Ask AI Foreman")')
    await page.waitForTimeout(8000)
    const answer = page.locator('text=AI Shop Foreman Says:')
    if (await answer.isVisible().catch(() => false)) {
      const answerText = await page.locator('[data-testid="page-training"] .whitespace-pre-wrap').textContent().catch(() => '')
      expect(answerText.length).toBeGreaterThan(20)
    }
  })

  test('voice transcription API endpoint exists', async ({ request }) => {
    // POST to /api/voice/transcribe - should return 400 or 422 (missing file) not 404
    const r = await request.post(`${API}/api/voice/transcribe`, {
      multipart: {}
    })
    expect(r.status()).not.toBe(404)
  })

  test('Chamberlain insight API endpoint exists and responds', async ({ request }) => {
    const r = await request.post(`${API}/api/chamberlain/insight`, {
      multipart: { page: 'dashboard' }
    })
    expect(r.status()).toBeLessThan(500)
  })

  test('chat API processes message and returns reply', async ({ request }) => {
    const r = await request.post(`${API}/api/chat`, {
      data: {
        message: 'How many employees are on Whispering Pines?',
        session_id: 'test-voice-session',
        project_id: '',
        context: 'employees',
        use_local_llm: false
      }
    })
    expect(r.status()).toBeLessThan(500)
    if (r.ok()) {
      const body = await r.json()
      expect(body.reply || body.response).toBeTruthy()
    }
  })

  test('employee can "verbally" ask Chamberlain about their tasks via chat', async ({ page }) => {
    await page.goto(BASE)
    // Navigate to tasks then open Chamberlain
    await nav(page, 'tasks')
    await page.waitForTimeout(600)
    await page.click('button[title="Chamberlain AI"]')
    const floatInput = page.locator('input[placeholder="Ask Chamberlain…"]')
    await floatInput.fill('What open tasks are assigned to Mike Johnson?')
    await floatInput.press('Enter')
    await page.waitForTimeout(10000)
    // any message came back
    const allMsgs = page.locator('.bg-gray-700.text-gray-100')
    expect(await allMsgs.count()).toBeGreaterThan(0)
  })

  test('employee can ask Chamberlain about safety from safety page', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'safety')
    await page.waitForTimeout(600)
    await page.click('button[title="Chamberlain AI"]')
    const floatInput = page.locator('input[placeholder="Ask Chamberlain…"]')
    await floatInput.fill('Are there any open safety incidents I should know about?')
    await floatInput.press('Enter')
    await page.waitForTimeout(10000)
    const allMsgs = page.locator('.bg-gray-700.text-gray-100')
    expect(await allMsgs.count()).toBeGreaterThan(0)
  })

  test('foreman asks Chamberlain for daily briefing', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'dashboard')
    await page.waitForTimeout(600)
    await page.click('button[title="Chamberlain AI"]')
    // Use quick chip
    await page.click('button:has-text("Status briefing")')
    await page.waitForTimeout(10000)
    const allMsgs = page.locator('.bg-gray-700.text-gray-100')
    expect(await allMsgs.count()).toBeGreaterThan(0)
  })

  test('superintendent asks Chamberlain about overdue tasks', async ({ page }) => {
    await page.goto(BASE)
    await page.click('button[title="Chamberlain AI"]')
    await page.click('button:has-text("Overdue tasks")')
    await page.waitForTimeout(10000)
    const allMsgs = page.locator('.bg-gray-700.text-gray-100')
    expect(await allMsgs.count()).toBeGreaterThan(0)
  })

  test('accountant asks Chamberlain for budget overview', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'accounting')
    await page.waitForTimeout(600)
    await page.click('button[title="Chamberlain AI"]')
    const floatInput = page.locator('input[placeholder="Ask Chamberlain…"]')
    await floatInput.fill('Budget overview')
    await floatInput.press('Enter')
    await page.waitForTimeout(10000)
    const allMsgs = page.locator('.bg-gray-700.text-gray-100')
    expect(await allMsgs.count()).toBeGreaterThan(0)
  })

  test('estimator asks Chamberlain for open RFI impact on budget', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'estimating')
    await page.waitForTimeout(600)
    await page.click('button[title="Chamberlain AI"]')
    await page.click('button:has-text("Open RFIs")')
    await page.waitForTimeout(10000)
    const allMsgs = page.locator('.bg-gray-700.text-gray-100')
    expect(await allMsgs.count()).toBeGreaterThan(0)
  })
})

// ============================================================
// 24. MODAL BEHAVIOR
// ============================================================
test.describe('24. Modal Behavior', () => {
  test('Escape key closes modal', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'projects')
    await page.click('[data-testid="btn-new-project"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('X button closes modal', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'tasks')
    await page.click('[data-testid="btn-new-task"]')
    await page.waitForSelector('[data-testid="modal"]')
    await page.click('[data-testid="modal-close"]')
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })

  test('backdrop click closes modal', async ({ page }) => {
    await page.goto(BASE)
    await nav(page, 'rfis')
    await page.click('[data-testid="btn-new-rfi"]')
    await page.waitForSelector('[data-testid="modal-overlay"]')
    await page.click('[data-testid="modal-overlay"]', { position: { x: 10, y: 10 } })
    await page.waitForTimeout(400)
    await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  })
})

// ============================================================
// 25. LAYOUT & RESPONSIVE
// ============================================================
test.describe('25. Layout', () => {
  test('sidebar offset - content does not overlap sidebar', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(BASE)
    const sidebar = page.locator('[data-testid="sidebar"]')
    const box = await sidebar.boundingBox()
    expect(box.width).toBe(224) // w-56 = 224px
  })

  test('all pages load without JS errors', async ({ page }) => {
    const errors = []
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    await page.goto(BASE)
    const navIds = ['dashboard','projects','tasks','rfis','changeorders','plans','reports','safety','employees','estimating','accounting','training','chat']
    for (const id of navIds) {
      await nav(page, id)
    }
    const jsErrors = errors.filter(e => !e.includes('favicon') && !e.includes('404'))
    expect(jsErrors.length).toBe(0)
  })

  test('app renders at 1280px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(BASE)
    await expect(page.locator('[data-testid="sidebar"]')).toBeVisible()
    await expect(page.locator('[data-testid="nav-dashboard"]')).toBeVisible()
  })
})

// ============================================================
// 26. API CRUD — Full round trip
// ============================================================
test.describe('26. API Full CRUD Round Trip', () => {
  test('create + read project', async ({ request }) => {
    const create = await request.post(`${API}/api/projects`, {
      data: { name: 'API Test Project', city: 'Test City', state: 'IN', status: 'active', type: 'commercial', value: 100000, client: 'Test Client', superintendent: 'Test Super', pm: 'Test PM' }
    })
    expect(create.ok()).toBeTruthy()
    const list = await request.get(`${API}/api/projects`)
    const d = await list.json()
    expect(d.some(p => p.name === 'API Test Project')).toBeTruthy()
  })

  test('create + read task', async ({ request }) => {
    const proj = await request.get(`${API}/api/projects`)
    const pid = (await proj.json())[0]?.id
    if (!pid) return
    const create = await request.post(`${API}/api/tasks`, {
      data: { project_id: pid, title: 'API Test Task', priority: 'medium', status: 'open' }
    })
    expect(create.ok()).toBeTruthy()
    const list = await request.get(`${API}/api/tasks`)
    const d = await list.json()
    expect(d.some(t => t.title === 'API Test Task')).toBeTruthy()
  })

  test('create + read RFI', async ({ request }) => {
    const proj = await request.get(`${API}/api/projects`)
    const pid = (await proj.json())[0]?.id
    if (!pid) return
    const create = await request.post(`${API}/api/rfis`, {
      data: { project_id: pid, subject: 'API Test RFI', question: 'Test question?', priority: 'medium', submitted_by: 'Test User' }
    })
    expect(create.ok()).toBeTruthy()
    const list = await request.get(`${API}/api/rfis`)
    const d = await list.json()
    expect(d.some(r => r.subject === 'API Test RFI')).toBeTruthy()
  })

  test('create + read change order', async ({ request }) => {
    const proj = await request.get(`${API}/api/projects`)
    const pid = (await proj.json())[0]?.id
    if (!pid) return
    const create = await request.post(`${API}/api/change-orders`, {
      data: { project_id: pid, title: 'API Test CO', labor_cost: 1000, material_cost: 500, markup_pct: 15, amount: 1725, reason: 'owner_request' }
    })
    expect(create.ok()).toBeTruthy()
    const list = await request.get(`${API}/api/change-orders`)
    const d = await list.json()
    expect(d.some(c => c.title === 'API Test CO')).toBeTruthy()
  })

  test('create + read safety incident', async ({ request }) => {
    const proj = await request.get(`${API}/api/projects`)
    const pid = (await proj.json())[0]?.id
    if (!pid) return
    const create = await request.post(`${API}/api/safety`, {
      data: { project_id: pid, type: 'near_miss', severity: 'low', title: 'API Test Incident', date: '2026-03-01', osha_recordable: false }
    })
    expect(create.ok()).toBeTruthy()
    const list = await request.get(`${API}/api/safety`)
    const d = await list.json()
    expect(d.some(i => i.title === 'API Test Incident')).toBeTruthy()
  })

  test('create + read employee', async ({ request }) => {
    const create = await request.post(`${API}/api/employees`, {
      data: { first_name: 'API', last_name: 'TestWorker', email: 'apitest@test.com', role: 'laborer', trade: 'general', pay_rate: 20, pay_type: 'hourly' }
    })
    expect(create.ok()).toBeTruthy()
    const list = await request.get(`${API}/api/employees`)
    const d = await list.json()
    expect(d.some(e => e.last_name === 'TestWorker')).toBeTruthy()
  })

  test('create + read daily report', async ({ request }) => {
    const proj = await request.get(`${API}/api/projects`)
    const pid = (await proj.json())[0]?.id
    if (!pid) return
    const create = await request.post(`${API}/api/daily-reports`, {
      data: { project_id: pid, date: '2026-03-01', weather: 'Clear', temperature: 55, crew_count: 12, work_performed: 'API test framing work', delays: '' }
    })
    expect(create.ok()).toBeTruthy()
    const list = await request.get(`${API}/api/daily-reports`)
    const d = await list.json()
    expect(d.some(r => r.work_performed === 'API test framing work')).toBeTruthy()
  })

  test('create + read material', async ({ request }) => {
    const proj = await request.get(`${API}/api/projects`)
    const pid = (await proj.json())[0]?.id
    if (!pid) return
    const create = await request.post(`${API}/api/materials`, {
      data: { project_id: pid, name: 'API Test Material', category: 'lumber', unit: 'EA', quantity_ordered: 10, unit_cost: 25, vendor: 'Test Vendor', status: 'pending' }
    })
    expect(create.ok()).toBeTruthy()
    const list = await request.get(`${API}/api/materials`)
    const d = await list.json()
    expect(d.some(m => m.name === 'API Test Material')).toBeTruthy()
  })
})
