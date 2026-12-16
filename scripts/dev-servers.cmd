@echo off
rem ---------------------------------------------------------------------------
rem  aura-flowing dev servers wrapper.
rem
rem  Ports are fixed project-wide (see decideLogs/06-local-dev-environment.md):
rem    frontend  next dev -p 5174         http://localhost:5174
rem    backend   wrangler dev --port 8789 http://127.0.0.1:8789
rem
rem  Usage:
rem    scripts\dev-servers.cmd -Restart
rem    scripts\dev-servers.cmd -Status
rem    scripts\dev-servers.cmd -HealthOnly
rem    scripts\dev-servers.cmd -Start
rem    scripts\dev-servers.cmd -Stop
rem
rem  Exit codes are passed through from the PowerShell script:
rem    0 healthy, 1 backend failed, 2 frontend failed, 3 both failed,
rem    64 refused, 65 bad parameters, 66 apps/web missing.
rem
rem  Kept ASCII on purpose: cmd.exe reads batch files with the OEM code page.
rem ---------------------------------------------------------------------------
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0dev-servers.ps1" %*
exit /b %ERRORLEVEL%
