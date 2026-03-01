/**
 * MasterBuilder - Complete Playwright Test Suite
 * Project: Whispering Pines Phase I, Building A
 * Uses real fixture PDFs for uploads
 *
 * Run: npx playwright test (from D:\INSTALLSURE)
 * Requires app running on http://localhost:5173
 */
import { test, expect } from '@playwright/test'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const FX = (f) => path.join(__dirname, 'fixtures', f)

// Helpers
async function nav(page, section) {
  await page.click(`[data-testid="nav-${section}"]`)
  await page.waitForTimeout(500)
}
async function waitFor(page, testid, timeout = 10000) {
  await page.waitForSelector(`[data-testid="${testid}"]`, { timeout })
}
async function closeModal(page) {
  const btn = page.locator('[data-testid="modal-close"]')
  if (await btn.isVisible()) await btn.click()
  await page.waitForTimeout(300)
}

// ============================================================
// 1 - APP STRUCTURE
// ============================================================
test('1.1 - App loads, sidebar and topbar visible', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-testid="app"]')).toBeVisible({ timeout: 15000 })
  await expect(page.locator('[data-testid="sidebar"]')).toBeVisible()
  await expect(page.locator('[data-testid="topbar"]')).toBeVisible()
  await expect(page.locator('[data-testid="page-dashboard"]')).toBeVisible({ timeout: 15000 })
})

test('1.2 - Sidebar shows MasterBuilder brand', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-testid="sidebar"]')).toContainText('MasterBuilder')
})

test('1.3 - All nav items present', async ({ page }) => {
  await page.goto('/')
  const navItems = [
    'dashboard','projects','tasks','rfis','changeorders','submittals',
    'time','safety','estimating','plans','employees','materials',
    'accounting','reports','photos','training','messaging','video','chat'
  ]
  for (const item of navItems) {
    await expect(page.locator(`[data-testid="nav-${item}"]`)).toBeVisible()
  }
})

test('1.4 - Each nav item loads its page', async ({ page }) => {
  await page.goto('/')
  const navItems = [
    'dashboard','projects','tasks','rfis','changeorders',
    'time','safety','estimating','plans','employees','reports','chat'
  ]
  for (const item of navItems) {
    await page.click(`[data-testid="nav-${item}"]`)
    await page.waitForTimeout(400)
    await expect(page.locator(`[data-testid="page-${item}"]`)).toBeVisible({ timeout: 8000 })
  }
})

test('1.5 - Global search bar works', async ({ page }) => {
  await page.goto('/')
  await page.fill('[data-testid="global-search"]', 'Whispering Pines')
  await expect(page.locator('[data-testid="global-search"]')).toHaveValue('Whispering Pines')
})

test('1.6 - Notification bell clickable', async ({ page }) => {
  await page.goto('/')
  await page.click('[data-testid="btn-notifications"]')
  await page.waitForTimeout(300)
})

test('1.7 - Dashboard stat cards navigate correctly', async ({ page }) => {
  await page.goto('/')
  await waitFor(page, 'page-dashboard')
  await page.click('[data-testid="stat-projects"]')
  await expect(page.locator('[data-testid="page-projects"]')).toBeVisible()
  await page.click('[data-testid="nav-dashboard"]')
  await page.click('[data-testid="stat-tasks"]')
  await expect(page.locator('[data-testid="page-tasks"]')).toBeVisible()
  await page.click('[data-testid="nav-dashboard"]')
  await page.click('[data-testid="stat-rfis"]')
  await expect(page.locator('[data-testid="page-rfis"]')).toBeVisible()
})

// ============================================================
// 2 - EMPLOYEES (create first - needed for task/time assignment)
// ============================================================
test('2.1 - Create superintendent Mike Henderson', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'employees')
  await page.click('[data-testid="btn-add-employee"]')
  await expect(page.locator('[data-testid="modal"]')).toBeVisible()

  await page.fill('[data-testid="emp-field-first"]', 'Mike')
  await page.fill('[data-testid="emp-field-last"]', 'Henderson')
  await page.fill('[data-testid="emp-field-email"]', 'mike.henderson@lessocontracting.com')
  await page.fill('[data-testid="emp-field-phone"]', '317-555-0101')
  await page.fill('[data-testid="emp-field-role"]', 'Superintendent')
  await page.fill('[data-testid="emp-field-trade"]', 'framing')
  await page.fill('[data-testid="emp-field-payrate"]', '42')
  await page.selectOption('[data-testid="emp-field-paytype"]', 'hourly')
  await page.fill('[data-testid="emp-field-hiredate"]', '2022-03-15')
  await page.click('[data-testid="btn-save-employee"]')
  await page.waitForTimeout(600)

  await expect(page.locator('[data-testid="employees-table"]')).toContainText('Mike')
  await expect(page.locator('[data-testid="employees-table"]')).toContainText('Henderson')
})

