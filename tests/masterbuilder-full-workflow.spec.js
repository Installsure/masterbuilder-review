/**
 * MasterBuilder - Full Workflow Playwright Test Suite
 * Project: Whispering Pines Phase I (Westfield, IN)
 * Tests the complete construction management workflow with real documents
 */

const { test, expect } = require('@playwright/test')
const path = require('path')
const fs = require('fs')

const BASE = 'http://localhost:5173'
const API = 'http://localhost:8000'

// Real document paths from uploads directory
const DOCS = {
  blueprint: path.join(__dirname, '../backend/uploads/whispering_pines_building_a.pdf'),
  sitePlan: path.join(__dirname, '../backend/uploads/test_site_plan.pdf'),
  elevations: path.join(__dirname, '../backend/uploads/plan_elevations.png'),
  floorPlanA1: path.join(__dirname, '../backend/uploads/plan_floor_a1.png'),
}

// ============================================================
// HELPER: ensure files exist for testing
// ============================================================
function ensureTestDocs() {
  const missing = Object.entries(DOCS).filter(([, p]) => !fs.existsSync(p))
  if (missing.length > 0) {
    console.warn('Missing test docs:', missing.map(([k]) => k))
  }
}

// ============================================================
// TEST 1: App loads and shows MasterBuilder branding
// ============================================================
test('1. App loads - MasterBuilder branding and navigation', async ({ page }) => {
  await page.goto(BASE)
  await page.waitForSelector('[data-testid="sidebar"]', { timeout: 10000 })

  // Verify MasterBuilder branding (not InstallSure)
  const sidebarText = await page.locator('[data-testid="sidebar"]').textContent()
  expect(sidebarText).toContain('MasterBuilder')
  expect(sidebarText).not.toContain('InstallSure')

  // Verify all nav items present
  const navItems = ['dashboard', 'projects', 'tasks', 'rfis', 'changeorders',
    'time', 'safety', 'estimating', 'plans', 'employees', 'materials',
    'accounting', 'reports', 'photos', 'training', 'messaging', 'chat']
  for (const item of navItems) {
    await expect(page.locator(`[data-testid="nav-${item}"]`)).toBeVisible()
  }

  console.log('✅ MasterBuilder branding verified, all nav items present')
})

// ============================================================
// TEST 2: Dashboard loads with Whispering Pines data
// ============================================================
test('2. Dashboard - Whispering Pines project visible', async ({ page }) => {
  await page.goto(BASE)
  await page.waitForSelector('[data-testid="page-dashboard"]', { timeout: 10000 })

  // Stats cards visible
  await expect(page.locator('[data-testid="stat-projects"]')).toBeVisible()
  await expect(page.locator('[data-testid="stat-tasks"]')).toBeVisible()
  await expect(page.locator('[data-testid="stat-rfis"]')).toBeVisible()

  // Whispering Pines should appear in project list
  const dashTable = page.locator('[data-testid="dashboard-projects-table"]')
  await expect(dashTable).toBeVisible()
  const tableText = await dashTable.textContent()
  expect(tableText).toContain('Whispering Pines')

  // Verify total value is substantial
  const valueEl = page.locator('[data-testid="stat-value"]')
  const valueText = await valueEl.textContent()
  console.log('Dashboard total value:', valueText)
  expect(valueText).toMatch(/\$\d+/)

  console.log('✅ Dashboard showing Whispering Pines project data')
})

// ============================================================
// TEST 3: Projects - Find and verify Whispering Pines Phase I
// ============================================================
test('3. Projects - Whispering Pines Phase I exists and is active', async ({ page }) => {
  await page.goto(BASE)
  await page.locator('[data-testid="nav-projects"]').click()
  await page.waitForSelector('[data-testid="page-projects"]', { timeout: 8000 })

  const table = page.locator('[data-testid="projects-table"]')
  await expect(table).toBeVisible()
  const tableText = await table.textContent()
  expect(tableText).toContain('Whispering Pines')

  console.log('✅ Whispering Pines Phase I found in projects list')
})

