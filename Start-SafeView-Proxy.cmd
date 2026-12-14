@echo off
cd /d "%~dp0"
node "proxy\safeview-proxy.mjs"
echo.
echo Keep this window open while SafeView is in use.
pause

