import axios from 'axios';
import { OHLCV } from './tradingEngine';

export class MarketDataProvider {
  private baseUrl = 'https://api.binance.com/api/v3';

  public async getHistoricalData(
    symbol: string = 'BTCUSDT',
    interval: string = '1h',
    limit: number = 500
  ): Promise<OHLCV[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/klines`, {
        params: {
          symbol,
          interval,
          limit
        }
      });

      return response.data.map((candle: any[]) => ({
        time: candle[0],
        open: parseFloat(candle[1]),
        high: parseFloat(candle[2]),
        low: parseFloat(candle[3]),
        close: parseFloat(candle[4]),
        volume: parseFloat(candle[5])
      }));
    } catch (error) {
      console.error('Error fetching market data:', error);
      // Return mock data if API fails
      return this.generateMockData();
    }
  }

  public async getCurrentPrice(symbol: string = 'BTCUSDT'): Promise<number> {
    try {
      const response = await axios.get(`${this.baseUrl}/ticker/price`, {
        params: { symbol }
      });
      return parseFloat(response.data.price);
    } catch (error) {
      console.error('Error fetching current price:', error);
      return 50000; // Mock price
    }
  }

  public async get24hrStats(symbol: string = 'BTCUSDT'): Promise<any> {
    try {
      const response = await axios.get(`${this.baseUrl}/ticker/24hr`, {
        params: { symbol }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching 24hr stats:', error);
      return {
        priceChange: '1234.56',
        priceChangePercent: '2.50',
        volume: '12345678.90',
        quoteVolume: '987654321.00'
      };
    }
  }

  private generateMockData(): OHLCV[] {
    const data: OHLCV[] = [];
    let basePrice = 50000;
    const now = Date.now();
    const hourInMs = 3600000;

    for (let i = 499; i >= 0; i--) {
      const time = now - (i * hourInMs);
      const volatility = basePrice * 0.02;
      const change = (Math.random() - 0.5) * volatility;

      basePrice += change;

      const open = basePrice;
      const close = basePrice + (Math.random() - 0.5) * volatility;
      const high = Math.max(open, close) + Math.random() * volatility * 0.5;
      const low = Math.min(open, close) - Math.random() * volatility * 0.5;
      const volume = 100 + Math.random() * 500;

      data.push({
        time,
        open,
        high,
        low,
        close,
        volume
      });
    }

    return data;
  }

  public async getTopCryptocurrencies(): Promise<Array<{ symbol: string; name: string }>> {
    return [
      { symbol: 'BTCUSDT', name: 'Bitcoin' },
      { symbol: 'ETHUSDT', name: 'Ethereum' },
      { symbol: 'BNBUSDT', name: 'Binance Coin' },
      { symbol: 'SOLUSDT', name: 'Solana' },
      { symbol: 'XRPUSDT', name: 'Ripple' },
      { symbol: 'ADAUSDT', name: 'Cardano' },
      { symbol: 'DOGEUSDT', name: 'Dogecoin' },
      { symbol: 'MATICUSDT', name: 'Polygon' },
      { symbol: 'DOTUSDT', name: 'Polkadot' },
      { symbol: 'AVAXUSDT', name: 'Avalanche' }
    ];
  }
}
