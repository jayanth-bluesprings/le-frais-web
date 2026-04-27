@echo off
REM Le Frais Backend - Quick Start Script (Windows)

echo 🚀 Le Frais Backend Quick Start
echo ================================
echo.

echo ✓ Starting Docker containers...
docker compose up -d

echo ⏳ Waiting for services to start (10 seconds)...
timeout /t 10

echo ✓ Installing Node packages...
call npm install

echo.
echo ================================
echo ✅ Setup Complete!
echo.
echo Next Steps:
echo 1. Open Terminal 1 and run: npm run dev:worker
echo 2. Open Terminal 2 and run: npm run dev:api
echo.
echo Then access:
echo   🕐 Temporal UI:  http://localhost:8233
echo   📊 pgAdmin:      http://localhost:5050
echo   🔌 API:          http://localhost:4000
echo.
echo pgAdmin Login: admin@local.test / admin
echo.
pause
