import Parser from 'rss-parser';

export interface NewsItem {
    title: string;
    link: string;
    pubDate: string;
    source: string;
}

export class NewsScraper {
    private parser: Parser;
    private feeds: string[] = [
        'https://cointelegraph.com/rss',
        'https://www.coindesk.com/arc/outboundfeeds/rss/'
    ];
    private seenArticles: Set<string> = new Set();

    constructor() {
        this.parser = new Parser();
    }

    async fetchLatestHeadlines(): Promise<NewsItem[]> {
        const allHeadlines: NewsItem[] = [];

        for (const feedUrl of this.feeds) {
            try {
                const feed = await this.parser.parseURL(feedUrl);
                for (const item of feed.items) {
                    if (item.title && item.link && !this.seenArticles.has(item.link)) {
                        allHeadlines.push({
                            title: item.title,
                            link: item.link,
                            pubDate: item.pubDate || '',
                            source: feed.title || 'Unknown'
                        });
                        this.seenArticles.add(item.link);
                    }
                }
            } catch (error) {
                console.error(`Error fetching news from ${feedUrl}:`, error);
            }
        }

        // Keep seenArticles set manageable
        if (this.seenArticles.size > 1000) {
            this.seenArticles.clear();
        }

        return allHeadlines;
    }
}
