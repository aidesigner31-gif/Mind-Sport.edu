import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { soundEngine } from '../utils/audio';
import { Zap, Sparkles, Flame } from 'lucide-react';

interface StartCountdownProps {
  onComplete: () => void;
  title?: string;
}

type CountdownStep = 'ready' | 'set' | 'focus' | 'go';

export const StartCountdown: React.FC<StartCountdownProps> = ({ onComplete, title = 'تحدي الحساب الذهني' }) => {
  const [step, setStep] = useState<CountdownStep>('ready');

  useEffect(() => {
    // Play initial ready tone
    soundEngine.playBeep(false);

    const tSet = setTimeout(() => {
      setStep('set');
      soundEngine.playBeep(false);
    }, 520);

    const tFocus = setTimeout(() => {
      setStep('focus');
      soundEngine.playBeep(false);
    }, 1040);

    const tGo = setTimeout(() => {
      setStep('go');
      soundEngine.playBeep(true);
    }, 1560);

    const tFinish = setTimeout(() => {
      onComplete();
    }, 2050);

    return () => {
      clearTimeout(tSet);
      clearTimeout(tFocus);
      clearTimeout(tGo);
      clearTimeout(tFinish);
    };
  }, [onComplete]);

  // Color theme & light progress based on current non-numeric start cue
  const getStepStyles = () => {
    switch (step) {
      case 'ready':
        return {
          textColor: 'text-amber-400',
          glowColor: 'rgba(251, 191, 36, 0.55)',
          borderColor: 'border-amber-400/40',
          bgGradient: 'from-amber-500/20 via-slate-900/90 to-slate-950/95',
          dotGlow: 'bg-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.9)]',
          labelAr: 'اسـتـعـد',
          labelEn: 'READY',
          litDots: 1,
          activeRods: 1,
        };
      case 'set':
        return {
          textColor: 'text-purple-400',
          glowColor: 'rgba(192, 132, 252, 0.55)',
          borderColor: 'border-purple-400/40',
          bgGradient: 'from-purple-500/20 via-slate-900/90 to-slate-950/95',
          dotGlow: 'bg-purple-400 shadow-[0_0_16px_rgba(192,132,252,0.9)]',
          labelAr: 'تـأهّـب',
          labelEn: 'SET',
          litDots: 2,
          activeRods: 2,
        };
      case 'focus':
        return {
          textColor: 'text-cyan-400',
          glowColor: 'rgba(34, 211, 238, 0.55)',
          borderColor: 'border-cyan-400/40',
          bgGradient: 'from-cyan-500/20 via-slate-900/90 to-slate-950/95',
          dotGlow: 'bg-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.9)]',
          labelAr: 'تـركـيـز',
          labelEn: 'FOCUS',
          litDots: 3,
          activeRods: 3,
        };
      case 'go':
        return {
          textColor: 'text-emerald-400',
          glowColor: 'rgba(52, 211, 153, 0.8)',
          borderColor: 'border-emerald-400/60',
          bgGradient: 'from-emerald-500/30 via-slate-900/95 to-slate-950/95',
          dotGlow: 'bg-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.95)]',
          labelAr: 'انـطـلـق الآن!',
          labelEn: 'GO!',
          litDots: 3,
          activeRods: 4,
        };
    }
  };

  const style = getStepStyles();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-xl select-none">
      {/* Background Animated Rings */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
        <motion.div
          animate={{
            scale: [1, 1.25, 1],
            opacity: [0.15, 0.35, 0.15],
          }}
          transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
          className="w-[450px] h-[450px] sm:w-[600px] sm:h-[600px] rounded-full border border-cyan-500/30 blur-sm"
        />
        <motion.div
          animate={{
            scale: [1.2, 0.95, 1.2],
            opacity: [0.1, 0.25, 0.1],
          }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          className="w-[320px] h-[320px] sm:w-[420px] sm:h-[420px] rounded-full border border-purple-500/30 blur-md"
        />
      </div>

      {/* Main Start Signal Modal Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.8 }}
        className={`relative z-10 w-full max-w-lg rounded-3xl p-6 sm:p-10 border ${style.borderColor} bg-gradient-to-b ${style.bgGradient} shadow-[0_0_80px_rgba(0,0,0,0.8)] text-center flex flex-col items-center justify-center overflow-hidden`}
      >
        {/* Top Header info */}
        <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-4">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-bold text-slate-300 tracking-wider font-mono">{title}</span>
        </div>

        {/* Soroban Abacus Beading Simulation (المعداد الذهني) */}
        <div className="w-full max-w-xs mb-6 px-4 py-3 rounded-2xl bg-slate-950/60 border border-white/10 flex flex-col items-center gap-2">
          <div className="text-[10px] uppercase font-bold tracking-[0.2em] text-slate-400 flex items-center gap-1">
            <Zap className="w-3 h-3 text-cyan-400" />
            <span>معداد الحساب الذهني / ABACUS READY</span>
          </div>

          {/* Abacus Frame with Active Glowing Beads */}
          <div className="w-full h-10 bg-slate-900/90 rounded-xl border border-white/10 relative flex items-center justify-around px-3">
            {/* Abacus divider beam */}
            <div className="absolute left-2 right-2 top-1/2 -translate-y-1/2 h-[2px] bg-white/20" />

            {/* 4 Rods with Beads */}
            {[1, 2, 3, 4].map((rodIndex) => {
              const isBeadActive = rodIndex <= style.activeRods;

              return (
                <div key={rodIndex} className="relative z-10 flex flex-col items-center justify-between h-7 w-6">
                  {/* Vertical rod */}
                  <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] bg-slate-700" />

                  {/* Upper bead */}
                  <motion.div
                    animate={{
                      y: isBeadActive ? 2 : -2,
                      scale: isBeadActive ? 1.15 : 0.9,
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                    className={`relative z-10 w-4 h-2.5 rounded-sm border transition-all duration-300 ${
                      isBeadActive
                        ? 'bg-amber-400 border-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.8)]'
                        : 'bg-slate-800 border-slate-700'
                    }`}
                  />

                  {/* Lower bead */}
                  <motion.div
                    animate={{
                      y: isBeadActive ? -2 : 2,
                      scale: isBeadActive ? 1.15 : 0.9,
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                    className={`relative z-10 w-4 h-2.5 rounded-sm border transition-all duration-300 ${
                      isBeadActive
                        ? 'bg-cyan-400 border-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.8)]'
                        : 'bg-slate-800 border-slate-700'
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Non-Numeric Signal Lights */}
        <div className="flex items-center justify-center gap-3.5 mb-4" aria-hidden="true">
          {[1, 2, 3].map((dotIdx) => {
            const isLit = dotIdx <= style.litDots;
            return (
              <motion.span
                key={dotIdx}
                animate={{ scale: isLit ? 1.15 : 0.9 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className={`w-4 h-4 rounded-full transition-colors duration-200 ${
                  isLit ? style.dotGlow : 'bg-slate-700/80 border border-slate-600/50'
                }`}
              />
            );
          })}
        </div>

        {/* Central Non-Numeric Start Cue Display */}
        <div className="relative h-36 sm:h-44 w-full flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, scale: 0.45, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.25, y: -18 }}
              transition={{
                type: 'spring',
                stiffness: 450,
                damping: 24,
              }}
              className="flex flex-col items-center justify-center"
            >
              {step === 'go' ? (
                <div className="flex flex-col items-center">
                  <div className="text-7xl sm:text-8xl font-black italic tracking-tighter text-emerald-400 drop-shadow-[0_0_35px_rgba(52,211,153,0.9)] flex items-center gap-2">
                    <span>GO!</span>
                    <Flame className="w-14 h-14 sm:w-18 sm:h-18 fill-emerald-400 text-emerald-300 animate-pulse" />
                  </div>
                  <div className="text-xl sm:text-2xl font-black text-emerald-300 mt-1 tracking-widest uppercase">
                    {style.labelAr}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <div
                    className={`text-5xl sm:text-6xl font-black tracking-wide leading-none ${style.textColor}`}
                    style={{
                      textShadow: `0 0 38px ${style.glowColor}`,
                    }}
                  >
                    {style.labelAr}
                  </div>
                  <div className="text-base sm:text-lg font-black text-white/85 tracking-[0.28em] font-mono uppercase">
                    {style.labelEn}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Subtext */}
        <div className="text-xs text-slate-400 mt-3 font-medium">
          {step === 'go' ? (
            <span className="text-emerald-400 font-bold animate-pulse">تظهر المسائل فوراً... ركّز وسدّد!</span>
          ) : (
            <span>استعد لتسديد الإجابات بدقة وسرعة عبر المعداد والأزرار</span>
          )}
        </div>
      </motion.div>
    </div>
  );
};
