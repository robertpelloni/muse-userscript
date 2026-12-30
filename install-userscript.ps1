# install-userscript.ps1 - stage the Muse scroll-pin userscript on THIS machine.
#
# What it does:
#   1. Force-installs a script manager via browser policy:
#        Chrome + Edge -> Tampermonkey (Chrome Web Store id, policy forcelist)
#        Firefox       -> Violentmonkey (policies.json ExtensionSettings)
#   2. Serves the canonical .user.js from this folder on http://127.0.0.1:8799
#      (loopback only) so the managers can intercept it as a script install.
#   3. Opens every installed browser first at about:blank (lets the manager
#      install land), waits, then opens the script URL in each browser.
#      Each browser shows the manager's install page: ONE confirm click each.
#   4. Writes install-checklist.txt next to this script.
#
# Update path: edit the canonical muse-no-scroll-jump.user.js (bump @version),
# re-run this installer on the machine, click the manager's update prompt.
# (Deliberately no @updateURL: no always-on host; a re-run is the update.)
#
# Run elevated (policy writes need admin), in the user's interactive session.

$ErrorActionPreference = 'Continue'
$dir = $PSScriptRoot
$scriptFile = Join-Path $dir 'muse-no-scroll-jump.user.js'
$checklist = Join-Path $dir 'install-checklist.txt'
$port = 8799
$url = "http://127.0.0.1:$port/muse-no-scroll-jump.user.js"
$TM = 'dhdgffkkebhmkfjojejmpbldmpobfkfo;https://clients2.google.com/service/update2/crx'
$lines = @()
function Note($s) { $script:lines += $s; Write-Host $s }

Note ('=== userscript install on ' + $env:COMPUTERNAME + ' - ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ===')
if (-not (Test-Path $scriptFile)) { Note 'FATAL: canonical script missing next to installer'; $lines | Set-Content $checklist; exit 1 }
Note ('script: ' + $scriptFile)

# --- local server (loopback only) ---
$listening = $false
try { $listening = (Test-NetConnection -ComputerName 127.0.0.1 -Port $port -WarningAction SilentlyContinue).TcpTestSucceeded } catch {}
if ($listening) {
  Note "server: already listening on $port"
} else {
  $py = @('C:\Python315\python.exe', 'C:\Users\hyper\AppData\Local\Programs\Python\Python312\python.exe') |
        Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $py) { $c = Get-Command python -ErrorAction SilentlyContinue; if ($c) { $py = $c.Source } }
  if ($py) {
    $srv = Start-Process -FilePath $py -ArgumentList @('-m', 'http.server', $port, '--bind', '127.0.0.1', '--directory', $dir) -WindowStyle Hidden -PassThru
    Start-Sleep -Seconds 2
    Note ("server: started python http.server pid=" + $srv.Id + " on 127.0.0.1:$port serving $dir (loopback only; stop with: Stop-Process -Id " + $srv.Id + ")")
  } else {
    Note 'server: NO PYTHON FOUND - script URL cannot be served; browsers not opened'
  }
}

function Set-Forcelist($policyPath, $entry, $label) {
  try {
    if (-not (Test-Path $policyPath)) { New-Item -Path $policyPath -Force | Out-Null }
    $existing = (Get-Item $policyPath).Property
    foreach ($name in $existing) {
      if ((Get-ItemPropertyValue -Path $policyPath -Name $name) -like 'dhdgffkkebhmkfjojejmpbldmpobfkfo*') {
        Note ("$label policy: Tampermonkey entry already present (value $name)")
        return $true
      }
    }
    $n = 1
    while ($existing -contains "$n") { $n++ }
    New-ItemProperty -Path $policyPath -Name "$n" -Value $entry -PropertyType String -Force | Out-Null
    Note ("$label policy: Tampermonkey forcelist entry added (value $n)")
    return $true
  } catch {
    Note ("$label policy: FAILED - " + $_.Exception.Message + ' (installer must run elevated)')
    return $false
  }
}

function Find-Exe($paths) { $paths | Where-Object { Test-Path $_ } | Select-Object -First 1 }

$browsers = @()