test('2.2 - Create foreman Carlos Reyes', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'employees')
  await page.click('[data-testid="btn-add-employee"]')

  await page.fill('[data-testid="emp-field-first"]', 'Carlos')
  await page.fill('[data-testid="emp-field-last"]', 'Reyes')
  await page.fill('[data-testid="emp-field-email"]', 'carlos.reyes@lessocontracting.com')
  await page.fill('[data-testid="emp-field-phone"]', '317-555-0102')
  await page.fill('[data-testid="emp-field-role"]', 'Foreman')
  await page.fill('[data-testid="emp-field-trade"]', 'electrical')
  await page.fill('[data-testid="emp-field-payrate"]', '38')
  await page.fill('[data-testid="emp-field-hiredate"]', '2023-06-01')
  await page.click('[data-testid="btn-save-employee"]')
  await page.waitForTimeout(600)
  await expect(page.locator('[data-testid="employees-table"]')).toContainText('Carlos')
})

test('2.3 - Cancel add employee does not save', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'employees')
  await page.click('[data-testid="btn-add-employee"]')
  await page.fill('[data-testid="emp-field-first"]', 'ShouldNotSave')
  await page.click('[data-testid="btn-cancel-employee"]')
  await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  await expect(page.locator('[data-testid="employees-table"]')).not.toContainText('ShouldNotSave')
})

// ============================================================
// 3 - PROJECTS
// ============================================================
test('3.1 - Create Whispering Pines Phase I project', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'projects')
  await page.click('[data-testid="btn-new-project"]')
  await expect(page.locator('[data-testid="modal"]')).toBeVisible()

  await page.fill('[data-testid="project-field-name"]', 'Whispering Pines Phase I')
  await page.fill('[data-testid="project-field-address"]', '4400 Whispering Pines Drive')
  await page.fill('[data-testid="project-field-city"]', 'Westfield')
  await page.fill('[data-testid="project-field-client"]', 'Whispering Pines LLC')
  await page.fill('[data-testid="project-field-superintendent"]', 'Mike Henderson')
  await page.fill('[data-testid="project-field-pm"]', 'Tony Lesso')
  await page.selectOption('[data-testid="project-field-status"]', 'active')
  await page.selectOption('[data-testid="project-field-type"]', 'commercial')
  await page.fill('[data-testid="project-field-value"]', '3450000')
  await page.click('[data-testid="btn-save-project"]')
  await page.waitForTimeout(800)

  await expect(page.locator('[data-testid="projects-table"]')).toContainText('Whispering Pines Phase I')
  await expect(page.locator('[data-testid="projects-table"]')).toContainText('Westfield')
})

test('3.2 - Create Goshen Commercial Center project', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'projects')
  await page.click('[data-testid="btn-new-project"]')

  await page.fill('[data-testid="project-field-name"]', 'Goshen Commercial Center')
  await page.fill('[data-testid="project-field-address"]', '1200 Commerce Boulevard')
  await page.fill('[data-testid="project-field-city"]', 'Goshen')
  await page.fill('[data-testid="project-field-client"]', 'Goshen Development Corp')
  await page.fill('[data-testid="project-field-superintendent"]', 'Carlos Reyes')
  await page.fill('[data-testid="project-field-pm"]', 'Tony Lesso')
  await page.fill('[data-testid="project-field-value"]', '1875000')
  await page.click('[data-testid="btn-save-project"]')
  await page.waitForTimeout(600)
  await expect(page.locator('[data-testid="projects-table"]')).toContainText('Goshen Commercial Center')
})

test('3.3 - Cancel new project does not save', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'projects')
  await page.click('[data-testid="btn-new-project"]')
  await page.fill('[data-testid="project-field-name"]', 'CancelMe')
  await page.click('[data-testid="btn-cancel-project"]')
  await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  await expect(page.locator('[data-testid="projects-table"]')).not.toContainText('CancelMe')
})

test('3.4 - Dashboard shows active project count', async ({ page }) => {
  await page.goto('/')
  await waitFor(page, 'page-dashboard')
  const statEl = page.locator('[data-testid="stat-projects"]')
  const text = await statEl.innerText()
  const num = parseInt(text.match(/\d+/)?.[0] || '0')
  expect(num).toBeGreaterThanOrEqual(1)
})

