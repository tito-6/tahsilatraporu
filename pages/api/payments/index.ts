import { NextApiRequest, NextApiResponse } from 'next';
import { open } from 'sqlite';
import sqlite3 from 'sqlite3';
import path from 'path';

// Helper function to parse Turkish date format (DD/MM/YYYY)
function parseTurkishDate(dateStr: string | Date): Date {
  if (!dateStr) return new Date(); // Return current date as fallback
  
  // Check if it's already a Date object
  if (dateStr instanceof Date) return dateStr;
  
  console.log(`Parsing date: ${dateStr}`);
  
  // Try parsing as Turkish format (DD/MM/YYYY or DD.MM.YYYY)
  // Handle DD/MM/YYYY format
  const formatRegex1 = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  const match1 = dateStr.match(formatRegex1);
  if (match1) {
    const [, day, month, year] = match1;
    const parsedDate = new Date(`${year}-${month}-${day}`);
    console.log(`Parsed DD/MM/YYYY: ${dateStr} -> ${parsedDate.toISOString()}`);
    return parsedDate;
  }
  
  // Handle DD.MM.YYYY format
  const formatRegex2 = /^(\d{2})\.(\d{2})\.(\d{4})$/;
  const match2 = dateStr.match(formatRegex2);
  if (match2) {
    const [, day, month, year] = match2;
    const parsedDate = new Date(`${year}-${month}-${day}`);
    console.log(`Parsed DD.MM.YYYY: ${dateStr} -> ${parsedDate.toISOString()}`);
    return parsedDate;
  }
  
  // Try ISO format as fallback
  try {
    const parsedDate = new Date(dateStr);
    if (!isNaN(parsedDate.getTime())) {
      console.log(`Parsed ISO: ${dateStr} -> ${parsedDate.toISOString()}`);
      return parsedDate;
    }
  } catch (e) {
    console.log(`Failed to parse date: ${dateStr}`);
  }
  
  console.log(`Falling back to current date for: ${dateStr}`);
  return new Date();
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    const {
      page = '1',
      limit = '50',
      search = '',
      payment_method = '',
      currency = '',
      project = '',
      customer = '',
      start_date = '', 
      end_date = '',
      sort_by = 'payment_date',
      sort_order = 'DESC'
    } = req.query;

    // Connect to SQLite database
    const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'tahsilat_data.db');
    const db = await open({
      filename: dbPath,
      driver: sqlite3.Database
    });

    // Build WHERE conditions for SQLite
    const conditions: string[] = [];
    const params: any[] = [];

    if (search) {
      conditions.push(`(customer_name LIKE ? OR project_name LIKE ? OR notes LIKE ?)`);
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (payment_method) {
      conditions.push(`payment_method LIKE ?`);
      params.push(`%${payment_method}%`);
    }

    if (currency) {
      conditions.push(`currency_paid = ?`);
      params.push(currency);
    }

    if (project) {
      conditions.push(`project_name LIKE ?`);
      params.push(`%${project}%`);
    }

    if (customer) {
      conditions.push(`customer_name LIKE ?`);
      params.push(`%${customer}%`);
    }

    if (start_date) {
      // Convert YYYY-MM-DD to DD/MM/YYYY for database comparison
      conditions.push(`substr(payment_date, 7, 4) || '-' || substr(payment_date, 4, 2) || '-' || substr(payment_date, 1, 2) >= ?`);
      params.push(start_date);
    }

    if (end_date) {
      conditions.push(`substr(payment_date, 7, 4) || '-' || substr(payment_date, 4, 2) || '-' || substr(payment_date, 1, 2) <= ?`);
      params.push(end_date);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `SELECT COUNT(*) as count FROM payments ${whereClause}`;
    const countResult = await db.get(countQuery, params);
    const totalRecords = parseInt(countResult?.count || '0');

    // Calculate pagination
    const pageNum = parseInt(page as string) || 1;
    const limitNum = parseInt(limit as string) || 50;
    const offset = (pageNum - 1) * limitNum;
    const totalPages = Math.ceil(totalRecords / limitNum);

    // Get payments with pagination and calculate USD amounts - SQLite syntax
    const orderClause = `ORDER BY ${sort_by} ${sort_order}`;
    const paymentsQuery = `
      SELECT *, 
        CASE 
          WHEN currency_paid = 'USD' THEN amount_paid 
          ELSE amount_paid * exchange_rate 
        END as amount_usd
      FROM payments 
      ${whereClause} 
      ${orderClause} 
      LIMIT ? OFFSET ?
    `;
    
    const payments = await db.all(paymentsQuery, [...params, limitNum, offset]);

    // Get filter options - SQLite syntax
    const paymentMethodsResult = await db.all(`
      SELECT DISTINCT payment_method 
      FROM payments 
      WHERE payment_method IS NOT NULL AND payment_method != ''
      ORDER BY payment_method
    `);

    const currenciesResult = await db.all(`
      SELECT DISTINCT currency_paid 
      FROM payments 
      WHERE currency_paid IS NOT NULL AND currency_paid != ''
      ORDER BY currency_paid
    `);

    const projectsResult = await db.all(`
      SELECT DISTINCT project_name 
      FROM payments 
      WHERE project_name IS NOT NULL AND project_name != ''
      ORDER BY project_name
    `);

    const customersResult = await db.all(`
      SELECT DISTINCT customer_name 
      FROM payments 
      WHERE customer_name IS NOT NULL AND customer_name != ''
      ORDER BY customer_name
    `);

    await db.close();

    res.status(200).json({
      success: true,
      data: {
        payments: payments,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total_records: totalRecords,
          total_pages: totalPages,
          has_next: pageNum < totalPages,
          has_prev: pageNum > 1
        },
        filters: {
          payment_methods: paymentMethodsResult.map((p: any) => p.payment_method),
          currencies: currenciesResult.map((c: any) => c.currency_paid),
          projects: projectsResult.map((p: any) => p.project_name),
          customers: customersResult.map((c: any) => c.customer_name)
        }
      }
    });
    
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payments',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}