# scripts/register-backend-task.ps1 — 스테이징 PC에서 사람이 한 번만 실행: 백엔드 jar를 실행할 작업 스케줄러 작업을 등록한다
# NFR-06, D-61: 작업은 PC가 켜질 때 자동으로 시작하고, 실패하면 1분 뒤 최대 3번 다시 시작한다. 배포 스크립트는 이 작업을 멈추고(Stop) 켠다(Start)
# 작업 계정에 "일괄 작업으로 로그온" 권한을 주고(없으면 0x80070569로 한 번도 실행되지 않는다), 배터리 전원에서도 시작·유지한다
# 이미 등록된 작업이 있으면 덮어쓴다(-Force). 권한이 이미 있으면 다시 넣지 않는다
# 사용(관리자 PowerShell): powershell -ExecutionPolicy Bypass -File .\scripts\register-backend-task.ps1 -User eduhub-runner [-JavaExe <JDK 21 이상의 java.exe>]
# 이 파일은 Windows PowerShell 5.1이 한글을 읽을 수 있게 UTF-8(BOM)으로 저장한다
#
# 등록 전에 사람이 준비할 것 (D-60, D-61)
# - -User 계정의 사용자 환경 변수: DB_URL, DB_USERNAME, DB_PASSWORD, EDUHUB_JWT_SECRET (staging 프로필은 .env를 읽지 않는다)
#   값에 따옴표·앞뒤 공백을 넣지 않는다 (DB_URL이 jdbc:로 시작하지 않으면 기동에 실패한다)
# - JDK 21 이상. -JavaExe를 주지 않으면 PATH의 java.exe를 쓰되 21 미만이면 멈춘다
param(
    [Parameter(Mandatory = $true)][string]$User,   # self-hosted 러너 서비스와 같은 계정 (D-61: eduhub-runner)
    [string]$JavaExe,                              # 기본: PATH의 java.exe
    [string]$Root,                                 # 기본: 프로젝트 루트의 run\staging\backend (GitHub 환경 변수 BACKEND_ROOT와 같게)
    [string]$WebRoot,                              # 기본: 프로젝트 루트의 run\staging\web (FRONTEND_WEB_ROOT와 같게)
    [int]$Port = 8081,                             # APP_URL의 포트와 같게. 개발 백엔드(8080)와 함께 띄운다
    [string]$TaskName = 'EduHubBackend',
    [string]$SpringProfile = 'staging'
)
$ErrorActionPreference = 'Stop'
# Windows PowerShell 5.1은 [Parameter()]가 있는 스크립트의 param 기본값 계산 때 $PSScriptRoot가 비어 있으므로 본문에서 정한다
if (-not $Root) { $Root = Join-Path $PSScriptRoot '..\run\staging\backend' }
if (-not $WebRoot) { $WebRoot = Join-Path $PSScriptRoot '..\run\staging\web' }

$principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw '관리자 PowerShell에서 실행하세요 (작업 등록과 폴더 권한 설정에 필요합니다).'
}

# java.exe와 버전 확인. 5.1에서 네이티브 명령의 stderr를 2>&1로 받으면 오류로 바뀌므로 cmd가 합쳐서 넘기게 한다
if (-not $JavaExe) { $JavaExe = (Get-Command java.exe).Source }
if (-not (Test-Path -LiteralPath $JavaExe)) { throw "java.exe가 없습니다: $JavaExe" }
$JavaExe = (Resolve-Path -LiteralPath $JavaExe).Path
$versionText = (cmd /c "`"$JavaExe`" -version 2>&1") -join "`n"
if ($versionText -notmatch 'version "(\d+)') { throw "Java 버전을 읽지 못했습니다: $JavaExe`n$versionText" }
$major = [int]$Matches[1]
if ($major -lt 21) {
    throw "JDK 21 이상이 필요합니다. $JavaExe 는 $major 입니다 (1이면 Java 8). -JavaExe로 JDK 21의 java.exe를 지정하세요."
}

# 폴더 만들기: current.jar(배포 스크립트가 바꿔 넣는 실행 jar), releases(지난 버전), logs, config
$Root = (New-Item -ItemType Directory -Force -Path $Root).FullName
$WebRoot = (New-Item -ItemType Directory -Force -Path $WebRoot).FullName
foreach ($dir in 'releases', 'logs', 'config') { New-Item -ItemType Directory -Force -Path (Join-Path $Root $dir) | Out-Null }

# 작업 계정이 jar 교체·로그 쓰기를 할 수 있게 두 폴더에 수정 권한을 준다
foreach ($dir in $Root, $WebRoot) {
    & icacls $dir /grant "${User}:(OI)(CI)M" /T /Q | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "폴더 권한 설정 실패($LASTEXITCODE): $dir" }
}

