@echo off
chcp 65001 >nul
title Firmar Snake Evolution
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0firmar.ps1"
pause
