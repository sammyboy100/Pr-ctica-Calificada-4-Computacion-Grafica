@echo off
REM Museo Virtual UNI - arranque en Windows (doble clic)
cd /d "%~dp0"
where python >nul 2>nul || (echo Necesitas Python 3.9 o superior: https://www.python.org/downloads/ & pause & exit /b 1)
if not exist .venv (
  echo Creando entorno virtual...
  python -m venv .venv
)
call .venv\Scripts\activate.bat
echo Instalando dependencias...
python -m pip install -q -r requirements.txt
echo.
echo  Museo Virtual UNI en http://localhost:5050
echo  (para cerrarlo: Ctrl+C)
echo.
start "" http://localhost:5050
python main.py
pause
