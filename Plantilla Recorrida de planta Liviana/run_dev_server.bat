@echo off
setlocal

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
	echo [ERROR] Node.js no esta instalado o no esta disponible en PATH.
	echo Instala Node.js y vuelve a ejecutar este archivo.
	exit /b 1
)

if not exist "node_modules\.bin\vite.cmd" (
	echo [ERROR] No se encontro Vite en node_modules.
	echo Instala las dependencias ejecutando: npm install
	exit /b 1
)

echo Iniciando el servidor de desarrollo de Vite...
echo URL local: http://127.0.0.1:10001
echo Presiona Ctrl+C para detenerlo.
echo.

call "node_modules\.bin\vite.cmd" --host 127.0.0.1
exit /b %errorlevel%
