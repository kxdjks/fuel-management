@echo off
echo ========================================
echo FIXING AUTHENTICATION ISSUES
echo ========================================
echo.

echo Step 1: Creating admin user with plain password...
node create-plain-admin.js

echo.
echo Step 2: Starting server...
echo.
echo ========================================
echo SERVER STARTING...
echo ========================================
echo.
echo Login with:
echo Email: admin@example.com
echo Password: admin123
echo.
npm run dev