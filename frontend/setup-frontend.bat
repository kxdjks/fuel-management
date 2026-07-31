@echo off
echo Creating frontend structure...

if not exist public mkdir public
if not exist src mkdir src
if not exist src\components mkdir src\components
if not exist src\pages mkdir src\pages
if not exist src\context mkdir src\context
if not exist src\utils mkdir src\utils

echo Creating public files...
echo ^<!DOCTYPE html^>^<html lang="en"^>^<head^>^<meta charset="utf-8" /^>^<meta name="viewport" content="width=device-width, initial-scale=1" /^>^<title^>Fuel Management System^</title^>^</head^>^<body^>^<div id="root"^>^</div^>^</body^>^</html^> > public\index.html

echo Creating placeholder pages...
echo import React from 'react'; > src\pages\Vehicles.js
echo const Vehicles = () =^> { return ^<div^>Vehicles^</div^>; }; >> src\pages\Vehicles.js
echo export default Vehicles; >> src\pages\Vehicles.js

echo All files created!
echo Now run: npm install && npm start
pause