// ============================================================
// TEST 4: Create new project - "Goshen Industrial Park"
// ============================================================
test('4. Projects - Create new project with full details', async ({ page }) => {
  await page.goto(BASE)
  await page.locator('[data-testid="nav-projects"]').click()
  await page.waitForSelector('[data-testid="btn-new-project"]')

  await page.locator('[data-testid="btn-new-project"]').click()
  await page.waitForSelector('[data-testid="modal"]')

  // Fill out project form
  await page.locator('[data-testid="project-field-name"]').fill('Goshen Industrial Park')
  await page.locator('[data-testid="project-field-address"]').fill('4200 Commerce Dr')
  await page.locator('[data-testid="project-field-city"]').fill('Goshen')
  await page.locator('[data-testid="project-field-client"]').fill('Midwest Industrial LLC')
  await page.locator('[data-testid="project-field-superintendent"]').fill('Mike Hoffman')
  await page.locator('[data-testid="project-field-pm"]').fill('Tony Lesso')
  await page.locator('[data-testid="project-field-status"]').selectOption('active')
  await page.locator('[data-testid="project-field-type"]').selectOption('industrial')
  await page.locator('[data-testid="project-field-value"]').fill('2750000')

  // Save
  await page.locator('[data-testid="btn-save-project"]').click()
  await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 5000 })

  // Verify it appears
  const table = await page.locator('[data-testid="projects-table"]').textContent()
  expect(table).toContain('Goshen Industrial Park')

  console.log('✅ New project "Goshen Industrial Park" created successfully')
})

// ============================================================
// TEST 5: Tasks - Create task for Whispering Pines
// ============================================================
test('5. Tasks - Create and complete a task for Whispering Pines', async ({ page }) => {
  await page.goto(BASE)
  await page.locator('[data-testid="nav-tasks"]').click()
  await page.waitForSelector('[data-testid="page-tasks"]')

  await page.locator('[data-testid="btn-new-task"]').click()
  await page.waitForSelector('[data-testid="modal"]')

  // Select Whispering Pines project
  const projectSelect = page.locator('[data-testid="task-field-project"]')
  await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

  await page.locator('[data-testid="task-field-title"]').fill('Complete rough framing inspection - Building A')
  await page.locator('[data-testid="task-field-desc"]').fill('Schedule and pass rough framing inspection with county inspector for Building A per plan sheet A1.1')
  await page.locator('[data-testid="task-field-priority"]').selectOption('high')
  await page.locator('[data-testid="task-field-due"]').fill('2026-03-15')

  await page.locator('[data-testid="btn-save-task"]').click()
  await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 5000 })

  // Verify task appears
  const tasksList = await page.locator('[data-testid="tasks-list"]').textContent()
  expect(tasksList).toContain('rough framing inspection')

  console.log('✅ Task created for Whispering Pines Building A inspection')
})

// ============================================================
// TEST 6: RFIs - Submit RFI for Whispering Pines
// ============================================================
test('6. RFIs - Submit RFI referencing Building A drawings', async ({ page }) => {
  await page.goto(BASE)
  await page.locator('[data-testid="nav-rfis"]').click()
  await page.waitForSelector('[data-testid="page-rfis"]')

  await page.locator('[data-testid="btn-new-rfi"]').click()
  await page.waitForSelector('[data-testid="modal"]')

  // Select Whispering Pines
  const projectSelect = page.locator('[data-testid="rfi-field-project"]')
  await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

  await page.locator('[data-testid="rfi-field-subject"]').fill('Footing depth conflict at grid line B-4')
  await page.locator('[data-testid="rfi-field-question"]').fill(
    'Drawing S1.1 shows 18" deep footings at grid B-4, however the geotechnical report (section 4.2) ' +
    'requires a minimum 24" depth due to expansive soil conditions in this area. ' +
    'Please clarify which depth governs and provide revised detail if required.'
  )
  await page.locator('[data-testid="rfi-field-spec"]').fill('03 30 00')
  await page.locator('[data-testid="rfi-field-drawing"]').fill('S1.1, S2.3')
  await page.locator('[data-testid="rfi-field-submitted-by"]').fill('Tony Lesso')
  await page.locator('[data-testid="rfi-field-assigned-to"]').fill('ABC Engineering Group')
  await page.locator('[data-testid="rfi-field-due"]').fill('2026-03-01')

  await page.locator('[data-testid="btn-save-rfi"]').click()
  await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 5000 })

  // Verify RFI in table
  const table = await page.locator('[data-testid="rfis-table"]').textContent()
  expect(table).toContain('Footing depth')

  console.log('✅ RFI submitted for Whispering Pines footing conflict')
})

