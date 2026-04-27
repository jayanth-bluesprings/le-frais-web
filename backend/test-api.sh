#!/bin/bash

# API Test Script
# Test the backend API endpoints

API_URL="http://localhost:4000"
ORDER_ID=""

echo "🧪 Testing Le Frais Backend API"
echo "================================"
echo "API URL: $API_URL"
echo ""

# Test 1: Health Check
echo "Test 1: Health Check"
echo "GET $API_URL/health"
curl -s "$API_URL/health" | jq .
echo ""

# Test 2: Create Order
echo "Test 2: Create Order"
echo "POST $API_URL/api/orders"

RESPONSE=$(curl -s -X POST "$API_URL/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "orderType": "Dine In",
    "tableNumber": 3,
    "customerName": "Rahul Sharma",
    "phone": "9876543210",
    "items": [
      {
        "itemId": "m1",
        "name": "Veg Momos",
        "price": 120,
        "quantity": 2,
        "isVeg": true
      },
      {
        "itemId": "c3",
        "name": "Chilli Chicken",
        "price": 180,
        "quantity": 1,
        "isVeg": false
      }
    ]
  }')

echo "$RESPONSE" | jq .

# Extract order ID
ORDER_ID=$(echo "$RESPONSE" | jq -r '.orderId')
echo "✓ Order ID: $ORDER_ID"
echo ""

# Test 3: Fetch Order
echo "Test 3: Fetch Order"
echo "GET $API_URL/api/orders/$ORDER_ID"
curl -s "$API_URL/api/orders/$ORDER_ID" | jq .
echo ""

# Test 4: Update Status
echo "Test 4: Update Status to ACCEPTED"
echo "POST $API_URL/api/orders/$ORDER_ID/status"
curl -s -X POST "$API_URL/api/orders/$ORDER_ID/status" \
  -H "Content-Type: application/json" \
  -d '{"status": "ACCEPTED"}' | jq .
echo ""

# Test 5: Update Status to PREPARING
echo "Test 5: Update Status to PREPARING"
curl -s -X POST "$API_URL/api/orders/$ORDER_ID/status" \
  -H "Content-Type: application/json" \
  -d '{"status": "PREPARING"}' | jq .
echo ""

# Test 6: Update Status to READY
echo "Test 6: Update Status to READY"
curl -s -X POST "$API_URL/api/orders/$ORDER_ID/status" \
  -H "Content-Type: application/json" \
  -d '{"status": "READY"}' | jq .
echo ""

# Test 7: Fetch Final Order
echo "Test 7: Fetch Final Order"
curl -s "$API_URL/api/orders/$ORDER_ID" | jq .
echo ""

echo "================================"
echo "✅ Tests Complete!"
echo ""
echo "Check Temporal UI at: http://localhost:8233"
echo "to see the workflow execution history"