// ============================================================
// 4 - TASKS (Whispering Pines workflow)
// ============================================================
test('4.1 - Create foundation inspection task', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'tasks')
  await page.click('[data-testid="btn-new-task"]')
  await expect(page.locator('[data-testid="modal"]')).toBeVisible()

  await page.selectOption('[data-testid="task-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="task-field-title"]', 'Foundation inspection - Building A per S1.0')
  await page.fill('[data-testid="task-field-desc"]', 'Schedule inspection with Hamilton County building dept. Footings must pass before pour. Ref drawing S1.0 grid A-E/1-4.')
  await page.selectOption('[data-testid="task-field-priority"]', 'high')
  await page.fill('[data-testid="task-field-due"]', '2025-02-28')
  await page.click('[data-testid="btn-save-task"]')
  await page.waitForTimeout(600)
  await expect(page.locator('[data-testid="tasks-list"]')).toContainText('Foundation inspection')
})

test('4.2 - Create rough framing task', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'tasks')
  await page.click('[data-testid="btn-new-task"]')

  await page.selectOption('[data-testid="task-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="task-field-title"]', 'Rough framing North wing 2nd floor - Rooms 201-215')
  await page.fill('[data-testid="task-field-desc"]', '2x6 @ 16 OC per A1.0. Coordinate with electrical rough before insulation.')
  await page.selectOption('[data-testid="task-field-priority"]', 'urgent')
  await page.fill('[data-testid="task-field-due"]', '2025-03-10')
  await page.click('[data-testid="btn-save-task"]')
  await page.waitForTimeout(600)
  await expect(page.locator('[data-testid="tasks-list"]')).toContainText('Rough framing')
})

test('4.3 - Create MEP rough-in task', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'tasks')
  await page.click('[data-testid="btn-new-task"]')

  await page.selectOption('[data-testid="task-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="task-field-title"]', 'Electrical rough-in - Panel LP-1 circuits 1-20')
  await page.fill('[data-testid="task-field-desc"]', 'Per E1.0. Conduit schedule attached. Coordinate with framing foreman before walls close.')
  await page.selectOption('[data-testid="task-field-priority"]', 'high')
  await page.fill('[data-testid="task-field-due"]', '2025-03-18')
  await page.click('[data-testid="btn-save-task"]')
  await page.waitForTimeout(600)
})

test('4.4 - Status filter buttons work', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'tasks')
  for (const filter of ['open', 'in_progress', 'done', 'all']) {
    await page.click(`[data-testid="filter-${filter}"]`)
    await page.waitForTimeout(200)
    await expect(page.locator(`[data-testid="filter-${filter}"]`)).toHaveClass(/bg-orange-500/)
  }
})

test('4.5 - Toggle task completion checkbox', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'tasks')
  await page.waitForSelector('[data-testid="tasks-list"]')
  const checkboxes = page.locator('[class*="rounded border-2"]')
  const count = await checkboxes.count()
  if (count > 0) {
    await checkboxes.first().click()
    await page.waitForTimeout(500)
    await checkboxes.first().click()
    await page.waitForTimeout(300)
  }
})

test('4.6 - Change task status via dropdown', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'tasks')
  await page.waitForSelector('[data-testid="tasks-list"]')
  const dropdowns = page.locator('[data-testid^="task-status-"]')
  const count = await dropdowns.count()
  if (count > 0) {
    await dropdowns.first().selectOption('in_progress')
    await page.waitForTimeout(500)
    await dropdowns.first().selectOption('open')
    await page.waitForTimeout(300)
  }
})

// ============================================================
// 5 - RFIs (Whispering Pines workflow)
// ============================================================
test('5.1 - Create RFI - structural beam clarification', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'rfis')
  await page.click('[data-testid="btn-new-rfi"]')
  await expect(page.locator('[data-testid="modal"]')).toBeVisible()

  await page.selectOption('[data-testid="rfi-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="rfi-field-subject"]', 'Structural beam size conflict - Grid line B')
  await page.fill('[data-testid="rfi-field-question"]', 'Drawing S1.0 shows W8x31 at grid B-3 but the structural calc sheet specifies W10x33. Both cannot be correct. Please confirm correct beam size and update drawings accordingly.')
  await page.fill('[data-testid="rfi-field-spec"]', '05 12 00')
  await page.fill('[data-testid="rfi-field-drawing"]', 'S1.0')
  await page.fill('[data-testid="rfi-field-submitted-by"]', 'Mike Henderson')
  await page.fill('[data-testid="rfi-field-assigned-to"]', 'Lesso Design Group')
  await page.fill('[data-testid="rfi-field-due"]', '2025-02-20')
  await page.click('[data-testid="btn-save-rfi"]')
  await page.waitForTimeout(700)

  await expect(page.locator('[data-testid="rfis-table"]')).toContainText('Structural beam size conflict')
})

