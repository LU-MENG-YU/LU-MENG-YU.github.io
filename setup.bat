@echo off
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo Python 3 is required. Install Python and enable Add to PATH.
  pause
  exit /b 1
)
python migrate_legacy.py --online
if errorlevel 1 goto fail
python build.py
if errorlevel 1 goto fail
echo.
echo Build successful. Original files have been archived, not deleted.
echo To preview: python -m http.server 8000 --directory dist
pause
exit /b 0
:fail
echo Setup failed. Original root files were not deleted.
pause
exit /b 1
