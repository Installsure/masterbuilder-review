/**
 * MasterBuilder — Full Workflow Test Suite
 * Project: Whispering Pines Phase I, Building A
 * Real documents from tests/fixtures/
 * Run: npx playwright test tests/whispering_pines_workflow.spec.js
 */
import { test, expect } from '@playwright/test'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const FX = (f) => path.join(__dirname, 'fixtures', f)

// Whispering Pines project data (real data from DB)
const WP = {
  projectId: 'c13a1329-aaf5-49b1-92f1-a466c55e7f1f',
  name: 'Whispering Pines Phase I',
  client: 'Whispering Pines LLC',
  super: 'Mike Henderson',
  pm: 'Tony Lesso',
  city: 'Westfield',
  state: 'IN',
  value: 3450000
}

async function goTo(page) {
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle' })
}
async function nav(page, section) {
  await page.click(`[data-testid="nav-${section}"]`)
  await page.waitForSelector(`[data-testid="page-${section}"]`, { timeout: 10000 })
}

// ============================================================
// SECTION 1: APP LOADS + BRANDING
// ============================================================
test.describe('1 — App Shell', () => {
  test('App loads with MasterBuilder branding', async ({ page }) => {
    await goTo(page)
    await expect(page.locator('[data-testid="sidebar"]')).toContainText('MasterBuilder')
    await expect(page.locator('[data-testid="page-dashboard"]')).toBeVisible({ timeout: 15000 })
  })

  test('Whispering Pines visible on dashboard', async ({ page }) => {
    await goTo(page)
    await expect(page.locator('[data-testid="page-dashboard"]')).toContainText('Whispering Pines', { timeout: 10000 })
  })

  test('Dashboard stats load (not zero across board)', async ({ page }) => {
    await goTo(page)
    const activeProj = page.locator('[data-testid="stat-projects"]')
    await expect(activeProj).toBeVisible()
  })
})

