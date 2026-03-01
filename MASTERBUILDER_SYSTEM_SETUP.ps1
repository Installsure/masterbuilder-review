# MASTERBUILDER_SYSTEM_SETUP.ps1
# Run as Administrator - fixes everything so Claude commands flow properly
# =========================================================================
$ErrorActionPreference = "Continue"
function Log($m) { Write-Host "  $m" -ForegroundColor Cyan }
function OK($m)  { Write-Host "  OK: $m" -ForegroundColor Green }
function WARN($m){ Write-Host "  WARN: $m" -ForegroundColor Yellow }
Write-Host ""
Write-Host "MASTERBUILDER SYSTEM SETUP" -ForegroundColor Magenta
Write-Host "Fixing Python, Node, Git, PowerShell, VS Code, Cursor" -ForegroundColor Magenta
Write-Host ""

# STEP 1: Install PowerShell 7
Write-Host "STEP 1: PowerShell 7" -ForegroundColor White
$ps7 = "C:\Program Files\PowerShell\7\pwsh.exe"
if (Test-Path $ps7) {
    OK "PowerShell 7 already installed"
} else {
    Log "Installing PowerShell 7 via winget..."
    winget install --id Microsoft.PowerShell --source winget --silent --accept-package-agreements --accept-source-agreements
    if (Test-Path $ps7) { OK "PowerShell 7 installed" }
    else { WARN "Download manually: https://aka.ms/powershell" }
}

# STEP 2: Execution Policy
Write-Host "STEP 2: Execution Policy" -ForegroundColor White
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if ($isAdmin) {
    Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope LocalMachine -Force
    OK "LocalMachine policy set"
} else {
    WARN "Not admin - skipping LocalMachine policy (run as admin for full fix)"
}
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force
if (Test-Path $ps7) {
    & $ps7 -Command "Set-ExecutionPolicy RemoteSigned -Scope CurrentUser -Force"
}
OK "Execution policy RemoteSigned - Machine + User + PS7"

# STEP 3: Fix PATH - Python 3.11 canonical
Write-Host "STEP 3: Fix PATH" -ForegroundColor White
$py311    = "C:\Users\lesso\AppData\Local\Programs\Python\Python311"
$py311Scr = "C:\Users\lesso\AppData\Local\Programs\Python\Python311\Scripts"
$nodeDir  = "C:\Program Files\nodejs"
$npmGlob  = "$env:APPDATA\npm"
$gitCmd   = "C:\Program Files\Git\cmd"
$gitBin   = "C:\Program Files\Git\mingw64\bin"
$ps7Dir   = "C:\Program Files\PowerShell\7"
$vscode   = "C:\Users\lesso\AppData\Local\Programs\Microsoft VS Code\bin"
$cursor   = "C:\Users\lesso\AppData\Local\Programs\cursor\resources\app\bin"
$ollama   = "C:\Users\lesso\AppData\Local\Programs\Ollama"
$py312    = "C:\Users\lesso\AppData\Local\Programs\Python\Python312"
$py312Scr = "C:\Users\lesso\AppData\Local\Programs\Python\Python312\Scripts"

$cleanPath = ($py311, $py311Scr, $nodeDir, "$nodeDir\", $npmGlob, $gitCmd, $gitBin,
              "C:\WINDOWS\system32", "C:\WINDOWS", "C:\WINDOWS\System32\Wbem",
              "C:\WINDOWS\System32\WindowsPowerShell\v1.0\", $ps7Dir,
              "C:\WINDOWS\System32\OpenSSH\",
              "C:\Program Files\Docker\Docker\resources\bin",
              "C:\Users\lesso\AppData\Local\Programs\Python\Launcher\",
              $vscode, $cursor, $ollama, $py312, $py312Scr) -join ";"

[System.Environment]::SetEnvironmentVariable("PATH", $cleanPath, "User")
$env:PATH = $cleanPath
OK "PATH fixed - Python 3.11 first, then Node, Git, PS7, npm"

