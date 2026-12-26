@echo off
title My portfolio
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0local-server.ps1"
pause