# --- Chrome ---
$chrome = Find-Exe @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe")
if ($chrome) {
  $ok = Set-Forcelist 'HKLM:\SOFTWARE\Policies\Google\Chrome\ExtensionInstallForcelist' $TM 'Chrome'
  $browsers += @{ name = 'Chrome'; exe = $chrome; policy = $ok }
  Note 'Chrome: INSTALLED'
} else { Note 'Chrome: not installed - skipped' }

# --- Edge ---
$edge = Find-Exe @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe")
if ($edge) {
  $ok = Set-Forcelist 'HKLM:\SOFTWARE\Policies\Microsoft\Edge\ExtensionInstallForcelist' $TM 'Edge'
  $browsers += @{ name = 'Edge'; exe = $edge; policy = $ok }
  Note 'Edge: INSTALLED'
} else { Note 'Edge: not installed - skipped' }

# --- Firefox ---
$ff = Find-Exe @("$env:ProgramFiles\Mozilla Firefox\firefox.exe", "${env:ProgramFiles(x86)}\Mozilla Firefox\firefox.exe")
if ($ff) {
  Note 'Firefox: INSTALLED'
  try {
    $distDir = Join-Path (Split-Path $ff) 'distribution'
    if (-not (Test-Path $distDir)) { New-Item -ItemType Directory -Path $distDir -Force | Out-Null }
    $polFile = Join-Path $distDir 'policies.json'
    $pol = $null
    if (Test-Path $polFile) {
      try { $pol = Get-Content $polFile -Raw | ConvertFrom-Json } catch { $pol = $null }
    }
    if (-not $pol) { $pol = [pscustomobject]@{ policies = [pscustomobject]@{} } }
    if (-not $pol.policies) { $pol | Add-Member -NotePropertyName policies -NotePropertyValue ([pscustomobject]@{}) }
    if (-not $pol.policies.ExtensionSettings) { $pol.policies | Add-Member -NotePropertyName ExtensionSettings -NotePropertyValue ([pscustomobject]@{}) }
    $vmId = '{aecec67f-0d10-4fa7-b7c7-609a2db280cf}'
    $vmEntry = [pscustomobject]@{
      installation_mode = 'force_installed'
      install_url = 'https://addons.mozilla.org/firefox/downloads/latest/violentmonkey/latest.xpi'
    }
    if ($pol.policies.ExtensionSettings.$vmId) {
      $pol.policies.ExtensionSettings.$vmId = $vmEntry
      Note 'Firefox policy: Violentmonkey entry updated in policies.json'
    } else {
      $pol.policies.ExtensionSettings | Add-Member -NotePropertyName $vmId -NotePropertyValue $vmEntry
      Note 'Firefox policy: Violentmonkey force-install added to policies.json'
    }
    ($pol | ConvertTo-Json -Depth 8) | Set-Content $polFile -Encoding UTF8
    $browsers += @{ name = 'Firefox'; exe = $ff; policy = $true }
  } catch {
    Note ('Firefox policy: FAILED - ' + $_.Exception.Message)
    $browsers += @{ name = 'Firefox'; exe = $ff; policy = $false }
  }
} else { Note 'Firefox: not installed - skipped' }

# --- open browsers: blank first (manager install lands), then the script page ---
if ($browsers.Count -gt 0) {
  foreach ($b in $browsers) {
    try { Start-Process -FilePath $b.exe -ArgumentList 'about:blank'; Note ($b.name + ': launched (manager install landing)') }
    catch { Note ($b.name + ': LAUNCH FAILED - ' + $_.Exception.Message) }
  }
  Note 'waiting 25s for manager installs...'
  Start-Sleep -Seconds 25
  foreach ($b in $browsers) {
    try {
      Start-Process -FilePath $b.exe -ArgumentList $url
      Note ($b.name + ': install page opened -> AWAITING ROBERT''S CONFIRM CLICK in the manager tab')
    } catch { Note ($b.name + ': OPEN FAILED - ' + $_.Exception.Message) }
  }
  Note 'NOTE: if a tab shows raw script text instead of an install prompt, the manager was not ready yet - wait a minute and re-run this installer (idempotent).'
  Note 'NOTE: Firefox applies policies.json at startup; if Firefox was already running, restart it once.'
}

Note '=== checklist written ==='
$lines | Set-Content $checklist -Encoding UTF8
