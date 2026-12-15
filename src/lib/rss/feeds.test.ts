import { describe, expect, it } from "vitest";
import type { NewsItem } from "@/lib/types";
import {
  filterNewsByCoin,
  normalizeAndMergeNewsItems,
  sanitizeNewsLink,
} from "./feeds";

describe("sanitizeNewsLink", () => {
  it("strips UTM tracking parameters and rejects non-HTTP(S) links", () => {
    expect(
      sanitizeNewsLink(
        "https://cointelegraph.com/news/btc-rally?utm_source=rss_feed&utm_medium=rss&id=42"
      )
    ).toBe("https://cointelegraph.com/news/btc-rally?id=42");

    expect(sanitizeNewsLink("javascript:alert(1)")).toBeNull();
    expect(sanitizeNewsLink("not a url")).toBeNull();
  });
});

describe("normalizeAndMergeNewsItems", () => {
  it("deduplicates by link/title and sorts newest first", () => {
    const items: NewsItem[] = [
      {
        id: "1",
        title: "Older Bitcoin Headline",
        source: "CoinDesk",
        publishedAt: "2026-12-27T10:00:00.000Z",
        link: "https://www.coindesk.com/markets/older",
      },
      {
        id: "2",
        title: "Newer Ethereum Headline",
        source: "Decrypt",
        publishedAt: "2026-12-28T12:00:00.000Z",
        link: "https://decrypt.co/newer?utm_source=rss",
      },
      {
        id: "3",
        title: "Newer Ethereum Headline",
        source: "Cointelegraph",
        publishedAt: "2026-12-28T11:00:00.000Z",
        link: "https://decrypt.co/newer",
      },
    ];

    const merged = normalizeAndMergeNewsItems(items);
    expect(merged).toHaveLength(2);
    expect(merged[0].title).toBe("Newer Ethereum Headline");
    expect(merged[0].link).toBe("https://decrypt.co/newer");
    expect(merged[1].title).toBe("Older Bitcoin Headline");
  });
});

describe("filterNewsByCoin", () => {
  const sample: NewsItem[] = [
    {
      id: "1",
      title: "BTC breaks new quarterly resistance as ETF inflows rise",
      source: "CoinDesk",
      publishedAt: "2026-12-28T10:00:00.000Z",
      link: "https://www.coindesk.com/1",
    },
    {
      id: "2",
      title: "Lido moves $400M in ether after staking update",
      source: "CoinDesk",
      publishedAt: "2026-12-28T09:00:00.000Z",
      link: "https://www.coindesk.com/2",
    },
    {
      id: "3",
      title: "Developers solve major consensus bottleneck",
      source: "Decrypt",
      publishedAt: "2026-12-28T08:00:00.000Z",
      link: "https://decrypt.co/3",
    },
  ];

  it("matches coin names and aliases accurately without false substring matches on short tickers", () => {
    expect(filterNewsByCoin(sample, "Bitcoin")).toHaveLength(1);
    expect(filterNewsByCoin(sample, "Ethereum")).toHaveLength(1);
    // "sol" inside "solve" must NOT match Solana!
    expect(filterNewsByCoin(sample, "Solana")).toHaveLength(0);
    expect(filterNewsByCoin(sample, "")).toHaveLength(3);
  });
});
