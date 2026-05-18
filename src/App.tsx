/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Wallet, 
  TrendingUp, 
  Briefcase, 
  LineChart, 
  ArrowRight, 
  Info, 
  Coins, 
  Building2, 
  Gem, 
  Droplets,
  ChevronRight,
  Plus,
  Minus,
  RefreshCw,
  Trophy,
  History,
  LayoutGrid,
  Zap,
  Home,
  ShieldCheck,
  CircleHelp,
  ArrowUpRight,
  ArrowDownRight,
  Cpu,
  Landmark,
  Stethoscope,
  X,
  ShoppingBag,
  Waves,
  Factory,
  Ticket,
  Calendar,
  Users,
  Timer,
  Clock
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AssetType, GameState, Asset, Achievement, Language, NewsEvent, PlayerState } from './types';
import { cn, formatCurrency, formatPercent } from './lib/utils';
import { createInitialState, advanceYear, nextPlayer, buyAsset, sellAsset, buyLotteryTicket, updateTradingLimit } from './lib/gameEngine';
import { generateNewsEvent } from './services/geminiService';
import { MarketChart } from './components/MarketChart';
import { NewsCard } from './components/NewsCard';
import { TRANSLATIONS } from './locales';

const ASSET_ICONS: Record<AssetType, React.ReactNode> = {
  [AssetType.TECH]: <Cpu size={20} />,
  [AssetType.FINANCE]: <Landmark size={20} />,
  [AssetType.HEALTH]: <Stethoscope size={20} />,
  [AssetType.ENERGY]: <Zap size={20} />,
  [AssetType.RETAIL]: <ShoppingBag size={20} />,
  [AssetType.UTILITIES]: <Waves size={20} />,
  [AssetType.INDUSTRIALS]: <Factory size={20} />,
  [AssetType.CRYPTO]: <Coins size={20} />,
  [AssetType.GOLD]: <Gem size={20} />,
  [AssetType.OIL]: <Droplets size={20} />,
  [AssetType.REAL_ESTATE]: <Home size={20} />,
};

const ASSET_COLORS: Record<AssetType, string> = {
  [AssetType.TECH]: '#3b82f6',
  [AssetType.FINANCE]: '#64748b',
  [AssetType.HEALTH]: '#ec4899',
  [AssetType.ENERGY]: '#f59e0b',
  [AssetType.RETAIL]: '#10b981',
  [AssetType.UTILITIES]: '#06b6d4',
  [AssetType.INDUSTRIALS]: '#78350f',
  [AssetType.CRYPTO]: '#8b5cf6',
  [AssetType.GOLD]: '#eab308',
  [AssetType.OIL]: '#1f2937',
  [AssetType.REAL_ESTATE]: '#e11d48',
};

type Tab = 'Market' | 'Portfolio' | 'Achievements' | 'News' | 'History';

const TURN_TIME_SECONDS = 90; // 1 min 30 sec

