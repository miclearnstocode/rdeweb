@echo off
setlocal
set "PROJECT=C:\Users\Cogito\Documents\rdeweb"
set "XAMPP=C:\xampp"
set "LOGIN=http://127.0.0.1:8000/account/Login"

if not exist "%PROJECT%\index.php" goto missing
if not exist "%XAMPP%\php\php.exe" goto missing
if not exist "%XAMPP%\mysql\bin\mysqld.exe" goto missing

call :check_db
if not errorlevel 1 goto web
echo Starting XAMPP MySQL...
start "RDE MySQL" /D "%XAMPP%" "%XAMPP%\mysql\bin\mysqld.exe" --defaults-file=mysql\bin\my.ini --standalone --console --bind-address=127.0.0.1
for /L %%i in (1,1,20) do (
    call :check_db
    if not errorlevel 1 goto web
    timeout /t 1 /nobreak >nul
)
echo Could not connect to the RDE database. Check the RDE MySQL window or XAMPP Control Panel.
goto failed

:web
call :check_web
if not errorlevel 1 goto open
echo Starting PHP...
start "RDE PHP" /D "%PROJECT%" "%XAMPP%\php\php.exe" -S 127.0.0.1:8000 index.php
for /L %%i in (1,1,10) do (
    call :check_web
    if not errorlevel 1 goto open
    timeout /t 1 /nobreak >nul
)
echo Could not load the login page. Check the RDE PHP window for errors.
goto failed

:open
start "" "%LOGIN%"
exit /b 0

:check_db
"%XAMPP%\mysql\bin\mysql.exe" --no-defaults --protocol=tcp --host=127.0.0.1 --port=3306 --user=root --connect-timeout=2 --database=capsued_rdesystem --execute="SELECT 1" >nul 2>&1
exit /b %errorlevel%

:check_web
curl.exe --noproxy "*" --fail --silent --max-time 2 "%LOGIN%" | findstr /I /L /C:"/client/index.js" >nul
exit /b %errorlevel%

:missing
echo Could not find the RDE project or XAMPP. Check PROJECT and XAMPP at the top of this file.
:failed
pause
exit /b 1
