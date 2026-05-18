import { GameState, PlayerState, AssetType, Asset, Language, NewsEvent, Transaction, TradingLimit } from '../types';
import { INITIAL_ASSETS, INITIAL_CASH, ACHIEVEMENTS } from '../constants';
import { TRANSLATIONS } from '../locales';

export const createInitialState = (playerNames: string[], startAge: number = 25): GameState => {
  let startingCash = 30000;
  if (startAge === 30) startingCash = 50000;
  if (startAge === 35) startingCash = 80000;

  const players: PlayerState[] = playerNames.map((name, index) => ({
    id: `player-${index}`,
    name,
    cash: startingCash,
    portfolio: [],
    transactions: [],
    tradingLimits: Object.keys(INITIAL_ASSETS).reduce((acc, key) => {
      acc[key as AssetType] = { buyLimitPercent: 100, sellLimitPercent: 100 };
      return acc;
    }, {} as Record<AssetType, TradingLimit>),
    realizedProfit: 0,
    achievements: [],
    salary: 2500 * (1 + (startAge - 25) * 0.1), // Older players have higher starting salary
    expenses: 1200 * (1 + (startAge - 25) * 0.05),
    hasLotteryTicket: false,
    age: startAge,
    startAge: startAge,
    isGameOver: false,
  }));

  return {
    year: 1,
    players,
    currentPlayerIndex: 0,
    assets: JSON.parse(JSON.stringify(INITIAL_ASSETS)),
    news: [
      {
        id: 'start',
        day: 1,
        title: 'Retirement Race Begins',
        content: `Goal: Highest net worth at Age 60. Each turn is 1 YEAR. Good luck!`,
        impactType: 'NEUTRAL',
        affectedAssets: [],
        impactMagnitude: 1,
        educationalInsight: 'Long-term thinking beats short-term gambling.'
      }
    ],
    isYearAdvancing: false,
  };
};

const checkPlayerAchievements = (player: PlayerState, assets: Record<AssetType, Asset>, year: number): PlayerState => {
  const newAchievements = [...player.achievements];
  const totalPortfolioValue = player.portfolio.reduce((acc, item) => acc + (assets[item.assetId].currentPrice * item.quantity), 0);
  const netWorth = player.cash + totalPortfolioValue;

  const cryptoItem = player.portfolio.find(p => p.assetId === AssetType.CRYPTO);
  const cryptoValue = cryptoItem ? cryptoItem.quantity * assets[AssetType.CRYPTO].currentPrice : 0;

  const reItem = player.portfolio.find(p => p.assetId === AssetType.REAL_ESTATE);
  const goldItem = player.portfolio.find(p => p.assetId === AssetType.GOLD);
  const oilItem = player.portfolio.find(p => p.assetId === AssetType.OIL);

  const goals = [
    { id: 'first_trade', condition: player.portfolio.length > 0 },
    { id: 'wealth_10k', condition: netWorth >= 100000 },
    { id: 'diversified', condition: player.portfolio.length >= 4 },
    { id: 'crypto_whale', condition: cryptoValue >= 50000 },
    { id: 'real_estate_mogul', condition: (reItem?.quantity || 0) >= 5 },
    { id: 'gold_standard', condition: (goldItem?.quantity || 0) >= 10 },
    { id: 'oil_baron', condition: (oilItem?.quantity || 0) >= 100 },
  ];

  goals.forEach(goal => {
    if (goal.condition && !newAchievements.find(a => a.id === goal.id)) {
      const achievementDef = ACHIEVEMENTS.find(a => a.id === goal.id);
      if (achievementDef) {
        newAchievements.push({ ...achievementDef, unlockedAtDay: year });
      }
    }
  });

  return { ...player, achievements: newAchievements };
};

export const advanceYear = (currentState: GameState, newsEvent?: NewsEvent, language: Language = 'EN'): GameState => {
  const nextYear = currentState.year + 1;
  const updatedAssets = { ...currentState.assets };
  const t = TRANSLATIONS[language];

  // Update Assets for the new year
  Object.values(updatedAssets).forEach((asset: Asset) => {
    let currentVolatility = asset.volatility;
    let currentTrend = asset.baseTrend;

    let priceImpactMultiplier = 1;
    if (newsEvent && newsEvent.affectedAssets.includes(asset.id)) {
      priceImpactMultiplier = newsEvent.impactMagnitude || 1;
      if (newsEvent.volatilityImpact) currentVolatility = Math.max(0.005, currentVolatility + newsEvent.volatilityImpact);
      if (newsEvent.trendImpact) currentTrend += newsEvent.trendImpact;
    }

    // Yearly shift is more significant than daily shift
    const randomShift = (Math.random() * 2 - 1) * currentVolatility * 3; // 3x multiplier for year
    const multiplier = (1 + randomShift + currentTrend) * priceImpactMultiplier;
    const newPrice = Math.max(0.01, asset.currentPrice * multiplier);

    asset.currentPrice = newPrice;
    asset.history = [...asset.history.slice(-19), { day: nextYear, price: newPrice }];
  });

  // Update all players for the new year
  const updatedPlayers = currentState.players.map(player => {
    if (player.isGameOver) return player;

    const nextAge = player.age + 1;
    const isGameOver = nextAge >= 60;

    let cashChange = (player.salary * 12) - (player.expenses * 12); // Yearly income

    // Handle Lottery win chance yearly
    if (player.hasLotteryTicket && Math.random() < 0.1) {
       const winAmount = 100000; 
       cashChange += winAmount;
       // We'll append win context to the news if multiple players won it might get messy, but this is simple enough
    }

    // Unexpected Fun Events (50% chance of random small impact per player per year)
    if (Math.random() < 0.5) {
      const positive = Math.random() > 0.5;
      const amount = Math.floor(Math.random() * 2000) + 100;
      cashChange += positive ? amount : -amount;
    }

    const updatedPlayer = {
      ...player,
      age: nextAge,
      isGameOver,
      cash: Math.max(0, player.cash + cashChange),
      hasLotteryTicket: false, // Reset ticket yearly
    };

    return checkPlayerAchievements(updatedPlayer, updatedAssets, nextYear);
  });

  return {
    ...currentState,
    year: nextYear,
    players: updatedPlayers,
    currentPlayerIndex: 0, // Reset to first player
    assets: updatedAssets,
    news: newsEvent ? [newsEvent, ...currentState.news].slice(0, 10) : currentState.news,
    isYearAdvancing: false
  };
};

