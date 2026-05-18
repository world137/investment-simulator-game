export enum AssetType {
  TECH = 'TECH',
  FINANCE = 'FINANCE',
  HEALTH = 'HEALTH',
  ENERGY = 'ENERGY',
  RETAIL = 'RETAIL',
  UTILITIES = 'UTILITIES',
  INDUSTRIALS = 'INDUSTRIALS',
  CRYPTO = 'CRYPTO',
  GOLD = 'GOLD',
  OIL = 'OIL',
  REAL_ESTATE = 'REAL_ESTATE',
}

export interface Asset {
  id: AssetType;
  name: string;
  description: string;
  currentPrice: number;
  history: PricePoint[];
  volatility: number; // 0 to 1
  baseTrend: number; // monthly expected growth
}

export interface PricePoint {
  day: number;
  price: number;
}

export interface PortfolioItem {
  assetId: AssetType;
  quantity: number;
  averagePurchasePrice: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlockedAtDay?: number;
  icon: string; // Lucide icon name
}

export interface Transaction {
  id: string;
  year: number;
  assetId: AssetType;
  type: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  total: number;
}

export interface TradingLimit {
  buyLimitPercent: number;
  sellLimitPercent: number;
}

export interface PlayerState {
  id: string;
  name: string;
  cash: number;
  portfolio: PortfolioItem[];
  transactions: Transaction[];
  tradingLimits: Record<AssetType, TradingLimit>;
  realizedProfit: number;
  achievements: Achievement[];
  salary: number;
  expenses: number;
  hasLotteryTicket: boolean;
  age: number;
  startAge: number;
  isGameOver: boolean;
}

export interface GameState {
  year: number;
  players: PlayerState[];
  currentPlayerIndex: number;
  assets: Record<AssetType, Asset>;
  news: NewsEvent[];
  isYearAdvancing: boolean;
}

export interface NewsEvent {
  id: string;
  day: number;
  title: string;
  content: string;
  impactType: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
  affectedAssets: AssetType[];
  impactMagnitude: number; // multiplier for price
  volatilityImpact?: number; // adjustment to volatility (e.g. +0.02)
  trendImpact?: number; // adjustment to trend (e.g. +0.005)
  cashImpact?: number; // immediate cash change (e.g. +1000 or -500)
  isLifeEvent?: boolean; // marker for life events like salary/lottery
  educationalInsight: string;
}

export type Language = 'EN' | 'TH' | 'JP';
