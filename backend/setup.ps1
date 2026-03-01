# install deps and init DB
$ErrorActionPreference = "Stop"
$Root = "D:\INSTALLSURE\backend"
Set-Location $Root

Write-Host "Setting up InstallSure backend..." -ForegroundColor Cyan

# Create venv
python -m venv venv
Write-Host "Venv created" -ForegroundColor Green

# Install deps
Write-Host "Installing packages..." -ForegroundColor Cyan
& ".\venv\Scripts\pip.exe" install -r requirements.txt --quiet
Write-Host "Packages installed" -ForegroundColor Green

# Init DB
Write-Host "Creating database..." -ForegroundColor Cyan
& ".\venv\Scripts\python.exe" -c "import sys; sys.path.insert(0,'D:\\INSTALLSURE\\backend'); from app.models import create_tables; create_tables()"
Write-Host "Database created" -ForegroundColor Green

Write-Host "Backend ready! Run: .\venv\Scripts\uvicorn.exe app.main:app --reload --port 8000" -ForegroundColor Green
