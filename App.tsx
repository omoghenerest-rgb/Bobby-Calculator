
import React, { useState, useCallback, useEffect, useRef } from 'react';
import CalculatorButton from './components/CalculatorButton';
import { CalculationResult, AIExplanation } from './types';
import { getMathExplanation } from './services/geminiService';

const App: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [history, setHistory] = useState<CalculationResult[]>([]);
  const [isScientific, setIsScientific] = useState(false);
  const [isNewInput, setIsNewInput] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState<AIExplanation | null>(null);
  
  const displayRef = useRef<HTMLDivElement>(null);

  const handleClear = useCallback(() => {
    setDisplay('0');
    setExpression('');
    setIsNewInput(true);
    setAiInsight(null);
  }, []);

  const handleDigit = useCallback((digit: string) => {
    setDisplay(prev => {
      if (isNewInput || prev === '0') {
        setIsNewInput(false);
        return digit;
      }
      return prev + digit;
    });
  }, [isNewInput]);

  const handleOperator = useCallback((op: string) => {
    setExpression(prev => prev ? `${prev} ${display} ${op}` : `${display} ${op}`);
    setIsNewInput(true);
  }, [display]);

  const handleSciFunction = useCallback((fn: string) => {
    // Immediate calculation for single-operand sci functions
    try {
      let val = parseFloat(display);
      let res = 0;
      switch(fn) {
        case 'sin': res = Math.sin(val); break;
        case 'cos': res = Math.cos(val); break;
        case 'tan': res = Math.tan(val); break;
        case 'sqrt': res = Math.sqrt(val); break;
        case 'log': res = Math.log10(val); break;
        case 'ln': res = Math.log(val); break;
        default: return;
      }
      const resStr = res.toFixed(8).replace(/\.?0+$/, "");
      setDisplay(resStr);
      setExpression(`${fn}(${val})`);
      setIsNewInput(true);
      setHistory(prev => [{ expression: `${fn}(${val})`, result: resStr, timestamp: Date.now() }, ...prev].slice(0, 20));
    } catch (e) {
      setDisplay('Error');
    }
  }, [display]);

  const calculate = useCallback(() => {
    if (!expression) return;
    try {
      const fullExpression = expression + ' ' + display;
      // Sanitize and replace powers
      let sanitized = fullExpression.replace(/\^/g, '**');
      // Evaluate safely
      const result = eval(sanitized); 
      const resultStr = Number.isFinite(result) ? (Number.isInteger(result) ? result.toString() : result.toFixed(8).replace(/\.?0+$/, "")) : "Error";
      
      const newCalc: CalculationResult = {
        expression: fullExpression,
        result: resultStr,
        timestamp: Date.now()
      };

      setDisplay(resultStr);
      setExpression('');
      setIsNewInput(true);
      setHistory(prev => [newCalc, ...prev].slice(0, 20));
    } catch (error) {
      setDisplay('Error');
      setIsNewInput(true);
    }
  }, [display, expression]);

  const handleAction = useCallback((action: string) => {
    switch (action) {
      case '+/-': setDisplay(prev => (parseFloat(prev) * -1).toString()); break;
      case '%': setDisplay(prev => (parseFloat(prev) / 100).toString()); break;
      case '.': if (!display.includes('.')) setDisplay(prev => prev + '.'); break;
      case 'PI': setDisplay(Math.PI.toFixed(8)); setIsNewInput(true); break;
      case 'E': setDisplay(Math.E.toFixed(8)); setIsNewInput(true); break;
      case 'DEL': 
        if (display.length > 1) setDisplay(prev => prev.slice(0, -1));
        else { setDisplay('0'); setIsNewInput(true); }
        break;
    }
  }, [display]);

  // Keyboard Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') handleDigit(e.key);
      else if (['+', '-', '*', '/', '^'].includes(e.key)) handleOperator(e.key);
      else if (e.key === 'Enter' || e.key === '=') calculate();
      else if (e.key === 'Backspace') handleAction('DEL');
      else if (e.key === 'Escape') handleClear();
      else if (e.key === '.') handleAction('.');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDigit, handleOperator, calculate, handleAction, handleClear]);

  const fetchAIInsight = async (item?: CalculationResult) => {
    const target = item || history[0];
    if (!target || aiLoading) return;
    setAiLoading(true);
    const explanation = await getMathExplanation(target.expression, target.result);
    setAiInsight(explanation);
    setAiLoading(false);
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      
      {/* Left Sidebar: Desktop History */}
      <aside className="hidden lg:flex flex-col w-72 border-r border-slate-800/60 bg-slate-900/30 p-6">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest">History</h2>
          <button onClick={() => setHistory([])} className="text-[10px] text-slate-600 hover:text-indigo-400 uppercase font-bold transition-colors">Clear</button>
        </div>
        <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
          {history.length === 0 ? (
            <div className="text-center py-12 opacity-20">
              <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth="1.5"/></svg>
              <p className="text-sm italic">Empty</p>
            </div>
          ) : (
            history.map((item) => (
              <button 
                key={item.timestamp} 
                onClick={() => { setDisplay(item.result); setExpression(item.expression); }}
                className="w-full text-right p-4 rounded-2xl bg-slate-900/40 border border-slate-800/50 hover:border-indigo-500/30 transition-all group"
              >
                <p className="text-[10px] text-slate-500 mb-1 group-hover:text-indigo-400 font-mono truncate">{item.expression}</p>
                <p className="text-base font-semibold text-slate-300">= {item.result}</p>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* Main Calculator Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 relative z-10">
        <div className="w-full max-w-lg">
          {/* Mode Switcher */}
          <div className="flex justify-center mb-6">
            <div className="bg-slate-900 p-1 rounded-full border border-slate-800 flex shadow-inner">
              <button 
                onClick={() => setIsScientific(false)}
                className={`px-6 py-1.5 rounded-full text-xs font-bold transition-all ${!isScientific ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
              >
                Basic
              </button>
              <button 
                onClick={() => setIsScientific(true)}
                className={`px-6 py-1.5 rounded-full text-xs font-bold transition-all ${isScientific ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'}`}
              >
                Scientific
              </button>
            </div>
          </div>

          <div className="bg-slate-900/80 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border border-white/5 overflow-hidden ring-1 ring-white/10">
            {/* Display */}
            <div className="p-8 pt-10 flex flex-col items-end justify-end space-y-2 h-48 sm:h-56 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-[60px] rounded-full -mr-10 -mt-10"></div>
              <div className="text-slate-500 text-lg font-medium font-mono h-8 truncate w-full text-right z-10">
                {expression}
              </div>
              <div className="text-6xl sm:text-7xl font-bold font-mono text-white tracking-tighter truncate w-full text-right z-10 drop-shadow-sm">
                {display}
              </div>
            </div>

            {/* Keypad */}
            <div className="p-6 pt-2 space-y-4">
              {isScientific && (
                <div className="grid grid-cols-5 gap-2 animate-in slide-in-from-top-4 duration-300">
                  <CalculatorButton label="sin" onClick={() => handleSciFunction('sin')} variant="sci" />
                  <CalculatorButton label="cos" onClick={() => handleSciFunction('cos')} variant="sci" />
                  <CalculatorButton label="tan" onClick={() => handleSciFunction('tan')} variant="sci" />
                  <CalculatorButton label="log" onClick={() => handleSciFunction('log')} variant="sci" />
                  <CalculatorButton label="ln" onClick={() => handleSciFunction('ln')} variant="sci" />
                  <CalculatorButton label="√" onClick={() => handleSciFunction('sqrt')} variant="sci" />
                  <CalculatorButton label="x^y" onClick={() => handleOperator('^')} variant="sci" />
                  <CalculatorButton label="π" onClick={() => handleAction('PI')} variant="sci" />
                  <CalculatorButton label="e" onClick={() => handleAction('E')} variant="sci" />
                  <CalculatorButton label="%" onClick={() => handleAction('%')} variant="sci" />
                </div>
              )}
              
              <div className="grid grid-cols-4 gap-3">
                <CalculatorButton label="AC" onClick={handleClear} variant="action" />
                <CalculatorButton label="+/-" onClick={() => handleAction('+/-')} variant="action" />
                <CalculatorButton label="DEL" onClick={() => handleAction('DEL')} variant="action" />
                <CalculatorButton label="÷" onClick={() => handleOperator('/')} variant="operator" />

                <CalculatorButton label="7" onClick={() => handleDigit('7')} />
                <CalculatorButton label="8" onClick={() => handleDigit('8')} />
                <CalculatorButton label="9" onClick={() => handleDigit('9')} />
                <CalculatorButton label="×" onClick={() => handleOperator('*')} variant="operator" />

                <CalculatorButton label="4" onClick={() => handleDigit('4')} />
                <CalculatorButton label="5" onClick={() => handleDigit('5')} />
                <CalculatorButton label="6" onClick={() => handleDigit('6')} />
                <CalculatorButton label="-" onClick={() => handleOperator('-')} variant="operator" />

                <CalculatorButton label="1" onClick={() => handleDigit('1')} />
                <CalculatorButton label="2" onClick={() => handleDigit('2')} />
                <CalculatorButton label="3" onClick={() => handleDigit('3')} />
                <CalculatorButton label="+" onClick={() => handleOperator('+')} variant="operator" />

                <CalculatorButton label="0" onClick={() => handleDigit('0')} className="col-span-2" />
                <CalculatorButton label="." onClick={() => handleAction('.')} />
                <CalculatorButton label="=" onClick={calculate} variant="equal" />
              </div>

              {history.length > 0 && (
                <button 
                  onClick={() => fetchAIInsight()}
                  disabled={aiLoading}
                  className={`w-full py-4 mt-2 rounded-2xl flex items-center justify-center space-x-2 transition-all group ${aiLoading ? 'bg-indigo-900/20 text-indigo-400' : 'bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400'}`}
                >
                  {aiLoading ? (
                    <div className="w-5 h-5 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <svg className="w-5 h-5 opacity-70 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>
                      <span className="text-sm font-bold tracking-tight">AI Explanation</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Right Drawer: AI Insights */}
      <div className={`fixed inset-y-0 right-0 w-full sm:w-[400px] bg-slate-900 border-l border-slate-800 shadow-2xl p-8 z-50 transform transition-transform duration-500 ease-out overflow-y-auto ${aiInsight ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex justify-between items-center mb-10">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-indigo-600 rounded-lg">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">Smart Insight</h2>
          </div>
          <button onClick={() => setAiInsight(null)} className="p-2 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-all">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        {aiInsight && (
          <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <section>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">The Logic</h3>
              <p className="text-slate-300 leading-relaxed text-lg font-medium italic">
                "{aiInsight.explanation}"
              </p>
            </section>

            <section>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Steps Taken</h3>
              <div className="space-y-6">
                {aiInsight.steps.map((step, idx) => (
                  <div key={idx} className="flex space-x-4">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 font-bold text-sm">
                      {idx + 1}
                    </div>
                    <p className="text-slate-400 text-sm leading-relaxed pt-1.5">{step}</p>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Mathematical Principles</h3>
              <div className="flex flex-wrap gap-2">
                {aiInsight.properties.map((prop, idx) => (
                  <span key={idx} className="px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-bold uppercase tracking-wider">
                    {prop}
                  </span>
                ))}
              </div>
            </section>

            {aiInsight.context && (
              <section className="pt-4 border-t border-slate-800">
                <div className="p-5 rounded-2xl bg-indigo-500/5 border border-indigo-500/10">
                  <h3 className="text-[10px] font-black text-indigo-500 uppercase mb-2 tracking-widest">Real World Context</h3>
                  <p className="text-sm text-slate-400 leading-relaxed italic">
                    {aiInsight.context}
                  </p>
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Global Backdrop for Insight Panel */}
      {aiInsight && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden" 
          onClick={() => setAiInsight(null)}
        />
      )}
    </div>
  );
};

export default App;
