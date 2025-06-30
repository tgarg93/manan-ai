#!/bin/bash

echo "Setting up MindfulJournal Mobile App..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if Expo CLI is installed
if ! command -v expo &> /dev/null; then
    echo "Installing Expo CLI..."
    npm install -g @expo/cli
fi

# Install dependencies
echo "Installing mobile app dependencies..."
npm install

# Update API URL
echo ""
echo "Important: Update the API URL in services/api.js"
echo "Current setting: const BASE_URL = 'http://localhost:5000';"
echo ""
echo "For testing on device, you'll need to use your computer's IP address"
echo "For production, use your deployed backend URL"
echo ""

echo "Setup complete! To start the mobile app:"
echo "1. cd mobile"
echo "2. npx expo start"
echo "3. Scan QR code with Expo Go app"