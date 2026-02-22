import axios from 'axios';
import * as dotenv from 'dotenv';
import { ClobClient } from '@polymarket/clob-client';
import { CexConvergenceStrategy, MarketMakingStrategy } from './strategies/index.js';
import { NewsVelocityStrategy } from './strategies/NewsVelocity.js';
import { DryRunEngine } from './modes/DryRun.js';
import { NewsScraper } from './utils/NewsScraper.js';

dotenv.config();

const dryRun = new DryRunEngine();
const cexStrategy = new CexConvergenceStrategy();
const mmStrategy = new MarketMakingStrategy();
const newsStrategy = new NewsVelocityStrategy();
const newsScraper = new NewsScraper();

// Initialize Polymarket Client (Public access for data)
const host = 'https://clob.polymarket.com';
const chainId = 137; // Polygon
const clobClient = new ClobClient(host, chainId);

async function getBinancePrice(symbol: string): Promise<number> {
    try {
        const response = await axios.get(`https://api.binance.com/api/v3/ticker/price?symbol=${symbol}USDT`);
        return parseFloat(response.data.price);
    } catch (error) {
        console.error(`Error fetching ${symbol} from Binance:`, error);
        return 0;
    }
}

async function processNews() {
    const headlines = await newsScraper.fetchLatestHeadlines();
    if (headlines.length === 0) return;

    console.log(`🗞️  Scanned ${headlines.length} new headlines.`);

    for (const news of headlines) {
        const btcMarket = {
            ticker: "BTC_HIT_100K",
            yesPrice: 0.85,
            noPrice: 0.15,
            strategy: 'CEX_CONVERGENCE' as const
        };

        if (news.title.toLowerCase().includes('bitcoin') || news.title.toLowerCase().includes('btc')) {
            const signal = newsStrategy.analyze({ market: btcMarket, newsHeadline: news.title });
            if (signal) {
                console.log(`🔥 News Signal Detected from ${news.source}: ${news.title}`);
                dryRun.execute(signal);
            }
        }
    }
}

async function pollMarkets() {
    console.log(`\n--- Polling Real-Time Data (${new Date().toLocaleTimeString()}) ---`);

    try {
        // Process news first
        await processNews();

        // 1. Get CEX Prices for comparison
        const btcSpot = await getBinancePrice('BTC');
        const ethSpot = await getBinancePrice('ETH');

        console.log(`📊 Spot Prices: BTC $${btcSpot} | ETH $${ethSpot}`);

        // 2. Fetch specific prediction markets from Polymarket
        const marketsToWatch = [
            {
                id: "0x203522a9446d3e3a4794e63f90117d68600d8692790938f8303e67041a7d18a6", // Example BTC market
                ticker: "BTC_TARGET",
                strategy: 'CEX_CONVERGENCE' as const,
                externalPrice: btcSpot
            }
        ];

        for (const m of marketsToWatch) {
            try {
                const priceData = await clobClient.getMidpoint(m.id);
                const yesPrice = parseFloat(priceData.mid);
                
                const data = {
                    ticker: m.ticker,
                    yesPrice: yesPrice,
                    noPrice: 1 - yesPrice,
                    externalPrice: m.externalPrice,
                    strategy: m.strategy
                };

                console.log(`🔍 Market ${m.ticker}: PM Price $${yesPrice.toFixed(3)} | CEX Spot $${m.externalPrice}`);

                const signal = cexStrategy.analyze(data);
                if (signal) {
                    dryRun.execute(signal);
                }
            } catch (err) {
                console.error(`Failed to fetch PM market ${m.id}:`, err);
            }
        }

        // 3. Scan for Market Making spreads
        const sampling: any = await clobClient.getMarkets();
        const activeMarkets = Array.isArray(sampling) ? sampling.slice(0, 5) : (sampling.data ? sampling.data.slice(0, 5) : []); 

        for (const market of activeMarkets) {
            const price = await clobClient.getMidpoint(market.condition_id);
            const mid = parseFloat(price.mid);
            
            const mmData = {
                ticker: market.question,
                yesPrice: mid,
                noPrice: 1 - mid, 
                strategy: 'MARKET_MAKING' as const
            };

            const signal = mmStrategy.analyze(mmData);
            if (signal) {
                dryRun.execute(signal);
            }
        }

    } catch (error) {
        console.error("Polling loop error:", error);
    }
}

// Start
console.log("🚀 PolHunter starting in DRY RUN mode...");
pollMarkets();
setInterval(pollMarkets, 60000); 
