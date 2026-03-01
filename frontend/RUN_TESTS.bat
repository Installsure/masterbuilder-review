@echo off
echo ============================================================
echo  MASTERBUILDER TEST RUNNER
echo  26 suites · 150+ tests · AI agents · Voice interaction
echo ============================================================

cd /d D:\INSTALLSURE

echo [1/3] Seeding Whispering Pines data...
python backend\seed_whispering_pines.py
echo.

echo [2/3] Checking Playwright install...
cd frontend
call npx playwright install chromium --with-deps 2>nul
call npx playwright install 2>nul
echo.

echo [3/3] Running tests...
echo Backend must be running on port 8000
echo Frontend must be running on port 5173
echo.
call npx playwright test tests/masterbuilder.spec.js --headed --reporter=list --timeout=30000

echo.
echo Tests complete. Opening report...
call npx playwright show-report
pause
