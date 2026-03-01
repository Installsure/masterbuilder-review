$files = @(
    'D:\INSTALLSURE_REVIEW\backend\app\chamberlain_service.py',
    'D:\INSTALLSURE_REVIEW\deploy\DEPLOY_NOW.ps1',
    'D:\INSTALLSURE_REVIEW\deploy\do_deploy.bat',
    'D:\INSTALLSURE_REVIEW\deploy\server_setup.sh',
    'D:\INSTALLSURE_REVIEW\deploy\DO_DEPLOY.ps1',
    'D:\INSTALLSURE_REVIEW\deploy\FULL_DEPLOY.ps1',
    'D:\INSTALLSURE_REVIEW\deploy\FULL_DEPLOY_NOW.bat',
    'D:\INSTALLSURE_REVIEW\deploy\RUN_DEPLOY.ps1'
)
foreach ($f in $files) {
    if (Test-Path $f) {
        $c = Get-Content $f -Raw
        $new = $c -replace 'sk-ant-[a-zA-Z0-9\-_]+', 'YOUR-ANTHROPIC-API-KEY-HERE'
        if ($c -ne $new) {
            Set-Content $f $new -NoNewline
            Write-Host "Sanitized: $f" -ForegroundColor Green
        } else {
            Write-Host "No key found: $f" -ForegroundColor Gray
        }
    } else {
        Write-Host "Not found: $f" -ForegroundColor Yellow
    }
}
Write-Host "Done." -ForegroundColor Cyan