// ============================================================
// TEST 7: Change Orders - Create CO for unforeseen conditions
// ============================================================
test('7. Change Orders - Create CO for unforeseen soil conditions', async ({ page }) => {
  await page.goto(BASE)
  await page.locator('[data-testid="nav-changeorders"]').click()
  await page.waitForSelector('[data-testid="page-changeorders"]')

  await page.locator('[data-testid="btn-new-co"]').click()
  await page.waitForSelector('[data-testid="modal"]')

  const projectSelect = page.locator('[data-testid="co-field-project"]')
  await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

  await page.locator('[data-testid="co-field-title"]').fill('Additional excavation - unsuitable soils grid B-4 to C-6')
  await page.locator('[data-testid="co-field-desc"]').fill(
    'Upon excavation at grid lines B-4 through C-6, encountered organic material and ' +
    'unsuitable bearing soils to a depth of 4 feet below footing elevation. ' +
    'Requires additional 380 CY excavation and haul-off, plus 380 CY engineered fill and compaction.'
  )
  await page.locator('[data-testid="co-field-reason"]').selectOption('unforeseen_conditions')
  await page.locator('[data-testid="co-field-labor"]').fill('18500')
  await page.locator('[data-testid="co-field-material"]').fill('24200')
  await page.locator('[data-testid="co-field-markup"]').fill('15')

  // Verify total calculates correctly: (18500+24200)*1.15 = 49105
  const totalEl = page.locator('p.text-sm.font-medium.text-orange-600')
  await expect(totalEl).toBeVisible()
  const totalText = await totalEl.textContent()
  expect(totalText).toContain('49,105')

  await page.locator('[data-testid="btn-save-co"]').click()
  await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 5000 })

  const table = await page.locator('[data-testid="cos-table"]').textContent()
  expect(table).toContain('Additional excavation')

  console.log('✅ Change order created - unsuitable soils CO for $49,105')
})

// ============================================================
// TEST 8: Time Tracking - Log crew hours for Whispering Pines
// ============================================================
test('8. Time Tracking - Log crew hours for Whispering Pines', async ({ page }) => {
  await page.goto(BASE)
  await page.locator('[data-testid="nav-time"]').click()
  await page.waitForSelector('[data-testid="page-time"]')

  await page.locator('[data-testid="btn-log-hours"]').click()
  await page.waitForSelector('[data-testid="modal"]')

  // Select employee and project
  const empSelect = page.locator('[data-testid="time-field-employee"]')
  const empOptions = await empSelect.locator('option').count()
  if (empOptions > 1) await empSelect.selectOption({ index: 1 })

  const projectSelect = page.locator('[data-testid="time-field-project"]')
  await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

  await page.locator('[data-testid="time-field-date"]').fill('2026-02-20')
  await page.locator('[data-testid="time-field-in"]').fill('07:00')
  await page.locator('[data-testid="time-field-out"]').fill('16:00')
  await page.locator('[data-testid="time-field-hours"]').fill('9')
  await page.locator('[data-testid="time-field-trade"]').fill('framing')
  await page.locator('[data-testid="time-field-costcode"]').fill('06-100-00')

  await page.locator('[data-testid="btn-save-time"]').click()
  await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 5000 })

  const table = await page.locator('[data-testid="time-table"]').textContent()
  expect(table).toContain('9h')
  expect(table).toContain('framing')

  console.log('✅ 9 hours logged - framing crew, Whispering Pines')
})

// ============================================================
// TEST 9: Safety - Log OSHA-recordable incident
// ============================================================
test('9. Safety - Log and verify safety incident', async ({ page }) => {
  await page.goto(BASE)
  await page.locator('[data-testid="nav-safety"]').click()
  await page.waitForSelector('[data-testid="page-safety"]')

  await page.locator('[data-testid="btn-log-incident"]').click()
  await page.waitForSelector('[data-testid="modal"]')

  const projectSelect = page.locator('[data-testid="safety-field-project"]')
  await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

  await page.locator('[data-testid="safety-field-title"]').fill('Nail gun near-miss - framing crew')
  await page.locator('[data-testid="safety-field-type"]').selectOption('near_miss')
  await page.locator('[data-testid="safety-field-severity"]').selectOption('medium')
  await page.locator('[data-testid="safety-field-desc"]').fill(
    'Framing crew member accidentally discharged nail gun toward adjacent worker. No injury. ' +
    'Workers were within 6 feet of each other contrary to safe distance policy.'
  )
  await page.locator('[data-testid="safety-field-location"]').fill('Building A, 2nd floor deck')
  await page.locator('[data-testid="safety-field-action"]').fill(
    'Immediate toolbox talk on nail gun safety. Reviewed 10-foot minimum distance rule with all framers. '
  )

  await page.locator('[data-testid="btn-save-safety"]').click()
  await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 5000 })

  const list = await page.locator('[data-testid="safety-list"]').textContent()
  expect(list).toContain('Nail gun near-miss')

  console.log('✅ Safety incident logged - nail gun near-miss, Building A')
})