# "일괄 작업으로 로그온"(SeBatchLogonRight) 권한. 비밀번호로 로그온하는 작업은 이 권한이 있어야 실행된다
# secedit의 /configure는 그 권한의 목록을 통째로 바꾸므로, 지금 목록을 읽어 작업 계정만 덧붙인다
$account = $User -replace '^\.\\', ''
$sid = (New-Object Security.Principal.NTAccount($account)).Translate([Security.Principal.SecurityIdentifier]).Value
$exp = Join-Path $env:TEMP 'eduhub-rights-exp.inf'
$imp = Join-Path $env:TEMP 'eduhub-rights-imp.inf'
$db = Join-Path $env:TEMP 'eduhub-rights.sdb'
try {
    & secedit /export /cfg $exp /areas USER_RIGHTS | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "권한 목록 내보내기 실패($LASTEXITCODE)" }
    $match = Select-String -LiteralPath $exp -Pattern '^SeBatchLogonRight\s*=\s*(.*)$'
    $current = if ($match) { $match.Matches[0].Groups[1].Value.Trim() } else { '' }
    $members = @($current -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ })
    if ($members -contains "*$sid" -or $members -contains $account) {
        Write-Host "일괄 작업으로 로그온 권한: $account 에 이미 있습니다"
    }
    else {
        $value = (@($members) + "*$sid") -join ','
        @('[Unicode]', 'Unicode=yes', '[Version]', 'signature="$CHICAGO$"', 'Revision=1', '[Privilege Rights]', "SeBatchLogonRight = $value") |
            Set-Content -LiteralPath $imp -Encoding Unicode
        & secedit /configure /db $db /cfg $imp /areas USER_RIGHTS | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "일괄 작업으로 로그온 권한 부여 실패($LASTEXITCODE)" }
        Write-Host "일괄 작업으로 로그온 권한: $account 에 부여했습니다"
    }
}
finally {
    Remove-Item -LiteralPath $exp, $imp, $db -ErrorAction SilentlyContinue
}

# 실행 인자. 포트·화면 폴더는 GitHub 환경 변수가 작업에 전달되지 않으므로 여기서 고정한다 (D-61)
$argLine = @(
    "-jar `"$Root\current.jar`""
    "--spring.profiles.active=$SpringProfile"
    "--server.port=$Port"
    "--eduhub.web-root=`"$WebRoot`""
    "--logging.file.name=`"$Root\logs\eduhub.log`""
) -join ' '

$action = New-ScheduledTaskAction -Execute $JavaExe -Argument $argLine -WorkingDirectory $Root
$trigger = New-ScheduledTaskTrigger -AtStartup
# 기본값은 "AC 전원일 때만 시작, 배터리로 바뀌면 중지"라서 노트북에서는 시작하지 않거나 멈추므로 끈다
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew `
    -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$cred = Get-Credential -UserName $User -Message "작업을 실행할 계정($User)의 비밀번호"
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings `
    -User $cred.UserName -Password $cred.GetNetworkCredential().Password -RunLevel Limited -Force | Out-Null

Write-Host "등록 완료: 작업 '$TaskName' -> $JavaExe $argLine (작업 폴더 $Root)"
Write-Host "처음 한 번은 jar가 없으므로 실행하지 않습니다. 배포 스크립트로 첫 버전을 배포하세요."
