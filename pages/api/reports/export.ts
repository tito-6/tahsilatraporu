import { NextApiRequest, NextApiResponse } from 'next';
import path from 'path';
import fs from 'fs';
import * as XLSX from 'xlsx';
import { format as dateFnsFormat } from 'date-fns';

export const config = {
  api: {
    responseLimit: false,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { format = 'json', start_date, end_date, report_type = 'turkish' } = req.query;
    
    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'start_date and end_date are required' });
    }

    // Fetch the report data first
    const apiPath = report_type === 'turkish' 
      ? '/api/reports/turkish-weekly' 
      : '/api/reports/weekly';
    
    const reportResponse = await fetch(
      `${req.headers.origin || 'http://localhost:3000'}${apiPath}?start_date=${start_date}&end_date=${end_date}`
    );

    if (!reportResponse.ok) {
      return res.status(reportResponse.status).json({ 
        error: 'Failed to generate report', 
        message: 'Could not fetch report data' 
      });
    }

    const reportData = await reportResponse.json();
    
    if (!reportData.success || !reportData.data) {
      return res.status(400).json({ 
        error: 'Invalid report data', 
        message: 'Report data is not in the expected format' 
      });
    }

    // Return JSON format directly
    if (format === 'json') {
      return res.status(200).json(reportData);
    }

    // Create a date-based filename
    const dateStr = reportData.data.date_range || 
      dateFnsFormat(new Date(), 'dd-MM-yyyy');
    
    const filename = `tahsilat_raporu_${dateStr}`;

    // Export as Excel with enhanced formatting
    if (format === 'xlsx') {
      const wb = XLSX.utils.book_new();
      
      // Create main worksheet data
      const wsData = [];
      let currentRow = 0;
      
      // Company Header
      wsData.push([reportData.data.report_title || 'MODEL KUYUM-MODEL SANAYİ MERKEZİ TAHSİLATLAR TABLOSU']);
      wsData.push([`Tarih: ${reportData.data.date_range || ''}`]);
      wsData.push([`Ödeme Şekli: ${reportData.data.payment_method || 'Banka Havalesi-Nakit'}`]);
      wsData.push([]); // Empty row
      currentRow = 4;
      
      // Main Collections Table Header
      const headerRow = [
        'SIRA NO', 
        'MÜŞTERİ ADI SOYADI', 
        'PROJE', 
        'PZT', 
        'SAL', 
        'ÇAR', 
        'PER', 
        'CUM', 
        'CTS', 
        'PAZ', 
        'GENEL TOPLAM'
      ];
      
      // Add date subheaders if available
      const dateSubheaderRow = ['', '', ''];
      if (reportData.data.day_map) {
        dateSubheaderRow.push(
          reportData.data.day_map.pazartesi || '',
          reportData.data.day_map.sali || '',
          reportData.data.day_map.carsamba || '',
          reportData.data.day_map.persembe || '',
          reportData.data.day_map.cuma || '',
          reportData.data.day_map.cumartesi || '',
          reportData.data.day_map.pazar || '',
          ''
        );
        wsData.push(dateSubheaderRow);
        currentRow++;
      }
      
      wsData.push(headerRow);
      currentRow++;
      
      // Add main collections data rows
      if (reportData.data.weekly_report) {
        reportData.data.weekly_report.forEach((row: any) => {
          wsData.push([
            row.sira_no,
            row.musteri_adi,
            row.proje,
            `${row.pazartesi?.tl || 0} TL / $${row.pazartesi?.usd || 0}`,
            `${row.sali?.tl || 0} TL / $${row.sali?.usd || 0}`,
            `${row.carsamba?.tl || 0} TL / $${row.carsamba?.usd || 0}`,
            `${row.persembe?.tl || 0} TL / $${row.persembe?.usd || 0}`,
            `${row.cuma?.tl || 0} TL / $${row.cuma?.usd || 0}`,
            `${row.cumartesi?.tl || 0} TL / $${row.cumartesi?.usd || 0}`,
            `${row.pazar?.tl || 0} TL / $${row.pazar?.usd || 0}`,
            `${row.genel_toplam?.tl || 0} TL / $${row.genel_toplam?.usd || 0}`
          ]);
          currentRow++;
        });
      }
      
      // Add totals row
      if (reportData.data.week_totals) {
        const totals = reportData.data.week_totals;
        wsData.push([
          'TOPLAM',
          '',
          '',
          `${totals.pazartesi?.tl || 0} TL / $${totals.pazartesi?.usd || 0}`,
          `${totals.sali?.tl || 0} TL / $${totals.sali?.usd || 0}`,
          `${totals.carsamba?.tl || 0} TL / $${totals.carsamba?.usd || 0}`,
          `${totals.persembe?.tl || 0} TL / $${totals.persembe?.usd || 0}`,
          `${totals.cuma?.tl || 0} TL / $${totals.cuma?.usd || 0}`,
          `${totals.cumartesi?.tl || 0} TL / $${totals.cumartesi?.usd || 0}`,
          `${totals.pazar?.tl || 0} TL / $${totals.pazar?.usd || 0}`,
          `${totals.genel_toplam?.tl || 0} TL / $${totals.genel_toplam?.usd || 0}`
        ]);
        currentRow++;
      }
      
      // Add empty rows before check payments
      wsData.push([]);
      wsData.push([]);
      currentRow += 2;
      
      // Check Payments Table
      if (reportData.data.check_payments && reportData.data.check_payments.length > 0) {
        // Center the title across the table width
        wsData.push(['HAFTALIK GENEL TAHSİLATLAR (ÇEK ÖDEMELERİ)', '', '', '', '', '', '', '', '', '', '']);
        wsData.push(headerRow); // Same header structure
        currentRow += 2;
        
        reportData.data.check_payments.forEach((row: any) => {
          wsData.push([
            row.sira_no,
            row.musteri_adi,
            row.proje,
            `${row.pazartesi?.tl || 0} TL / $${row.pazartesi?.usd || 0}`,
            `${row.sali?.tl || 0} TL / $${row.sali?.usd || 0}`,
            `${row.carsamba?.tl || 0} TL / $${row.carsamba?.usd || 0}`,
            `${row.persembe?.tl || 0} TL / $${row.persembe?.usd || 0}`,
            `${row.cuma?.tl || 0} TL / $${row.cuma?.usd || 0}`,
            `${row.cumartesi?.tl || 0} TL / $${row.cumartesi?.usd || 0}`,
            `${row.pazar?.tl || 0} TL / $${row.pazar?.usd || 0}`,
            `${row.genel_toplam?.tl || 0} TL / $${row.genel_toplam?.usd || 0}`
          ]);
          currentRow++;
        });
        
        // Check totals
        if (reportData.data.check_totals) {
          const checkTotals = reportData.data.check_totals;
          wsData.push([
            'TOPLAM',
            '',
            '',
            `${checkTotals.pazartesi?.tl || 0} TL / $${checkTotals.pazartesi?.usd || 0}`,
            `${checkTotals.sali?.tl || 0} TL / $${checkTotals.sali?.usd || 0}`,
            `${checkTotals.carsamba?.tl || 0} TL / $${checkTotals.carsamba?.usd || 0}`,
            `${checkTotals.persembe?.tl || 0} TL / $${checkTotals.persembe?.usd || 0}`,
            `${checkTotals.cuma?.tl || 0} TL / $${checkTotals.cuma?.usd || 0}`,
            `${checkTotals.cumartesi?.tl || 0} TL / $${checkTotals.cumartesi?.usd || 0}`,
            `${checkTotals.pazar?.tl || 0} TL / $${checkTotals.pazar?.usd || 0}`,
            `${checkTotals.genel_toplam?.tl || 0} TL / $${checkTotals.genel_toplam?.usd || 0}`
          ]);
          currentRow++;
        }
        
        wsData.push([]);
        wsData.push([]);
        currentRow += 2;
      }
      
      // Summary Tables Section - Properly Formatted
      wsData.push(['ÖZET TABLOLAR', '', '', '', '', '', '', '', '', '', '']);
      wsData.push([]);
      currentRow += 2;
      
      // Payment Method Summary
      wsData.push(['Ödeme Nedeni Özeti', '', '', '', '', '', '', '', '', '', '']);
      wsData.push(['Ödeme Şekli', 'Adet', '', '', '', '', '', '', '', '', '']);
      if (reportData.data.payment_methods) {
        Object.entries(reportData.data.payment_methods).forEach(([method, count]) => {
          wsData.push([method, count, '', '', '', '', '', '', '', '', '']);
          currentRow++;
        });
      }
      wsData.push([]);
      currentRow += 3;
      
      // Weekly Summary
      wsData.push(['Haftalık Toplam Özeti', '', '', '', '', '', '', '', '', '', '']);
      wsData.push(['Dönem', 'USD', '', '', '', '', '', '', '', '', '']);
      wsData.push(['HAFTALIK MKM', '$' + (reportData.data.summary_tables?.periodic_summary?.weekly?.['HAFTALIK MKM'] || 0), '', '', '', '', '', '', '', '', '']);
      wsData.push(['HAFTALIK MSM', '$' + (reportData.data.summary_tables?.periodic_summary?.weekly?.['HAFTALIK MSM'] || 0), '', '', '', '', '', '', '', '', '']);
      wsData.push(['TOPLAM', '$' + (reportData.data.summary_tables?.periodic_summary?.weekly?.['TOPLAM'] || 0), '', '', '', '', '', '', '', '', '']);
      wsData.push([]);
      currentRow += 6;
      
      // Monthly Summary
      wsData.push(['Aylık Toplam Özeti', '', '', '', '', '', '', '', '', '', '']);
      wsData.push(['Dönem', 'USD', '', '', '', '', '', '', '', '', '']);
      wsData.push(['AYLIK MKM', '$' + (reportData.data.summary_tables?.collection_details?.['TOPLAM']?.mkm || 0), '', '', '', '', '', '', '', '', '']);
      wsData.push(['AYLIK MSM', '$' + (reportData.data.summary_tables?.collection_details?.['TOPLAM']?.msm || 0), '', '', '', '', '', '', '', '', '']);
      wsData.push(['TOPLAM', '$' + ((reportData.data.summary_tables?.collection_details?.['TOPLAM']?.mkm || 0) + (reportData.data.summary_tables?.collection_details?.['TOPLAM']?.msm || 0)), '', '', '', '', '', '', '', '', '']);
      wsData.push([]);
      currentRow += 6;
      
      // Collection Details
      wsData.push(['Tahsilat Detayları', '', '', '', '', '', '', '', '', '', '']);
      wsData.push(['Kategori', 'MKM AYLIK USD', 'MSM AYLIK USD', 'TOPLAM USD', '', '', '', '', '', '', '']);
      ['CARŞI', 'KUYUMCUKENT', 'OFİS', 'BANKA HAVALESİ', 'ÇEK', 'TOPLAM'].forEach(category => {
        const details = reportData.data.summary_tables?.collection_details?.[category];
        wsData.push([
          category,
          '$' + (details?.mkm || 0),
          '$' + (details?.msm || 0),
          '$' + ((details?.mkm || 0) + (details?.msm || 0)),
          '', '', '', '', '', '', ''
        ]);
        currentRow++;
      });
      wsData.push([]);
      currentRow += 8;
      
      // Daily Breakdown - Vertical Format for Better Reading
      wsData.push(['Günlük Tahsilat Detayları', '', '', '', '', '', '', '', '', '', '']);
      wsData.push(['Gün', 'Miktar USD', '', '', '', '', '', '', '', '', '']);
      
      // Add each day as a separate row (vertical format)
      for (let day = 1; day <= 31; day++) {
        const dayStr = day.toString().padStart(2, '0');
        const dateKey = `${dayStr}-09-2025`;
        const amount = reportData.data.monthly_daily_totals?.daily_totals?.[dateKey] || 0;
        
        wsData.push([
          `${day} eylül`,
          amount > 0 ? `$${amount}` : '-',
          '', '', '', '', '', '', '', '', ''
        ]);
        currentRow++;
      }
      
      // Add total row
      wsData.push([
        'TOPLAM',
        '$' + ((reportData.data.summary_tables?.collection_details?.['TOPLAM']?.mkm || 0) + (reportData.data.summary_tables?.collection_details?.['TOPLAM']?.msm || 0)),
        '', '', '', '', '', '', '', '', ''
      ]);
      
      // Create the worksheet
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      
      // Apply comprehensive styling with borders
      const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
      
      // Define border styles
      const thinBorder = {
        top: { style: 'thin', color: { rgb: '000000' } },
        bottom: { style: 'thin', color: { rgb: '000000' } },
        left: { style: 'thin', color: { rgb: '000000' } },
        right: { style: 'thin', color: { rgb: '000000' } }
      };
      
      const thickBorder = {
        top: { style: 'thick', color: { rgb: '000000' } },
        bottom: { style: 'thick', color: { rgb: '000000' } },
        left: { style: 'thick', color: { rgb: '000000' } },
        right: { style: 'thick', color: { rgb: '000000' } }
      };
      
      // Apply styling to all cells
      for (let row = range.s.r; row <= range.e.r; row++) {
        for (let col = range.s.c; col <= range.e.c; col++) {
          const cellAddress = XLSX.utils.encode_cell({ r: row, c: col });
          
          // Initialize cell if it doesn't exist
          if (!ws[cellAddress]) {
            ws[cellAddress] = { t: 's', v: '' };
          }
          
          // Initialize cell style
          if (!ws[cellAddress].s) {
            ws[cellAddress].s = {};
          }
          
          // Apply borders to all cells
          ws[cellAddress].s.border = thinBorder;
          
          // Base font
          ws[cellAddress].s.font = {
            name: 'Century Gothic',
            sz: 10
          };
          
          // Title rows (0-2) - Main header
          if (row <= 2) {
            ws[cellAddress].s.font = {
              name: 'Century Gothic',
              sz: 14,
              bold: true
            };
            ws[cellAddress].s.alignment = {
              horizontal: 'center',
              vertical: 'center'
            };
            ws[cellAddress].s.fill = {
              patternType: 'solid',
              fgColor: { rgb: 'D6EAF8' }
            };
            ws[cellAddress].s.border = thickBorder;
          }
          
          // Data table headers
          if (wsData[row] && wsData[row][0] && wsData[row][0].toString().includes('SIRA NO')) {
            ws[cellAddress].s.font = {
              name: 'Century Gothic',
              sz: 11,
              bold: true
            };
            ws[cellAddress].s.alignment = {
              horizontal: 'center',
              vertical: 'center'
            };
            ws[cellAddress].s.fill = {
              patternType: 'solid',
              fgColor: { rgb: 'AED6F1' }
            };
            ws[cellAddress].s.border = thickBorder;
          }
          
          // Summary table headers (smaller headers within sections)
          if (wsData[row] && wsData[row][0] && 
              (wsData[row][0].toString().includes('Dönem') ||
               wsData[row][0].toString().includes('Kategori') ||
               wsData[row][0].toString().includes('Gün') ||
               wsData[row][0].toString().includes('Ödeme Şekli'))) {
            ws[cellAddress].s.font = {
              name: 'Century Gothic',
              sz: 10,
              bold: true
            };
            ws[cellAddress].s.alignment = {
              horizontal: 'center',
              vertical: 'center'
            };
            ws[cellAddress].s.fill = {
              patternType: 'solid',
              fgColor: { rgb: 'E8F4FD' }
            };
            ws[cellAddress].s.border = thickBorder;
          }
          
          // Section titles (main section headers)
          if (wsData[row] && wsData[row][0] && 
              (wsData[row][0].toString().includes('HAFTALIK') || 
               wsData[row][0].toString().includes('ÖZET') ||
               wsData[row][0].toString().includes('Özeti') ||
               wsData[row][0].toString().includes('Detayları'))) {
            ws[cellAddress].s.font = {
              name: 'Century Gothic',
              sz: 12,
              bold: true
            };
            ws[cellAddress].s.alignment = {
              horizontal: 'center',
              vertical: 'center'
            };
            ws[cellAddress].s.fill = {
              patternType: 'solid',
              fgColor: { rgb: 'F8C471' }
            };
            ws[cellAddress].s.border = thickBorder;
          }
          
          // Total rows
          if (wsData[row] && wsData[row][0] && wsData[row][0].toString() === 'TOPLAM') {
            ws[cellAddress].s.font = {
              name: 'Century Gothic',
              sz: 11,
              bold: true
            };
            ws[cellAddress].s.fill = {
              patternType: 'solid',
              fgColor: { rgb: 'F9E79F' }
            };
            ws[cellAddress].s.border = thickBorder;
          }
          
          // Date subheader styling (if any date headers exist)
          if (wsData[row] && wsData[row][col] && wsData[row][col].toString().includes('.09.')) {
            ws[cellAddress].s.font = {
              name: 'Century Gothic',
              sz: 9,
              color: { rgb: '1F4E79' }
            };
            ws[cellAddress].s.alignment = {
              horizontal: 'center',
              vertical: 'center'
            };
          }
          
          // Center align numeric columns
          if (col >= 3 && col <= 10) { // Day columns and total column
            if (!ws[cellAddress].s.alignment) {
              ws[cellAddress].s.alignment = {};
            }
            ws[cellAddress].s.alignment.horizontal = 'center';
          }
        }
      }
      
      // Set column widths for better readability
      const colWidths = [
        {wch: 10},  // SIRA NO
        {wch: 35},  // CUSTOMER NAME
        {wch: 25},  // PROJECT
        {wch: 18},  // PZT
        {wch: 18},  // SAL
        {wch: 18},  // ÇAR
        {wch: 18},  // PER
        {wch: 18},  // CUM
        {wch: 18},  // CTS
        {wch: 18},  // PAZ
        {wch: 25}   // TOPLAM
      ];
      ws['!cols'] = colWidths;
      
      // Merge cells for titles and section headers
      const merges = [
        // Main title
        { s: { r: 0, c: 0 }, e: { r: 0, c: 10 } },
        { s: { r: 1, c: 0 }, e: { r: 1, c: 10 } },
        { s: { r: 2, c: 0 }, e: { r: 2, c: 10 } }
      ];
      
      // Find and merge section titles
      for (let i = 0; i < wsData.length; i++) {
        if (wsData[i] && wsData[i][0]) {
          const cellValue = wsData[i][0].toString();
          if (cellValue.includes('HAFTALIK GENEL') || 
              cellValue.includes('ÖZET TABLOLAR') ||
              cellValue.includes('Özeti') ||
              cellValue.includes('Detayları')) {
            merges.push({ s: { r: i, c: 0 }, e: { r: i, c: 10 } });
          }
        }
      }
      
      ws['!merges'] = merges;
      
      XLSX.utils.book_append_sheet(wb, ws, 'Tahsilat Raporu');
      
      // Generate Excel file with enhanced options
      const excelBuffer = XLSX.write(wb, { 
        bookType: 'xlsx', 
        type: 'buffer',
        cellStyles: true,
        Props: {
          Title: 'Tahsilat Raporu',
          Subject: 'MODEL KUYUM-MODEL SANAYİ MERKEZİ TAHSİLATLAR TABLOSU',
          Author: 'Tahsilat Raporu Sistemi',
          CreatedDate: new Date()
        }
      });
      
      // Set headers for file download
      res.setHeader('Content-Disposition', `attachment; filename=${filename}.xlsx`);
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      
      // Send the file
      res.status(200).send(excelBuffer);
      return;
    }

    // Export as CSV
    if (format === 'csv') {
      // Similar to Excel, but create a CSV string
      let csvContent = '';
      
      // Add title rows
      csvContent += `${reportData.data.report_title || 'TAHSİLATLAR TABLOSU'}\n`;
      csvContent += `Tarih: ${reportData.data.date_range || ''}\n`;
      csvContent += `Ödeme Şekli: ${reportData.data.payment_method || 'Tümü'}\n\n`;
      
      // Add date subheader row if available
      if (reportData.data.day_map) {
        csvContent += `,,,${reportData.data.day_map.pazartesi || ''},`;
        csvContent += `${reportData.data.day_map.sali || ''},`;
        csvContent += `${reportData.data.day_map.carsamba || ''},`;
        csvContent += `${reportData.data.day_map.persembe || ''},`;
        csvContent += `${reportData.data.day_map.cuma || ''},`;
        csvContent += `${reportData.data.day_map.cumartesi || ''},`;
        csvContent += `${reportData.data.day_map.pazar || ''},\n`;
      }
      
      // Add header row
      csvContent += 'SIRA NO,MÜŞTERİ ADI SOYADI,PROJE,Pazartesi,Salı,Çarşamba,';
      csvContent += 'Perşembe,Cuma,Cumartesi,Pazar,GENEL TOPLAM\n';
      
      // Add data rows
      if (reportData.data.weekly_report) {
        reportData.data.weekly_report.forEach((row: any) => {
          // TL row
          csvContent += `${row.sira_no},${row.musteri_adi},${row.proje},`;
          csvContent += `${row.pazartesi?.tl || 0},${row.sali?.tl || 0},${row.carsamba?.tl || 0},`;
          csvContent += `${row.persembe?.tl || 0},${row.cuma?.tl || 0},${row.cumartesi?.tl || 0},`;
          csvContent += `${row.pazar?.tl || 0},${row.genel_toplam?.tl || 0}\n`;
          
          // USD row
          csvContent += `,,,"$${row.pazartesi?.usd || 0}","$${row.sali?.usd || 0}","$${row.carsamba?.usd || 0}",`;
          csvContent += `"$${row.persembe?.usd || 0}","$${row.cuma?.usd || 0}","$${row.cumartesi?.usd || 0}",`;
          csvContent += `"$${row.pazar?.usd || 0}","$${row.genel_toplam?.usd || 0}"\n`;
        });
      }
      
      // Add totals row
      if (reportData.data.week_totals) {
        const totals = reportData.data.week_totals;
        csvContent += `TOPLAM,,,${totals.pazartesi?.tl || 0},${totals.sali?.tl || 0},`;
        csvContent += `${totals.carsamba?.tl || 0},${totals.persembe?.tl || 0},`;
        csvContent += `${totals.cuma?.tl || 0},${totals.cumartesi?.tl || 0},`;
        csvContent += `${totals.pazar?.tl || 0},${totals.genel_toplam?.tl || 0}\n`;
        
        csvContent += `,,,"$${totals.pazartesi?.usd || 0}","$${totals.sali?.usd || 0}",`;
        csvContent += `"$${totals.carsamba?.usd || 0}","$${totals.persembe?.usd || 0}",`;
        csvContent += `"$${totals.cuma?.usd || 0}","$${totals.cumartesi?.usd || 0}",`;
        csvContent += `"$${totals.pazar?.usd || 0}","$${totals.genel_toplam?.usd || 0}"\n`;
      }
      
      // Set headers for file download
      res.setHeader('Content-Disposition', `attachment; filename=${filename}.csv`);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      
      // Send the file
      res.status(200).send(csvContent);
      return;
    }
    
    // Unsupported format
    return res.status(400).json({ error: 'Unsupported export format' });

  } catch (error) {
    console.error('Report export error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export report',
      message: error instanceof Error ? error.message : String(error)
    });
  }
}