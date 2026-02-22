import { BaseStrategy, MarketData, TradeSignal } from './types.js';

/**
 * Strategy 1: CEX Convergence
 * Checks if Polymarket's prediction price (e.g. BTC > 100k) matches real-world spot price.
 */
export class CexConvergenceStrategy extends BaseStrategy {
    analyze(data: MarketData): TradeSignal | null {
        if (data.strategy !== 'CEX_CONVERGENCE' || !data.externalPrice) return null;

        // Example: If BTC spot is $105k, and "BTC > 100k" YES shares are < $0.90, buy.
        const targetThreshold = 0.95; // We expect high probability if target is already hit
        if (data.externalPrice > 100000 && data.yesPrice < targetThreshold) {
            return {
                marketId: data.ticker,
                action: 'BUY',
                side: 'YES',
                price: data.yesPrice,
                size: 10,
                expectedProfit: 1 - data.yesPrice,
                reason: `CEX Spot (${data.externalPrice}) is above target, but PM price is only ${data.yesPrice}`
            };
        }
        return null;
    }
}

/**
 * Strategy 2: Market Making (Arbitrage the Spread)
 * Places orders on both sides to capture guaranteed $1.00 payout for < $1.00 cost.
 */
export class MarketMakingStrategy extends BaseStrategy {
    analyze(data: MarketData): TradeSignal | null {
        if (data.strategy !== 'MARKET_MAKING') return null;

        const totalCost = data.yesPrice + data.noPrice;
        const profitMargin = 1 - totalCost;

        if (profitMargin > 0.02) { // Minimum 2% spread
            return {
                marketId: data.ticker,
                action: 'BUY',
                side: 'YES', // In reality, MM buys both, but we signal the undervalued side
                price: data.yesPrice,
                size: 10,
                expectedProfit: profitMargin,
                reason: `Combined Yes+No price is ${totalCost.toFixed(3)}. Guaranteed profit: ${profitMargin.toFixed(3)}`
            };
        }
        return null;
    }
}

/**
 * Strategy 3: Cross-Market Arbitrage
 * Placeholder for comparing two correlated markets (e.g., Trump Win vs. Republican Win).
 */
export class CrossMarketStrategy extends BaseStrategy {
    analyze(data: { marketA: MarketData, marketB: MarketData }): TradeSignal | null {
        const diff = Math.abs(data.marketA.yesPrice - data.marketB.yesPrice);
        
        if (diff > 0.05) { // 5% discrepancy between identical outcomes
            const cheaper = data.marketA.yesPrice < data.marketB.yesPrice ? data.marketA : data.marketB;
            return {
                marketId: cheaper.ticker,
                action: 'BUY',
                side: 'YES',
                price: cheaper.yesPrice,
                size: 10,
                expectedProfit: diff,
                reason: `Identical outcomes have price gap of ${diff.toFixed(3)}`
            };
        }
        return null;
    }
}
