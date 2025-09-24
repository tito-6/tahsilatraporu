#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

// Get the database path from environment or default
const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'tahsilat_data.db');
const dbDir = path.dirname(dbPath);

console.log('Initializing database for Render deployment...');
console.log(`Database path: ${dbPath}`);
console.log(`Database directory: ${dbDir}`);

// Ensure the data directory exists
if (!fs.existsSync(dbDir)) {
  console.log(`Creating directory: ${dbDir}`);
  fs.mkdirSync(dbDir, { recursive: true });
}

// Check if database already exists
if (fs.existsSync(dbPath)) {
  console.log('Database already exists, skipping initialization.');
  process.exit(0);
}

// Copy the existing database if it exists in the project root
const localDbPath = path.join(process.cwd(), 'tahsilat_data.db');
if (fs.existsSync(localDbPath)) {
  console.log('Copying existing database to persistent storage...');
  fs.copyFileSync(localDbPath, dbPath);
  console.log('Database copied successfully.');
} else {
  console.log('No existing database found. Creating new database...');
  // Initialize a new database by running the initialization script
  exec('node scripts/setup_database.py', (error, stdout, stderr) => {
    if (error) {
      console.error(`Error initializing database: ${error}`);
      // Create an empty SQLite database as fallback
      const sqlite3 = require('sqlite3');
      const db = new sqlite3.Database(dbPath);
      
      // Create the basic payments table
      db.run(`
        CREATE TABLE IF NOT EXISTS payments (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          customer_name TEXT,
          project_name TEXT,
          payment_date TEXT,
          payment_amount REAL,
          payment_currency TEXT,
          payment_channel TEXT,
          invoice_number TEXT,
          exchange_rate REAL,
          usd_amount REAL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          is_deleted INTEGER DEFAULT 0,
          notes TEXT,
          payment_method TEXT,
          reference_number TEXT,
          bank_name TEXT,
          receipt_number TEXT,
          payment_type TEXT,
          commission_rate REAL,
          net_amount REAL,
          gross_amount REAL,
          tax_amount REAL,
          discount_amount REAL
        )
      `, (err) => {
        if (err) {
          console.error('Error creating table:', err);
        } else {
          console.log('Database table created successfully.');
        }
        db.close();
      });
    } else {
      console.log('Database initialized successfully.');
    }
  });
}

console.log('Database initialization complete.');