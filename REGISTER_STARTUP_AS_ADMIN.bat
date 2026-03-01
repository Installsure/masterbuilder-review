@echo off
echo Registering InstallSure startup task (requires Admin)...
powershell -ExecutionPolicy Bypass -File "D:\INSTALLSURE\register_startup_elevated.ps1"
pause
