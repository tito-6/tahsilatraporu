import requests
import json

# Test the weekly report
response = requests.get("http://localhost:3000/api/reports/turkish-weekly?start_date=2025-09-01&end_date=2025-09-30")
weekly_data = response.json()

# Extract BANKA HAVALESİ total from collection details
if 'collection_details' in weekly_data['data']['summary_tables']:
    bank_total = weekly_data['data']['summary_tables']['collection_details']['BANKA HAVALESİ']
    bank_mkm = bank_total['mkm']
    bank_msm = bank_total['msm']
    bank_combined = bank_mkm + bank_msm
    
    print(f"Weekly Report - BANKA HAVALESİ:")
    print(f"  MKM: ${bank_mkm:,.2f}")
    print(f"  MSM: ${bank_msm:,.2f}")
    print(f"  Combined: ${bank_combined:,.2f}")

# Test the monthly report
response2 = requests.get("http://localhost:3000/api/reports/monthly-breakdown?year=2025&month=9")
monthly_data = response2.json()

if 'mkm_payments' in monthly_data['data']:
    bank_transfer_payments = [p for p in monthly_data['data']['mkm_payments'] if p['payment_method'] == 'Bank Transfer']
    msm_bank_transfer_payments = [p for p in monthly_data['data']['msm_payments'] if p['payment_method'] == 'Bank Transfer']
    
    mkm_bank_total = sum(p['total_usd'] for p in bank_transfer_payments)
    msm_bank_total = sum(p['total_usd'] for p in msm_bank_transfer_payments)
    
    print(f"\nMonthly Report - Bank Transfer:")
    print(f"  MKM: ${mkm_bank_total:,.2f}")
    print(f"  MSM: ${msm_bank_total:,.2f}")
    print(f"  Combined: ${mkm_bank_total + msm_bank_total:,.2f}")

    print(f"\n*** DISCREPANCY CHECK ***")
    print(f"Weekly BANKA HAVALESİ: ${bank_combined:,.2f}")
    print(f"Monthly Bank Transfer: ${mkm_bank_total + msm_bank_total:,.2f}")
    print(f"Difference: ${abs(bank_combined - (mkm_bank_total + msm_bank_total)):,.2f}")
    
    if abs(bank_combined - (mkm_bank_total + msm_bank_total)) < 1:
        print("✅ FIXED! Reports now match!")
    else:
        print("❌ Still have discrepancy")