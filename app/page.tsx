'use client';

import { useState, useEffect } from 'react';
import { TradingEngine, TradeSignal, OHLCV } from '@/lib/tradingEngine';
import { MarketDataProvider } from '@/lib/marketData';
import { TrendingUp, TrendingDown, Activity, DollarSign, BarChart3, AlertCircle, RefreshCw } from 'lucide-react';

export default function Home() {
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [timeInterval, setTimeInterval] = useState('1h');
  const [tradeSignal, setTradeSignal] = useState<TradeSignal | null>(null);
  const [marketData, setMarketData] = useState<OHLCV[]>([]);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [marketAnalysis, setMarketAnalysis] = useState<any>(null);

  const tradingEngine = new TradingEngine();
  const dataProvider = new MarketDataProvider();

  const analyzeMarket = async () => {
    setLoading(true);
    try {
      const data = await dataProvider.getHistoricalData(symbol, timeInterval, 500);
      const stats24hr = await dataProvider.get24hrStats(symbol);

      setMarketData(data);
      setStats(stats24hr);

      const signal = tradingEngine.generateTradeSignal(data);
      setTradeSignal(signal);

      const analysis = tradingEngine.analyzeMarket(data);
      setMarketAnalysis(analysis);
    } catch (error) {
      console.error('Analysis error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    analyzeMarket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, timeInterval]);

  useEffect(() => {
    if (autoRefresh) {
      const refreshInterval = setInterval(() => {
        analyzeMarket();
      }, 60000);
      return () => clearInterval(refreshInterval);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh, symbol, timeInterval]);

  const getSignalColor = (action: string) => {
    if (action === 'BUY') return 'text-green-500';
    if (action === 'SELL') return 'text-red-500';
    return 'text-yellow-500';
  };

  const getSignalBg = (action: string) => {
    if (action === 'BUY') return 'bg-green-500/10 border-green-500';
    if (action === 'SELL') return 'bg-red-500/10 border-red-500';
    return 'bg-yellow-500/10 border-yellow-500';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            AI Crypto Trading Agent
          </h1>
          <p className="text-gray-400">Advanced Technical Analysis with Multi-Indicator Strategy</p>
        </div>

        {/* Controls */}
        <div className="mb-6 flex flex-wrap gap-4 items-center">
          <select
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="BTCUSDT">BTC/USDT</option>
            <option value="ETHUSDT">ETH/USDT</option>
            <option value="BNBUSDT">BNB/USDT</option>
            <option value="SOLUSDT">SOL/USDT</option>
            <option value="XRPUSDT">XRP/USDT</option>
            <option value="ADAUSDT">ADA/USDT</option>
            <option value="DOGEUSDT">DOGE/USDT</option>
          </select>

          <select
            value={timeInterval}
            onChange={(e) => setTimeInterval(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="1m">1 Minute</option>
            <option value="5m">5 Minutes</option>
            <option value="15m">15 Minutes</option>
            <option value="1h">1 Hour</option>
            <option value="4h">4 Hours</option>
            <option value="1d">1 Day</option>
          </select>

          <button
            onClick={analyzeMarket}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 px-6 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Analyze
          </button>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="text-sm">Auto-refresh (1m)</span>
          </label>
        </div>

        {/* Main Signal Card */}
        {tradeSignal && (
          <div className={`mb-6 border-2 rounded-xl p-6 ${getSignalBg(tradeSignal.action)}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                {tradeSignal.action === 'BUY' && <TrendingUp className="w-8 h-8 text-green-500" />}
                {tradeSignal.action === 'SELL' && <TrendingDown className="w-8 h-8 text-red-500" />}
                {tradeSignal.action === 'HOLD' && <Activity className="w-8 h-8 text-yellow-500" />}
                <div>
                  <h2 className={`text-3xl font-bold ${getSignalColor(tradeSignal.action)}`}>
                    {tradeSignal.action}
                  </h2>
                  <p className="text-sm text-gray-400">Confidence: {tradeSignal.confidence.toFixed(1)}%</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">${tradeSignal.price.toFixed(2)}</div>
                <div className="text-sm text-gray-400">Current Price</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="bg-black/30 rounded-lg p-4">
                <div className="text-sm text-gray-400 mb-1">Overall Score</div>
                <div className={`text-2xl font-bold ${tradeSignal.overallScore > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {tradeSignal.overallScore > 0 ? '+' : ''}{tradeSignal.overallScore.toFixed(1)}
                </div>
              </div>
              <div className="bg-black/30 rounded-lg p-4">
                <div className="text-sm text-gray-400 mb-1">Stop Loss</div>
                <div className="text-2xl font-bold text-red-400">${tradeSignal.stopLoss.toFixed(2)}</div>
              </div>
              <div className="bg-black/30 rounded-lg p-4">
                <div className="text-sm text-gray-400 mb-1">Take Profit</div>
                <div className="text-2xl font-bold text-green-400">${tradeSignal.takeProfit.toFixed(2)}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-black/30 rounded-lg p-3">
                <div className="text-xs text-gray-400 mb-1">Technical Score</div>
                <div className={`text-lg font-bold ${tradeSignal.technicalScore > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {tradeSignal.technicalScore > 0 ? '+' : ''}{tradeSignal.technicalScore.toFixed(1)}
                </div>
              </div>
              <div className="bg-black/30 rounded-lg p-3">
                <div className="text-xs text-gray-400 mb-1">Sentiment Score</div>
                <div className={`text-lg font-bold ${tradeSignal.sentimentScore > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {tradeSignal.sentimentScore > 0 ? '+' : ''}{tradeSignal.sentimentScore.toFixed(1)}
                </div>
              </div>
              <div className="bg-black/30 rounded-lg p-3">
                <div className="text-xs text-gray-400 mb-1">Liquidity Score</div>
                <div className={`text-lg font-bold ${tradeSignal.liquidityScore > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {tradeSignal.liquidityScore > 0 ? '+' : ''}{tradeSignal.liquidityScore.toFixed(1)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-4 h-4 text-blue-400" />
                <span className="text-sm text-gray-400">Price Change</span>
              </div>
              <div className={`text-xl font-bold ${parseFloat(stats.priceChangePercent) > 0 ? 'text-green-500' : 'text-red-500'}`}>
                {parseFloat(stats.priceChangePercent) > 0 ? '+' : ''}{parseFloat(stats.priceChangePercent).toFixed(2)}%
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 className="w-4 h-4 text-purple-400" />
                <span className="text-sm text-gray-400">24h Volume</span>
              </div>
              <div className="text-xl font-bold">
                ${(parseFloat(stats.quoteVolume) / 1000000).toFixed(1)}M
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <span className="text-sm text-gray-400">24h High</span>
              </div>
              <div className="text-xl font-bold">
                ${parseFloat(stats.highPrice).toFixed(2)}
              </div>
            </div>

            <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <div className="flex items-center gap-2 mb-2">
                <TrendingDown className="w-4 h-4 text-red-400" />
                <span className="text-sm text-gray-400">24h Low</span>
              </div>
              <div className="text-xl font-bold">
                ${parseFloat(stats.lowPrice).toFixed(2)}
              </div>
            </div>
          </div>
        )}

        {/* Analysis Details */}
        {tradeSignal && marketAnalysis && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Reasoning */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-blue-400" />
                Analysis Reasoning
              </h3>
              <div className="space-y-2">
                {tradeSignal.reasoning.map((reason, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-sm">
                    <span className="text-blue-400 mt-1">•</span>
                    <span className="text-gray-300">{reason}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Technical Indicators */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-xl font-bold mb-4">Technical Indicators</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">RSI (14)</span>
                  <span className={`font-bold ${marketAnalysis.technicalSignals.rsi < 30 ? 'text-green-500' : marketAnalysis.technicalSignals.rsi > 70 ? 'text-red-500' : 'text-yellow-500'}`}>
                    {marketAnalysis.technicalSignals.rsi.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">MACD</span>
                  <span className={`font-bold ${marketAnalysis.technicalSignals.macd.histogram > 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {marketAnalysis.technicalSignals.macd.MACD.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">ADX (14)</span>
                  <span className="font-bold text-blue-400">
                    {marketAnalysis.technicalSignals.adx.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">Stochastic %K</span>
                  <span className={`font-bold ${marketAnalysis.technicalSignals.stochastic.k < 20 ? 'text-green-500' : marketAnalysis.technicalSignals.stochastic.k > 80 ? 'text-red-500' : 'text-yellow-500'}`}>
                    {marketAnalysis.technicalSignals.stochastic.k.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">ATR</span>
                  <span className="font-bold text-purple-400">
                    {marketAnalysis.technicalSignals.atr.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">VWAP</span>
                  <span className="font-bold text-cyan-400">
                    ${marketAnalysis.technicalSignals.vwap.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Market Structure */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-xl font-bold mb-4">Market Structure</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">Trend</span>
                  <span className={`font-bold uppercase ${marketAnalysis.marketStructure.trend === 'bullish' ? 'text-green-500' : marketAnalysis.marketStructure.trend === 'bearish' ? 'text-red-500' : 'text-yellow-500'}`}>
                    {marketAnalysis.marketStructure.trend}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">Higher Highs</span>
                  <span className={marketAnalysis.marketStructure.higherHighs ? 'text-green-500' : 'text-gray-500'}>
                    {marketAnalysis.marketStructure.higherHighs ? '✓' : '✗'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">Higher Lows</span>
                  <span className={marketAnalysis.marketStructure.higherLows ? 'text-green-500' : 'text-gray-500'}>
                    {marketAnalysis.marketStructure.higherLows ? '✓' : '✗'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">Lower Highs</span>
                  <span className={marketAnalysis.marketStructure.lowerHighs ? 'text-red-500' : 'text-gray-500'}>
                    {marketAnalysis.marketStructure.lowerHighs ? '✓' : '✗'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400 text-sm">Lower Lows</span>
                  <span className={marketAnalysis.marketStructure.lowerLows ? 'text-red-500' : 'text-gray-500'}>
                    {marketAnalysis.marketStructure.lowerLows ? '✓' : '✗'}
                  </span>
                </div>
              </div>
            </div>

            {/* Order Blocks & Liquidity */}
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-xl font-bold mb-4">Order Blocks & Liquidity</h3>
              <div className="space-y-4">
                <div>
                  <div className="text-sm text-gray-400 mb-2">Top Order Blocks</div>
                  <div className="space-y-2">
                    {marketAnalysis.orderBlocks.slice(0, 5).map((ob: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center text-sm">
                        <span className={ob.type === 'bullish' ? 'text-green-500' : 'text-red-500'}>
                          {ob.type.toUpperCase()}
                        </span>
                        <span className="text-gray-400">
                          Strength: {ob.strength.toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-gray-400 mb-2">Liquidity Zones</div>
                  <div className="space-y-2">
                    {marketAnalysis.liquidityZones.slice(0, 5).map((lz: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center text-sm">
                        <span className={lz.type === 'support' ? 'text-green-500' : 'text-red-500'}>
                          {lz.type.toUpperCase()}
                        </span>
                        <span className="text-gray-400">
                          ${lz.price.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 text-center text-gray-500 text-sm">
          <p>⚠️ This is an educational tool. Always do your own research before trading.</p>
          <p className="mt-2">Using advanced indicators: RSI, MACD, Bollinger Bands, EMAs, ATR, Stochastic, ADX, OBV, VWAP</p>
        </div>
      </div>
    </div>
  );
}
