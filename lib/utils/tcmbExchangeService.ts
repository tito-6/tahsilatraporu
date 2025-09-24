// TCMB Exchange Rate Service
// This service fetches and manages Turkish Central Bank exchange rates

interface ExchangeRate {
  currency: string;
  buying: number;  // Döviz Alış
  selling: number; // Döviz Satış (we use this one)
  date: string;
}

interface ExchangeRates {
  USD: ExchangeRate;
  EUR: ExchangeRate;
  lastUpdated: string;
}

// Default TCMB rates (fallback when API is unavailable)
const DEFAULT_TCMB_RATES: ExchangeRates = {
  USD: {
    currency: 'USD',
    buying: 34.00,
    selling: 34.10,  // Döviz Satış rate
    date: '2025-09-21'
  },
  EUR: {
    currency: 'EUR',
    buying: 37.50,
    selling: 37.65,  // Döviz Satış rate  
    date: '2025-09-21'
  },
  lastUpdated: '2025-09-21'
};

export class TCMBExchangeService {
  private static rates: ExchangeRates = DEFAULT_TCMB_RATES;
  private static lastFetchTime: number = 0;
  private static CACHE_DURATION = 30 * 60 * 1000; // 30 minutes cache

  // Fetch live rates from TCMB website
  static async fetchLiveTCMBRates(): Promise<ExchangeRates | null> {
    try {
      // TCMB XML API endpoint for today's rates
      const today = new Date();
      const dateStr = today.getDate().toString().padStart(2, '0') + 
                     (today.getMonth() + 1).toString().padStart(2, '0') + 
                     today.getFullYear();
      
      const tcmbUrl = `https://www.tcmb.gov.tr/kurlar/${dateStr.slice(4)}${dateStr.slice(2, 4)}/${dateStr}.xml`;
      
      console.log(`Fetching TCMB rates from: ${tcmbUrl}`);
      
      const response = await fetch(tcmbUrl);
      
      if (!response.ok) {
        throw new Error(`TCMB API returned ${response.status}`);
      }
      
      const xmlText = await response.text();
      
      // Parse XML to extract USD and EUR selling rates
      const usdMatch = xmlText.match(/<Currency CrossOrder="0" Kod="USD"[^>]*>[\s\S]*?<ForexSelling>([\d.,]+)<\/ForexSelling>/);
      const eurMatch = xmlText.match(/<Currency CrossOrder="1" Kod="EUR"[^>]*>[\s\S]*?<ForexSelling>([\d.,]+)<\/ForexSelling>/);
      const usdBuyMatch = xmlText.match(/<Currency CrossOrder="0" Kod="USD"[^>]*>[\s\S]*?<ForexBuying>([\d.,]+)<\/ForexBuying>/);
      const eurBuyMatch = xmlText.match(/<Currency CrossOrder="1" Kod="EUR"[^>]*>[\s\S]*?<ForexBuying>([\d.,]+)<\/ForexBuying>/);
      
      if (!usdMatch || !eurMatch) {
        throw new Error('Could not parse TCMB XML data');
      }
      
      const usdSelling = parseFloat(usdMatch[1].replace(',', '.'));
      const eurSelling = parseFloat(eurMatch[1].replace(',', '.'));
      const usdBuying = usdBuyMatch ? parseFloat(usdBuyMatch[1].replace(',', '.')) : usdSelling * 0.99;
      const eurBuying = eurBuyMatch ? parseFloat(eurBuyMatch[1].replace(',', '.')) : eurSelling * 0.99;
      
      const liveRates: ExchangeRates = {
        USD: {
          currency: 'USD',
          buying: usdBuying,
          selling: usdSelling, // Döviz Satış - This is what we use
          date: today.toISOString().split('T')[0]
        },
        EUR: {
          currency: 'EUR',
          buying: eurBuying,
          selling: eurSelling, // Döviz Satış - This is what we use
          date: today.toISOString().split('T')[0]
        },
        lastUpdated: new Date().toISOString()
      };
      
      console.log('Successfully fetched TCMB rates:', liveRates);
      return liveRates;
      
    } catch (error) {
      console.error('Error fetching TCMB rates:', error);
      return null;
    }
  }

  // Get current TCMB selling rate for a currency (with auto-fetch)
  static async getSellingRate(currency: string): Promise<number> {
    // Auto-refresh rates if cache is expired
    const now = Date.now();
    if (now - this.lastFetchTime > this.CACHE_DURATION) {
      const liveRates = await this.fetchLiveTCMBRates();
      if (liveRates) {
        this.rates = liveRates;
        this.lastFetchTime = now;
      }
    }

    switch (currency.toUpperCase()) {
      case 'USD':
        return this.rates.USD.selling;
      case 'EUR':
        return this.rates.EUR.selling;
      case 'TRY':
      case 'TL':
        return 1; // TL to TL is always 1
      default:
        console.warn(`Unknown currency: ${currency}, using USD rate`);
        return this.rates.USD.selling;
    }
  }

  // Synchronous version for backward compatibility
  static getSellingRateSync(currency: string): number {
    switch (currency.toUpperCase()) {
      case 'USD':
        return this.rates.USD.selling;
      case 'EUR':
        return this.rates.EUR.selling;
      case 'TRY':
      case 'TL':
        return 1; // TL to TL is always 1
      default:
        console.warn(`Unknown currency: ${currency}, using USD rate`);
        return this.rates.USD.selling;
    }
  }

  // Convert amount between currencies using TCMB selling rates
  static async convertCurrency(amount: number, fromCurrency: string, toCurrency: string): Promise<number> {
    if (fromCurrency === toCurrency) return amount;

    const from = fromCurrency.toUpperCase();
    const to = toCurrency.toUpperCase();

    // Convert to TL first, then to target currency
    let tlAmount: number;
    
    if (from === 'TL' || from === 'TRY') {
      tlAmount = amount;
    } else {
      // Foreign currency to TL: multiply by selling rate
      const rate = await this.getSellingRate(from);
      tlAmount = amount * rate;
    }

    // Convert TL to target currency
    if (to === 'TL' || to === 'TRY') {
      return tlAmount;
    } else {
      // TL to foreign currency: divide by selling rate
      const rate = await this.getSellingRate(to);
      return tlAmount / rate;
    }
  }

  // Synchronous version for backward compatibility
  static convertCurrencySync(amount: number, fromCurrency: string, toCurrency: string): number {
    if (fromCurrency === toCurrency) return amount;

    const from = fromCurrency.toUpperCase();
    const to = toCurrency.toUpperCase();

    // Convert to TL first, then to target currency
    let tlAmount: number;
    
    if (from === 'TL' || from === 'TRY') {
      tlAmount = amount;
    } else {
      // Foreign currency to TL: multiply by selling rate
      const rate = this.getSellingRateSync(from);
      tlAmount = amount * rate;
    }

    // Convert TL to target currency
    if (to === 'TL' || to === 'TRY') {
      return tlAmount;
    } else {
      // TL to foreign currency: divide by selling rate
      const rate = this.getSellingRateSync(to);
      return tlAmount / rate;
    }
  }

  // Update rates (for future TCMB API integration)
  static updateRates(newRates: ExchangeRates): void {
    this.rates = newRates;
  }

  // Get current rates
  static getCurrentRates(): ExchangeRates {
    return this.rates;
  }
}

export default TCMBExchangeService;