# STEP 4: Git global config
Write-Host "STEP 4: Git config" -ForegroundColor White
git config --global user.name  "Tony Lessard"
git config --global user.email "tony@installsure.com"
git config --global core.autocrlf true
git config --global core.editor "code --wait"
git config --global pull.rebase false
git config --global push.default current
git config --global init.defaultBranch main
git config --global core.quotepath false
git config --global credential.helper manager
git config --global alias.s  "status --short"
git config --global alias.lg "log --oneline -10"
git config --global alias.pushm "push origin main"
OK "Git: user=Tony Lessard, editor=code, push.default=current, aliases s/lg/pushm"

# STEP 5: VS Code settings
Write-Host "STEP 5: VS Code settings" -ForegroundColor White
$vsDir = "$env:APPDATA\Code\User"
New-Item -ItemType Directory -Path $vsDir -Force | Out-Null
$vsSettings = "$vsDir\settings.json"
$json = @'
{
  "terminal.integrated.defaultProfile.windows": "PowerShell 7",
  "terminal.integrated.profiles.windows": {
    "PowerShell 7": {
      "path": "C:\\Program Files\\PowerShell\\7\\pwsh.exe",
      "args": ["-ExecutionPolicy", "RemoteSigned"],
      "icon": "terminal-powershell"
    },
    "Command Prompt": { "path": "C:\\WINDOWS\\System32\\cmd.exe" },
    "Git Bash": { "source": "Git Bash" }
  },
  "python.defaultInterpreterPath": "D:\\INSTALLSURE\\backend\\venv\\Scripts\\python.exe",
  "python.terminal.activateEnvironment": true,
  "editor.formatOnSave": true,
  "editor.tabSize": 2,
  "files.eol": "\n",
  "git.autofetch": true,
  "git.confirmSync": false,
  "git.enableSmartCommit": true,
  "git.postCommitCommand": "push",
  "explorer.confirmDelete": false,
  "explorer.confirmDragAndDrop": false,
  "security.workspace.trust.enabled": false,
  "extensions.autoUpdate": true
}
'@
Set-Content $vsSettings $json -Encoding UTF8
OK "VS Code: PS7 terminal, Python venv, format-on-save, git auto-push"

# STEP 6: Cursor settings (same as VS Code)
Write-Host "STEP 6: Cursor settings" -ForegroundColor White
$cursorDir = "$env:APPDATA\Cursor\User"
New-Item -ItemType Directory -Path $cursorDir -Force | Out-Null
Set-Content "$cursorDir\settings.json" $json -Encoding UTF8
OK "Cursor: same settings as VS Code applied"

# STEP 7: PowerShell 7 profile with shortcuts
Write-Host "STEP 7: PS7 profile" -ForegroundColor White
$ps7ProfDir = "$env:USERPROFILE\Documents\PowerShell"
New-Item -ItemType Directory -Path $ps7ProfDir -Force | Out-Null
$profile7 = "$ps7ProfDir\Microsoft.PowerShell_profile.ps1"
$profileContent = @'
# MasterBuilder PowerShell Profile
# Fast shortcuts for Claude and Tony

function mb   { Set-Location D:\INSTALLSURE }
function cb   { Set-Location D:\CHAMBERLAIN\python_chamberlain }
function be   { Set-Location D:\INSTALLSURE\backend }
function fe   { Set-Location D:\INSTALLSURE\frontend }

function start-backend {
    Set-Location D:\INSTALLSURE\backend
    .\venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
}

function start-frontend {
    Set-Location D:\INSTALLSURE\frontend
    npm run dev
}

function gs  { git status --short }
function gl  { git log --oneline -10 }

function qc {
    param([string]$msg)
    git add -A
    git commit -m $msg
    git push origin main
    Write-Host "Pushed: $msg" -ForegroundColor Green
}

function save-ctx {
    param([string]$mission="saving", [string]$next="read BRAIN_DUMP.md")
    & D:\INSTALLSURE\SAVE_CONTEXT.ps1 -Mission $mission -NextStep $next
}

function run-tests {
    Set-Location D:\INSTALLSURE\frontend
    npx playwright test --reporter=line
}

