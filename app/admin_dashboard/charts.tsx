'use client';

import React from 'react';
import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export function BarChart({ data }: { data: any[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <RechartsBarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <XAxis 
          dataKey="name" 
          axisLine={false} 
          tickLine={false} 
          tick={{ fontSize: 10, fill: '#717782' }} 
          dy={10}
        />
        <YAxis 
          axisLine={false} 
          tickLine={false} 
          tick={{ fontSize: 10, fill: '#717782' }} 
        />
        <Tooltip 
          cursor={{ fill: 'transparent' }}
          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0px 10px 15px -3px rgba(0,0,0,0.1)' }}
        />
        <Bar dataKey="value" fill="#005ea1" radius={[4, 4, 0, 0]} barSize={40} />
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}

const COLORS = {
  high: '#ba1a1a',
  medium: '#7548a9',
  low: '#005ea1'
};

export function DonutChart({ data }: { data: any[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center min-h-[150px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius="65%"
            outerRadius="85%"
            paddingAngle={2}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS] || '#005ea1'} />
            ))}
          </Pie>
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0px 10px 15px -3px rgba(0,0,0,0.1)' }}
          />
        </PieChart>
      </ResponsiveContainer>
      
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none mt-[-10px]">
        <span className="block font-h2 text-h2 text-on-surface">{total}</span>
        <span className="block text-xs text-outline font-label-xs text-label-xs mt-1">Evaluados</span>
      </div>
    </div>
  );
}