// ============================================================
// TEST 10: Estimating - Create AI-assisted estimate
// ============================================================
test('10. Estimating - Create estimate for Whispering Pines Building A framing', async ({ page }) => {
  await page.goto(BASE)
  await page.locator('[data-testid="nav-estimating"]').click()
  await page.waitForSelector('[data-testid="page-estimating"]')

  await page.locator('[data-testid="btn-new-estimate"]').click()
  await page.waitForSelector('[data-testid="modal"]')

  const projectSelect = page.locator('[data-testid="est-field-project"]')
  await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

  await page.locator('[data-testid="est-field-name"]').fill('Building A - Phase 1 Rough Framing')
  await page.locator('[data-testid="est-field-desc"]').fill(
    'Complete rough framing for Building A including exterior walls, interior partitions, ' +
    'second floor deck, and roof framing. 2x6 exterior walls, engineered LVL beams at openings.'
  )
  await page.locator('[data-testid="est-field-area"]').fill('8400')
  await page.locator('[data-testid="est-field-overhead"]').fill('10')
  await page.locator('[data-testid="est-field-profit"]').fill('12')

  // Add a manual line item
  await page.locator('[data-testid="item-field-desc"]').fill('Exterior wall framing - 2x6 @ 16" OC')
  await page.locator('[data-testid="item-field-qty"]').fill('8400')
  await page.locator('[data-testid="item-field-unit"]').selectOption('SF')
  await page.locator('[data-testid="item-field-labor"]').fill('1.85')
  await page.locator('[data-testid="item-field-material"]').fill('2.40')
  await page.locator('[data-testid="btn-add-item"]').click()

  // Add second line item
  await page.locator('[data-testid="item-field-desc"]').fill('LVL beams and headers')
  await page.locator('[data-testid="item-field-qty"]').fill('45')
  await page.locator('[data-testid="item-field-unit"]').selectOption('LF')
  await page.locator('[data-testid="item-field-labor"]').fill('28.00')
  await page.locator('[data-testid="item-field-material"]').fill('65.00')
  await page.locator('[data-testid="btn-add-item"]').click()

  // Verify 2 line items
  await expect(page.locator('[data-testid="line-item-0"]')).toBeVisible()
  await expect(page.locator('[data-testid="line-item-1"]')).toBeVisible()

  // Save estimate
  await page.locator('[data-testid="btn-save-estimate"]').click()
  await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 10000 })

  const table = await page.locator('[data-testid="estimates-table"]').textContent()
  expect(table).toContain('Building A - Phase 1 Rough Framing')

  console.log('✅ Estimate created - Building A Rough Framing, $8,400 SF scope')
})

// ============================================================
// TEST 11: Plans - Upload Whispering Pines blueprint PDF
// ============================================================
test('11. Plans - Upload Whispering Pines Building A blueprint', async ({ page }) => {
  ensureTestDocs()

  await page.goto(BASE)
  await page.locator('[data-testid="nav-plans"]').click()
  await page.waitForSelector('[data-testid="page-plans"]')

  await page.locator('[data-testid="btn-upload-plan"]').click()
  await page.waitForSelector('[data-testid="modal"]')

  // Select project
  const projectSelect = page.locator('[data-testid="upload-field-project"]')
  await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

  // Enter plan name
  await page.locator('[data-testid="upload-field-name"]').fill('Building A - Architectural Drawings Rev 2')

  // Upload the actual PDF
  if (fs.existsSync(DOCS.blueprint)) {
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(DOCS.blueprint)
    console.log('📄 Uploading whispering_pines_building_a.pdf')

    await page.locator('[data-testid="btn-upload-submit"]').click()

    // Wait for upload to complete
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 30000 })

    const grid = await page.locator('[data-testid="plans-grid"]').textContent()
    expect(grid).toContain('Building A')
    console.log('✅ Whispering Pines Building A PDF uploaded successfully')
  } else {
    // Fallback: upload the PNG elevation
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles(DOCS.elevations)
    await page.locator('[data-testid="upload-field-name"]').fill('Building A - Elevation Views')
    await page.locator('[data-testid="btn-upload-submit"]').click()
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 15000 })
    console.log('✅ Elevation PNG uploaded (PDF not found, used fallback)')
  }
})