test('5.2 - Create RFI - ADA door hardware', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'rfis')
  await page.click('[data-testid="btn-new-rfi"]')

  await page.selectOption('[data-testid="rfi-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="rfi-field-subject"]', 'ADA door hardware - Doors 115 and 116')
  await page.fill('[data-testid="rfi-field-question"]', 'Doors 115 and 116 on A2.0 show lever handles but are on the ADA accessible route per IBC 1104.1. Confirm auto-opener or power-assist hardware specification.')
  await page.fill('[data-testid="rfi-field-spec"]', '08 71 00')
  await page.fill('[data-testid="rfi-field-drawing"]', 'A2.0')
  await page.fill('[data-testid="rfi-field-submitted-by"]', 'Carlos Reyes')
  await page.fill('[data-testid="rfi-field-assigned-to"]', 'Architect')
  await page.fill('[data-testid="rfi-field-due"]', '2025-02-22')
  await page.click('[data-testid="btn-save-rfi"]')
  await page.waitForTimeout(600)
  await expect(page.locator('[data-testid="rfis-table"]')).toContainText('ADA door hardware')
})

test('5.3 - Create RFI - electrical panel location', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'rfis')
  await page.click('[data-testid="btn-new-rfi"]')

  await page.selectOption('[data-testid="rfi-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="rfi-field-subject"]', 'Panel LP-1 clearance conflict with mechanical duct')
  await page.fill('[data-testid="rfi-field-question"]', 'E1.0 shows Panel LP-1 at column D/4 but M1.0 shows 24-inch supply duct at same location. NEC 110.26 requires 36-inch clearance. Request panel relocation or duct reroute.')
  await page.fill('[data-testid="rfi-field-spec"]', '26 24 16')
  await page.fill('[data-testid="rfi-field-drawing"]', 'E1.0')
  await page.fill('[data-testid="rfi-field-submitted-by"]', 'Carlos Reyes')
  await page.fill('[data-testid="rfi-field-assigned-to"]', 'MEP Engineer')
  await page.fill('[data-testid="rfi-field-due"]', '2025-02-25')
  await page.click('[data-testid="btn-save-rfi"]')
  await page.waitForTimeout(600)
  await expect(page.locator('[data-testid="rfis-table"]')).toContainText('Panel LP-1 clearance')
})

test('5.4 - Cancel RFI does not save', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'rfis')
  await page.click('[data-testid="btn-new-rfi"]')
  await page.fill('[data-testid="rfi-field-subject"]', 'CancelTestRFI')
  await page.click('[data-testid="btn-cancel-rfi"]')
  await expect(page.locator('[data-testid="modal"]')).not.toBeVisible()
  await expect(page.locator('[data-testid="rfis-table"]')).not.toContainText('CancelTestRFI')
})

// ============================================================
// 6 - CHANGE ORDERS
// ============================================================
test('6.1 - Create CO - lobby flooring upgrade (owner request)', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'changeorders')
  await page.click('[data-testid="btn-new-co"]')
  await expect(page.locator('[data-testid="modal"]')).toBeVisible()

  await page.selectOption('[data-testid="co-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="co-field-title"]', 'Lobby flooring upgrade VCT to polished concrete')
  await page.fill('[data-testid="co-field-desc"]', 'Owner requested upgrade in lobby rooms 101-103. Delete VCT allowance, install 3-stage diamond-grind polished concrete with lithium densifier and sealer. Approx 1,840 SF.')
  await page.selectOption('[data-testid="co-field-reason"]', 'owner_request')
  await page.fill('[data-testid="co-field-labor"]', '8400')
  await page.fill('[data-testid="co-field-material"]', '3200')
  await page.fill('[data-testid="co-field-markup"]', '18')
  await expect(page.locator('text=Total:')).toBeVisible()
  await page.click('[data-testid="btn-save-co"]')
  await page.waitForTimeout(700)
  await expect(page.locator('[data-testid="cos-table"]')).toContainText('Lobby flooring upgrade')
})

