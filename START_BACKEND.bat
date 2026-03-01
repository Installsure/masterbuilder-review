@echo off
cd /d D:\INSTALLSURE\backend
venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload > uvicorn.log 2>&1
