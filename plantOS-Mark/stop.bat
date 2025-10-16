@echo off
echo Stopping plantOS...

echo Stopping Docker containers...
cd docker
docker-compose down --remove-orphans 2>nul
cd ..

echo Stopping servers...
taskkill /f /im node.exe 2>nul

echo.
echo plantOS stopped!
echo.
echo Press any key to close this window...
timeout /t -1 >nul
