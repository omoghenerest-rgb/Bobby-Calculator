
import React from 'react';

interface CalculatorButtonProps {
  label: string;
  onClick: () => void;
  variant?: 'number' | 'operator' | 'action' | 'equal' | 'sci';
  className?: string;
}

const CalculatorButton: React.FC<CalculatorButtonProps> = ({ 
  label, 
  onClick, 
  variant = 'number',
  className = "" 
}) => {
  const baseStyles = "flex items-center justify-center text-lg font-semibold rounded-2xl transition-all duration-200 active:scale-90 select-none h-14 sm:h-16 shadow-sm";
  
  const variants = {
    number: "bg-slate-800/80 hover:bg-slate-700 text-slate-100 backdrop-blur-sm",
    operator: "bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-400 border border-indigo-500/20",
    action: "bg-slate-700/50 hover:bg-slate-600 text-slate-300",
    equal: "bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/40",
    sci: "bg-slate-900/40 hover:bg-slate-800 text-indigo-300 border border-slate-700/50 text-sm italic font-mono"
  };

  return (
    <button 
      onClick={onClick}
      className={`${baseStyles} ${variants[variant]} ${className}`}
    >
      {label}
    </button>
  );
};

export default CalculatorButton;
