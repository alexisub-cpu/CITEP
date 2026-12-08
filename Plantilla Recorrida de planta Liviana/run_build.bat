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

echo Compilando el proyecto para produccion...
echo.

call "node_modules\.bin\vite.cmd" build
if errorlevel 1 (
	echo.
	echo [ERROR] No se pudo generar el bundle.
	exit /b 1
)

echo.
echo Build completado correctamente.
echo Sube a produccion todo el contenido de: "%~dp0dist"
exit /b 0
