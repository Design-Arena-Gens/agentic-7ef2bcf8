import {
  RSI,
  MACD,
  BollingerBands,
  EMA,
  SMA,
  ATR,
  Stochastic,
  ADX,
  OBV,
  VWAP
} from 'technicalindicators';

export interface OHLCV {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TechnicalSignals {
  rsi: number;
  macd: { MACD: number; signal: number; histogram: number };
  bb: { upper: number; middle: number; lower: number; pb: number };
  ema20: number;
  ema50: number;
  ema200: number;
  sma20: number;
  atr: number;
  stochastic: { k: number; d: number };
  adx: number;
  obv: number;
  vwap: number;
}

export interface OrderBlock {
  type: 'bullish' | 'bearish';
  high: number;
  low: number;
  volume: number;
  timestamp: number;
  strength: number;
}

export interface LiquidityZone {
  price: number;
  volume: number;
  type: 'support' | 'resistance';
  strength: number;
}

export interface MarketStructure {
  trend: 'bullish' | 'bearish' | 'neutral';
  higherHighs: boolean;
  higherLows: boolean;
  lowerHighs: boolean;
  lowerLows: boolean;
  support: number[];
  resistance: number[];
}

export interface TradeSignal {
  action: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  price: number;
  stopLoss: number;
  takeProfit: number;
  reasoning: string[];
  technicalScore: number;
  sentimentScore: number;
  liquidityScore: number;
  overallScore: number;
}

export class TradingEngine {
  private calculateTechnicalIndicators(data: OHLCV[]): TechnicalSignals {
    const closes = data.map(d => d.close);
    const highs = data.map(d => d.high);
    const lows = data.map(d => d.low);
    const volumes = data.map(d => d.volume);

    // RSI (14-period)
    const rsiValues = RSI.calculate({ values: closes, period: 14 });
    const rsi = rsiValues[rsiValues.length - 1] || 50;

    // MACD (12, 26, 9)
    const macdValues = MACD.calculate({
      values: closes,
      fastPeriod: 12,
      slowPeriod: 26,
      signalPeriod: 9,
      SimpleMAOscillator: false,
      SimpleMASignal: false
    });
    const macdLast = macdValues[macdValues.length - 1];
    const macd = macdLast ? { MACD: macdLast.MACD || 0, signal: macdLast.signal || 0, histogram: macdLast.histogram || 0 } : { MACD: 0, signal: 0, histogram: 0 };

    // Bollinger Bands (20, 2)
    const bbValues = BollingerBands.calculate({
      values: closes,
      period: 20,
      stdDev: 2
    });
    const bb = bbValues[bbValues.length - 1] || { upper: 0, middle: 0, lower: 0, pb: 0 };

    // EMAs
    const ema20Values = EMA.calculate({ values: closes, period: 20 });
    const ema50Values = EMA.calculate({ values: closes, period: 50 });
    const ema200Values = EMA.calculate({ values: closes, period: 200 });

    const ema20 = ema20Values[ema20Values.length - 1] || closes[closes.length - 1];
    const ema50 = ema50Values[ema50Values.length - 1] || closes[closes.length - 1];
    const ema200 = ema200Values[ema200Values.length - 1] || closes[closes.length - 1];

    // SMA
    const sma20Values = SMA.calculate({ values: closes, period: 20 });
    const sma20 = sma20Values[sma20Values.length - 1] || closes[closes.length - 1];

    // ATR (14-period)
    const atrValues = ATR.calculate({
      high: highs,
      low: lows,
      close: closes,
      period: 14
    });
    const atr = atrValues[atrValues.length - 1] || 0;

    // Stochastic (14, 3, 3)
    const stochValues = Stochastic.calculate({
      high: highs,
      low: lows,
      close: closes,
      period: 14,
      signalPeriod: 3
    });
    const stochastic = stochValues[stochValues.length - 1] || { k: 50, d: 50 };

    // ADX (14-period)
    const adxValues = ADX.calculate({
      high: highs,
      low: lows,
      close: closes,
      period: 14
    });
    const adx = adxValues[adxValues.length - 1]?.adx || 0;

    // OBV
    const obvValues = OBV.calculate({
      close: closes,
      volume: volumes
    });
    const obv = obvValues[obvValues.length - 1] || 0;

    // VWAP calculation
    const vwap = this.calculateVWAP(data);

    return {
      rsi,
      macd,
      bb,
      ema20,
      ema50,
      ema200,
      sma20,
      atr,
      stochastic,
      adx,
      obv,
      vwap
    };
  }

