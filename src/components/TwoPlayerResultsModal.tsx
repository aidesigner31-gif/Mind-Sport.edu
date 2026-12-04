import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Question } from '../types';
import {
  Trophy,
  RotateCcw,
  Home,
  Sparkles,
  CheckCircle2,
  XCircle,
  Users,
  Award,
  Zap,
  Flame,
  Crown,
  Medal,
  ChevronDown,
  ChevronUp,
  Star,
} from 'lucide-react';
import { soundEngine } from '../utils/audio';

interface QuestionHistoryItem {
  questionNumber: number;
  promptText: string;
  correctAnswer: string;
  p1Answer: string;
  p1IsCorrect: boolean;
  p2Answer: string;
  p2IsCorrect: boolean;
}

interface TwoPlayerResultsModalProps {
  p1Score: number;
  p1Correct: number;
  p1Wrong: number;
  p1MaxCombo: number;
  p1TimeSeconds?: number;
  p2Score: number;
  p2Correct: number;
  p2Wrong: number;
  p2MaxCombo: number;
  p2TimeSeconds?: number;
  totalQuestions: number;
  matchTimeSeconds?: number | string;
  history: QuestionHistoryItem[];
  onRetry: () => void;
  onMenu: () => void;
}

export const TwoPlayerResultsModal: React.FC<TwoPlayerResultsModalProps> = ({
  p1Score,
  p1Correct,
  p1Wrong,
  p1MaxCombo,
  p1TimeSeconds,
  p2Score,
  p2Correct,
  p2Wrong,
  p2MaxCombo,
  p2TimeSeconds,
  totalQuestions,
  matchTimeSeconds = 0,
  history,
  onRetry,
  onMenu,
}) => {
  const [showHistory, setShowHistory] = useState<boolean>(false);

  const scoreDiff = Math.abs(p1Score - p2Score);

  const matchSec =
    typeof matchTimeSeconds === 'number'
      ? matchTimeSeconds
      : parseFloat(String(matchTimeSeconds)) || 0;
  const realP1Time = p1TimeSeconds && p1TimeSeconds > 0 ? p1TimeSeconds : matchSec;
  const realP2Time = p2TimeSeconds && p2TimeSeconds > 0 ? p2TimeSeconds : matchSec;
  const timeDiff = Math.abs(realP1Time - realP2Time).toFixed(2);

  // ⭐ Precise Winner Determination & Tie-Breaking Criteria ⭐
  // Criterion 1: Highest Score (العلامة / الدرجة الأعلى لتحديد الفائز الأساسي)
  // Criterion 2: Speed / Least Time (السرعة والوقت الأقل لحسم النتيجة عند تعادل العلامات)
  // Guarantee Trophy (الكأس الذهبي) to the faster contestant automatically upon score tie
  let winner: 'p1' | 'p2' = 'p1';
  let isSpeedTiebreaker = false;

  if (p1Score > p2Score) {
    winner = 'p1';
  } else if (p2Score > p1Score) {
    winner = 'p2';
  } else {
    // Scores are tied! Settle by speed (least elapsed response time)
    if (realP1Time < realP2Time) {
      winner = 'p1';
      isSpeedTiebreaker = true;
    } else if (realP2Time < realP1Time) {
      winner = 'p2';
      isSpeedTiebreaker = true;
    } else {
      // Millisecond-exact tie: break by accuracy / least mistakes
      if (p1Correct > p2Correct) {
        winner = 'p1';
      } else if (p2Correct > p1Correct) {
        winner = 'p2';
      } else {
        // Fallback default: faster reaction
        winner = 'p1';
        isSpeedTiebreaker = true;
      }
    }
  }

  const p1TotalAtt = p1Correct + p1Wrong;
  const p2TotalAtt = p2Correct + p2Wrong;

  const p1Acc = Math.min(
    100,
    Math.max(
      0,
      p1TotalAtt > 0
        ? Math.round((p1Correct / p1TotalAtt) * 100)
        : totalQuestions > 0
        ? Math.round((p1Correct / totalQuestions) * 100)
        : 0
    )
  );
  const p2Acc = Math.min(
    100,
    Math.max(
      0,
      p2TotalAtt > 0
        ? Math.round((p2Correct / p2TotalAtt) * 100)
        : totalQuestions > 0
        ? Math.round((p2Correct / totalQuestions) * 100)
        : 0
    )
  );

  const p1IsFaster = realP1Time < realP2Time;
  const p2IsFaster = realP2Time < realP1Time;

  // Sound & Celebratory Confetti on match conclusion
  useEffect(() => {
    soundEngine.playVictorySound();

    const duration = 3 * 1000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 7,
        angle: 60,
        spread: 70,
        origin: { x: 0, y: 0.6 },
        colors: ['#ffd700', '#00f0ff', '#a855f7', '#ec4899', '#ffffff'],
      });
      confetti({
        particleCount: 7,
        angle: 120,
        spread: 70,
        origin: { x: 1, y: 0.6 },
        colors: ['#ffd700', '#00f0ff', '#a855f7', '#ec4899', '#ffffff'],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, [winner]);

  const formatTimeDisplay = (sec: number | string): string => {
    const s = typeof sec === 'number' ? sec : parseFloat(String(sec)) || 0;
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60);
    const padM = String(mins).padStart(2, '0');
    const padS = String(secs).padStart(2, '0');
    return `${padM}:${padS}`;
  };

  const formattedP1Time = formatTimeDisplay(realP1Time);
  const formattedP2Time = formatTimeDisplay(realP2Time);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl animate-in fade-in duration-300 overflow-y-auto overflow-x-hidden no-scrollbar">
      <div className="relative w-full max-w-2xl bg-slate-950/95 border-2 border-purple-500/40 rounded-3xl p-6 sm:p-8 text-center shadow-[0_0_90px_rgba(168,85,247,0.3)] flex flex-col items-center select-none my-auto overflow-hidden">
        {/* Background Ambient Glows */}
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Clean Winner Header */}
        <div className="relative z-10 flex items-center justify-center gap-2.5 mb-6">
          <Trophy className="w-7 h-7 text-amber-400 fill-amber-400" />
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            {winner === 'p1' ? 'الفائز: اللاعب 1' : 'الفائز: اللاعب 2'}
          </h2>
        </div>

        {/* Two Clean Player Result Circles: ONLY Percentage & Speed */}
        <div className="relative z-10 w-full grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
          {/* Player 1 */}
          <div
            className={`p-6 rounded-3xl flex flex-col items-center gap-4 border-2 transition-all ${
              winner === 'p1'
                ? 'bg-cyan-950/40 border-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.28)]'
                : 'bg-slate-900/60 border-white/10 opacity-85'
            }`}
          >
            <div className="flex items-center gap-2">
              {winner === 'p1' && <Crown className="w-5 h-5 text-amber-400 fill-amber-400" />}
              <span className="text-lg font-black text-cyan-300">اللاعب 1</span>
            </div>

            <div
              className={`w-36 h-36 sm:w-40 sm:h-40 rounded-full border-4 flex flex-col items-center justify-center ${
                winner === 'p1'
                  ? 'border-amber-400 bg-slate-950 shadow-[0_0_30px_rgba(251,191,36,0.35)]'
                  : 'border-cyan-500/40 bg-slate-950'
              }`}
            >
              <span className="text-4xl sm:text-5xl font-black text-white leading-none">
                {p1Acc}%
              </span>
              <div className="mt-2.5 flex items-center gap-1 px-3 py-0.5 rounded-full bg-slate-900 border border-amber-400/35 text-amber-300">
                <span className="text-[11px] font-bold text-slate-300">السرعة</span>
                <span className="text-xs sm:text-sm font-black font-mono">{formattedP1Time}</span>
              </div>
            </div>
          </div>

          {/* Player 2 */}
          <div
            className={`p-6 rounded-3xl flex flex-col items-center gap-4 border-2 transition-all ${
              winner === 'p2'
                ? 'bg-purple-950/40 border-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.28)]'
                : 'bg-slate-900/60 border-white/10 opacity-85'
            }`}
          >
            <div className="flex items-center gap-2">
              {winner === 'p2' && <Crown className="w-5 h-5 text-amber-400 fill-amber-400" />}
              <span className="text-lg font-black text-purple-300">اللاعب 2</span>
            </div>

            <div
              className={`w-36 h-36 sm:w-40 sm:h-40 rounded-full border-4 flex flex-col items-center justify-center ${
                winner === 'p2'
                  ? 'border-amber-400 bg-slate-950 shadow-[0_0_30px_rgba(251,191,36,0.35)]'
                  : 'border-purple-500/40 bg-slate-950'
              }`}
            >
              <span className="text-4xl sm:text-5xl font-black text-white leading-none">
                {p2Acc}%
              </span>
              <div className="mt-2.5 flex items-center gap-1 px-3 py-0.5 rounded-full bg-slate-900 border border-amber-400/35 text-amber-300">
                <span className="text-[11px] font-bold text-slate-300">السرعة</span>
                <span className="text-xs sm:text-sm font-black font-mono">{formattedP2Time}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="relative z-10 w-full grid grid-cols-2 gap-3">
          <button
            onClick={() => {
              soundEngine.playTargetActivate();
              onRetry();
            }}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 stroke-[3]" />
            <span>إعادة اللعب</span>
          </button>
          <button
            onClick={() => {
              soundEngine.playTargetActivate();
              onMenu();
            }}
            className="w-full py-3.5 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-black text-sm transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4 text-purple-400" />
            <span>القائمة الرئيسية</span>
          </button>
        </div>
      </div>
    </div>
  );
};
