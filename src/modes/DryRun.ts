import { TradeSignal } from '../strategies/types.js';

export class DryRunEngine {
    private balance: number = 1000; // Simulated $1000 USDC
    private portfolio: any[] = [];

    execute(signal: TradeSignal) {
        if (this.balance < signal.size) {
            console.log("❌ DryRun: Insufficient simulated balance");
            return;
        }

        const cost = signal.size * signal.price;
        this.balance -= cost;
        this.portfolio.push({
            ...signal,
            timestamp: new Date().toISOString(),
            settled: false
        });

        console.log(`🧪 [DRY RUN] Executed ${signal.action} for ${signal.marketId}`);
        console.log(`   Side: ${signal.side} | Price: $${signal.price} | Size: ${signal.size}`);
        console.log(`   Reason: ${signal.reason}`);
        console.log(`   Simulated Balance: $${this.balance.toFixed(2)}`);
    }

    getStats() {
        return {
            balance: this.balance,
            openPositions: this.portfolio.length,
            totalInvested: this.portfolio.reduce((acc, p) => acc + (p.size * p.price), 0)
        };
    }
}
