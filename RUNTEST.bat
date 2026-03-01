@echo off
echo.
echo  ============================================
echo   InstallSure - Run Full Playwright Tests
echo  ============================================
echo.

cd /d D:\INSTALLSURE\frontend

:: Make sure NODE_ENV is development for this session
set NODE_ENV=development

echo Checking servers...
curl -s http://localhost:8000/api/health >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Backend not running! Start it first with START.ps1
    pause
    exit /b 1
)
curl -s http://localhost:5173 >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Frontend not running! Start it first with START.ps1
    pause
    exit /b 1
)

echo Both servers are UP. Starting tests...
echo.
echo Tests will open Chrome windows - this is normal.
echo Full suite takes about 5-8 minutes.
echo Report saved to: D:\INSTALLSURE\frontend\playwright-report\index.html
echo.

node_modules\.bin\playwright test --reporter=list

echo.
echo Done! Open the report:
start "" "D:\INSTALLSURE\frontend\playwright-report\index.html"
pause
