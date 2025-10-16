@echo off
echo Starting plantOS...

echo Starting Docker containers...
cd docker
docker-compose up -d postgres redis
cd ..

echo Waiting for database...
timeout /t 5 /nobreak > nul

echo Starting backend server...
cd backend
start /B npm start
cd ..

echo Opening frontend in browser...
start http://localhost:3000

echo.
echo plantOS is running!
echo Backend: http://localhost:3000
echo Frontend: http://localhost:3000
echo.
echo Press any key to close this window...
pause > nul
