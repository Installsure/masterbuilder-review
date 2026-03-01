Set-Location D:\INSTALLSURE\backend
.\venv\Scripts\python.exe -m py_compile app\main.py
if ($LASTEXITCODE -eq 0) { Write-Host "SYNTAX OK" } else { Write-Host "SYNTAX ERROR" }
