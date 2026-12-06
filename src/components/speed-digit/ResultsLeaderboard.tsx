import React, { useState } from 'react';
import { Award, Medal, RotateCcw, Sparkles, Target, Trophy, Zap } from 'lucide-react';
import { LeaderboardEntry, MatchSummary, SpeedDigitCategory } from './types';

interface ResultsLeaderboardProps {
  mode: 'results' | 'leaderboard';
  summary?: MatchSummary | null;
  leaderboard: LeaderboardEntry[];
  onPlayAgain?: () => void;
  onSwitchCategory?: () => void;
  onStartCompetition?: () => void;
}

const CATEGORY_LABELS: Record<SpeedDigitCategory, string> = {
  number: 'Number Challenge',
  image: 'Image Challenge',
  smart: 'Smart Challenge',
};

export const ResultsLeaderboard: React.FC<ResultsLeaderboardProps> = ({
  mode,
  summary,
  leaderboard,
  onPlayAgain,
  onSwitchCategory,
  onStartCompetition,
}) => {
  const [filterCategory, setFilterCategory] = useState<'all' | SpeedDigitCategory>('all');

  const filteredBoard =
    filterCategory === 'all'
      ? leaderboard
      : leaderboard.filter((entry) => entry.category === filterCategory);

  const formatMs = (ms: number | null | undefined) => {
    if (!ms || !Number.isFinite(ms)) return '—';
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getAccuracy = (correct: number, attempts: number) =>
    attempts > 0 ? Math.round((correct / attempts) * 100) : 0;

  if (mode === 'results' && summary) {
    const isCompetition = summary.mode === 'competition' && Boolean(summary.player2);
    const players = isCompetition && summary.player2
      ? [summary.player1, summary.player2]
      : [summary.player1];

    return (
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1 flex flex-col items-center justify-center gap-8 select-none">
        {/* Split-Screen Left & Right (Competition) or Centered Hero (Single) */}
        <div
          className={`w-full grid gap-6 items-stretch ${
            isCompetition ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 max-w-md mx-auto'
          }`}
        >
          {players.map((pl) => {
            const isWinner =
              !isCompetition || summary.winnerId === pl.id || summary.winnerId === 'draw';
            const accuracy = getAccuracy(pl.correctCount, pl.attemptsCount);
            const avgMs =
              pl.correctCount > 0 ? Math.round(pl.totalResponseMs / pl.correctCount) : null;
            const isLeft = pl.id === 1;

            return (
              <div
                key={pl.id}
                className={`relative rounded-3xl p-8 sm:p-10 flex flex-col items-center justify-center text-center overflow-hidden transition-all duration-300 ${
                  isWinner
                    ? 'bg-gradient-to-b from-[#1A1A14] via-[#0E182E] to-[#081122] border-2 border-[#EAB308] shadow-[0_0_65px_rgba(234,179,8,0.28)] scale-[1.01]'
                    : 'bg-[#0B1528]/85 border border-slate-800/90 opacity-80'
                }`}
              >
                {/* Celebratory Radiant Spotlight Behind Trophy for Winner */}
                {isWinner && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full bg-[#EAB308]/20 blur-3xl"
                    />
                    <Sparkles
                      aria-hidden="true"
                      className="pointer-events-none absolute top-6 right-7 w-6 h-6 text-[#FDE047] animate-pulse"
                    />
                    <Sparkles
                      aria-hidden="true"
                      className="pointer-events-none absolute top-10 left-8 w-5 h-5 text-[#F59E0B] animate-pulse"
                    />
                  </>
                )}

                {/* Large Trophy on Winner Side | Calm Medal Emblem on Non-Winner Side */}
                <div className="relative z-10 mb-5 flex items-center justify-center">
                  {isWinner ? (
                    <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-b from-[#FDE047]/25 via-[#EAB308]/15 to-[#0B1528] border-2 border-[#FACC15] shadow-[0_0_45px_rgba(250,204,21,0.45)] flex items-center justify-center animate-bounce">
                      <Trophy className="w-14 h-14 sm:w-16 sm:h-16 text-[#FDE047] drop-shadow-[0_0_18px_rgba(250,204,21,0.85)]" />
                    </div>
                  ) : (
                    <div
                      className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 flex items-center justify-center ${
                        isLeft
                          ? 'border-sky-500/40 bg-sky-950/30 text-sky-300'
                          : 'border-slate-700 bg-slate-900/60 text-slate-400'
                      }`}
                    >
                      <Medal className="w-11 h-11 sm:w-12 sm:h-12 opacity-75" />
                    </div>
                  )}
                </div>

                {/* Short Player Name Only */}
                <h2
                  className={`relative z-10 font-display text-2xl sm:text-3xl font-bold tracking-tight mb-6 ${
                    isWinner ? 'text-white' : 'text-slate-300'
                  }`}
                >
                  {pl.name}
                </h2>

                {/* Two Compact Iconic Metrics Directly Below Trophy: Accuracy (%) & Speed (s) */}
                <div className="relative z-10 w-full grid grid-cols-2 gap-3.5">
                  <div
                    className={`rounded-2xl px-4 py-4 flex flex-col items-center justify-center gap-1.5 border ${
                      isWinner
                        ? 'bg-[#071022]/90 border-[#EAB308]/40'
                        : 'bg-[#071022]/70 border-slate-800'
                    }`}
                    aria-label={`Accuracy ${accuracy}%`}
                  >
                    <Target className="w-6 h-6 text-emerald-400" />
                    <span className="font-mono-nums text-3xl sm:text-4xl font-bold text-white tabular-nums leading-none">
                      {accuracy}%
                    </span>
                  </div>

                  <div
                    className={`rounded-2xl px-4 py-4 flex flex-col items-center justify-center gap-1.5 border ${
                      isWinner
                        ? 'bg-[#071022]/90 border-[#EAB308]/40'
                        : 'bg-[#071022]/70 border-slate-800'
                    }`}
                    aria-label={`Speed ${formatMs(avgMs)}`}
                  >
                    <Zap className="w-6 h-6 text-[#FACC15]" />
                    <span className="font-mono-nums text-3xl sm:text-4xl font-bold text-white tabular-nums leading-none">
                      {formatMs(avgMs)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Clean Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          {onPlayAgain && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="px-7 py-3 rounded-xl bg-[#EAB308] hover:bg-[#FACC15] text-[#060D1F] font-display font-bold text-base flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(234,179,8,0.3)] transition-all active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
          )}
          {onSwitchCategory && (
            <button
              type="button"
              onClick={onSwitchCategory}
              className="px-6 py-3 rounded-xl bg-[#11203B] hover:bg-[#192D52] border border-slate-700 text-white font-semibold text-base transition-all active:scale-95 cursor-pointer whitespace-nowrap"
            >
              All Categories
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-8">
      {/* Official Competition Leaderboard */}
      <div className="rounded-2xl bg-[#0B1528] border border-slate-800 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-[#EAB308]" />
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Competition Leaderboard
              </h3>
              <p className="text-xs text-slate-400">
                Top recorded Vision performances ranked by score and response speed
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#060E1D] border border-slate-800 self-start sm:self-auto">
            {(['all', 'number', 'image', 'smart'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  filterCategory === cat
                    ? 'bg-[#EAB308] text-[#060D1F] font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {cat === 'all'
                  ? 'All'
                  : cat === 'number'
                  ? 'Number'
                  : cat === 'image'
                  ? 'Image'
                  : 'Smart'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3.5 px-6 font-medium">Rank</th>
                <th className="py-3.5 px-6 font-medium">Player</th>
                <th className="py-3.5 px-6 font-medium">Category</th>
                <th className="py-3.5 px-6 font-medium">Difficulty</th>
                <th className="py-3.5 px-6 font-medium text-right">Avg Time</th>
                <th className="py-3.5 px-6 font-medium text-right">Accuracy</th>
                <th className="py-3.5 px-6 font-medium text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredBoard.map((entry, idx) => {
                const isFirst = idx === 0;
                return (
                  <tr
                    key={entry.id}
                    className={
                      isFirst
                        ? 'bg-[#171813]/70 hover:bg-[#1C1C14]'
                        : 'hover:bg-[#0F1C34] transition-colors'
                    }
                  >
                    <td className="py-3.5 px-6 font-mono-nums font-bold tabular-nums">
                      <span className={isFirst ? 'text-[#FDE047]' : 'text-slate-400'}>
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full border flex items-center justify-center font-display text-xs font-bold shrink-0 ${
                            isFirst
                              ? 'border-[#EAB308] text-[#FDE047] bg-[#1E1A0F]'
                              : 'border-slate-700 text-slate-200 bg-[#0E1B33]'
                          }`}
                        >
                          {entry.initials}
                        </div>
                        <div>
                          <div className="font-semibold text-white">{entry.playerName}</div>
                          <div className="text-xs text-slate-400">
                            {entry.mode === 'competition' ? 'Competition' : 'Single Player'} ·{' '}
                            {entry.dateLabel}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-slate-300">
                      {CATEGORY_LABELS[entry.category]}
                    </td>
                    <td className="py-3.5 px-6 text-slate-300 capitalize">{entry.difficulty}</td>
                    <td className="py-3.5 px-6 text-right font-mono-nums text-slate-200 tabular-nums">
                      {formatMs(entry.avgResponseMs)}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono-nums text-slate-200 tabular-nums">
                      {entry.accuracyPercent}%
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono-nums font-bold text-[#FDE047] tabular-nums">
                      {entry.score}
                    </td>
                  </tr>
                );
              })}
              {filteredBoard.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400 text-sm">
                    No records in this category yet. Complete a match to post the first score.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {onStartCompetition && (
          <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-end">
            <button
              type="button"
              onClick={onStartCompetition}
              className="px-5 py-2.5 rounded-xl bg-[#EAB308] hover:bg-[#FACC15] text-[#060D1F] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Launch Competition
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
