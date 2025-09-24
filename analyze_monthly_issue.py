import sqlite3

conn = sqlite3.connect('tahsilat_data.db')
cursor = conn.cursor()

print("=== DETAILED BANK TRANSFER ANALYSIS ===")
cursor.execute('''
SELECT 
    account_name, 
    amount_paid, 
    currency_paid,
    CASE WHEN LOWER(account_name) LIKE '%kuyum%' THEN 'MKM'
         WHEN LOWER(account_name) LIKE '%kapakli%' THEN 'MSM'
         ELSE 'OTHER' END as project_type
FROM payments 
WHERE substr(payment_date, 4, 2) = '09' AND substr(payment_date, 7, 4) = '2025'
AND payment_method = 'Bank Transfer'
ORDER BY project_type, amount_paid
''')

results = cursor.fetchall()
mkm_total_usd = 0
msm_total_usd = 0
other_total_usd = 0

for row in results:
    account, amount, currency, project = row
    if currency == 'USD':
        usd_amount = amount
    elif currency == 'EUR':
        usd_amount = amount * 37.8 / 34.5
    else:  # TL
        usd_amount = amount / 34.5
    
    if project == 'MKM':
        mkm_total_usd += usd_amount
    elif project == 'MSM':
        msm_total_usd += usd_amount
    else:
        other_total_usd += usd_amount
    
    print(f"{account} ({project}): {amount:,.2f} {currency} = ${usd_amount:,.2f}")

print(f"\nTOTALS:")
print(f"MKM: ${mkm_total_usd:,.2f}")
print(f"MSM: ${msm_total_usd:,.2f}")  
print(f"OTHER: ${other_total_usd:,.2f}")
print(f"GRAND TOTAL: ${mkm_total_usd + msm_total_usd + other_total_usd:,.2f}")

print("\n=== MONTHLY REPORT COMPARISON ===")
print(f"Database MKM Bank Transfer: ${mkm_total_usd:,.2f}")
print(f"Database MSM Bank Transfer: ${msm_total_usd:,.2f}")
print(f"Database Total Bank Transfer: ${mkm_total_usd + msm_total_usd:,.2f}")

print(f"\nMonthly API MKM: $261,792.74")
print(f"Monthly API MSM: $11,553.45")  
print(f"Monthly API Total: $273,346.19")

print(f"\nMKM Difference: ${mkm_total_usd - 261792.74:,.2f}")
print(f"MSM Difference: ${msm_total_usd - 11553.45:,.2f}")

conn.close()