export const nextPlayer = (state: GameState): GameState => {
  const nextIndex = state.currentPlayerIndex + 1;
  if (nextIndex >= state.players.length) {
    return { ...state, isYearAdvancing: true }; // Signal that all players have moved
  }
  return { ...state, currentPlayerIndex: nextIndex };
};

export const buyAsset = (state: GameState, assetId: AssetType, amount: number): GameState => {
  const player = state.players[state.currentPlayerIndex];
  const asset = state.assets[assetId];
  const cost = asset.currentPrice * amount;

  if (player.cash < cost) return state;

  const limitPercent = player.tradingLimits[assetId]?.buyLimitPercent ?? 100;
  const maxSafeCost = player.cash * (limitPercent / 100);
  if (cost > maxSafeCost + 0.01) return state;

  const updatedPlayers = [...state.players];
  const newPortfolio = [...player.portfolio];
  const existingItemIdx = newPortfolio.findIndex(item => item.assetId === assetId);

  if (existingItemIdx > -1) {
    const item = newPortfolio[existingItemIdx];
    const totalQty = item.quantity + amount;
    const totalCost = (item.averagePurchasePrice * item.quantity) + cost;
    newPortfolio[existingItemIdx] = {
      ...item,
      quantity: totalQty,
      averagePurchasePrice: totalCost / totalQty,
    };
  } else {
    newPortfolio.push({
      assetId,
      quantity: amount,
      averagePurchasePrice: asset.currentPrice,
    });
  }

  const newTransaction: Transaction = {
    id: Math.random().toString(36).substr(2, 9),
    year: state.year,
    assetId,
    type: 'BUY',
    quantity: amount,
    price: asset.currentPrice,
    total: cost
  };

  updatedPlayers[state.currentPlayerIndex] = checkPlayerAchievements({
    ...player,
    cash: player.cash - cost,
    portfolio: newPortfolio,
    transactions: [newTransaction, ...player.transactions].slice(0, 100),
  }, state.assets, state.year);

  return { ...state, players: updatedPlayers };
};

export const sellAsset = (state: GameState, assetId: AssetType, amount: number): GameState => {
  const player = state.players[state.currentPlayerIndex];
  const existingItemIdx = player.portfolio.findIndex(item => item.assetId === assetId);
  if (existingItemIdx === -1) return state;

  const item = player.portfolio[existingItemIdx];
  if (item.quantity < amount) return state;

  const asset = state.assets[assetId];
  const gain = asset.currentPrice * amount;

  const totalPortfolioValue = player.portfolio.reduce((acc, p) => acc + (state.assets[p.assetId].currentPrice * p.quantity), 0);
  const limitPercent = player.tradingLimits[assetId]?.sellLimitPercent ?? 100;
  const maxSafeGain = totalPortfolioValue * (limitPercent / 100);
  if (gain > maxSafeGain + 0.01) return state;

  const costOfSold = item.averagePurchasePrice * amount;
  const profit = gain - costOfSold;

  const updatedPlayers = [...state.players];
  let newPortfolio = [...player.portfolio];
  if (item.quantity === amount) {
    newPortfolio = newPortfolio.filter(i => i.assetId !== assetId);
  } else {
    newPortfolio[existingItemIdx] = {
      ...item,
      quantity: item.quantity - amount,
    };
  }

  const newTransaction: Transaction = {
    id: Math.random().toString(36).substr(2, 9),
    year: state.year,
    assetId,
    type: 'SELL',
    quantity: amount,
    price: asset.currentPrice,
    total: gain
  };

  updatedPlayers[state.currentPlayerIndex] = checkPlayerAchievements({
    ...player,
    cash: player.cash + gain,
    portfolio: newPortfolio,
    transactions: [newTransaction, ...player.transactions].slice(0, 100),
    realizedProfit: player.realizedProfit + profit,
  }, state.assets, state.year);

  return { ...state, players: updatedPlayers };
};

export const updateTradingLimit = (state: GameState, assetId: AssetType, buyLimitPercent: number, sellLimitPercent: number): GameState => {
  const updatedPlayers = [...state.players];
  const player = updatedPlayers[state.currentPlayerIndex];
  updatedPlayers[state.currentPlayerIndex] = {
    ...player,
    tradingLimits: {
      ...player.tradingLimits,
      [assetId]: { buyLimitPercent, sellLimitPercent }
    }
  };
  return { ...state, players: updatedPlayers };
};

export const buyLotteryTicket = (state: GameState): GameState => {
  const updatedPlayers = [...state.players];
  const player = updatedPlayers[state.currentPlayerIndex];
  const price = 500; // Lottery is more expensive for a yearly turn
  if (player.cash < price || player.hasLotteryTicket) return state;
  
  updatedPlayers[state.currentPlayerIndex] = {
    ...player,
    cash: player.cash - price,
    hasLotteryTicket: true
  };
  return { ...state, players: updatedPlayers };
};