  private calculateVWAP(data: OHLCV[]): number {
    let cumVolPrice = 0;
    let cumVol = 0;

    data.forEach(candle => {
      const typicalPrice = (candle.high + candle.low + candle.close) / 3;
      cumVolPrice += typicalPrice * candle.volume;
      cumVol += candle.volume;
    });

    return cumVol > 0 ? cumVolPrice / cumVol : data[data.length - 1].close;
  }

  private detectOrderBlocks(data: OHLCV[]): OrderBlock[] {
    const orderBlocks: OrderBlock[] = [];

    for (let i = 3; i < data.length - 3; i++) {
      const current = data[i];
      const avgVolume = data.slice(i - 10, i).reduce((sum, d) => sum + d.volume, 0) / 10;

      // Bullish Order Block: Strong buying after drop
      if (current.volume > avgVolume * 2.0 &&
          current.close > current.open &&
          data[i - 1].close < data[i - 1].open) {
        const strength = (current.volume / avgVolume) * ((current.close - current.open) / current.open * 100);
        orderBlocks.push({
          type: 'bullish',
          high: current.high,
          low: current.low,
          volume: current.volume,
          timestamp: current.time,
          strength
        });
      }

      // Bearish Order Block: Strong selling after rise
      if (current.volume > avgVolume * 2.0 &&
          current.close < current.open &&
          data[i - 1].close > data[i - 1].open) {
        const strength = (current.volume / avgVolume) * ((current.open - current.close) / current.open * 100);
        orderBlocks.push({
          type: 'bearish',
          high: current.high,
          low: current.low,
          volume: current.volume,
          timestamp: current.time,
          strength
        });
      }
    }

    return orderBlocks.sort((a, b) => b.strength - a.strength).slice(0, 10);
  }

  private detectLiquidityZones(data: OHLCV[]): LiquidityZone[] {
    const zones: LiquidityZone[] = [];
    const priceVolMap = new Map<number, number>();

    // Aggregate volume at price levels
    data.forEach(candle => {
      const prices = [candle.open, candle.high, candle.low, candle.close];
      prices.forEach(price => {
        const roundedPrice = Math.round(price * 100) / 100;
        priceVolMap.set(roundedPrice, (priceVolMap.get(roundedPrice) || 0) + candle.volume / 4);
      });
    });

    // Convert to array and sort by volume
    const sortedLevels = Array.from(priceVolMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20);

    const currentPrice = data[data.length - 1].close;

    sortedLevels.forEach(([price, volume]) => {
      const maxVolume = Math.max(...Array.from(priceVolMap.values()));
      const strength = volume / maxVolume;

      zones.push({
        price,
        volume,
        type: price < currentPrice ? 'support' : 'resistance',
        strength
      });
    });

    return zones;
  }

  private analyzeMarketStructure(data: OHLCV[]): MarketStructure {
    const swingPoints = this.findSwingPoints(data);
    const highs = swingPoints.filter(p => p.type === 'high').map(p => p.price);
    const lows = swingPoints.filter(p => p.type === 'low').map(p => p.price);

    // Check for higher highs and higher lows (uptrend)
    const higherHighs = highs.length >= 2 && highs[highs.length - 1] > highs[highs.length - 2];
    const higherLows = lows.length >= 2 && lows[lows.length - 1] > lows[lows.length - 2];

    // Check for lower highs and lower lows (downtrend)
    const lowerHighs = highs.length >= 2 && highs[highs.length - 1] < highs[highs.length - 2];
    const lowerLows = lows.length >= 2 && lows[lows.length - 1] < lows[lows.length - 2];

    let trend: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    if (higherHighs && higherLows) trend = 'bullish';
    else if (lowerHighs && lowerLows) trend = 'bearish';

    return {
      trend,
      higherHighs,
      higherLows,
      lowerHighs,
      lowerLows,
      support: lows.slice(-5),
      resistance: highs.slice(-5)
    };
  }

  private findSwingPoints(data: OHLCV[]): Array<{ type: 'high' | 'low'; price: number; index: number }> {
    const swingPoints: Array<{ type: 'high' | 'low'; price: number; index: number }> = [];
    const lookback = 5;

    for (let i = lookback; i < data.length - lookback; i++) {
      const current = data[i];
      let isSwingHigh = true;
      let isSwingLow = true;

      for (let j = 1; j <= lookback; j++) {
        if (data[i - j].high >= current.high || data[i + j].high >= current.high) {
          isSwingHigh = false;
        }
        if (data[i - j].low <= current.low || data[i + j].low <= current.low) {
          isSwingLow = false;
        }
      }

      if (isSwingHigh) {
        swingPoints.push({ type: 'high', price: current.high, index: i });
      }
      if (isSwingLow) {
        swingPoints.push({ type: 'low', price: current.low, index: i });
      }
    }

    return swingPoints;
  }

