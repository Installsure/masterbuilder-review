# Start backend
Set-Location D:\INSTALLSURE\backend
Start-Process -FilePath ".\venv\Scripts\uvicorn.exe" -ArgumentList "app.main:app --host 0.0.0.0 --port 8000" -WindowStyle Normal
Start-Sleep -Seconds 4

# Start frontend
Set-Location D:\INSTALLSURE\frontend
Start-Process -FilePath "cmd" -ArgumentList "/c npm run dev" -WindowStyle Normal
Start-Sleep -Seconds 5

Write-Host "Stack started. Backend: http://localhost:8000  Frontend: http://localhost:5173"
