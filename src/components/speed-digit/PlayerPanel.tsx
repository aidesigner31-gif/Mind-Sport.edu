import React from 'react';
import { Check, CornerDownLeft, Delete, Trophy, X } from 'lucide-react';
import { getSymbolById } from './data';
import { CognitiveSymbolIcon } from './CognitiveSymbolIcon';
import { PlayerMatchState } from './types';

interface PlayerPanelProps {
  player: PlayerMatchState;
  side: 'left' | 'right' | 'center';
  inputType: 'keypad' | 'symbol-pad';
  symbolOptions?: string[];
  disabled: boolean;
  isLeading?: boolean;
  liveElapsedMs?: number;
  onDigitPress: (digit: string) => void;
  onClear: () => void;
  onBackspace: () => void;
  onSubmit: () => void;
  onSymbolSelect: (symbolId: string) => void;
  keyboardHint?: string;
}

const STATUS_META: Record<
  PlayerMatchState['status'],
  { label: string; className: string; icon?: 'check' | 'x' | 'trophy' }
> = {
  idle: { label: 'Standby', className: 'text-slate-400' },
  ready: { label: 'Ready', className: 'text-[#FBBF24]' },
  playing: { label: 'Active', className: 'text-slate-200' },
  correct: { label: 'Correct', className: 'text-emerald-400', icon: 'check' },
  incorrect: { label: 'Try Again', className: 'text-rose-400', icon: 'x' },
  winner: { label: 'Round Winner', className: 'text-[#FDE047]', icon: 'trophy' },
};

