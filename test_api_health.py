#!/usr/bin/env python3

import requests
import json

def test_api_health():
    """Test if the Next.js server and APIs are responding"""
    
    print("=== API HEALTH CHECK ===")
    
    base_url = "http://localhost:3000"
    
    # Test basic connectivity
    try:
        response = requests.get(f"{base_url}/api/payments", timeout=5)
        print(f"✅ Payments API: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"   Response: {data.get('success', False)}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Payments API connection failed: {e}")
    
    # Test monthly breakdown API
    try:
        response = requests.get(f"{base_url}/api/reports/monthly-breakdown?year=2025&month=9", timeout=5)
        print(f"✅ Monthly Reports API: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"   Response: {data.get('success', False)}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Monthly Reports API connection failed: {e}")
    
    # Test main page
    try:
        response = requests.get(base_url, timeout=5)
        print(f"✅ Main page: {response.status_code}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Main page connection failed: {e}")
        print("   Make sure Next.js server is running with: npm run dev")

if __name__ == "__main__":
    test_api_health()