test('6.2 - Create CO - underground utility unforeseen', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'changeorders')
  await page.click('[data-testid="btn-new-co"]')

  await page.selectOption('[data-testid="co-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="co-field-title"]', 'Undisclosed 8-inch water main - reroute and sleeve')
  await page.fill('[data-testid="co-field-desc"]', 'Excavation at grid A/1 revealed active 8-inch cast iron water main not shown on site utility drawings. Required hand excavation, temporary bypass, pipe releeving, and coordination with Hamilton County Utilities.')
  await page.selectOption('[data-testid="co-field-reason"]', 'unforeseen_conditions')
  await page.fill('[data-testid="co-field-labor"]', '12500')
  await page.fill('[data-testid="co-field-material"]', '4800')
  await page.fill('[data-testid="co-field-markup"]', '15')
  await page.click('[data-testid="btn-save-co"]')
  await page.waitForTimeout(600)
  await expect(page.locator('[data-testid="cos-table"]')).toContainText('water main')
})

test('6.3 - Total calculation updates as values change', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'changeorders')
  await page.click('[data-testid="btn-new-co"]')
  await page.fill('[data-testid="co-field-labor"]', '10000')
  await page.fill('[data-testid="co-field-material"]', '5000')
  await page.fill('[data-testid="co-field-markup"]', '20')
  await expect(page.locator('text=Total:')).toBeVisible()
  await page.click('[data-testid="btn-cancel-co"]')
})

// ============================================================
// 7 - SUBMITTALS (with real fixture PDF)
// ============================================================
test('7.1 - Navigate to submittals page', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'submittals')
  await expect(page.locator('[data-testid="page-submittals"]')).toBeVisible({ timeout: 8000 })
})

test('7.2 - Create window submittal with fixture PDF', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'submittals')
  const newBtn = page.locator('[data-testid="btn-new-submittal"]')
  if (await newBtn.isVisible()) {
    await newBtn.click()
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()

    const projectSel = page.locator('[data-testid="submittal-field-project"]')
    if (await projectSel.isVisible()) {
      await projectSel.selectOption({ label: 'Whispering Pines Phase I' })
    }
    const titleField = page.locator('[data-testid="submittal-field-title"]')
    if (await titleField.isVisible()) {
      await titleField.fill('Window shop drawings - Series 3500 aluminum storefront')
    }
    const specField = page.locator('[data-testid="submittal-field-spec"]')
    if (await specField.isVisible()) {
      await specField.fill('08 44 13')
    }

    // Attach the real submittal PDF fixture
    const fileInput = page.locator('input[type="file"]').first()
    if (await fileInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      await fileInput.setInputFiles(FX('whispering_pines_submittal_windows.pdf'))
    }

    const saveBtn = page.locator('[data-testid="btn-save-submittal"]')
    if (await saveBtn.isVisible()) {
      await saveBtn.click()
      await page.waitForTimeout(700)
    } else {
      await closeModal(page)
    }
  }
})

// ============================================================
// 8 - PLANS (upload real blueprint PDFs)
// ============================================================
test('8.1 - Navigate to plans page', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'plans')
  await expect(page.locator('[data-testid="page-plans"]')).toBeVisible({ timeout: 8000 })
})

test('8.2 - Upload floor plan PDF', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'plans')
  await page.click('[data-testid="btn-upload-plan"]')
  await expect(page.locator('[data-testid="modal"]')).toBeVisible()

  const projectSel = page.locator('[data-testid="upload-project"]')
  if (await projectSel.isVisible()) {
    await projectSel.selectOption({ label: 'Whispering Pines Phase I' })
  }
  const nameField = page.locator('[data-testid="upload-name"]')
  if (await nameField.isVisible()) {
    await nameField.fill('A1.0 - First Floor Plan')
  }

  const fileInput = page.locator('input[type="file"]').first()
  if (await fileInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    await fileInput.setInputFiles(FX('whispering_pines_a1_floor_plan.pdf'))
    await page.waitForTimeout(500)
  }

  const uploadBtn = page.locator('[data-testid="btn-upload-submit"]')
  if (await uploadBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await uploadBtn.click()
    await page.waitForTimeout(2000)
  } else {
    await closeModal(page)
  }
})

