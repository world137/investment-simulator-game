import React from 'react';
import { NewsEvent } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '../lib/utils';

interface NewsCardProps {
  event: NewsEvent;
}

export const NewsCard: React.FC<NewsCardProps> = ({ event }) => {
  const impactIcon = {
    POSITIVE: <TrendingUp className="text-emerald-500" size={18} />,
    NEGATIVE: <TrendingDown className="text-rose-500" size={18} />,
    NEUTRAL: <Minus className="text-slate-400" size={18} />,
  };

  const bgColors = {
    POSITIVE: 'bg-emerald-100 border-emerald-500',
    NEGATIVE: 'bg-rose-100 border-rose-500',
    NEUTRAL: 'bg-slate-100 border-slate-900',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "p-5 rounded-[1.5rem] border-4 mb-4 last:mb-0 transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]",
        bgColors[event.impactType]
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-black text-slate-900 uppercase tracking-tight leading-none pr-4">{event.title}</h4>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black text-slate-500 uppercase bg-white/50 px-2 py-0.5 rounded-lg border-2 border-slate-900/10">Year {event.day}</span>
          {impactIcon[event.impactType]}
        </div>
      </div>
      <p className="text-xs font-bold text-slate-600 mb-4 leading-relaxed">{event.content}</p>
      <div className="flex flex-wrap gap-2 mb-4">
        {event.affectedAssets.map(asset => (
          <span key={asset} className="px-2 py-1 bg-white border-2 border-slate-900 rounded-lg text-[9px] font-black text-slate-900 uppercase">
            {asset}
          </span>
        ))}
      </div>
      <div className="pt-4 border-t-2 border-slate-900/10 flex gap-3">
        <AlertCircle size={18} className="text-blue-600 shrink-0 mt-0.5" strokeWidth={3} />
        <p className="text-[11px] font-bold text-slate-500 leading-relaxed italic">
          <span className="not-italic text-blue-600 uppercase tracking-tighter">Market Insight: </span>
          {event.educationalInsight}
        </p>
      </div>
    </motion.div>
  );
};
