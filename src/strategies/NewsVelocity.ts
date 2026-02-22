import axios from 'axios';
import { BaseStrategy, MarketData, TradeSignal } from './types.js';

/**
 * Strategy 4: News Velocity / Sentiment Front-Running
 * Monitors external news/feeds and compares current Polymarket odds to detect "Lagging Markets".
 */
export class NewsVelocityStrategy extends BaseStrategy {
    // Keywords that indicate a "Success/Yes" outcome for typical event pools
    private positiveKeywords = ['confirmed', 'launched', 'approved', 'passed', 'won', 'signed'];
    private negativeKeywords = ['delayed', 'rejected', 'failed', 'lost', 'vetoed', 'cancelled'];

    analyze(data: { market: MarketData, newsHeadline: string }): TradeSignal | null {
        const headline = data.newsHeadline.toLowerCase();
        const currentPrice = data.market.yesPrice;

        // 1. Detect Sentiment
        let sentiment: 'YES' | 'NO' | null = null;
        if (this.positiveKeywords.some(k => headline.includes(k))) sentiment = 'YES';
        if (this.negativeKeywords.some(k => headline.includes(k))) sentiment = 'NO';

        if (!sentiment) return null;

        // 2. Detect Market Lag
        // If news is positive but price is still low (< 0.70), it's a front-run opportunity.
        // If news is negative but price is still high (> 0.30), it's a short/no opportunity.
        if (sentiment === 'YES' && currentPrice < 0.70) {
            return {
                marketId: data.market.ticker,
                action: 'BUY',
                side: 'YES',
                price: currentPrice,
                size: 20, // Slightly larger size for high-conviction news
                expectedProfit: 1 - currentPrice,
                reason: `NEWS FRONT-RUN: Positive headline detected ("${data.newsHeadline}") while price is only ${currentPrice}`
            };
        }

        if (sentiment === 'NO' && currentPrice > 0.30) {
            return {
                marketId: data.market.ticker,
                action: 'BUY', // Buying 'NO' shares
                side: 'NO',
                price: data.market.noPrice,
                size: 20,
                expectedProfit: 1 - data.market.noPrice,
                reason: `NEWS FRONT-RUN: Negative headline detected ("${data.newsHeadline}") while Yes price is still ${currentPrice}`
            };
        }

        return null;
    }
}