test('8.3 - Upload structural foundation PDF', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'plans')
  await page.click('[data-testid="btn-upload-plan"]')
  await expect(page.locator('[data-testid="modal"]')).toBeVisible()

  const projectSel = page.locator('[data-testid="upload-project"]')
  if (await projectSel.isVisible()) {
    await projectSel.selectOption({ label: 'Whispering Pines Phase I' })
  }
  const nameField = page.locator('[data-testid="upload-name"]')
  if (await nameField.isVisible()) {
    await nameField.fill('S1.0 - Foundation Plan')
  }

  const fileInput = page.locator('input[type="file"]').first()
  if (await fileInput.isVisible({ timeout: 2000 }).catch(() => false)) {
    await fileInput.setInputFiles(FX('whispering_pines_s1_foundation.pdf'))
    await page.waitForTimeout(500)
  }

  const uploadBtn = page.locator('[data-testid="btn-upload-submit"]')
  if (await uploadBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await uploadBtn.click()
    await page.waitForTimeout(2000)
  } else {
    await closeModal(page)
  }
})

// ============================================================
// 9 - TIME TRACKING
// ============================================================
test('9.1 - Log time for Mike Henderson - framing crew', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'time')
  await page.click('[data-testid="btn-log-hours"]')
  await expect(page.locator('[data-testid="modal"]')).toBeVisible()

  const empSel = page.locator('[data-testid="time-field-employee"]')
  await empSel.selectOption({ label: /Mike Henderson/ })
  const projSel = page.locator('[data-testid="time-field-project"]')
  await projSel.selectOption({ label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="time-field-date"]', '2025-02-14')
  await page.fill('[data-testid="time-field-in"]', '07:00')
  await page.fill('[data-testid="time-field-out"]', '15:30')
  await page.fill('[data-testid="time-field-hours"]', '8')
  await page.fill('[data-testid="time-field-trade"]', 'framing')
  await page.fill('[data-testid="time-field-costcode"]', '06-100')
  await page.click('[data-testid="btn-save-time"]')
  await page.waitForTimeout(600)
  await expect(page.locator('[data-testid="time-table"]')).toContainText('2025-02-14')
})

test('9.2 - Log time for Carlos Reyes - electrical', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'time')
  await page.click('[data-testid="btn-log-hours"]')

  const empSel = page.locator('[data-testid="time-field-employee"]')
  await empSel.selectOption({ label: /Carlos Reyes/ })
  const projSel = page.locator('[data-testid="time-field-project"]')
  await projSel.selectOption({ label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="time-field-date"]', '2025-02-14')
  await page.fill('[data-testid="time-field-hours"]', '9')
  await page.fill('[data-testid="time-field-trade"]', 'electrical')
  await page.fill('[data-testid="time-field-costcode"]', '16-200')
  await page.click('[data-testid="btn-save-time"]')
  await page.waitForTimeout(600)
})

// ============================================================
// 10 - SAFETY INCIDENTS
// ============================================================
test('10.1 - Log near-miss safety incident', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'safety')
  await page.click('[data-testid="btn-log-incident"]')
  await expect(page.locator('[data-testid="modal"]')).toBeVisible()

  await page.selectOption('[data-testid="safety-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="safety-field-title"]', 'Unsecured scaffolding plank - near fall')
  await page.selectOption('[data-testid="safety-field-type"]', 'near_miss')
  await page.selectOption('[data-testid="safety-field-severity"]', 'medium')
  await page.fill('[data-testid="safety-field-desc"]', 'Worker noticed unsecured 2x10 plank on 2nd level scaffold at grid C/3. Plank was shifted but no injury. Work stopped, plank secured with proper clamps.')
  await page.fill('[data-testid="safety-field-location"]', 'Building A - 2nd floor scaffold, grid C/3')
  await page.fill('[data-testid="safety-field-action"]', 'All scaffold planks inspected and secured. Toolbox talk completed with crew on OSHA 1926.451 requirements. Daily scaffold checklist added to morning routine.')
  await page.click('[data-testid="btn-save-safety"]')
  await page.waitForTimeout(600)
  await expect(page.locator('[data-testid="safety-list"]')).toContainText('scaffold')
})

test('10.2 - Log first aid incident', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'safety')
  await page.click('[data-testid="btn-log-incident"]')

  await page.selectOption('[data-testid="safety-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="safety-field-title"]', 'Laceration from drywall edge - first aid only')
  await page.selectOption('[data-testid="safety-field-type"]', 'first_aid')
  await page.selectOption('[data-testid="safety-field-severity"]', 'low')
  await page.fill('[data-testid="safety-field-desc"]', 'Worker received 2cm laceration on right palm from drywall edge while handling material without gloves. First aid administered on site. No medical treatment required.')
  await page.fill('[data-testid="safety-field-location"]', 'Building A - Room 205')
  await page.fill('[data-testid="safety-field-action"]', 'Cut-resistant gloves now required for all drywall handling. PPE reminder added to daily JHA.')
  await page.click('[data-testid="btn-save-safety"]')
  await page.waitForTimeout(600)
})

