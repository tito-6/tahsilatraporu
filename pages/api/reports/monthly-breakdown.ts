import { NextApiRequest, NextApiResponse } from 'next';
import { open } from 'sqlite';
import sqlite3 from 'sqlite3';
import path from 'path';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  try {
    const { year, month } = req.query;
    
    if (!year || !month) {
      return res.status(400).json({ success: false, message: 'Year and month are required' });
    }

    const yearInt = parseInt(year as string);
    const monthInt = parseInt(month as string);

    // Connect to SQLite database
    const dbPath = process.env.DB_PATH || path.join(process.cwd(), 'tahsilat_data.db');
    const db = await open({
      filename: dbPath,
      driver: sqlite3.Database
    });

    const monthNames = [
      '', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
      'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
    ];

    // Fixed exchange rates (using same logic as payments API)
    const USD_RATE = 34.5;
    const EUR_RATE = 37.8;

    // MKM payments summary
    const mkmPayments = await db.all(`
      SELECT 
        payment_method,
        SUM(CASE WHEN currency_paid = 'TL' THEN amount_paid ELSE 0 END) as total_tl,
        SUM(CASE 
          WHEN currency_paid = 'USD' THEN amount_paid 
          WHEN currency_paid = 'EUR' THEN amount_paid * (? / ?)
          WHEN currency_paid = 'TL' THEN amount_paid / ?
          ELSE 0
        END) as total_usd
      FROM payments 
      WHERE year = ? AND month = ? AND project_name = 'Model Kuyum Merkezi'
      GROUP BY payment_method
      ORDER BY payment_method
    `, [EUR_RATE, USD_RATE, USD_RATE, yearInt, monthInt]);

    // MSM payments summary (all phases)
    const msmPayments = await db.all(`
      SELECT 
        payment_method,
        SUM(CASE WHEN currency_paid = 'TL' THEN amount_paid ELSE 0 END) as total_tl,
        SUM(CASE 
          WHEN currency_paid = 'USD' THEN amount_paid 
          WHEN currency_paid = 'EUR' THEN amount_paid * (? / ?)
          WHEN currency_paid = 'TL' THEN amount_paid / ?
          ELSE 0
        END) as total_usd
      FROM payments 
      WHERE year = ? AND month = ? AND (
        project_name = 'Model Sanayi Merkezi 1. Etap' OR 
        project_name = 'Model Sanayi Merkezi 2. Etap' OR 
        project_name = 'Model Sanayi Merkezi 3. Etap'
      )
      GROUP BY payment_method
      ORDER BY payment_method
    `, [EUR_RATE, USD_RATE, USD_RATE, yearInt, monthInt]);

    // Combined payments summary (all projects)
    const combinedPayments = await db.all(`
      SELECT 
        payment_method,
        SUM(CASE WHEN currency_paid = 'TL' THEN amount_paid ELSE 0 END) as total_tl,
        SUM(CASE 
          WHEN currency_paid = 'USD' THEN amount_paid 
          WHEN currency_paid = 'EUR' THEN amount_paid * (? / ?)
          WHEN currency_paid = 'TL' THEN amount_paid / ?
          ELSE 0
        END) as total_usd
      FROM payments 
      WHERE year = ? AND month = ?
      GROUP BY payment_method
      ORDER BY payment_method
    `, [EUR_RATE, USD_RATE, USD_RATE, yearInt, monthInt]);

    // MKM totals
    const mkmTotal = await db.get(`
      SELECT 
        SUM(CASE WHEN currency_paid = 'TL' THEN amount_paid ELSE 0 END) as total_tl,
        SUM(CASE 
          WHEN currency_paid = 'USD' THEN amount_paid 
          WHEN currency_paid = 'EUR' THEN amount_paid * (? / ?)
          WHEN currency_paid = 'TL' THEN amount_paid / ?
          ELSE 0
        END) as total_usd
      FROM payments 
      WHERE year = ? AND month = ? AND project_name = 'Model Kuyum Merkezi'
    `, [EUR_RATE, USD_RATE, USD_RATE, yearInt, monthInt]);

    // MSM totals
    const msmTotal = await db.get(`
      SELECT 
        SUM(CASE WHEN currency_paid = 'TL' THEN amount_paid ELSE 0 END) as total_tl,
        SUM(CASE 
          WHEN currency_paid = 'USD' THEN amount_paid 
          WHEN currency_paid = 'EUR' THEN amount_paid * (? / ?)
          WHEN currency_paid = 'TL' THEN amount_paid / ?
          ELSE 0
        END) as total_usd
      FROM payments 
      WHERE year = ? AND month = ? AND (
        project_name = 'Model Sanayi Merkezi 1. Etap' OR 
        project_name = 'Model Sanayi Merkezi 2. Etap' OR 
        project_name = 'Model Sanayi Merkezi 3. Etap'
      )
    `, [EUR_RATE, USD_RATE, USD_RATE, yearInt, monthInt]);

    // Grand totals
    const grandTotal = await db.get(`
      SELECT 
        SUM(CASE WHEN currency_paid = 'TL' THEN amount_paid ELSE 0 END) as total_tl,
        SUM(CASE 
          WHEN currency_paid = 'USD' THEN amount_paid 
          WHEN currency_paid = 'EUR' THEN amount_paid * (? / ?)
          WHEN currency_paid = 'TL' THEN amount_paid / ?
          ELSE 0
        END) as total_usd
      FROM payments 
      WHERE year = ? AND month = ?
    `, [EUR_RATE, USD_RATE, USD_RATE, yearInt, monthInt]);

    await db.close();

    const monthlyData = {
      mkm_payments: mkmPayments.map((row: any) => ({
        payment_method: row.payment_method,
        total_tl: parseFloat(row.total_tl || 0),
        total_usd: parseFloat(row.total_usd || 0)
      })),
      msm_payments: msmPayments.map((row: any) => ({
        payment_method: row.payment_method,
        total_tl: parseFloat(row.total_tl || 0),
        total_usd: parseFloat(row.total_usd || 0)
      })),
      combined_payments: combinedPayments.map((row: any) => ({
        payment_method: row.payment_method,
        total_tl: parseFloat(row.total_tl || 0),
        total_usd: parseFloat(row.total_usd || 0)
      })),
      mkm_total: {
        total_tl: parseFloat(mkmTotal?.total_tl || 0),
        total_usd: parseFloat(mkmTotal?.total_usd || 0)
      },
      msm_total: {
        total_tl: parseFloat(msmTotal?.total_tl || 0),
        total_usd: parseFloat(msmTotal?.total_usd || 0)
      },
      grand_total: {
        total_tl: parseFloat(grandTotal?.total_tl || 0),
        total_usd: parseFloat(grandTotal?.total_usd || 0)
      },
      month_name: monthNames[monthInt] || 'Unknown',
      year: yearInt
    };

    res.status(200).json({
      success: true,
      data: monthlyData
    });

  } catch (error) {
    console.error('Monthly breakdown error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate monthly breakdown',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}