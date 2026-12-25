export interface CoinMarket {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number | null;
  total_volume: number;
  high_24h: number | null;
  low_24h: number | null;
  price_change_24h: number | null;
  price_change_percentage_24h: number | null;
  price_change_percentage_7d_in_currency: number | null;
  circulating_supply: number | null;
  total_supply: number | null;
  ath: number | null;
  atl: number | null;
  sparkline_in_7d?: {
    price: number[];
  };
}

export interface GlobalMarketData {
  totalMarketCapUsd: number;
  totalVolume24hUsd: number;
  btcDominance: number;
  ethDominance: number;
  marketCapChangePercentage24h: number;
  activeCryptocurrencies: number;
}

export type TransactionType = "buy" | "sell";

export interface Transaction {
  id: string;
  coinId: string;
  coinSymbol: string;
  coinName: string;
  coinImage: string;
  type: TransactionType;
  quantity: number;
  priceUsd: number;
  date: string; // ISO string
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type AlertCondition = "above" | "below";
export type AlertStatus = "active" | "triggered";

export interface PriceAlert {
  id: string;
  coinId: string;
  coinSymbol: string;
  coinName: string;
  coinImage: string;
  condition: AlertCondition;
  targetPrice: number;
  status: AlertStatus;
  createdAt: string;
  triggeredAt?: string | null;
  triggeredPrice?: number | null;
}

export interface AppNotification {
  id: string;
  alertId: string;
  coinId: string;
  coinSymbol: string;
  coinName: string;
  condition: AlertCondition;
  targetPrice: number;
  triggeredPrice: number;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface NewsItem {
  id: string;
  title: string;
  source: "CoinDesk" | "Cointelegraph" | "Decrypt";
  publishedAt: string;
  link: string;
}

export interface CachedResponse<T> {
  data: T;
  lastUpdated: string;
  stale: boolean;
  error?: string;
}