export default function App() {
  const [state, setState] = useState<GameState>(createInitialState(["Player 1"]));
  const [selectedAsset, setSelectedAsset] = useState<AssetType>(AssetType.TECH);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [startAgeSelected, setStartAgeSelected] = useState<number>(25);
  const [playerCount, setPlayerCount] = useState<number>(1);
  const [playerNames, setPlayerNames] = useState<string[]>(["Player 1", "Player 2", "Player 3", "Player 4"]);
  const [showNewsModal, setShowNewsModal] = useState<NewsEvent | null>(null);
  const [tradeAmount, setTradeAmount] = useState<string>("1");
  const [activeTab, setActiveTab] = useState<Tab>('Market');
  const [language, setLanguage] = useState<Language>('EN');
  const [timeLeft, setTimeLeft] = useState(TURN_TIME_SECONDS);

  const t = TRANSLATIONS[language];

  const currentPlayer = state.players[state.currentPlayerIndex];

  // Timer logic
  useEffect(() => {
    if (showWelcome || state.players.some(p => p.isGameOver) || isAdvancing) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleNextAction();
          return TURN_TIME_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showWelcome, state.currentPlayerIndex, state.year, isAdvancing]);

  const totalPortfolioValue = useMemo(() => {
    return currentPlayer.portfolio.reduce((acc, item) => {
      const currentPrice = state.assets[item.assetId].currentPrice;
      return acc + (currentPrice * item.quantity);
    }, 0);
  }, [currentPlayer.portfolio, state.assets]);

  const unrealizedProfit = useMemo(() => {
    return currentPlayer.portfolio.reduce((acc, item) => {
      const currentPrice = state.assets[item.assetId].currentPrice;
      const profit = (currentPrice - item.averagePurchasePrice) * item.quantity;
      return acc + profit;
    }, 0);
  }, [currentPlayer.portfolio, state.assets]);

  const totalWealth = currentPlayer.cash + totalPortfolioValue;

  const buyCost = state.assets[selectedAsset].currentPrice * parseFloat(tradeAmount);
  const buyLimitPercent = currentPlayer.tradingLimits[selectedAsset]?.buyLimitPercent ?? 100;
  const maxBuyCost = currentPlayer.cash * (buyLimitPercent / 100);
  const isBuyLimitExceeded = !isNaN(buyCost) && buyCost > maxBuyCost + 0.01;

  const sellValue = parseFloat(tradeAmount) * state.assets[selectedAsset].currentPrice;
  const sellLimitPercent = currentPlayer.tradingLimits[selectedAsset]?.sellLimitPercent ?? 100;
  const maxSellValue = totalPortfolioValue * (sellLimitPercent / 100);
  const isSellLimitExceeded = !isNaN(sellValue) && sellValue > maxSellValue + 0.01;

  const handleNextAction = async () => {
    if (isAdvancing) return;
    
    setTimeLeft(TURN_TIME_SECONDS);

    const nextState = nextPlayer(state);
    if (nextState.isYearAdvancing) {
      setIsAdvancing(true);
      let newEvent = null;
      if (Math.random() < 0.8) {
        newEvent = await generateNewsEvent(state.year + 1, language);
      }
      
      setState(prev => {
        const advancedState = advanceYear(prev, newEvent, language);
        if (newEvent) setShowNewsModal(newEvent);
        return advancedState;
      });
      setIsAdvancing(false);
    } else {
      setState(nextState);
    }
  };

  const handleBuy = (id: AssetType, amount: number) => {
    setState(prev => buyAsset(prev, id, amount));
  };

  const handleSell = (id: AssetType, amount: number) => {
    setState(prev => sellAsset(prev, id, amount));
  };

  const handleStartGame = () => {
    const selectedNames = playerNames.slice(0, playerCount);
    setState(createInitialState(selectedNames, startAgeSelected));
    setShowWelcome(false);
    setTimeLeft(TURN_TIME_SECONDS);
  };

  const handleBuyLottery = () => {
    setState(prev => buyLotteryTicket(prev));
  };
  
  const handleUpdateLimits = (id: AssetType, buy: number, sell: number) => {
    setState(prev => updateTradingLimit(prev, id, buy, sell));
  };

  const selectedAssetData = state.assets[selectedAsset];
  const portfolioItem = currentPlayer.portfolio.find(p => p.assetId === selectedAsset);

  const renderIcon = (name: string) => {
    const IconComponent = (LucideIcons as any)[name];
    return IconComponent ? <IconComponent size={24} /> : <Trophy size={24} />;
  };

  return (
    <div className="min-h-screen bg-[#FFFBF0] text-slate-800 font-sans p-4 md:p-6 lg:p-8 selection:bg-yellow-200">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top Navigation Bar */}
        <header className="bg-white rounded-[2.5rem] border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] p-4 md:p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="bg-yellow-400 border-4 border-slate-900 p-2.5 rounded-2xl shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
              <LineChart size={32} strokeWidth={2.5} className="text-slate-900" />
            </div>
            <div>
              <h1 className="text-2xl font-black italic tracking-tighter text-slate-900 uppercase">
                {t.title} <span className="text-blue-500 not-italic">Year {state.year}</span>
              </h1>
              <div className="flex items-center gap-2">
                 <span className="text-xs font-black uppercase text-slate-400 tracking-widest leading-none">
                   Multiplayer Sim • {currentPlayer.name}'s Turn
                 </span>
                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
             {/* Timer */}
             <div className={cn(
               "bg-white border-4 border-slate-900 rounded-2xl px-4 py-2 flex items-center gap-2",
               timeLeft < 20 ? "bg-rose-50 border-rose-500 text-rose-600 animate-pulse" : "text-slate-900"
             )}>
                <Clock size={18} strokeWidth={3} />
                <span className="text-xl font-mono font-black">{Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}</span>
             </div>

             {/* Language Switcher */}
             <div className="flex items-center bg-slate-100 p-1 border-2 border-slate-900 rounded-xl mr-2">
                {(['EN', 'TH', 'JP'] as Language[]).map(lang => (
                  <button
                    key={lang}
                    onClick={() => setLanguage(lang)}
                    className={cn(
                      "px-2 py-1 text-[10px] font-black rounded-lg transition-all",
                      language === lang ? "bg-slate-900 text-white" : "text-slate-400"
                    )}
                  >
                    {lang}
                  </button>
                ))}
             </div>
             
             <div className="bg-white border-4 border-slate-900 rounded-2xl px-4 py-2 flex flex-col items-center">
                <span className="text-[10px] font-black uppercase text-slate-400">{t.ageLabel}</span>
                <span className="text-xl font-black text-slate-900">{Math.floor(currentPlayer.age)}</span>
             </div>
             <div className="bg-emerald-400 border-4 border-slate-900 rounded-2xl px-5 py-2 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] flex flex-col items-center">
                <span className="text-[10px] font-black uppercase text-slate-900/60">{t.cash}</span>
                <span className="text-xl font-black text-slate-900">{formatCurrency(currentPlayer.cash)}</span>
             </div>
             <button 
              onClick={handleNextAction}
              disabled={isAdvancing}
              className="bg-blue-500 border-4 border-slate-900 text-white p-3 rounded-2xl shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all active:scale-95 disabled:opacity-50 disabled:grayscale"
            >
              <div className="flex items-center gap-2">
                {isAdvancing ? <RefreshCw className="animate-spin" /> : <ArrowRight strokeWidth={3} />}
                <span className="text-xs font-black uppercase hidden sm:inline">
                  {state.currentPlayerIndex === state.players.length - 1 ? t.nextDay : t.nextPlayer}
                </span>
              </div>
            </button>
          </div>
        </header>

        {/* Player List */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {state.players.map((p, idx) => (
             <div 
               key={p.id}
               className={cn(
                 "p-3 border-4 rounded-2xl flex items-center gap-3 transition-all",
                 state.currentPlayerIndex === idx 
                   ? "bg-yellow-100 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]" 
                   : "bg-slate-50 border-slate-200 grayscale opacity-60"
               )}
             >
                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-black text-xs">
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-black text-xs uppercase truncate">{p.name}</p>
                  <p className="text-[10px] font-bold text-slate-500">{formatCurrency(p.cash + p.portfolio.reduce((acc, i) => acc + (state.assets[i.assetId].currentPrice * i.quantity), 0))}</p>
                </div>
             </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Sidebar - Asset List */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-[2rem] border-4 border-slate-900 p-6 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)]">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-black uppercase tracking-tight text-slate-900 flex items-center gap-2">
                  <LayoutGrid size={20} strokeWidth={3} /> {t.assets}
                </h3>
              </div>
              <div className="space-y-3">
                {(Object.values(state.assets) as Asset[]).map((asset) => (
                  <button
                    key={asset.id}
                    onClick={() => { setSelectedAsset(asset.id); setActiveTab('Market'); }}
                    className={cn(
                      "w-full p-4 rounded-2xl border-4 border-slate-900 transition-all flex items-center justify-between transform",
                      selectedAsset === asset.id 
                        ? "bg-yellow-100 -translate-y-1 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]" 
                        : "bg-white hover:bg-slate-50 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "p-2 rounded-xl border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]",
                        selectedAsset === asset.id ? "bg-yellow-400" : "bg-slate-100"
                      )}>
                        {ASSET_ICONS[asset.id]}
                      </div>
                      <div className="text-left">
                        <p className="font-black text-sm text-slate-900 uppercase leading-none mb-1">{t.sectors[asset.id] || asset.name}</p>
                        <p className="text-[10px] font-bold text-slate-400 leading-none">{formatCurrency(asset.currentPrice)}</p>
                      </div>
                    </div>
                    {currentPlayer.portfolio.find(p => p.assetId === asset.id) && (
                      <div className="bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded-lg font-black uppercase">
                        {t.active}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-[2rem] border-4 border-slate-900 p-6 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)]">
                <h3 className="font-black uppercase tracking-tight text-slate-900 flex items-center gap-2 mb-4">
                  <Ticket size={20} strokeWidth={3} /> {t.lottery}
                </h3>
                <button 
                  onClick={handleBuyLottery}
                  disabled={currentPlayer.hasLotteryTicket || currentPlayer.cash < 500}
                  className={cn(
                    "w-full py-3 rounded-2xl border-4 border-slate-900 font-black uppercase text-xs transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] active:shadow-none active:translate-x-1 active:translate-y-1 disabled:grayscale disabled:opacity-50",
                    currentPlayer.hasLotteryTicket ? "bg-slate-200 text-slate-400" : "bg-yellow-400 text-slate-900"
                  )}
                >
                  {currentPlayer.hasLotteryTicket ? t.holdingTicket : t.buyTicket}
                </button>
            </div>

            <div className="bg-slate-100 rounded-[2rem] border-4 border-slate-900 p-6">
                 <h3 className="font-black uppercase tracking-tight text-slate-900 flex items-center gap-2 mb-4">
                   <Calendar size={20} strokeWidth={3} /> {t.netIncome}
                 </h3>
                 <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase text-slate-400">Sal: +{formatCurrency(currentPlayer.salary * 12)} / Exp: -{formatCurrency(currentPlayer.expenses * 12)}</p>
                    <p className="text-sm font-black text-slate-900">{t.retirementAge}</p>
                 </div>
            </div>
          </aside>

          {/* Main Content Area */}
          <main className="lg:col-span-8 space-y-6">
            
            {/* Tabs Sidebar Header */}
            <nav className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
              {(['Market', 'Portfolio', 'History', 'Achievements', 'News'] as Tab[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "px-6 py-2.5 rounded-2xl border-4 border-slate-900 font-black uppercase text-xs tracking-widest transition-all whitespace-nowrap",
                    activeTab === tab 
                      ? "bg-white shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] -translate-y-0.5" 
                      : "bg-slate-200 text-slate-500 border-slate-400 opacity-60"
                  )}
                >
                  {tab === 'Market' ? t.terminal : tab === 'Portfolio' ? t.analyzer : tab === 'Achievements' ? t.hallOfFame : tab === 'History' ? t.transactions : t.monitor}
                </button>
              ))}
            </nav>

            {/* Tab Panels */}
            <AnimatePresence mode="wait">
              {activeTab === 'Market' && (
                <motion.div
                  key="market"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-6"
                >
                  {/* Asset View */}
                  <div className="bg-white rounded-[2.5rem] border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] p-6 md:p-8 relative overflow-hidden">
                    <div className="relative z-10">
                      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                        <div>
                          <span className={cn(
                            "px-3 py-1 rounded-full border-2 border-slate-900 font-black text-[10px] uppercase mb-3 inline-block"
                          )} style={{ backgroundColor: ASSET_COLORS[selectedAsset], color: ASSET_COLORS[selectedAsset] === '#1f2937' ? 'white' : 'black' }}>
                            {t.sectors[selectedAsset] || selectedAsset} {t.terminal}
                          </span>
                          <h2 className="text-4xl font-black tracking-tighter text-slate-900 uppercase italic leading-none">{t.sectors[selectedAsset] || state.assets[selectedAsset].name}</h2>
                        </div>
                        <div className="bg-slate-100 border-4 border-slate-900 rounded-[1.5rem] p-4 flex flex-col items-center min-w-[160px]">
                          <span className="text-[10px] font-black uppercase text-slate-400">{t.tradingAt}</span>
                          <span className="text-3xl font-mono font-black">{formatCurrency(state.assets[selectedAsset].currentPrice)}</span>
                        </div>
                      </div>

                      <div className="bg-slate-50 rounded-3xl border-4 border-slate-900 p-6 mb-8 shadow-inner">
                        <MarketChart data={state.assets[selectedAsset].history} color={ASSET_COLORS[selectedAsset]} height={300} />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-blue-50 border-4 border-slate-900 rounded-[2rem] p-6">
                          <h4 className="font-black uppercase text-xs tracking-widest text-slate-400 mb-4 flex items-center gap-2">
                             {t.tradePanel}
                          </h4>
                          <div className="mb-4">
                             <p className="text-[10px] font-black uppercase text-slate-400 mb-2">{t.quantity}</p>
                             <input 
                                type="number" 
                                value={tradeAmount}
                                onChange={(e) => setTradeAmount(e.target.value)}
                                min="0.01"
                                step="0.01"
                                className="w-full bg-white border-4 border-slate-900 rounded-xl px-4 py-2 font-mono font-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                             />
                          </div>
                          <div className="space-y-3">
                             <button 
                                onClick={() => handleBuy(selectedAsset, parseFloat(tradeAmount))}
                                disabled={currentPlayer.cash < buyCost || isBuyLimitExceeded || isNaN(parseFloat(tradeAmount)) || parseFloat(tradeAmount) <= 0}
                                className="w-full py-4 bg-emerald-400 border-4 border-slate-900 rounded-2xl font-black uppercase tracking-widest shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all active:scale-95 flex items-center justify-center gap-3 disabled:grayscale disabled:opacity-50"
                             >
                                <Plus size={24} strokeWidth={3} /> {t.buy} {tradeAmount}
                             </button>
                             <button 
                                onClick={() => handleSell(selectedAsset, parseFloat(tradeAmount))}
                                disabled={!portfolioItem || portfolioItem.quantity < parseFloat(tradeAmount) || isSellLimitExceeded || isNaN(parseFloat(tradeAmount)) || parseFloat(tradeAmount) <= 0}
                                className="w-full py-4 bg-rose-400 border-4 border-slate-900 rounded-2xl font-black uppercase tracking-widest shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all active:scale-95 flex items-center justify-center gap-3 disabled:grayscale disabled:opacity-50"
                             >
                                <Minus size={24} strokeWidth={3} /> {t.sell} {tradeAmount}
                             </button>
                             {(isBuyLimitExceeded || isSellLimitExceeded) && (
                               <p className="text-[10px] font-black uppercase text-rose-500 text-center animate-pulse">
                                 {t.limitExceeded}
                               </p>
                             )}
                          </div>

                          <div className="bg-slate-100 border-4 border-slate-900 rounded-[2rem] p-6 mt-6">
                            <h4 className="font-black uppercase text-[10px] tracking-widest text-slate-400 mb-4 flex items-center gap-2">
                              <ShieldCheck size={14} strokeWidth={3} /> {t.limits}
                            </h4>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-[10px] font-black uppercase text-slate-400 mb-2">{t.buyLimit}</p>
                                <input 
                                  type="number" 
                                  value={currentPlayer.tradingLimits[selectedAsset]?.buyLimitPercent}
                                  onChange={(e) => handleUpdateLimits(selectedAsset, parseFloat(e.target.value) || 0, currentPlayer.tradingLimits[selectedAsset]?.sellLimitPercent)}
                                  className="w-full bg-white border-2 border-slate-900 rounded-xl px-3 py-1 font-mono font-black text-xs"
                                />
                              </div>
                              <div>
                                <p className="text-[10px] font-black uppercase text-slate-400 mb-2">{t.sellLimit}</p>
                                <input 
                                  type="number" 
                                  value={currentPlayer.tradingLimits[selectedAsset]?.sellLimitPercent}
                                  onChange={(e) => handleUpdateLimits(selectedAsset, currentPlayer.tradingLimits[selectedAsset]?.buyLimitPercent, parseFloat(e.target.value) || 0)}
                                  className="w-full bg-white border-2 border-slate-900 rounded-xl px-3 py-1 font-mono font-black text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="bg-white border-4 border-slate-900 rounded-[2rem] p-6 flex flex-col justify-center">
                           {portfolioItem ? (
                             <div className="text-center space-y-4">
                                <div className="p-4 bg-slate-50 border-4 border-slate-900 rounded-2xl">
                                   <p className="text-[10px] font-black uppercase text-slate-400">{t.position}</p>
                                   <p className="text-3xl font-mono font-black italic">{portfolioItem.quantity.toFixed(2)} <span className="text-lg">{t.units}</span></p>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                   <div className="bg-slate-50 p-2 rounded-xl border-2 border-slate-900 text-center">
                                      <p className="text-[8px] font-black uppercase text-slate-400">{t.costBasis}</p>
                                      <p className="font-mono font-bold text-xs">{formatCurrency(portfolioItem.averagePurchasePrice)}</p>
                                   </div>
                                   <div className={cn(
                                      "p-2 rounded-xl border-2 border-slate-900 text-center",
                                      state.assets[selectedAsset].currentPrice >= portfolioItem.averagePurchasePrice ? "bg-emerald-100" : "bg-rose-100"
                                   )}>
                                      <p className="text-[8px] font-black uppercase text-slate-400">{t.return}</p>
                                      <p className="font-mono font-bold text-xs">{formatPercent(((state.assets[selectedAsset].currentPrice / portfolioItem.averagePurchasePrice) - 1) * 100)}</p>
                                   </div>
                                </div>
                             </div>
                           ) : (
                             <div className="text-center py-6 opacity-30">
                                <CircleHelp className="mx-auto mb-2" size={40} strokeWidth={2.5} />
                                <p className="font-black uppercase text-xs italic">{t.noTrade}</p>
                             </div>
                           )}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'Portfolio' && (
                <motion.div
                  key="portfolio"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white rounded-[2.5rem] border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] p-8"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-6">
                    <div>
                      <h2 className="text-3xl font-black uppercase tracking-tighter italic">{t.analyzer}</h2>
                      <p className="text-slate-500 font-bold text-sm">Deep dive into your investment metrics.</p>
                    </div>
                    <div className="flex items-center gap-4">
                       <div className="text-right">
                          <p className="text-[10px] font-black uppercase text-slate-400">{t.netWorth}</p>
                          <p className="text-3xl font-mono font-black italic">{formatCurrency(totalWealth)}</p>
                       </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
                    <div className="bg-emerald-50 border-4 border-emerald-500/20 rounded-3xl p-6 relative overflow-hidden">
                       <div className="absolute -right-4 -bottom-4 text-emerald-500/10">
                          <ArrowUpRight size={80} />
                       </div>
                       <p className="text-[10px] font-black uppercase text-emerald-600 mb-1">{t.unrealized}</p>
                       <p className={cn("text-2xl font-mono font-black", unrealizedProfit >= 0 ? "text-emerald-700" : "text-rose-700")}>
                          {formatCurrency(unrealizedProfit)}
                       </p>
                       <p className="text-[10px] text-emerald-500/60 font-bold uppercase mt-2">{t.paperProfits}</p>
                    </div>
                    <div className="bg-blue-50 border-4 border-blue-500/20 rounded-3xl p-6 relative overflow-hidden">
                       <div className="absolute -right-4 -bottom-4 text-blue-500/10">
                          <History size={80} />
                       </div>
                       <p className="text-[10px] font-black uppercase text-blue-600 mb-1">{t.realized}</p>
                       <p className={cn("text-2xl font-mono font-black", currentPlayer.realizedProfit >= 0 ? "text-blue-700" : "text-rose-700")}>
                          {formatCurrency(currentPlayer.realizedProfit)}
                       </p>
                       <p className="text-[10px] text-blue-500/60 font-bold uppercase mt-2">{t.actualEarnings}</p>
                    </div>
                    <div className="bg-amber-50 border-4 border-amber-500/20 rounded-3xl p-6 relative overflow-hidden">
                       <div className="absolute -right-4 -bottom-4 text-amber-500/10">
                          <LayoutGrid size={80} />
                       </div>
                       <p className="text-[10px] font-black uppercase text-amber-600 mb-1">{t.weight}</p>
                       <p className="text-2xl font-mono font-black text-amber-700">
                          {formatPercent((totalPortfolioValue / totalWealth) * 100)}
                       </p>
                       <p className="text-[10px] text-amber-500/60 font-bold uppercase mt-2">{t.investedRatio}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-black uppercase tracking-widest text-xs text-slate-400">{t.breakdown}</h3>
                    {currentPlayer.portfolio.length === 0 ? (
                      <div className="py-20 text-center bg-slate-50 border-4 border-dashed border-slate-200 rounded-[2rem] opacity-40">
                         <Briefcase className="mx-auto mb-4" size={48} strokeWidth={2.5} />
                         <p className="font-black uppercase text-sm">{t.emptyPortfolio}</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {currentPlayer.portfolio.map((item) => {
                          const asset = state.assets[item.assetId];
                          const currentValue = item.quantity * asset.currentPrice;
                          const performance = ((asset.currentPrice / item.averagePurchasePrice) - 1) * 100;
                          return (
                            <div key={item.assetId} className="flex items-center justify-between p-4 bg-slate-50 border-4 border-slate-900 rounded-2xl">
                              <div className="flex items-center gap-4">
                                <div className="p-2 bg-white border-2 border-slate-900 rounded-xl">
                                  {ASSET_ICONS[item.assetId]}
                                </div>
                                <div>
                                  <p className="font-black text-sm uppercase leading-none">{t.sectors[item.assetId] || asset.name}</p>
                                  <p className="text-[10px] font-bold text-slate-400 mt-1">{item.quantity.toFixed(2)} units @ {formatCurrency(item.averagePurchasePrice)}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-mono font-black text-sm">{formatCurrency(currentValue)}</p>
                                <div className={cn(
                                  "text-[10px] font-black uppercase flex items-center justify-end gap-1 mt-0.5",
                                  performance >= 0 ? "text-emerald-600" : "text-rose-600"
                                )}>
                                  {performance >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                                  {formatPercent(performance)}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === 'History' && (
                <motion.div
                  key="history"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="bg-white rounded-[2.5rem] border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] p-8"
                >
                  <div className="mb-8">
                    <h2 className="text-3xl font-black uppercase tracking-tighter italic">{t.transactions}</h2>
                    <p className="text-slate-500 font-bold text-sm">Review your historical market actions.</p>
                  </div>

                  <div className="overflow-x-auto border-4 border-slate-900 rounded-[2rem]">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-white font-black uppercase text-[10px] tracking-widest">
                          <th className="p-4">{t.date}</th>
                          <th className="p-4">{t.asset}</th>
                          <th className="p-4">{t.type}</th>
                          <th className="p-4">{t.quantity}</th>
                          <th className="p-4">{t.price}</th>
                          <th className="p-4">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y-4 divide-slate-100">
                        {currentPlayer.transactions.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-20 text-center opacity-30 italic font-bold">
                              No history found.
                            </td>
                          </tr>
                        ) : (
                          currentPlayer.transactions.map((tx) => (
                            <tr key={tx.id} className="font-mono text-sm hover:bg-slate-50 transition-colors">
                              <td className="p-4 font-black">{t.day} {tx.year}</td>
                              <td className="p-4">
                                <div className="flex items-center gap-2">
                                  {ASSET_ICONS[tx.assetId]}
                                  <span className="font-black uppercase">{tx.assetId}</span>
                                </div>
                              </td>
                              <td className="p-4">
                                <span className={cn(
                                  "px-2 py-0.5 rounded-lg text-[10px] font-black",
                                  tx.type === 'BUY' ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                                )}>
                                  {tx.type === 'BUY' ? t.buy : t.sell}
                                </span>
                              </td>
                              <td className="p-4 font-bold">{tx.quantity.toFixed(2)}</td>
                              <td className="p-4 font-bold">{formatCurrency(tx.price)}</td>
                              <td className="p-4 font-black">{formatCurrency(tx.total)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}

              {activeTab === 'Achievements' && (
                <motion.div
                  key="achievements"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white rounded-[2.5rem] border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] p-8"
                >
                   <div className="mb-10">
                      <h2 className="text-3xl font-black uppercase tracking-tighter italic">{t.hallOfFame}</h2>
                      <p className="text-slate-500 font-bold text-sm">Unlock badges as you master the financial markets.</p>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {currentPlayer.achievements.map((a) => (
                        <motion.div 
                          initial={{ scale: 0.9 }}
                          animate={{ scale: 1 }}
                          key={a.id} 
                          className="bg-yellow-100 border-4 border-slate-900 p-6 rounded-[2rem] flex flex-col items-center text-center relative shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]"
                        >
                          <div className="absolute top-2 right-3">
                             <div className="bg-slate-900 text-white text-[8px] px-2 py-0.5 rounded-full font-black uppercase">{t.day} {a.unlockedAtDay}</div>
                          </div>
                          <div className="w-16 h-16 bg-white border-4 border-slate-900 rounded-2xl flex items-center justify-center mb-4 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
                             {renderIcon(a.icon)}
                          </div>
                          <h4 className="font-black uppercase text-sm mb-1">{a.name}</h4>
                          <p className="text-[10px] font-bold text-slate-500 leading-tight">{a.description}</p>
                        </motion.div>
                      ))}
                      {/* Potential Achievements (Locked) */}
                      {currentPlayer.achievements.length < 7 && Array.from({ length: 7 - currentPlayer.achievements.length }).map((_, idx) => (
                        <div key={idx} className="bg-slate-50 border-4 border-dotted border-slate-300 p-6 rounded-[2rem] flex flex-col items-center text-center opacity-40 grayscale">
                          <div className="w-16 h-16 bg-white border-4 border-slate-200 rounded-2xl flex items-center justify-center mb-4">
                             <CircleHelp size={24} className="text-slate-300" />
                          </div>
                          <h4 className="font-black uppercase text-sm mb-1">{t.lockedGoal}</h4>
                          <p className="text-[10px] font-bold text-slate-300">{t.lockedDesc}</p>
                        </div>
                      ))}
                   </div>
                </motion.div>
              )}

              {activeTab === 'News' && (
                <motion.div
                  key="news"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="bg-white rounded-[2.5rem] border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] p-8"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                     <div>
                        <h2 className="text-3xl font-black uppercase tracking-tighter italic">{t.monitor}</h2>
                        <p className="text-slate-500 font-bold text-sm">Real-time impact analysis on market assets.</p>
                     </div>
                  </div>
                  <div className="space-y-4 pr-2 max-h-[600px] overflow-y-auto custom-scrollbar">
                    {state.news.map((event) => (
                      <NewsCard key={event.id} event={event} />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* News Modal Overlay */}
      <AnimatePresence>
        {showNewsModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-[2.5rem] border-8 border-slate-900 p-8 max-w-lg w-full shadow-2xl relative text-center"
            >
              <button 
                onClick={() => setShowNewsModal(null)}
                className="absolute top-4 right-4 bg-slate-100 p-2 rounded-xl border-2 border-slate-900 hover:bg-slate-200 transition-colors"
              >
                <X size={20} className="text-slate-900" />
              </button>
              
              <div className="mb-6">
                <div className={cn(
                  "text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border-2 border-slate-900 inline-block mb-4",
                  showNewsModal.isLifeEvent ? "bg-purple-500" : "bg-blue-500"
                )}>
                  {showNewsModal.isLifeEvent ? t.lifeEvent : `${t.dayUpdate} ${showNewsModal.day}`}
                </div>
                <h2 className="text-3xl font-black uppercase italic tracking-tighter text-slate-900 leading-tight">
                  {showNewsModal.title}
                </h2>
              </div>
              
              <p className="text-slate-600 font-bold mb-8 leading-relaxed">
                {showNewsModal.content}
              </p>
              
              <div className="bg-slate-50 border-4 border-slate-900 p-4 rounded-2xl mb-8 text-left">
                <div className="flex items-center gap-2 mb-2">
                  <Info size={16} className="text-blue-500" strokeWidth={3} />
                  <span className="text-[10px] font-black uppercase text-slate-400">{t.insight}</span>
                </div>
                <p className="text-xs font-bold text-slate-500 italic">
                  {showNewsModal.educationalInsight}
                </p>
              </div>

              <button 
                onClick={() => setShowNewsModal(null)}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-slate-800 transition-all shadow-[4px_4px_0px_0px_rgba(59,130,246,1)] active:scale-95"
              >
                {t.keepTrading}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Onboarding Overlay */}
      <AnimatePresence>
        {showWelcome && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-[3rem] border-8 border-slate-900 p-8 md:p-12 max-w-2xl w-full shadow-2xl relative my-auto"
            >
              <div className="relative z-10">
                <div className="w-16 h-16 bg-yellow-400 border-4 border-slate-900 text-slate-900 rounded-2xl flex items-center justify-center mb-8 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
                  <TrendingUp size={32} strokeWidth={3} />
                </div>
                <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-slate-900 mb-4 uppercase italic leading-none">{t.onboardingTitle}</h2>
                <p className="text-lg text-slate-600 mb-8 font-bold leading-relaxed">
                   Compete with up to 4 players to build the ultimate retirement nest egg. 1 Turn = 1 Year.
                </p>

                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest">{t.selectAge}</p>
                      <div className="grid grid-cols-3 gap-2">
                        {[25, 30, 35].map(age => (
                          <button
                            key={age}
                            onClick={() => setStartAgeSelected(age)}
                            className={cn(
                              "py-3 border-2 border-slate-900 rounded-xl font-black text-sm transition-all",
                              startAgeSelected === age 
                                ? "bg-yellow-400 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]" 
                                : "bg-slate-50 text-slate-400"
                            )}
                          >
                            {age}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest">{t.playerCount}</p>
                      <div className="grid grid-cols-4 gap-2">
                        {[1, 2, 3, 4].map(count => (
                          <button
                            key={count}
                            onClick={() => setPlayerCount(count)}
                            className={cn(
                              "py-3 border-2 border-slate-900 rounded-xl font-black text-sm transition-all",
                              playerCount === count 
                                ? "bg-blue-400 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]" 
                                : "bg-slate-50 text-slate-400"
                            )}
                          >
                            {count}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Player Names</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {Array.from({ length: playerCount }).map((_, idx) => (
                        <div key={idx} className="space-y-1">
                          <input 
                            value={playerNames[idx]}
                            onChange={(e) => {
                              const newNames = [...playerNames];
                              newNames[idx] = e.target.value;
                              setPlayerNames(newNames);
                            }}
                            placeholder={t.playerName.replace('{n}', (idx + 1).toString())}
                            className="w-full bg-slate-50 border-4 border-slate-900 rounded-2xl px-4 py-2 font-black text-sm focus:bg-white transition-colors"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <button 
                    onClick={handleStartGame}
                    className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] font-black text-xl uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2 group shadow-[8px_8px_0px_0px_rgba(59,130,246,1)]"
                  >
                    {t.onboardingButton}
                    <ChevronRight strokeWidth={4} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Over Overlay */}
      <AnimatePresence>
        {state.players.every(p => p.isGameOver) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-md overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              className="bg-white rounded-[3rem] border-8 border-slate-900 p-8 md:p-12 max-w-4xl w-full shadow-2xl text-center my-auto"
            >
              <div className="w-20 h-20 bg-yellow-400 border-4 border-slate-900 text-slate-900 rounded-2xl flex items-center justify-center mb-8 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] mx-auto rotate-12">
                <Trophy size={40} strokeWidth={3} />
              </div>
              <h2 className="text-4xl font-black tracking-tighter text-slate-900 mb-2 uppercase italic leading-none">
                {t.gameOverTitle}
              </h2>
              <p className="text-slate-600 mb-10 font-bold max-w-lg mx-auto">
                {t.gameOverDesc}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                 {[...state.players].sort((a, b) => {
                    const getNW = (p: PlayerState) => p.cash + p.portfolio.reduce((acc, i) => acc + (state.assets[i.assetId].currentPrice * i.quantity), 0);
                    return getNW(b) - getNW(a);
                 }).map((p, idx) => {
                    const nw = p.cash + p.portfolio.reduce((acc, i) => acc + (state.assets[i.assetId].currentPrice * i.quantity), 0);
                    return (
                      <div key={p.id} className={cn(
                        "p-6 border-4 border-slate-900 rounded-[2rem] relative flex flex-col items-center",
                        idx === 0 ? "bg-yellow-100 shadow-[8px_8px_0px_0px_rgba(234,179,8,1)]" : "bg-slate-50"
                      )}>
                        {idx === 0 && (
                          <div className="absolute -top-4 -right-4 bg-yellow-400 border-4 border-slate-900 p-2 rounded-xl rotate-12">
                            <Trophy size={20} strokeWidth={3} />
                          </div>
                        )}
                        <p className="text-[10px] font-black uppercase text-slate-400 mb-2">Rank #{idx + 1}</p>
                        <p className="font-black text-xl mb-4 uppercase truncate max-w-full">{p.name}</p>
                        <p className="text-2xl font-mono font-black italic text-slate-900">{formatCurrency(nw)}</p>
                      </div>
                    );
                 })}
              </div>

              <button 
                onClick={() => window.location.reload()}
                className="w-full py-5 bg-slate-900 text-white rounded-[1.5rem] font-black text-xl uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-[8px_8px_0px_0px_rgba(59,130,246,1)]"
              >
                <RefreshCw size={24} strokeWidth={3} />
                New Journey
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
