import type { NewsItem } from "@/lib/types";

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

export function matchesCoinHeadline(title: string, coinQuery: string): boolean {
  const q = coinQuery.trim().toLowerCase();
  if (!q) return true;

  const terms = COIN_ALIASES[q] ?? [q];
  return terms.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Use word boundary for short tickers (<= 4 chars) to avoid false hits like "sol" in "solve"
    const rx =
      term.length <= 4
        ? new RegExp(`\\b${escaped}\\b`, "i")
        : new RegExp(escaped, "i");
    return rx.test(title);
  });
}

export function filterNewsByCoin(
  items: NewsItem[],
  coinQuery: string
): NewsItem[] {
  const q = coinQuery.trim();
  if (!q) return items;
  return items.filter((item) => matchesCoinHeadline(item.title, q));
}
