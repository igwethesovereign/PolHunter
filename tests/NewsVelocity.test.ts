import { NewsVelocityStrategy } from '../src/strategies/NewsVelocity';
import { MarketData } from '../src/strategies/types';

describe('NewsVelocityStrategy', () => {
    const strategy = new NewsVelocityStrategy();
    const mockMarket: MarketData = {
        ticker: 'SPACEX_LAUNCH',
        yesPrice: 0.40,
        noPrice: 0.60,
        strategy: 'CEX_CONVERGENCE' // Base type
    };

    it('should trigger a BUY YES on positive news when price is lagging', () => {
        const signal = strategy.analyze({
            market: mockMarket,
            newsHeadline: 'SpaceX mission confirmed for Friday launch'
        });

        expect(signal).not.toBeNull();
        expect(signal?.side).toBe('YES');
        expect(signal?.reason).toContain('NEWS FRONT-RUN');
    });

    it('should trigger a BUY NO on negative news when price is still high', () => {
        const highPriceMarket = { ...mockMarket, yesPrice: 0.80, noPrice: 0.20 };
        const signal = strategy.analyze({
            market: highPriceMarket,
            newsHeadline: 'Federal Reserve rejected the proposal'
        });

        expect(signal).not.toBeNull();
        expect(signal?.side).toBe('NO');
        expect(signal?.price).toBe(0.20);
    });

    it('should return null on neutral news', () => {
        const signal = strategy.analyze({
            market: mockMarket,
            newsHeadline: 'SpaceX CEO seen in Texas'
        });

        expect(signal).toBeNull();
    });
});