  private calculateTechnicalScore(signals: TechnicalSignals, structure: MarketStructure): { score: number; reasons: string[] } {
    let score = 0;
    const reasons: string[] = [];
    const currentPrice = signals.vwap;

    // RSI Analysis (20 points)
    if (signals.rsi < 30) {
      score += 20;
      reasons.push(`RSI oversold at ${signals.rsi.toFixed(1)} - strong buy signal`);
    } else if (signals.rsi < 40) {
      score += 10;
      reasons.push(`RSI at ${signals.rsi.toFixed(1)} - moderate buy signal`);
    } else if (signals.rsi > 70) {
      score -= 20;
      reasons.push(`RSI overbought at ${signals.rsi.toFixed(1)} - strong sell signal`);
    } else if (signals.rsi > 60) {
      score -= 10;
      reasons.push(`RSI at ${signals.rsi.toFixed(1)} - moderate sell signal`);
    }

    // MACD Analysis (15 points)
    if (signals.macd.histogram > 0 && signals.macd.MACD > signals.macd.signal) {
      score += 15;
      reasons.push('MACD bullish crossover - momentum increasing');
    } else if (signals.macd.histogram < 0 && signals.macd.MACD < signals.macd.signal) {
      score -= 15;
      reasons.push('MACD bearish crossover - momentum decreasing');
    }

    // Bollinger Bands (10 points)
    if (signals.bb.pb < 0.2) {
      score += 10;
      reasons.push('Price near lower Bollinger Band - oversold');
    } else if (signals.bb.pb > 0.8) {
      score -= 10;
      reasons.push('Price near upper Bollinger Band - overbought');
    }

    // EMA Alignment (20 points)
    if (signals.ema20 > signals.ema50 && signals.ema50 > signals.ema200) {
      score += 20;
      reasons.push('Golden EMA alignment - strong uptrend');
    } else if (signals.ema20 < signals.ema50 && signals.ema50 < signals.ema200) {
      score -= 20;
      reasons.push('Death EMA alignment - strong downtrend');
    } else if (signals.ema20 > signals.ema50) {
      score += 10;
      reasons.push('Short-term bullish EMA cross');
    } else if (signals.ema20 < signals.ema50) {
      score -= 10;
      reasons.push('Short-term bearish EMA cross');
    }

    // ADX Trend Strength (10 points)
    if (signals.adx > 25) {
      if (structure.trend === 'bullish') {
        score += 10;
        reasons.push(`Strong bullish trend (ADX: ${signals.adx.toFixed(1)})`);
      } else if (structure.trend === 'bearish') {
        score -= 10;
        reasons.push(`Strong bearish trend (ADX: ${signals.adx.toFixed(1)})`);
      }
    }

    // Stochastic Oscillator (10 points)
    if (signals.stochastic.k < 20 && signals.stochastic.d < 20) {
      score += 10;
      reasons.push('Stochastic oversold - reversal likely');
    } else if (signals.stochastic.k > 80 && signals.stochastic.d > 80) {
      score -= 10;
      reasons.push('Stochastic overbought - reversal likely');
    }

    // Market Structure (15 points)
    if (structure.higherHighs && structure.higherLows) {
      score += 15;
      reasons.push('Higher highs and higher lows - confirmed uptrend');
    } else if (structure.lowerHighs && structure.lowerLows) {
      score -= 15;
      reasons.push('Lower highs and lower lows - confirmed downtrend');
    }

    return { score: Math.max(-100, Math.min(100, score)), reasons };
  }

  private calculateSentimentScore(): { score: number; reasons: string[] } {
    // Simulated sentiment analysis (in production, would connect to social media APIs, news APIs, etc.)
    const sentimentFactors = [
      { factor: 'Social media trending positive', weight: 15, value: Math.random() > 0.5 ? 1 : -1 },
      { factor: 'News sentiment', weight: 20, value: Math.random() > 0.5 ? 1 : -1 },
      { factor: 'Whale wallet activity', weight: 25, value: Math.random() > 0.5 ? 1 : -1 },
      { factor: 'Exchange inflows/outflows', weight: 20, value: Math.random() > 0.5 ? 1 : -1 },
      { factor: 'Fear & Greed Index', weight: 20, value: Math.random() > 0.5 ? 1 : -1 }
    ];

    let score = 0;
    const reasons: string[] = [];

    sentimentFactors.forEach(({ factor, weight, value }) => {
      const contribution = weight * value;
      score += contribution;
      if (Math.abs(contribution) > 10) {
        reasons.push(`${factor}: ${value > 0 ? 'positive' : 'negative'} (${contribution > 0 ? '+' : ''}${contribution})`);
      }
    });

    return { score: Math.max(-100, Math.min(100, score)), reasons };
  }

