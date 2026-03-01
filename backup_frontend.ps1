$bak = "D:\INSTALLSURE\frontend_backup_" + (Get-Date -Format "yyyyMMdd_HHmm")
Copy-Item "D:\INSTALLSURE\frontend" $bak -Recurse -Force
Write-Host "Backup: $bak"
