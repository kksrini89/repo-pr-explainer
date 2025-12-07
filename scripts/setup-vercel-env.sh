#!/bin/bash

# Angular PR Explainer - Vercel Environment Variables Setup Script
# This script reads environment variables from .env file and adds them to Vercel

set -e

echo "🚀 Angular PR Explainer - Vercel Environment Setup"
echo "=================================================="
echo ""

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "❌ .env file not found in current directory"
    exit 1
fi

echo "✅ Found .env file"
echo ""

# Check if vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "❌ Vercel CLI not found. Install it with:"
    echo "   npm install -g vercel"
    exit 1
fi

# Check if user is logged in to Vercel
echo "🔐 Checking Vercel login status..."
if ! vercel whoami &> /dev/null; then
    echo "❌ Not logged into Vercel. Run:"
    echo "   vercel login"
    exit 1
fi

echo "✅ Logged in to Vercel"
echo ""

# Read variables from .env file
DATABASE_URL=$(grep '^DATABASE_URL=' .env | cut -d '=' -f 2-)
TURSO_AUTH_TOKEN=$(grep '^TURSO_AUTH_TOKEN=' .env | cut -d '=' -f 2-)
OPENROUTER_API_KEY=$(grep '^OPENROUTER_API_KEY=' .env | cut -d '=' -f 2-)
NODE_ENV="production"

# Validate required variables exist
if [ -z "$DATABASE_URL" ]; then
    echo "❌ DATABASE_URL not found in .env file"
    exit 1
fi

if [ -z "$TURSO_AUTH_TOKEN" ]; then
    echo "❌ TURSO_AUTH_TOKEN not found in .env file"
    exit 1
fi

if [ -z "$OPENROUTER_API_KEY" ]; then
    echo "❌ OPENROUTER_API_KEY not found in .env file"
    exit 1
fi

echo "📋 Found environment variables in .env:"
echo "   - DATABASE_URL: ${DATABASE_URL:0:30}..."
echo "   - TURSO_AUTH_TOKEN: ${TURSO_AUTH_TOKEN:0:20}..."
echo "   - OPENROUTER_API_KEY: ${OPENROUTER_API_KEY:0:20}..."
echo "   - NODE_ENV: $NODE_ENV"
echo ""

echo "Adding environment variables to Vercel production..."
echo ""

# Add variables to Vercel (production environment)
echo "Adding DATABASE_URL..."
echo "$DATABASE_URL" | vercel env add DATABASE_URL --environment production > /dev/null

echo "Adding TURSO_AUTH_TOKEN..."
echo "$TURSO_AUTH_TOKEN" | vercel env add TURSO_AUTH_TOKEN --environment production > /dev/null

echo "Adding OPENROUTER_API_KEY..."
echo "$OPENROUTER_API_KEY" | vercel env add OPENROUTER_API_KEY --environment production > /dev/null

echo "Adding NODE_ENV..."
echo "$NODE_ENV" | vercel env add NODE_ENV --environment production > /dev/null

echo ""
echo "✅ All environment variables added successfully!"
echo ""
echo "Next steps:"
echo "1. Verify variables in Vercel Dashboard → Settings → Environment Variables"
echo "2. Redeploy: git push origin main"
echo "3. Or deploy manually: vercel --prod"
echo ""
