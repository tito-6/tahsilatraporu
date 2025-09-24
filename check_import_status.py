#!/usr/bin/env python3

import sqlite3
import os

def check_database_status():
    """Check the database status and recent activity"""
    
    db_path = 'tahsilat_data.db'
    
    if not os.path.exists(db_path):
        print("❌ Database file not found!")
        return
    
    print("=== DATABASE STATUS CHECK ===")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Check table existence
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = cursor.fetchall()
        print(f"📊 Available tables: {[table[0] for table in tables]}")
        
        # Check payments table structure
        if ('payments',) in tables:
            cursor.execute("PRAGMA table_info(payments)")
            columns = cursor.fetchall()
            print(f"📋 Payments table has {len(columns)} columns")
            
            # Check recent records
            cursor.execute("SELECT COUNT(*) FROM payments")
            total_count = cursor.fetchone()[0]
            print(f"📈 Total payment records: {total_count}")
            
            # Check most recent records
            cursor.execute("SELECT payment_date, customer_name, amount_paid, currency_paid FROM payments ORDER BY created_at DESC LIMIT 5")
            recent = cursor.fetchall()
            
            if recent:
                print("🕐 Most recent 5 records:")
                for record in recent:
                    print(f"   {record[0]} | {record[1][:30]:<30} | {record[2]} {record[3]}")
            else:
                print("📭 No records found")
        
        else:
            print("❌ Payments table not found")
    
    except Exception as e:
        print(f"❌ Database error: {e}")
    
    finally:
        conn.close()

if __name__ == "__main__":
    check_database_status()