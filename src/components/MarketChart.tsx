import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency } from '../lib/utils';
import { PricePoint } from '../types';

interface MarketChartProps {
  data: PricePoint[];
  color?: string;
  height?: number;
}

export const MarketChart: React.FC<MarketChartProps> = ({ data, color = '#3b82f6', height = 200 }) => {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.1}/>
              <stop offset="95%" stopColor={color} stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="6 6" vertical={false} stroke="#cbd5e1" strokeWidth={2} />
          <XAxis 
            dataKey="day" 
            hide 
          />
          <YAxis 
            hide 
            domain={['auto', 'auto']}
          />
          <Tooltip 
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div className="bg-white border-4 border-slate-900 p-3 rounded-2xl shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] font-mono">
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Time Point: {payload[0].payload.day}</p>
                    <p className="text-sm font-black text-slate-900">{formatCurrency(payload[0].value as number)}</p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area 
            type="monotone" 
            dataKey="price" 
            stroke={color} 
            fillOpacity={1} 
            fill="url(#colorPrice)" 
            strokeWidth={5}
            activeDot={{ r: 8, stroke: '#0f172a', strokeWidth: 4, fill: color }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