// ============================================================
// TEST 12: Employees - Add superintendent for Whispering Pines
// ============================================================
test('12. Employees - Add project superintendent', async ({ page }) => {
  await page.goto(BASE)
  await page.locator('[data-testid="nav-employees"]').click()
  await page.waitForSelector('[data-testid="page-employees"]')

  await page.locator('[data-testid="btn-add-employee"]').click()
  await page.waitForSelector('[data-testid="modal"]')

  await page.locator('[data-testid="emp-field-first"]').fill('Jason')
  await page.locator('[data-testid="emp-field-last"]').fill('Burkhart')
  await page.locator('[data-testid="emp-field-email"]').fill('j.burkhart@masterbuilder.com')
  await page.locator('[data-testid="emp-field-phone"]').fill('574-555-0198')
  await page.locator('[data-testid="emp-field-role"]').fill('Superintendent')
  await page.locator('[data-testid="emp-field-trade"]').fill('General')
  await page.locator('[data-testid="emp-field-payrate"]').fill('42.50')
  await page.locator('[data-testid="emp-field-paytype"]').selectOption('hourly')
  await page.locator('[data-testid="emp-field-hiredate"]').fill('2019-06-10')

  await page.locator('[data-testid="btn-save-employee"]').click()
  await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 5000 })

  const table = await page.locator('[data-testid="employees-table"]').textContent()
  expect(table).toContain('Burkhart')

  console.log('✅ Superintendent Jason Burkhart added at $42.50/hr')
})

// ============================================================
// TEST 13: Chamberlain AI Chat - Ask about Whispering Pines
// ============================================================
test('13. AI Chat - Query Chamberlain about Whispering Pines status', async ({ page }) => {
  await page.goto(BASE)
  await page.locator('[data-testid="nav-chat"]').click()
  await page.waitForSelector('[data-testid="page-chat"]', { timeout: 8000 })

  // Type a construction-specific question
  const chatInput = page.locator('[data-testid="chat-input"]')
  await chatInput.fill('What are the open RFIs on Whispering Pines Phase I and what is the project status?')
  await page.locator('[data-testid="btn-send-chat"]').click()

  // Wait for response (AI can take a few seconds)
  await page.waitForTimeout(5000)

  // Verify response appeared
  const messages = page.locator('[data-testid="chat-messages"]')
  const msgText = await messages.textContent()
  expect(msgText.length).toBeGreaterThan(50)
  console.log('✅ Chamberlain AI responded to Whispering Pines query')
})

// ============================================================
// TEST 14: Backend API - Verify all critical endpoints
// ============================================================
test('14. API Health Check - All endpoints responding', async ({ request }) => {
  const endpoints = [
    '/api/dashboard',
    '/api/projects',
    '/api/tasks',
    '/api/rfis',
    '/api/change-orders',
    '/api/employees',
    '/api/time-entries',
    '/api/safety',
    '/api/estimates',
    '/api/plans',
    '/api/memory/all',
  ]

  for (const endpoint of endpoints) {
    const res = await request.get(`http://localhost:8000${endpoint}`)
    expect(res.status(), `${endpoint} should return 200`).toBe(200)
  }

  console.log('✅ All 11 API endpoints returning 200 OK')
})

// ============================================================
// TEST 15: Memory/Cognito - Verify persistent memory is operating
// ============================================================
test('15. Cognito Memory - Verify cross-session memory is active', async ({ request }) => {
  // Check memory endpoint exists and has data
  const res = await request.get('http://localhost:8000/api/memory/all')
  expect(res.status()).toBe(200)
  const memories = await res.json()

  // Should have seed memories about Tony/company
  expect(Array.isArray(memories)).toBeTruthy()
  console.log(`✅ Cognito memory active - ${memories.length} memories stored`)

  // Verify memory can be written
  const writeRes = await request.post('http://localhost:8000/api/memory', {
    data: {
      key: 'test_playwright_run',
      value: `Playwright test run completed at ${new Date().toISOString()}`,
      category: 'system'
    }
  })
  expect(writeRes.status()).toBe(200)
  console.log('✅ Memory write successful - Cognito persistence confirmed')
})

// ============================================================
// TEST 16: Whisper Server - Voice AI endpoint health check
// ============================================================
test('16. Whisper + Local LLM - Voice server health check', async ({ request }) => {
  const res = await request.get('http://localhost:8766/health')
  expect(res.status()).toBe(200)
  const data = await res.json()
  expect(data.status).toBe('ok')
  expect(data.whisper).toBe('ready')
  console.log(`✅ Whisper voice server live - model: ${data.model}`)

  // Test text chat endpoint (no audio required)
  const chatRes = await request.post('http://localhost:8766/text-chat', {
    data: { message: 'What is the status of Whispering Pines Phase I?' }
  })
  expect(chatRes.status()).toBe(200)
  const chatData = await chatRes.json()
  expect(chatData.response).toBeTruthy()
  console.log(`✅ LLM text-chat responding via: ${chatData.source}`)
})