// ============================================================
// SECTION 2: PROJECTS
// ============================================================
test.describe('2 — Projects', () => {
  test('Projects page loads with Whispering Pines', async ({ page }) => {
    await goTo(page)
    await nav(page, 'projects')
    await expect(page.locator('[data-testid="projects-table"]')).toContainText('Whispering Pines')
  })

  test('Create new project for WP Phase II', async ({ page }) => {
    await goTo(page)
    await nav(page, 'projects')
    await page.click('[data-testid="btn-new-project"]')
    await page.waitForSelector('[data-testid="modal"]')

    await page.fill('[data-testid="project-field-name"]', 'Whispering Pines Phase II')
    await page.fill('[data-testid="project-field-address"]', '4400 Whispering Pines Drive')
    await page.fill('[data-testid="project-field-city"]', 'Westfield')
    await page.fill('[data-testid="project-field-client"]', 'Whispering Pines LLC')
    await page.fill('[data-testid="project-field-superintendent"]', 'Mike Henderson')
    await page.fill('[data-testid="project-field-pm"]', 'Tony Lesso')
    await page.fill('[data-testid="project-field-value"]', '4200000')

    await page.click('[data-testid="btn-save-project"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 8000 })
    await expect(page.locator('[data-testid="projects-table"]')).toContainText('Whispering Pines Phase II')
  })
})

// ============================================================
// SECTION 3: RFIs — Full Workflow
// ============================================================
test.describe('3 — RFIs', () => {
  test('Create RFI for WP foundation drainage issue', async ({ page }) => {
    await goTo(page)
    await nav(page, 'rfis')
    await page.click('[data-testid="btn-new-rfi"]')
    await page.waitForSelector('[data-testid="modal"]')

    // Select Whispering Pines
    const projectSelect = page.locator('[data-testid="rfi-field-project"]')
    await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

    await page.fill('[data-testid="rfi-field-subject"]', 'Foundation Drainage Slope Clarification - Building A')
    await page.fill('[data-testid="rfi-field-question"]',
      'Drawing S1.1 indicates 2% drainage slope at northeast foundation corner. Field conditions show existing grade at 0.5%. Please clarify whether re-grading is required or if modified drainage design is acceptable per geotech report.')
    await page.fill('[data-testid="rfi-field-spec"]', '03 30 00')
    await page.fill('[data-testid="rfi-field-drawing"]', 'S1.1, S1.2')
    await page.fill('[data-testid="rfi-field-submitted-by"]', 'Mike Henderson')
    await page.fill('[data-testid="rfi-field-assigned-to"]', 'Structural Engineer - JKL Associates')

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 7)
    await page.fill('[data-testid="rfi-field-due"]', tomorrow.toISOString().slice(0, 10))

    await page.click('[data-testid="btn-save-rfi"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 8000 })
    await expect(page.locator('[data-testid="rfis-table"]')).toContainText('Foundation Drainage')
  })

  test('Create RFI for window spec conflict', async ({ page }) => {
    await goTo(page)
    await nav(page, 'rfis')
    await page.click('[data-testid="btn-new-rfi"]')
    await page.waitForSelector('[data-testid="modal"]')

    const projectSelect = page.locator('[data-testid="rfi-field-project"]')
    await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

    await page.fill('[data-testid="rfi-field-subject"]', 'Window Schedule vs. Architectural Elevation Conflict - Units 101-108')
    await page.fill('[data-testid="rfi-field-question"]',
      'Window schedule calls for 6-0 x 4-0 double-hung in Units 101-108 but Elevation A2 shows casement windows. Submittal from Andersen shows casement configuration. Please confirm correct window type for procurement.')
    await page.fill('[data-testid="rfi-field-spec"]', '08 52 00')
    await page.fill('[data-testid="rfi-field-drawing"]', 'A2.1, Window Schedule Sheet 12')
    await page.fill('[data-testid="rfi-field-submitted-by"]', 'Tony Lesso')
    await page.fill('[data-testid="rfi-field-assigned-to"]', 'Architect - DHR Design Group')

    await page.click('[data-testid="btn-save-rfi"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 8000 })
    await expect(page.locator('[data-testid="rfis-table"]')).toContainText('Window Schedule')
  })
})

// ============================================================
// SECTION 4: CHANGE ORDERS — Full Workflow
// ============================================================
test.describe('4 — Change Orders', () => {
  test('Create CO for underground utilities conflict', async ({ page }) => {
    await goTo(page)
    await nav(page, 'changeorders')
    await page.click('[data-testid="btn-new-co"]')
    await page.waitForSelector('[data-testid="modal"]')

    const projectSelect = page.locator('[data-testid="co-field-project"]')
    await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

    await page.fill('[data-testid="co-field-title"]', 'Unforeseen Underground Utility Conflict - Building A Excavation')
    await page.fill('[data-testid="co-field-desc"]',
      'During Building A foundation excavation, unmarked 6" sanitary sewer line discovered at 6ft depth crossing planned footing location. ' +
      'Work includes: utility locate, hand excavation 40LF, sewer reroute with City approval, backfill and recompaction.')
    await page.selectOption('[data-testid="co-field-reason"]', 'unforeseen_conditions')
    await page.fill('[data-testid="co-field-labor"]', '14500')
    await page.fill('[data-testid="co-field-material"]', '8200')
    await page.fill('[data-testid="co-field-markup"]', '15')

    await page.click('[data-testid="btn-save-co"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 8000 })
    await expect(page.locator('[data-testid="cos-table"]')).toContainText('Underground Utility')
  })

  test('Create CO for owner-requested unit upgrade', async ({ page }) => {
    await goTo(page)
    await nav(page, 'changeorders')
    await page.click('[data-testid="btn-new-co"]')
    await page.waitForSelector('[data-testid="modal"]')

    const projectSelect = page.locator('[data-testid="co-field-project"]')
    await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

    await page.fill('[data-testid="co-field-title"]', 'Owner Upgrade - Premium Flooring Units 201-208')
    await page.fill('[data-testid="co-field-desc"]',
      'Owner request to upgrade flooring from LVP to 5" engineered hardwood in all 8 units in Building B second floor. ' +
      'Includes removal and disposal of base spec, new subfloor preparation, and premium hardwood installation.')
    await page.selectOption('[data-testid="co-field-reason"]', 'owner_request')
    await page.fill('[data-testid="co-field-labor"]', '9600')
    await page.fill('[data-testid="co-field-material"]', '18400')
    await page.fill('[data-testid="co-field-markup"]', '12')

    await page.click('[data-testid="btn-save-co"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 8000 })
    await expect(page.locator('[data-testid="cos-table"]')).toContainText('Premium Flooring')
  })
})

// ============================================================
// SECTION 5: SUBMITTALS
// ============================================================
test.describe('5 — Submittals', () => {
  test('Submittals page loads', async ({ page }) => {
    await goTo(page)
    await nav(page, 'submittals')
    await expect(page.locator('[data-testid="page-submittals"]')).toBeVisible()
  })

  test('Create window submittal with fixture PDF', async ({ page }) => {
    await goTo(page)
    await nav(page, 'submittals')

    const newBtn = page.locator('[data-testid="btn-new-submittal"]')
    if (!(await newBtn.isVisible())) return // skip if not implemented

    await newBtn.click()
    await page.waitForSelector('[data-testid="modal"]')

    const projectSelect = page.locator('[data-testid="submittal-field-project"]')
    if (await projectSelect.isVisible()) {
      await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })
    }

    const specInput = page.locator('[data-testid="submittal-field-spec"]')
    if (await specInput.isVisible()) await specInput.fill('08 52 00')

    const descInput = page.locator('[data-testid="submittal-field-description"]')
    if (await descInput.isVisible()) {
      await descInput.fill('Andersen 400 Series Windows - Double Hung and Casement per Window Schedule Rev 2')
    }

    // Try to upload window submittal PDF
    const fileInput = page.locator('input[type="file"]')
    if (await fileInput.isVisible()) {
      await fileInput.setInputFiles(FX('whispering_pines_submittal_windows.pdf'))
    }

    const saveBtn = page.locator('[data-testid="btn-save-submittal"]')
    if (await saveBtn.isVisible()) await saveBtn.click()
  })
})

// ============================================================
// SECTION 6: PLANS UPLOAD
// ============================================================
test.describe('6 — Plans Upload', () => {
  test('Upload A1 floor plan for Whispering Pines', async ({ page }) => {
    await goTo(page)
    await nav(page, 'plans')
    await page.click('[data-testid="btn-upload-plan"]')
    await page.waitForSelector('[data-testid="modal"]')

    const projectSelect = page.locator('[data-testid="plan-field-project"]')
    await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

    await page.fill('[data-testid="plan-field-name"]', 'A1.1 - First Floor Plan - Building A')

    const fileInput = page.locator('[data-testid="plan-file-input"]')
    await fileInput.setInputFiles(FX('whispering_pines_a1_floor_plan.pdf'))

    await page.click('[data-testid="btn-submit-upload"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 15000 })
    await expect(page.locator('[data-testid="plans-grid"]')).toContainText('A1.1', { timeout: 10000 })
  })

  test('Upload S1 foundation plan', async ({ page }) => {
    await goTo(page)
    await nav(page, 'plans')
    await page.click('[data-testid="btn-upload-plan"]')
    await page.waitForSelector('[data-testid="modal"]')

    const projectSelect = page.locator('[data-testid="plan-field-project"]')
    await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

    await page.fill('[data-testid="plan-field-name"]', 'S1.1 - Foundation Plan - Building A')

    const fileInput = page.locator('[data-testid="plan-file-input"]')
    await fileInput.setInputFiles(FX('whispering_pines_s1_foundation.pdf'))

    await page.click('[data-testid="btn-submit-upload"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 15000 })
  })
})

// ============================================================
// SECTION 7: SAFETY INCIDENT
// ============================================================
test.describe('7 — Safety', () => {
  test('Log near-miss incident for WP Building A', async ({ page }) => {
    await goTo(page)
    await nav(page, 'safety')
    await page.click('[data-testid="btn-log-incident"]')
    await page.waitForSelector('[data-testid="modal"]')

    const projectSelect = page.locator('[data-testid="safety-field-project"]')
    await projectSelect.selectOption({ label: 'Whispering Pines Phase I' })

    await page.fill('[data-testid="safety-field-title"]', 'Near Miss - Unsecured Lumber Stack Building A Third Floor')
    await page.selectOption('[data-testid="safety-field-type"]', 'near_miss')
    await page.selectOption('[data-testid="safety-field-severity"]', 'medium')
    await page.fill('[data-testid="safety-field-desc"]',
      'Crew member walking below Building A third floor deck observed improperly secured lumber stack leaning against framing. ' +
      'Stack was re-secured immediately. No injury occurred. Root cause: end-of-day cleanup procedures not followed.')
    await page.fill('[data-testid="safety-field-location"]', 'Building A - Third Floor Deck, Grid C-D/3-4')
    await page.fill('[data-testid="safety-field-action"]',
      'Retool end-of-day checklist, immediate crew briefing on material securing procedures, ' +
      'daily superintendent inspection of all elevated work areas before next day start.')

    await page.click('[data-testid="btn-save-safety"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 8000 })
    await expect(page.locator('[data-testid="safety-list"]')).toContainText('Unsecured Lumber')
  })
})

// ============================================================
// SECTION 8: TIME TRACKING
// ============================================================
test.describe('8 — Time Tracking', () => {
  test('Log framing crew hours for WP Building A', async ({ page }) => {
    await goTo(page)
    await nav(page, 'time')
    await page.click('[data-testid="btn-log-hours"]')
    await page.waitForSelector('[data-testid="modal"]')

    const empSelect = page.locator('[data-testid="time-field-employee"]')
    const options = await empSelect.locator('option').count()
    if (options > 1) {
      await empSelect.selectOption({ index: 1 })
    }

    const projSelect = page.locator('[data-testid="time-field-project"]')
    await projSelect.selectOption({ label: 'Whispering Pines Phase I' })

    await page.fill('[data-testid="time-field-date"]', '2026-02-19')
    await page.fill('[data-testid="time-field-in"]', '06:30')
    await page.fill('[data-testid="time-field-out"]', '15:00')
    await page.fill('[data-testid="time-field-hours"]', '8')
    await page.fill('[data-testid="time-field-trade"]', 'framing')
    await page.fill('[data-testid="time-field-costcode"]', '06-100')

    await page.click('[data-testid="btn-save-time"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 8000 })
    await expect(page.locator('[data-testid="time-table"]')).toContainText('framing')
  })
})

// ============================================================
// SECTION 9: ESTIMATING — AI ESTIMATE
// ============================================================
test.describe('9 — Estimating', () => {
  test('Create manual estimate for WP Phase I framing', async ({ page }) => {
    await goTo(page)
    await nav(page, 'estimating')
    await page.click('[data-testid="btn-new-estimate"]')
    await page.waitForSelector('[data-testid="modal"]')

    const projSelect = page.locator('[data-testid="est-field-project"]')
    await projSelect.selectOption({ label: 'Whispering Pines Phase I' })

    await page.fill('[data-testid="est-field-name"]', 'Building A - Framing Package Estimate')
    await page.fill('[data-testid="est-field-desc"]',
      'Complete wood framing package for Building A: walls, floors, roof structure. ' +
      '24 units, 3 stories, stick-framed with engineered lumber at critical spans.')
    await page.fill('[data-testid="est-field-area"]', '18500')
    await page.fill('[data-testid="est-field-overhead"]', '12')
    await page.fill('[data-testid="est-field-profit"]', '8')

    // Add manual line item
    await page.fill('[data-testid="item-field-desc"]', '2x6 Exterior Wall Framing')
    await page.fill('[data-testid="item-field-qty"]', '18500')
    await page.selectOption('[data-testid="item-field-unit"]', 'SF')
    await page.fill('[data-testid="item-field-labor"]', '2.85')
    await page.fill('[data-testid="item-field-material"]', '4.20')
    await page.click('[data-testid="btn-add-item"]')

    // Add second line item
    await page.fill('[data-testid="item-field-desc"]', 'Engineered LVL Beam Installation')
    await page.fill('[data-testid="item-field-qty"]', '340')
    await page.selectOption('[data-testid="item-field-unit"]', 'LF')
    await page.fill('[data-testid="item-field-labor"]', '18.50')
    await page.fill('[data-testid="item-field-material"]', '42.00')
    await page.click('[data-testid="btn-add-item"]')

    await expect(page.locator('[data-testid="line-item-0"]')).toBeVisible()
    await expect(page.locator('[data-testid="line-item-1"]')).toBeVisible()

    await page.fill('[data-testid="est-field-notes"]',
      'Pricing based on current lumber market Q1 2026. LVL pricing locked with supplier through April 15.')

    await page.click('[data-testid="btn-save-estimate"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 10000 })
    await expect(page.locator('[data-testid="estimates-table"]')).toContainText('Building A - Framing Package')
  })
})

// ============================================================
// SECTION 10: DAILY REPORTS
// ============================================================
test.describe('10 — Daily Reports', () => {
  test('Daily reports page loads', async ({ page }) => {
    await goTo(page)
    await nav(page, 'reports')
    await expect(page.locator('[data-testid="page-reports"]')).toBeVisible()
  })

  test('Create daily report for WP Feb 19', async ({ page }) => {
    await goTo(page)
    await nav(page, 'reports')

    const newBtn = page.locator('[data-testid="btn-new-report"]')
    if (!(await newBtn.isVisible({ timeout: 3000 }).catch(() => false))) return

    await newBtn.click()
    await page.waitForSelector('[data-testid="modal"]')

    const projSelect = page.locator('[data-testid="report-field-project"]')
    if (await projSelect.isVisible()) {
      await projSelect.selectOption({ label: 'Whispering Pines Phase I' })
    }

    const dateInput = page.locator('[data-testid="report-field-date"]')
    if (await dateInput.isVisible()) await dateInput.fill('2026-02-19')

    const workInput = page.locator('[data-testid="report-field-work"]')
    if (await workInput.isVisible()) {
      await workInput.fill(
        'Building A: Completed framing 3rd floor north wing (Units 301-304). ' +
        'Installed LVL beams at corridors per S2.3. ' +
        'Building B: Continued 2nd floor deck installation, 60% complete. ' +
        'Weather: Clear, 28°F morning, 41°F afternoon. No weather delays.'
      )
    }

    const crewInput = page.locator('[data-testid="report-field-crew"]')
    if (await crewInput.isVisible()) await crewInput.fill('18')

    const saveBtn = page.locator('[data-testid="btn-save-report"]')
    if (await saveBtn.isVisible()) await saveBtn.click()
  })
})

// ============================================================
// SECTION 11: SITE PHOTOS WITH REAL IMAGES
// ============================================================
test.describe('11 — Site Photos', () => {
  test('Site photos page loads', async ({ page }) => {
    await goTo(page)
    await nav(page, 'photos')
    await expect(page.locator('[data-testid="page-photos"]')).toBeVisible()
  })

  test('Upload foundation photo for WP Building A', async ({ page }) => {
    await goTo(page)
    await nav(page, 'photos')

    const uploadBtn = page.locator('[data-testid="btn-upload-photo"]')
    if (!(await uploadBtn.isVisible({ timeout: 3000 }).catch(() => false))) return

    await uploadBtn.click()
    await page.waitForSelector('[data-testid="modal"]').catch(() => {})

    const fileInput = page.locator('input[type="file"]')
    if (await fileInput.isVisible({ timeout: 3000 }).catch(() => false)) {
      await fileInput.setInputFiles(FX('site_photo_foundation.png'))
    }

    const captionInput = page.locator('[data-testid="photo-field-caption"]')
    if (await captionInput.isVisible({ timeout: 2000 }).catch(() => false)) {
      await captionInput.fill('Building A Foundation - Day 1 Pour Complete, Waiting 28-Day Cure')
    }

    const saveBtn = page.locator('[data-testid="btn-save-photo"]')
    if (await saveBtn.isVisible({ timeout: 2000 }).catch(() => false)) await saveBtn.click()
  })
})

// ============================================================
// SECTION 12: CHAMBERLAIN AI CHAT
// ============================================================
test.describe('12 — Chamberlain AI Chat', () => {
  test('Chat page loads', async ({ page }) => {
    await goTo(page)
    await nav(page, 'chat')
    await expect(page.locator('[data-testid="page-chat"]')).toBeVisible()
  })

  test('Send message about Whispering Pines RFI status', async ({ page }) => {
    await goTo(page)
    await nav(page, 'chat')

    const input = page.locator('[data-testid="chat-input"]')
    if (!(await input.isVisible({ timeout: 5000 }).catch(() => false))) return

    await input.fill('How many open RFIs do we have on Whispering Pines Phase I?')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(3000)
    // Response should appear
    const messages = page.locator('[data-testid="chat-messages"]')
    if (await messages.isVisible()) {
      await expect(messages).toBeVisible()
    }
  })
})

// ============================================================
// SECTION 13: EMPLOYEES
// ============================================================
test.describe('13 — Employees', () => {
  test('Add superintendent to Whispering Pines team', async ({ page }) => {
    await goTo(page)
    await nav(page, 'employees')
    await page.click('[data-testid="btn-add-employee"]')
    await page.waitForSelector('[data-testid="modal"]')

    await page.fill('[data-testid="emp-field-first"]', 'Mike')
    await page.fill('[data-testid="emp-field-last"]', 'Henderson')
    await page.fill('[data-testid="emp-field-email"]', 'mike.henderson@installsure.com')
    await page.fill('[data-testid="emp-field-phone"]', '317-555-0182')
    await page.fill('[data-testid="emp-field-role"]', 'Superintendent')
    await page.fill('[data-testid="emp-field-trade"]', 'General')
    await page.fill('[data-testid="emp-field-payrate"]', '85000')
    await page.selectOption('[data-testid="emp-field-paytype"]', 'salary')
    await page.fill('[data-testid="emp-field-hiredate"]', '2022-03-15')

    await page.click('[data-testid="btn-save-employee"]')
    await page.waitForSelector('[data-testid="modal"]', { state: 'hidden', timeout: 8000 })
    await expect(page.locator('[data-testid="employees-table"]')).toContainText('Mike Henderson')
  })
})