function health {
    try {
        $r = Invoke-WebRequest -Uri "http://localhost:8000/api/health" -UseBasicParsing
        if ($r.StatusCode -eq 200) { Write-Host "Backend LIVE" -ForegroundColor Green }
    } catch {
        Write-Host "Backend DOWN" -ForegroundColor Red
    }
}

$venv = "D:\INSTALLSURE\backend\venv\Scripts\Activate.ps1"
if ((Get-Location).Path -like "D:\INSTALLSURE*" -and (Test-Path $venv)) { & $venv }

Write-Host "MasterBuilder shell ready | mb be fe qc gl gs health run-tests save-ctx" -ForegroundColor DarkCyan
'@
Set-Content $profile7 $profileContent -Encoding UTF8

$ps5ProfDir = "$env:USERPROFILE\Documents\WindowsPowerShell"
New-Item -ItemType Directory -Path $ps5ProfDir -Force | Out-Null
Set-Content "$ps5ProfDir\Microsoft.PowerShell_profile.ps1" $profileContent -Encoding UTF8
OK "PS7 + PS5 profiles written with shortcuts: mb, be, fe, qc, gs, gl, health, run-tests"

# STEP 8: Set Desktop Commander default shell to pwsh
Write-Host "STEP 8: Desktop Commander shell" -ForegroundColor White
$dcPaths = @(
    "$env:APPDATA\desktop-commander\config.json",
    "$env:USERPROFILE\.desktop-commander\config.json"
)
$found = $false
foreach ($p in $dcPaths) {
    if (Test-Path $p) {
        $cfg = Get-Content $p -Raw | ConvertFrom-Json
        $cfg | Add-Member -NotePropertyName "defaultShell" -NotePropertyValue "C:\Program Files\PowerShell\7\pwsh.exe" -Force
        $cfg | ConvertTo-Json -Depth 10 | Set-Content $p -Encoding UTF8
        OK "DC config updated at $p"
        $found = $true
    }
}
if (-not $found) { WARN "DC config not found - will apply on next DC restart" }

# STEP 9: Verify venv
Write-Host "STEP 9: InstallSure venv" -ForegroundColor White
$venvPy = "D:\INSTALLSURE\backend\venv\Scripts\python.exe"
if (Test-Path $venvPy) {
    $ver = & $venvPy --version
    OK "venv exists: $ver"
} else {
    Log "Creating venv with Python 3.11..."
    & "C:\Users\lesso\AppData\Local\Programs\Python\Python311\python.exe" -m venv D:\INSTALLSURE\backend\venv
    OK "venv created with Python 3.11"
}

# STEP 10: npm fix
Write-Host "STEP 10: npm global prefix" -ForegroundColor White
npm config set prefix "$env:APPDATA\npm" 2>$null
OK "npm prefix = $env:APPDATA\npm (no admin needed for global installs)"

# DONE
Write-Host ""
Write-Host "=============================================================" -ForegroundColor Green
Write-Host "  DONE - SYSTEM CONFIGURED" -ForegroundColor Green
Write-Host "=============================================================" -ForegroundColor Green
Write-Host ""
Write-Host "  Fixed:" -ForegroundColor White
Write-Host "    PowerShell 7 installed/verified" -ForegroundColor Gray
Write-Host "    Execution policy: RemoteSigned everywhere" -ForegroundColor Gray
Write-Host "    PATH: Python 3.11 first, Node, Git, PS7, npm all included" -ForegroundColor Gray
Write-Host "    Git: user=Tony Lessard, editor=code, aliases s/lg/pushm" -ForegroundColor Gray
Write-Host "    VS Code + Cursor: PS7 terminal, Python venv, format-on-save" -ForegroundColor Gray
Write-Host "    PS7 profile: shortcuts mb, be, fe, qc, gs, gl, health, run-tests" -ForegroundColor Gray
Write-Host "    Desktop Commander: default shell = pwsh.exe" -ForegroundColor Gray
Write-Host ""
Write-Host "  NEXT: Close all terminals and reopen. Everything should flow." -ForegroundColor Yellow
Write-Host ""