export const PlayerPanel: React.FC<PlayerPanelProps> = ({
  player,
  side,
  inputType,
  symbolOptions = [],
  disabled,
  isLeading = false,
  liveElapsedMs,
  onDigitPress,
  onClear,
  onBackspace,
  onSubmit,
  onSymbolSelect,
  keyboardHint,
}) => {
  const statusInfo = STATUS_META[player.status];
  const isLeft = side === 'left';
  const isRight = side === 'right';
  const isCenter = side === 'center';

  const sideBorderAccent =
    player.status === 'winner' || isLeading
      ? 'border-[#EAB308]/70 shadow-[0_0_28px_rgba(234,179,8,0.14)]'
      : player.status === 'correct'
      ? 'border-emerald-400/60'
      : player.status === 'incorrect'
      ? 'border-rose-400/60'
      : 'border-slate-700/60';

  const avatarRingClass = isLeft
    ? 'border-sky-400/70 text-sky-200 bg-sky-950/50'
    : isRight
    ? 'border-[#F59E0B]/70 text-amber-200 bg-amber-950/40'
    : 'border-[#EAB308]/70 text-[#FDE047] bg-[#161A26]';

  const displayTimeSec =
    player.lastResponseMs !== null
      ? `${(player.lastResponseMs / 1000).toFixed(2)}s`
      : liveElapsedMs !== undefined && !disabled
      ? `${(liveElapsedMs / 1000).toFixed(2)}s`
      : '0.00s';

  const accuracyPct =
    player.attemptsCount > 0
      ? Math.round((player.correctCount / player.attemptsCount) * 100)
      : 100;

  return (
    <section
      aria-label={`${player.name} Control Panel`}
      className={`w-full rounded-2xl bg-[#0B1528] border ${sideBorderAccent} p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors duration-200`}
    >
      {/* Player Header (Hidden in center single-player compact dock when rendered separately) */}
      {!isCenter && (
        <div className="flex flex-col gap-3 pb-3.5 border-b border-slate-800">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-display text-sm font-bold shrink-0 ${avatarRingClass}`}
              >
                {player.initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-base font-semibold text-white truncate">
                    {player.name}
                  </h3>
                  {isLeading && (
                    <span className="text-xs font-semibold text-[#FBBF24] whitespace-nowrap shrink-0">
                      · Leader
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-400 flex items-center gap-1.5">
                  <span>{isLeft ? 'Left Arena' : 'Right Arena'}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-medium inline-flex items-center gap-1 ${statusInfo.className}`}>
                    {statusInfo.icon === 'check' && <Check className="w-3.5 h-3.5" />}
                    {statusInfo.icon === 'x' && <X className="w-3.5 h-3.5" />}
                    {statusInfo.icon === 'trophy' && <Trophy className="w-3.5 h-3.5" />}
                    {statusInfo.label}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-xs text-slate-400">Score</div>
              <div className="font-display text-2xl font-bold text-[#FDE047] tabular-nums leading-tight">
                {player.score}
              </div>
            </div>
          </div>

          {/* Unboxed telemetry line with typographic separators */}
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono-nums tabular-nums">
            <span>Wins: {player.roundsWon}</span>
            <span aria-hidden="true" className="text-slate-600">
              /
            </span>
            <span>Time: {displayTimeSec}</span>
            <span aria-hidden="true" className="text-slate-600">
              /
            </span>
            <span>Acc: {accuracyPct}%</span>
          </div>
        </div>
      )}

      {/* Input Area */}
      {inputType === 'keypad' ? (
        <div className="flex flex-col gap-3">
          {/* Numeric Input Readout */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#060E1D] border border-slate-700/80">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
                {isCenter ? 'Your Entry' : 'Input'}
              </span>
              {isCenter && (
                <span className={`text-[11px] font-medium inline-flex items-center gap-1 ${statusInfo.className}`}>
                  {statusInfo.icon === 'check' && <Check className="w-3 h-3" />}
                  {statusInfo.icon === 'x' && <X className="w-3 h-3" />}
                  {statusInfo.icon === 'trophy' && <Trophy className="w-3 h-3" />}
                  {statusInfo.label}
                </span>
              )}
            </div>
            <span className="font-display text-3xl sm:text-4xl font-bold text-white tabular-nums tracking-wider min-h-[2.25rem] flex items-center">
              {player.inputValue || '—'}
            </span>
            <button
              type="button"
              onClick={onBackspace}
              disabled={disabled || !player.inputValue}
              aria-label="Backspace"
              className="p-2.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 transition-colors cursor-pointer"
            >
              <Delete className="w-4 h-4" />
            </button>
          </div>

          {/* Numeric Keypad 1-9, Clear, 0, Submit */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={disabled}
                onClick={() => onDigitPress(digit)}
                className={`${
                  isCenter ? 'min-h-[54px] sm:min-h-[58px] text-2xl' : 'min-h-[48px] sm:min-h-[52px] text-xl'
                } rounded-xl bg-[#11203B] hover:bg-[#192D52] active:scale-[0.97] border border-slate-700/70 hover:border-[#EAB308]/60 text-white font-display font-bold tabular-nums transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-[#EAB308]`}
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              disabled={disabled || !player.inputValue}
              onClick={onClear}
              className={`${
                isCenter ? 'min-h-[54px] sm:min-h-[58px]' : 'min-h-[48px] sm:min-h-[52px]'
              } rounded-xl bg-[#0F1B33] hover:bg-slate-800 active:scale-[0.97] border border-slate-700/70 text-slate-300 hover:text-white text-sm font-semibold transition-all duration-150 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap`}
            >
              Clear
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => onDigitPress('0')}
              className={`${
                isCenter ? 'min-h-[54px] sm:min-h-[58px] text-2xl' : 'min-h-[48px] sm:min-h-[52px] text-xl'
              } rounded-xl bg-[#11203B] hover:bg-[#192D52] active:scale-[0.97] border border-slate-700/70 hover:border-[#EAB308]/60 text-white font-display font-bold tabular-nums transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-[#EAB308]`}
            >
              0
            </button>

            <button
              type="button"
              disabled={disabled || !player.inputValue}
              onClick={onSubmit}
              className={`${
                isCenter ? 'min-h-[54px] sm:min-h-[58px]' : 'min-h-[48px] sm:min-h-[52px]'
              } rounded-xl bg-[#EAB308] hover:bg-[#FACC15] active:scale-[0.97] text-[#060D1F] text-sm font-bold flex items-center justify-center gap-1.5 transition-all duration-150 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap`}
            >
              <span>Enter</span>
              <CornerDownLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Symbol Selector Pad for Image Challenge & Smart Odd-Signal */
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Select matching symbol</span>
            <span className="font-mono-nums">{symbolOptions.length} options</span>
          </div>
          <div
            className={`grid gap-2 ${
              isCenter ? 'grid-cols-4' : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-2'
            }`}
          >
            {symbolOptions.map((symId) => {
              const sym = getSymbolById(symId);
              return (
                <button
                  key={symId}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSymbolSelect(symId)}
                  className="min-h-[58px] px-3 py-2.5 rounded-xl bg-[#11203B] hover:bg-[#192D52] active:scale-[0.97] border border-slate-700/70 hover:border-[#EAB308]/70 text-white flex flex-col items-center justify-center gap-1 transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-2 focus-visible:outline-[#EAB308]"
                >
                  <CognitiveSymbolIcon symbolId={symId} className="w-5 h-5 text-[#FDE047]" />
                  <span className="text-[11px] font-medium text-slate-200 whitespace-nowrap">
                    {sym.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {keyboardHint && (
        <div className="text-[11px] text-slate-400 text-center pt-1">{keyboardHint}</div>
      )}
    </section>
  );
};
