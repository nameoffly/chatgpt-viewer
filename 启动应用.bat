@echo off
chcp 65001 > nul
cd /d "%~dp0"
echo 正在启动 ChatGPT Viewer...
echo.
npm start
