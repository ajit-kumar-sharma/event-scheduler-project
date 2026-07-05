import React from 'react';

const StatCard = ({ title, value, icon: Icon, color = 'indigo' }) => {
  
  // Dynamic color configuration based on color prop
  const colorMaps = {
    indigo: {
      bg: 'bg-indigo-500/10',
      text: 'text-indigo-400',
      border: 'border-indigo-500/20',
      glow: 'shadow-indigo-500/5',
      hoverBorder: 'hover:border-indigo-500/40'
    },
    emerald: {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/20',
      glow: 'shadow-emerald-500/5',
      hoverBorder: 'hover:border-emerald-500/40'
    },
    violet: {
      bg: 'bg-violet-500/10',
      text: 'text-violet-400',
      border: 'border-violet-500/20',
      glow: 'shadow-violet-500/5',
      hoverBorder: 'hover:border-violet-500/40'
    },
    rose: {
      bg: 'bg-rose-500/10',
      text: 'text-rose-400',
      border: 'border-rose-500/20',
      glow: 'shadow-rose-500/5',
      hoverBorder: 'hover:border-rose-500/40'
    }
  };

  const scheme = colorMaps[color] || colorMaps.indigo;

  return (
    <div className={`glass-card p-6 flex items-center justify-between shadow-lg ${scheme.glow} ${scheme.hoverBorder} hover:-translate-y-1 transform duration-300`}>
      <div>
        <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">{title}</p>
        <h3 className="text-3xl font-extrabold text-white mt-2 tracking-tight">{value}</h3>
      </div>
      <div className={`p-3.5 rounded-2xl ${scheme.bg} ${scheme.text} border ${scheme.border} flex items-center justify-center`}>
        <Icon className="h-6 w-6" />
      </div>
    </div>
  );
};

export default StatCard;
