@echo off
echo Generating self-signed SSL certificate for HTTPS development...
echo.

REM Check if OpenSSL is available
where openssl >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo OpenSSL is not installed or not in PATH.
    echo.
    echo Please install OpenSSL or use WSL to run:
    echo openssl req -x509 -newkey rsa:4096 -keyout server.key -out server.cert -days 365 -nodes -subj "/CN=localhost"
    echo.
    pause
    exit /b 1
)

openssl req -x509 -newkey rsa:4096 -keyout server.key -out server.cert -days 365 -nodes -subj "/CN=localhost"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo Certificates generated successfully!
    echo - server.key (private key)
    echo - server.cert (certificate)
    echo.
    echo You can now run: npm run https
) else (
    echo.
    echo Error generating certificates. Please install OpenSSL.
)

pause