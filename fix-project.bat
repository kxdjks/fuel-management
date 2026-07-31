@echo off
echo ========================================
echo Fixing Fuel Management System
echo ========================================
echo.

echo Step 1: Cleaning up...
if exist package.json del package.json

echo.
echo Step 2: Creating new package.json...
(
echo {
echo   "name": "fuel-management-system",
echo   "version": "1.0.0",
echo   "description": "Complete Fuel Management System with MERN Stack",
echo   "scripts": {
echo     "start": "concurrently \"npm run server\" \"npm run client\"",
echo     "server": "cd backend && npm run dev",
echo     "client": "cd frontend && npm start",
echo     "install-all": "npm install && cd backend && npm install && cd ../frontend && npm install"
echo   },
echo   "devDependencies": {
echo     "concurrently": "^8.0.1"
echo   }
echo }
) > package.json

echo.
echo Step 3: Installing root dependencies...
call npm install

echo.
echo Step 4: Fixing backend...
cd backend
if exist package.json (
  echo Backend package.json exists
) else (
  echo Creating backend package.json...
  (
    echo {
    echo   "name": "fuel-management-backend",
    echo   "version": "1.0.0",
    echo   "description": "Fuel Management System Backend",
    echo   "main": "server.js",
    echo   "scripts": {
    echo     "start": "node server.js",
    echo     "dev": "nodemon server.js"
    echo   },
    echo   "dependencies": {
    echo     "express": "^4.18.2",
    echo     "mongoose": "^7.0.3",
    echo     "bcryptjs": "^2.4.3",
    echo     "jsonwebtoken": "^9.0.0",
    echo     "cors": "^2.8.5",
    echo     "dotenv": "^16.0.3",
    echo     "express-validator": "^7.0.1",
    echo     "nodemailer": "^6.9.1"
    echo   },
    echo   "devDependencies": {
    echo     "nodemon": "^2.0.22"
    echo   }
    echo }
  ) > package.json
)
echo Installing backend dependencies...
call npm install

echo.
echo Step 5: Fixing frontend...
cd ../frontend
if exist package.json (
  echo Frontend package.json exists
) else (
  echo Creating frontend package.json...
  (
    echo {
    echo   "name": "fuel-management-frontend",
    echo   "version": "1.0.0",
    echo   "private": true,
    echo   "dependencies": {
    echo     "react": "^18.2.0",
    echo     "react-dom": "^18.2.0",
    echo     "react-router-dom": "^6.10.0",
    echo     "axios": "^1.3.5",
    echo     "react-toastify": "^9.1.2",
    echo     "recharts": "^2.5.0",
    echo     "date-fns": "^2.29.3",
    echo     "@mui/material": "^5.12.1",
    echo     "@mui/icons-material": "^5.11.16",
    echo     "@emotion/react": "^11.10.8",
    echo     "@emotion/styled": "^11.10.6",
    echo     "react-hook-form": "^7.43.9",
    echo     "@hookform/resolvers": "^3.1.0",
    echo     "yup": "^1.1.1",
    echo     "react-table": "^7.8.0",
    echo     "web-vitals": "^2.1.4"
    echo   },
    echo   "scripts": {
    echo     "start": "react-scripts start",
    echo     "build": "react-scripts build",
    echo     "test": "react-scripts test",
    echo     "eject": "react-scripts eject"
    echo   },
    echo   "devDependencies": {
    echo     "react-scripts": "5.0.1"
    echo   },
    echo   "browserslist": {
    echo     "production": [
    echo       "^>0.2%%",
    echo       "not dead",
    echo       "not op_mini all"
    echo     ],
    echo     "development": [
    echo       "last 1 chrome version",
    echo       "last 1 firefox version",
    echo       "last 1 safari version"
    echo     ]
    echo   },
    echo   "proxy": "http://localhost:5000"
    echo }
  ) > package.json
)
echo Installing frontend dependencies...
call npm install

echo.
echo ========================================
echo Fix Complete!
echo ========================================
echo.
echo To start the application:
echo 1. Make sure MongoDB is running
echo 2. Run: npm start
echo.
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
pause