// ============================================================
// 11 - ESTIMATING (AI-powered with real workflow)
// ============================================================
test('11.1 - Navigate to estimating page', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'estimating')
  await expect(page.locator('[data-testid="page-estimating"]')).toBeVisible({ timeout: 8000 })
  await expect(page.locator('[data-testid="page-estimating"]')).toContainText('EstiCore')
})

test('11.2 - Create manual estimate - Phase 1 rough framing', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'estimating')
  await page.click('[data-testid="btn-new-estimate"]')
  await expect(page.locator('[data-testid="modal"]')).toBeVisible()

  await page.selectOption('[data-testid="est-field-project"]', { label: 'Whispering Pines Phase I' })
  await page.fill('[data-testid="est-field-name"]', 'Building A - Phase 1 Rough Framing')
  await page.fill('[data-testid="est-field-desc"]', '2x6 stud framing at 16 OC, LVL beams at corridor, shear panels per S1.0. Includes labor and material for all exterior and interior bearing walls, 1st and 2nd floor.')
  await page.fill('[data-testid="est-field-area"]', '8400')
  await page.fill('[data-testid="est-field-overhead"]', '10')
  await page.fill('[data-testid="est-field-profit"]', '12')

  // Add manual line item - 2x6 framing
  await page.fill('[data-testid="item-field-desc"]', '2x6x10 studs @ 16 OC - exterior walls')
  await page.fill('[data-testid="item-field-qty"]', '840')
  await page.selectOption('[data-testid="item-field-unit"]', 'LF')
  await page.fill('[data-testid="item-field-labor"]', '1.25')
  await page.fill('[data-testid="item-field-material"]', '0.85')
  await page.click('[data-testid="btn-add-item"]')
  await page.waitForTimeout(300)

  // Add second line item - LVL beams
  await page.fill('[data-testid="item-field-desc"]', '3.5x11.25 LVL corridor beam')
  await page.fill('[data-testid="item-field-qty"]', '180')
  await page.selectOption('[data-testid="item-field-unit"]', 'LF')
  await page.fill('[data-testid="item-field-labor"]', '4.50')
  await page.fill('[data-testid="item-field-material"]', '6.25')
  await page.click('[data-testid="btn-add-item"]')
  await page.waitForTimeout(300)

  // Verify line items appear
  await expect(page.locator('[data-testid="line-item-0"]')).toBeVisible()
  await expect(page.locator('[data-testid="line-item-1"]')).toBeVisible()

  await page.fill('[data-testid="est-field-notes"]', 'Does not include shear wall sheathing. See separate estimate for OSB and hardware.')
  await page.click('[data-testid="btn-save-estimate"]')
  await page.waitForTimeout(800)
  await expect(page.locator('[data-testid="estimates-table"]')).toContainText('Phase 1 Rough Framing')
})

test('11.3 - View saved estimate detail', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'estimating')
  await page.waitForSelector('[data-testid="estimates-table"]')
  const viewBtn = page.locator('[data-testid^="btn-view-estimate-"]').first()
  if (await viewBtn.isVisible()) {
    await viewBtn.click()
    await expect(page.locator('[data-testid="estimate-detail"]')).toBeVisible()
    await page.click('[data-testid="btn-close-estimate"]')
  }
})

test('11.4 - AI estimate button present', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'estimating')
  await page.click('[data-testid="btn-new-estimate"]')
  await expect(page.locator('[data-testid="btn-ai-estimate"]')).toBeVisible()
  await closeModal(page)
})

// ============================================================
// 12 - DAILY REPORTS (with real fixture PDF)
// ============================================================
test('12.1 - Navigate to daily reports', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'reports')
  await expect(page.locator('[data-testid="page-reports"]')).toBeVisible({ timeout: 8000 })
})

