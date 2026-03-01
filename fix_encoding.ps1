$content = Get-Content 'D:\INSTALLSURE\MASTERBUILDER_SYSTEM_SETUP.ps1' -Raw
$content = $content -replace [char]0x2014, '-'
$content = $content -replace [char]0x2013, '-'
$content = $content -replace [char]0x201C, '"'
$content = $content -replace [char]0x201D, '"'
$content = $content -replace [char]0x2019, "'"
$content = $content -replace [char]0x2018, "'"
Set-Content 'D:\INSTALLSURE\MASTERBUILDER_SYSTEM_SETUP.ps1' $content -Encoding UTF8
Write-Host "Fixed"
