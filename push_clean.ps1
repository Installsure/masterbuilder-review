Set-Location "D:\INSTALLSURE_REVIEW"

Write-Host "Resetting git history to remove secret commits..." -ForegroundColor Yellow

# Orphan branch = brand new history, no parent commits carrying the old secret
git checkout --orphan clean-main
git add -A
git commit -m "review-copy: sanitized public mirror $(Get-Date -Format 'yyyy-MM-dd') (clean history)"

# Delete old main, rename clean-main to main
git branch -D main
git branch -m clean-main main

Write-Host "Pushing clean history (force)..." -ForegroundColor Yellow
git push public main --force

Write-Host "Done." -ForegroundColor Green
