@echo off
rem Double-clique sur ce fichier pour jouer
cd /d "%~dp0"
title Le Manoir
where go >nul 2>nul
if errorlevel 1 (
  echo Il faut installer Go : https://go.dev/dl
  pause
  exit /b 1
)
go run .
if errorlevel 1 pause
