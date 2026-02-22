export interface MarketData {
    ticker: string;
    yesPrice: number;
    noPrice: number;
    externalPrice?: number;
    strategy: 'CEX_CONVERGENCE' | 'CROSS_MARKET' | 'MARKET_MAKING';
}

export interface TradeSignal {
    marketId: string;
    action: 'BUY' | 'SELL';
    side: 'YES' | 'NO';
    price: number;
    size: number;
    expectedProfit: number;
    reason: string;
}

export abstract class BaseStrategy {
    abstract analyze(data: any): TradeSignal | null;
}
