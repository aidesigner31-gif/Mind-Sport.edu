import React, { useState } from 'react';
import { Award, RotateCcw, Trophy } from 'lucide-react';
import { getSymbolById } from './data';
import { CognitiveSymbolIcon } from './CognitiveSymbolIcon';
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

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-8">
      {/* Match Results Section */}
      {mode === 'results' && summary && (
        <div className="flex flex-col gap-6">
          {/* Winner Announcement Header */}
          <div className="rounded-2xl bg-[#0B1528] border border-[#EAB308]/50 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-[#1B1810] border border-[#EAB308] text-[#FDE047] flex items-center justify-center shrink-0">
                <Trophy className="w-7 h-7" />
              </div>
              <div>
                <div className="text-xs font-medium text-[#F59E0B] mb-1">
                  {CATEGORY_LABELS[summary.category]} ·{' '}
                  {summary.mode === 'competition' ? 'Two-Player Competition' : 'Single Player'} ·{' '}
                  {summary.difficulty.charAt(0).toUpperCase() + summary.difficulty.slice(1)}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
                  {summary.mode === 'single'
                    ? `${summary.player1.name} Completed ${summary.totalRounds} Rounds`
                    : summary.winnerId === 'draw'
                    ? 'Match Tied — Photo Finish'
                    : summary.winnerId === 1
                    ? `${summary.player1.name} Wins the Match`
                    : `${summary.player2?.name || 'Player 2'} Wins the Match`}
                </h2>
                <p className="text-sm text-slate-300 mt-1">
                  {summary.mode === 'single'
                    ? `Final score ${summary.player1.score} pts with ${getAccuracy(
                        summary.player1.correctCount,
                        summary.player1.attemptsCount
                      )}% accuracy.`
                    : `Decided across ${summary.totalRounds} synchronized rounds with millisecond reaction tracking.`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 w-full md:w-auto">
              {onPlayAgain && (
                <button
                  type="button"
                  onClick={onPlayAgain}
                  className="flex-1 md:flex-none px-5 py-2.5 rounded-xl bg-[#EAB308] hover:bg-[#FACC15] text-[#060D1F] font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
              )}
              {onSwitchCategory && (
                <button
                  type="button"
                  onClick={onSwitchCategory}
                  className="flex-1 md:flex-none px-5 py-2.5 rounded-xl bg-[#11203B] hover:bg-[#192D52] border border-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  All Categories
                </button>
              )}
            </div>
          </div>

          {/* Player Comparison KPI Strip */}
          {summary.mode === 'competition' && summary.player2 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[summary.player1, summary.player2].map((pl) => {
                const isChamp = summary.winnerId === pl.id;
                const avgMs =
                  pl.correctCount > 0 ? Math.round(pl.totalResponseMs / pl.correctCount) : null;
                return (
                  <div
                    key={pl.id}
                    className={`rounded-2xl p-6 bg-[#0B1528] border ${
                      isChamp
                        ? 'border-[#EAB308] shadow-[0_0_28px_rgba(234,179,8,0.16)]'
                        : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-full border-2 flex items-center justify-center font-display font-bold text-sm ${
                            isChamp
                              ? 'border-[#EAB308] text-[#FDE047] bg-[#1A1810]'
                              : 'border-slate-600 text-slate-200 bg-[#0E1B33]'
                          }`}
                        >
                          {pl.initials}
                        </div>
                        <div>
                          <div className="font-display text-lg font-bold text-white">{pl.name}</div>
                          <div
                            className={`text-xs font-medium ${
                              isChamp ? 'text-[#FBBF24]' : 'text-slate-400'
                            }`}
                          >
                            {isChamp ? 'Champion · 1st Place' : 'Runner-Up · 2nd Place'}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-slate-400">Final Score</div>
                        <div className="font-display text-3xl font-bold text-[#FDE047] tabular-nums">
                          {pl.score}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-3 text-left">
                      <div>
                        <div className="text-xs text-slate-400">Rounds Won</div>
                        <div className="font-mono-nums text-lg font-bold text-white tabular-nums mt-0.5">
                          {pl.roundsWon}/{summary.totalRounds}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Avg Time</div>
                        <div className="font-mono-nums text-lg font-bold text-white tabular-nums mt-0.5">
                          {formatMs(avgMs)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Fastest</div>
                        <div className="font-mono-nums text-lg font-bold text-white tabular-nums mt-0.5">
                          {formatMs(pl.fastestResponseMs)}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Accuracy</div>
                        <div className="font-mono-nums text-lg font-bold text-white tabular-nums mt-0.5">
                          {getAccuracy(pl.correctCount, pl.attemptsCount)}%
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Single Player 4-Column Performance Strip */
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5">
                <div className="text-xs text-slate-400">Final Score</div>
                <div className="font-display text-3xl font-bold text-[#FDE047] tabular-nums mt-1">
                  {summary.player1.score}
                </div>
              </div>
              <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5">
                <div className="text-xs text-slate-400">Avg Response Time</div>
                <div className="font-mono-nums text-3xl font-bold text-white tabular-nums mt-1">
                  {formatMs(
                    summary.player1.correctCount > 0
                      ? Math.round(summary.player1.totalResponseMs / summary.player1.correctCount)
                      : null
                  )}
                </div>
              </div>
              <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5">
                <div className="text-xs text-slate-400">Accuracy</div>
                <div className="font-mono-nums text-3xl font-bold text-white tabular-nums mt-1">
                  {getAccuracy(summary.player1.correctCount, summary.player1.attemptsCount)}%
                </div>
              </div>
              <div className="rounded-2xl bg-[#0B1528] border border-slate-800 p-5">
                <div className="text-xs text-slate-400">Fastest Reaction</div>
                <div className="font-mono-nums text-3xl font-bold text-white tabular-nums mt-1">
                  {formatMs(summary.player1.fastestResponseMs)}
                </div>
              </div>
            </div>
          )}

          {/* Round-by-Round Log */}
          <div className="rounded-2xl bg-[#0B1528] border border-slate-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">Round Breakdown</h3>
              <span className="text-xs text-slate-400 tabular-nums">
                {summary.rounds.length} rounds recorded
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400">
                    <th className="py-3 px-6 font-medium">Round</th>
                    <th className="py-3 px-6 font-medium">Target</th>
                    <th className="py-3 px-6 font-medium">Result</th>
                    <th className="py-3 px-6 font-medium text-right">Reaction Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {summary.rounds.map((r) => (
                    <tr key={r.roundNumber} className="hover:bg-[#0F1C34] transition-colors">
                      <td className="py-3 px-6 font-mono-nums text-slate-300 tabular-nums">
                        #{String(r.roundNumber).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-6 font-semibold text-white">
                        {r.targetType === 'symbol' ? (
                          <span className="inline-flex items-center gap-2">
                            <CognitiveSymbolIcon
                              symbolId={r.targetDisplay}
                              className="w-4 h-4 text-[#FBBF24]"
                            />
                            <span>{getSymbolById(r.targetDisplay).label}</span>
                          </span>
                        ) : (
                          <span className="font-mono-nums tabular-nums">{r.targetDisplay}</span>
                        )}
                      </td>
                      <td className="py-3 px-6">
                        <span
                          className={
                            r.winnerId
                              ? 'text-[#FDE047] font-medium'
                              : 'text-slate-400'
                          }
                        >
                          {r.winnerId ? r.winnerName : 'Time Expired'}
                        </span>
                      </td>
                      <td className="py-3 px-6 text-right font-mono-nums text-slate-200 tabular-nums">
                        {formatMs(r.responseMs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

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
                Top recorded Speed Digit performances ranked by score and response speed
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

        {mode === 'leaderboard' && onStartCompetition && (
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