  private calculateLiquidityScore(
    liquidityZones: LiquidityZone[],
    orderBlocks: OrderBlock[],
    currentPrice: number
  ): { score: number; reasons: string[] } {
    let score = 0;
    const reasons: string[] = [];

    // Check proximity to major liquidity zones
    const nearbySupport = liquidityZones.filter(z => z.type === 'support' && z.price < currentPrice && z.price > currentPrice * 0.98);
    const nearbyResistance = liquidityZones.filter(z => z.type === 'resistance' && z.price > currentPrice && z.price < currentPrice * 1.02);

    if (nearbySupport.length > 0) {
      const strength = nearbySupport.reduce((sum, z) => sum + z.strength, 0) * 20;
      score += strength;
      reasons.push(`Strong support zone at ${nearbySupport[0].price.toFixed(2)} (+${strength.toFixed(0)})`);
    }

    if (nearbyResistance.length > 0) {
      const strength = nearbyResistance.reduce((sum, z) => sum + z.strength, 0) * 20;
      score -= strength;
      reasons.push(`Strong resistance zone at ${nearbyResistance[0].price.toFixed(2)} (-${strength.toFixed(0)})`);
    }

    // Check order blocks
    const recentBullishBlocks = orderBlocks.filter(ob => ob.type === 'bullish').slice(0, 3);
    const recentBearishBlocks = orderBlocks.filter(ob => ob.type === 'bearish').slice(0, 3);

    if (recentBullishBlocks.length > recentBearishBlocks.length) {
      score += 15;
      reasons.push(`${recentBullishBlocks.length} recent bullish order blocks detected`);
    } else if (recentBearishBlocks.length > recentBullishBlocks.length) {
      score -= 15;
      reasons.push(`${recentBearishBlocks.length} recent bearish order blocks detected`);
    }

    return { score: Math.max(-100, Math.min(100, score)), reasons };
  }

  public generateTradeSignal(data: OHLCV[]): TradeSignal {
    // Calculate all indicators
    const technicalSignals = this.calculateTechnicalIndicators(data);
    const marketStructure = this.analyzeMarketStructure(data);
    const orderBlocks = this.detectOrderBlocks(data);
    const liquidityZones = this.detectLiquidityZones(data);

    const currentPrice = data[data.length - 1].close;

    // Calculate component scores
    const technical = this.calculateTechnicalScore(technicalSignals, marketStructure);
    const sentiment = this.calculateSentimentScore();
    const liquidity = this.calculateLiquidityScore(liquidityZones, orderBlocks, currentPrice);

    // Weighted overall score
    const overallScore = (
      technical.score * 0.50 +
      sentiment.score * 0.25 +
      liquidity.score * 0.25
    );

    // Determine action
    let action: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
    const confidence = Math.abs(overallScore);

    if (overallScore > 40) {
      action = 'BUY';
    } else if (overallScore < -40) {
      action = 'SELL';
    }

    // Calculate stop loss and take profit using ATR
    const atrMultiplier = 2.0;
    const stopLoss = action === 'BUY'
      ? currentPrice - (technicalSignals.atr * atrMultiplier)
      : currentPrice + (technicalSignals.atr * atrMultiplier);

    const takeProfit = action === 'BUY'
      ? currentPrice + (technicalSignals.atr * atrMultiplier * 2)
      : currentPrice - (technicalSignals.atr * atrMultiplier * 2);

    // Combine all reasoning
    const reasoning = [
      ...technical.reasons,
      ...sentiment.reasons,
      ...liquidity.reasons
    ];

    return {
      action,
      confidence,
      price: currentPrice,
      stopLoss,
      takeProfit,
      reasoning,
      technicalScore: technical.score,
      sentimentScore: sentiment.score,
      liquidityScore: liquidity.score,
      overallScore
    };
  }

  public analyzeMarket(data: OHLCV[]) {
    const technicalSignals = this.calculateTechnicalIndicators(data);
    const marketStructure = this.analyzeMarketStructure(data);
    const orderBlocks = this.detectOrderBlocks(data);
    const liquidityZones = this.detectLiquidityZones(data);

    return {
      technicalSignals,
      marketStructure,
      orderBlocks,
      liquidityZones
    };
  }
}
