import { createHash } from "crypto";
import Parser from "rss-parser";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type { CachedResponse, NewsItem } from "@/lib/types";

export const NEWS_TTL_MS = 15 * 60 * 1000; // 15 minutes

export const RSS_FEEDS: ReadonlyArray<{
  source: NewsItem["source"];
  url: string;
}> = [
  {
    source: "CoinDesk",
    url: "https://www.coindesk.com/arc/outboundfeeds/rss/",
  },
  {
    source: "Cointelegraph",
    url: "https://cointelegraph.com/rss",
  },
  {
    source: "Decrypt",
    url: "https://decrypt.co/feed",
  },
];

const COIN_ALIASES: Record<string, string[]> = {
  bitcoin: ["bitcoin", "btc"],
  ethereum: ["ethereum", "eth", "ether"],
  solana: ["solana", "sol"],
  xrp: ["xrp", "ripple"],
  ripple: ["xrp", "ripple"],
  dogecoin: ["dogecoin", "doge"],
  cardano: ["cardano", "ada"],
  bnb: ["bnb", "binance coin"],
  tether: ["tether", "usdt"],
  usdc: ["usdc", "usd coin"],
  chainlink: ["chainlink", "link"],
  avalanche: ["avalanche", "avax"],
  polkadot: ["polkadot", "dot"],
  litecoin: ["litecoin", "ltc"],
  polygon: ["polygon", "matic", "pol"],
  tron: ["tron", "trx"],
  sui: ["sui"],
  toncoin: ["toncoin", "ton"],
};

export function sanitizeNewsLink(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    parsed.searchParams.delete("utm_source");
    parsed.searchParams.delete("utm_medium");
    parsed.searchParams.delete("utm_campaign");
    parsed.searchParams.delete("utm_content");
    parsed.searchParams.delete("utm_term");
    return parsed.toString();
  } catch {
    return null;
  }
}

function makeStableId(source: string, link: string): string {
  return createHash("sha256")
    .update(`${source}:${link}`)
    .digest("hex")
    .slice(0, 16);
}

export function normalizeAndMergeNewsItems(items: NewsItem[]): NewsItem[] {
  const seenLinks = new Set<string>();
  const seenTitles = new Set<string>();
  const deduped: NewsItem[] = [];

  for (const item of items) {
    const cleanTitle = item.title.replace(/\s+/g, " ").trim();
    const cleanLink = sanitizeNewsLink(item.link);
    if (!cleanTitle || !cleanLink) continue;

    const normalizedLink = cleanLink.toLowerCase();
    const normalizedTitle = cleanTitle.toLowerCase();
    if (seenLinks.has(normalizedLink) || seenTitles.has(normalizedTitle)) {
      continue;
    }

    seenLinks.add(normalizedLink);
    seenTitles.add(normalizedTitle);

    const parsedDate = Date.parse(item.publishedAt);
    const publishedAt = Number.isNaN(parsedDate)
      ? new Date().toISOString()
      : new Date(parsedDate).toISOString();

    deduped.push({
      id: item.id || makeStableId(item.source, cleanLink),
      title: cleanTitle,
      source: item.source,
      publishedAt,
      link: cleanLink,
    });
  }

  deduped.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  return deduped.slice(0, 90);
}

/**
 * Filters news headlines by a coin name (case-insensitive, matching common coin aliases
 * such as Bitcoin/BTC and Ethereum/ETH/Ether with word-boundary precision for short tickers).
 */
export function filterNewsByCoin(
  items: NewsItem[],
  coinQuery: string
): NewsItem[] {
  const q = coinQuery.trim().toLowerCase();
  if (!q) return items;

  const terms = COIN_ALIASES[q] ?? [q];
  const regexes = terms.map((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Use word boundary for short tickers (<= 4 chars) to avoid false hits like "sol" in "solve"
    return term.length <= 4
      ? new RegExp(`\\b${escaped}\\b`, "i")
      : new RegExp(escaped, "i");
  });

  return items.filter((item) => regexes.some((rx) => rx.test(item.title)));
}

interface NewsCacheDoc {
  items: NewsItem[];
  fetchedAt: string;
  failedSources?: string[];
}

function isFresh(isoDate: string | undefined, ttlMs: number): boolean {
  if (!isoDate) return false;
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts < ttlMs;
}

export interface NewsFeedResult extends CachedResponse<NewsItem[]> {
  failedSources: string[];
}

export async function getMergedCryptoNews(
  forceRefresh = false
): Promise<NewsFeedResult> {
  const canUseCache = isFirebaseAdminConfigured();
  let cached: NewsCacheDoc | null = null;

  if (canUseCache) {
    const db = getAdminDb();
    const snap = await db.collection("cache").doc("news_feed").get();
    if (snap.exists) {
      cached = snap.data() as NewsCacheDoc;
    }

    if (
      !forceRefresh &&
      cached &&
      Array.isArray(cached.items) &&
      isFresh(cached.fetchedAt, NEWS_TTL_MS)
    ) {
      return {
        data: cached.items,
        lastUpdated: cached.fetchedAt,
        stale: false,
        failedSources: cached.failedSources ?? [],
      };
    }
  }

  const parser = new Parser({
    timeout: 12000,
    headers: {
      "User-Agent": "CryptocurrencyTracker/1.0 (+https://vercel.app)",
      Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
    },
  });

  const results = await Promise.allSettled(
    RSS_FEEDS.map(async ({ source, url }) => {
      const feed = await parser.parseURL(url);
      const rawItems = Array.isArray(feed.items) ? feed.items : [];
      const mapped: NewsItem[] = [];

      for (const entry of rawItems.slice(0, 35)) {
        const cleanLink = sanitizeNewsLink(entry.link);
        const title = entry.title?.replace(/\s+/g, " ").trim();
        if (!cleanLink || !title) continue;

        const rawDate = entry.isoDate || entry.pubDate || "";
        const parsedTs = Date.parse(rawDate);
        const publishedAt = Number.isNaN(parsedTs)
          ? new Date().toISOString()
          : new Date(parsedTs).toISOString();

        // Strictly headline, source, time, and link ONLY
        mapped.push({
          id: makeStableId(source, cleanLink),
          title,
          source,
          publishedAt,
          link: cleanLink,
        });
      }
      return mapped;
    })
  );

  const collected: NewsItem[] = [];
  const failedSources: string[] = [];

  results.forEach((res, idx) => {
    if (res.status === "fulfilled") {
      collected.push(...res.value);
    } else {
      failedSources.push(RSS_FEEDS[idx].source);
      console.error(`RSS fetch failed for ${RSS_FEEDS[idx].source}:`, res.reason);
    }
  });

  if (collected.length === 0) {
    if (cached && Array.isArray(cached.items) && cached.items.length > 0) {
      return {
        data: cached.items,
        lastUpdated: cached.fetchedAt,
        stale: true,
        failedSources,
        error: "Unable to refresh RSS feeds right now. Showing cached headlines.",
      };
    }
    throw new Error("All crypto news RSS feeds are currently unreachable.");
  }

  const merged = normalizeAndMergeNewsItems(collected);
  const fetchedAt = new Date().toISOString();

  if (canUseCache) {
    try {
      const db = getAdminDb();
      await db.collection("cache").doc("news_feed").set({
        items: merged,
        fetchedAt,
        failedSources,
      });
    } catch (err) {
      console.error("Failed to write news cache to Firestore:", err);
    }
  }

  return {
    data: merged,
    lastUpdated: fetchedAt,
    stale: false,
    failedSources,
  };
}
