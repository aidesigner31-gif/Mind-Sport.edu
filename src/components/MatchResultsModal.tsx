import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Home, Sparkles, CheckCircle2, XCircle, HelpCircle } from 'lucide-react';

interface MatchResultsModalProps {
  score: number;
  timeSeconds: number | string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  notAnsweredCount?: number;
  playerName?: string;
  isWinner?: boolean;
  onRetry: () => void;
  onMenu: () => void;
}

export const MatchResultsModal: React.FC<MatchResultsModalProps> = ({
  score,
  timeSeconds,
  totalQuestions,
  correctCount,
  wrongCount,
  notAnsweredCount = 0,
  playerName,
  isWinner = true,
  onRetry,
  onMenu,
}) => {
  const total = Math.max(1, totalQuestions || 1);
  const correctPct = Math.min(100, Math.max(0, Math.round((correctCount / total) * 100)));
  const wrongPct = Math.min(100, Math.max(0, Math.round((wrongCount / total) * 100)));
  const unansPct = Math.max(0, Math.min(100, 100 - correctPct - wrongPct));

  useEffect(() => {
    // Launch celebratory fireworks only if score/accuracy is 70% or higher
    if (correctPct < 70) return;

    const duration = 2.5 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#ec4899', '#a855f7', '#3b82f6', '#eab308'],
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#ec4899', '#a855f7', '#3b82f6', '#eab308'],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, [correctPct]);

  const formatTimeDisplay = (sec: number | string): string => {
    const s = typeof sec === 'number' ? sec : parseFloat(String(sec)) || 0;
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    const padM = String(mins).padStart(2, '0');
    const padS = String(secs).padStart(2, '0');
    return `${padM}:${padS}`;
  };

  const formattedTime = formatTimeDisplay(timeSeconds);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-300 overflow-y-auto overflow-x-hidden no-scrollbar">
      <div className="relative w-full max-w-md bg-slate-950/95 border-2 border-pink-500/45 rounded-3xl p-7 sm:p-9 text-center shadow-[0_0_80px_rgba(236,72,153,0.28)] flex flex-col items-center select-none overflow-hidden">
        {/* Background Ambient Glows */}
        <div className="absolute -top-20 -left-20 w-48 h-48 bg-pink-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Clean Title */}
        <h2 className="relative z-10 text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-fuchsia-300 to-purple-400 tracking-wide mb-2">
          {playerName ? playerName : 'النتيجة'}
        </h2>

        {/* Central Main Result Circle: ONLY Percentage & Speed */}
        <div className="relative z-10 my-5 flex flex-col items-center">
          <div className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-full border-4 border-pink-500 bg-gradient-to-b from-pink-950/85 via-slate-950 to-purple-950/85 p-4 flex flex-col items-center justify-center shadow-[0_0_50px_rgba(236,72,153,0.4)]">
            <span className="text-5xl sm:text-6xl font-black text-white tracking-tight leading-none drop-shadow-[0_0_14px_rgba(236,72,153,0.85)]">
              {correctPct}%
            </span>
            <div className="mt-3 flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-slate-900/90 border border-amber-400/40 text-amber-300">
              <span className="text-xs font-bold text-slate-300">السرعة</span>
              <span className="text-sm sm:text-base font-black font-mono">{formattedTime}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="relative z-10 w-full flex flex-col sm:flex-row gap-3 mt-2">
          <button
            onClick={onRetry}
            className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-black text-xs uppercase tracking-wider transition-all shadow-[0_0_25px_rgba(236,72,153,0.4)] active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            إعادة اللعب
          </button>
          <button
            onClick={onMenu}
            className="flex-1 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white font-bold text-xs uppercase tracking-wider transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4 text-pink-400" />
            القائمة الرئيسية
          </button>
        </div>
      </div>
    </div>
  );
};
