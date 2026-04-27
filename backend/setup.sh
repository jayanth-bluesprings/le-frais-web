#!/bin/bash

# Le Frais Backend - Quick Start Script
# This script sets up and runs the entire backend

echo "🚀 Le Frais Backend Quick Start"
echo "================================"

# Step 1: Check Docker
echo "✓ Checking Docker..."
if ! command -v docker &> /dev/null; then
    echo "❌ Docker not found. Please install Docker Desktop."
    exit 1
fi

# Step 2: Start Infrastructure
echo "✓ Starting Docker containers..."
docker compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 10

# Step 3: Install dependencies
echo "✓ Installing Node packages..."
npm install

# Step 4: Start Worker
echo "✓ Starting Temporal Worker (Terminal 1 of 2)..."
echo ""
echo "To start Worker, run in a NEW terminal:"
echo "  npm run dev:worker"
echo ""

# Step 5: Start API
echo "✓ Starting API Server (Terminal 2 of 2)..."
echo ""
echo "To start API, run in ANOTHER NEW terminal:"
echo "  npm run dev:api"
echo ""

echo "================================"
echo "✅ Setup Complete!"
echo ""
echo "Next Steps:"
echo "1. Open Terminal 1 and run: npm run dev:worker"
echo "2. Open Terminal 2 and run: npm run dev:api"
echo ""
echo "Then access:"
echo "  🕐 Temporal UI:  http://localhost:8233"
echo "  📊 pgAdmin:      http://localhost:5050"
echo "  🔌 API:          http://localhost:4000"
echo ""
echo "pgAdmin Login: admin@local.test / admin"