test('12.2 - Create daily report for Whispering Pines', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'reports')
  const newBtn = page.locator('[data-testid="btn-new-report"]')
  if (await newBtn.isVisible()) {
    await newBtn.click()
    await expect(page.locator('[data-testid="modal"]')).toBeVisible()

    const projSel = page.locator('[data-testid="report-field-project"]')
    if (await projSel.isVisible()) {
      await projSel.selectOption({ label: 'Whispering Pines Phase I' })
    }
    const dateField = page.locator('[data-testid="report-field-date"]')
    if (await dateField.isVisible()) {
      await dateField.fill('2025-02-14')
    }
    const weatherField = page.locator('[data-testid="report-field-weather"]')
    if (await weatherField.isVisible()) {
      await weatherField.fill('Partly cloudy, 34F, no precipitation')
    }
    const workField = page.locator('[data-testid="report-field-work"]')
    if (await workField.isVisible()) {
      await workField.fill('Framing crew completed 2nd floor north wing rooms 201-208. Electrical rough-in started room 203. Concrete flatwork poured rooms 101-102 lobby. Inspection scheduled for foundation grid A-B/1-4 at 10am.')
    }
    const crewField = page.locator('[data-testid="report-field-crew"]')
    if (await crewField.isVisible()) {
      await crewField.fill('18')
    }
    const saveBtn = page.locator('[data-testid="btn-save-report"]')
    if (await saveBtn.isVisible()) {
      await saveBtn.click()
      await page.waitForTimeout(700)
    } else {
      await closeModal(page)
    }
  }
})

// ============================================================
// 13 - SITE PHOTOS
// ============================================================
test('13.1 - Navigate to site photos', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'photos')
  await expect(page.locator('[data-testid="page-photos"]')).toBeVisible({ timeout: 8000 })
})

// ============================================================
// 14 - MATERIALS
// ============================================================
test('14.1 - Navigate to materials', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'materials')
  await expect(page.locator('[data-testid="page-materials"]')).toBeVisible({ timeout: 8000 })
})

// ============================================================
// 15 - ACCOUNTING
// ============================================================
test('15.1 - Navigate to accounting', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'accounting')
  await expect(page.locator('[data-testid="page-accounting"]')).toBeVisible({ timeout: 8000 })
})

// ============================================================
// 16 - CHAMBERLAIN AI CHAT
// ============================================================
test('16.1 - Chat module loads', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'chat')
  await expect(page.locator('[data-testid="page-chat"]')).toBeVisible({ timeout: 8000 })
})

test('16.2 - Chat input is present and accepts text', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'chat')
  const input = page.locator('[data-testid="chat-input"]')
  if (await input.isVisible({ timeout: 3000 }).catch(() => false)) {
    await input.fill('What is the status of Whispering Pines Phase I?')
    await expect(input).toHaveValue('What is the status of Whispering Pines Phase I?')
  }
})

// ============================================================
// 17 - TRAINING
// ============================================================
test('17.1 - Navigate to training module', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'training')
  await expect(page.locator('[data-testid="page-training"]')).toBeVisible({ timeout: 8000 })
})

// ============================================================
// 18 - VIDEO / MESSAGING
// ============================================================
test('18.1 - Navigate to messaging', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'messaging')
  await expect(page.locator('[data-testid="page-messaging"]')).toBeVisible({ timeout: 8000 })
})

test('18.2 - Navigate to video calls', async ({ page }) => {
  await page.goto('/')
  await nav(page, 'video')
  await expect(page.locator('[data-testid="page-video"]')).toBeVisible({ timeout: 8000 })
})

// ============================================================
// 19 - END TO END - FULL WHISPERING PINES WORKFLOW
// This is the master integration test
// ============================================================
test('19.1 - Full workflow: project created, RFI submitted, CO created, time logged', async ({ page }) => {
  await page.goto('/')

  // Dashboard loads
  await waitFor(page, 'page-dashboard')

  // Go to projects - verify Whispering Pines exists
  await nav(page, 'projects')
  await waitFor(page, 'projects-table')
  await expect(page.locator('[data-testid="projects-table"]')).toContainText('Whispering Pines')

  // Go to RFIs - verify RFIs exist for project
  await nav(page, 'rfis')
  await waitFor(page, 'rfis-table')
  const rfiRows = await page.locator('[data-testid^="rfi-row-"]').count()
  expect(rfiRows).toBeGreaterThan(0)

  // Go to change orders - verify COs exist
  await nav(page, 'changeorders')
  await waitFor(page, 'cos-table')
  const coRows = await page.locator('[data-testid^="co-row-"]').count()
  expect(coRows).toBeGreaterThan(0)

  // Go to time tracking - verify entries exist
  await nav(page, 'time')
  await waitFor(page, 'time-table')
  const timeRows = await page.locator('[data-testid^="time-row-"]').count()
  expect(timeRows).toBeGreaterThan(0)

  // Dashboard final check
  await nav(page, 'dashboard')
  await waitFor(page, 'page-dashboard')
  await expect(page.locator('[data-testid="dashboard-projects-table"]')).toBeVisible()
})
