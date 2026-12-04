import React, { useEffect, useRef, useState } from 'react';
import { DIFFICULTY_SPECS, getSymbolById } from './data';
import { CognitiveSymbolIcon } from './CognitiveSymbolIcon';
import { ChallengeRound, SpeedDigitDifficulty, StartSignalStep } from './types';

interface CircularArenaProps {
  round: ChallengeRound | null;
  difficulty: SpeedDigitDifficulty;
  isPaused: boolean;
  countdown: StartSignalStep | null;
  roundElapsedMs: number;
  roundTimeLimitSec: number;
  roundBanner: {
    title: string;
    subtitle: string;
    tone: 'gold' | 'emerald' | 'rose' | 'neutral';
  } | null;
  /** Fired immediately when a player taps or clicks an orbiting number/symbol */
  onDirectSelectValue?: (value: string, itemId: string) => void;
  /** Temporarily highlights a wrongly tapped item in rose-red for crisp tactile feedback */
  wrongItemId?: string | null;
  /** Temporarily highlights an intermediate correct digit tap in emerald */
  correctItemId?: string | null;
  /** Smart Challenge flash phase: 'flash' shows center target only, 'active' hides target and orbits items */
  smartPhase?: 'flash' | 'active';
  /** Smart Challenge number round progress (e.g. "1" entered out of "12") */
  enteredSequence?: string;
  /** When set in Competition mode, this player already answered correctly and waits for the opponent */
  playerCompletedTimeMs?: number | null;
  /** Disables interaction (e.g. for AI Rival side in Competition) */
  interactionDisabled?: boolean;
  /** Accent rim color for Competition left/right player identity */
  playerAccent?: 'gold' | 'sky' | 'amber';
  /** Sizing variant: large solo full-stage vs dual side-by-side competition */
  sizeVariant?: 'large' | 'competition';
}

export const CircularArena: React.FC<CircularArenaProps> = ({
  round,
  difficulty,
  isPaused,
  countdown,
  roundElapsedMs,
  roundTimeLimitSec,
  roundBanner,
  onDirectSelectValue,
  wrongItemId = null,
  correctItemId = null,
  smartPhase = 'active',
  enteredSequence = '',
  playerCompletedTimeMs = null,
  interactionDisabled = false,
  playerAccent = 'gold',
  sizeVariant = 'large',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const anglesRef = useRef<number[]>([0, 0, 0]);
  const lastFrameRef = useRef<number | null>(null);
  const [targetHidden, setTargetHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const spec = DIFFICULTY_SPECS[difficulty];
  const ringCount = spec.rings;

  // Radius fractions (relative to arena diameter; max 50) engineered for zero overlap
  const ringRadiiPct =
    ringCount === 3
      ? [25.5, 36, 45.5]
      : [30.5, 43.2];

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Handle Memory Flash Lock visibility timer
  useEffect(() => {
    setTargetHidden(false);
    if (!round?.flashTargetMs || countdown !== null || isPaused || roundBanner) return;
    const timer = window.setTimeout(() => {
      setTargetHidden(true);
    }, round.flashTargetMs);
    return () => window.clearTimeout(timer);
  }, [round?.roundNumber, round?.flashTargetMs, countdown, isPaused, roundBanner]);

  // Position all orbiting nodes cleanly via compositor-only transform
  const updateNodePositions = () => {
    const el = containerRef.current;
    if (!el || !round) return;
    const size = el.clientWidth;
    if (size === 0) return;

    for (const item of round.items) {
      const node = nodeRefs.current[item.id];
      if (!node) continue;
      const rPct = ringRadiiPct[item.ringIndex] ?? ringRadiiPct[ringRadiiPct.length - 1];
      const radiusPx = (size * rPct) / 100;
      const deg = item.angleOffsetDeg + (anglesRef.current[item.ringIndex] ?? 0);
      const rad = (deg * Math.PI) / 180;
      const x = Math.cos(rad) * radiusPx;
      const y = Math.sin(rad) * radiusPx;
      node.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0)`;
    }
  };

  // Continuous 60fps circular orbital animation
  useEffect(() => {
    if (!round) return;
    updateNodePositions();

    let rafId = 0;
    lastFrameRef.current = null;

    const tick = (now: number) => {
      if (lastFrameRef.current !== null && !isPaused && countdown === null && !roundBanner) {
        const dtSec = Math.min(0.05, (now - lastFrameRef.current) / 1000);
        const speedFactor = reducedMotion ? 0.15 : 1;
        for (let i = 0; i < ringCount; i++) {
          const speed = (spec.ringSpeedsDegPerSec[i] ?? 20) * speedFactor;
          anglesRef.current[i] = ((anglesRef.current[i] ?? 0) + speed * dtSec) % 360;
        }
      }
      lastFrameRef.current = now;
      updateNodePositions();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    const resizeObserver = new ResizeObserver(() => updateNodePositions());
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [round, difficulty, isPaused, countdown, roundBanner, reducedMotion, ringCount, smartPhase]);

  const isSmartMode = round?.category === 'smart';
  const isSmartFlashing = isSmartMode && smartPhase === 'flash';
  const isSmartShape = isSmartMode && round?.smartKind === 'shape';
  const isSmartNumber = isSmartMode && round?.smartKind !== 'shape';

  const progressRatio = Math.max(
    0,
    Math.min(1, 1 - roundElapsedMs / (roundTimeLimitSec * 1000))
  );
  const ringCircumference = 2 * Math.PI * 46;
  const strokeDashoffset = isSmartFlashing ? 0 : ringCircumference * (1 - progressRatio);

  const isDualSignal = false;
  const isOddSignal = false;
  const isImageMode = round?.category === 'image';

  const isLarge = sizeVariant === 'large';

  // Viewport-height-aware exact 1:1 circular dimensions so the full golden circle fits unclipped on all screens
  const containerSizeClass =
    sizeVariant === 'competition'
      ? 'w-[min(86vw,380px)] h-[min(86vw,380px)] lg:w-[min(43vw,calc(100vh-175px),500px)] lg:h-[min(43vw,calc(100vh-175px),500px)] shrink-0 aspect-square'
      : 'w-[min(92vw,calc(100vh-120px),620px)] h-[min(92vw,calc(100vh-120px),620px)] min-w-[300px] min-h-[300px] shrink-0 aspect-square';

  const nodeSizeClass =
    ringCount === 3
      ? isDualSignal
        ? 'w-12 h-11 text-xs'
        : isLarge
        ? 'w-11 h-11 sm:w-12 sm:h-12 text-base sm:text-lg'
        : 'w-9 h-9 sm:w-10 sm:h-10 text-sm sm:text-base'
      : isDualSignal
      ? 'w-14 h-12 sm:w-16 sm:h-14 text-xs'
      : isLarge
      ? 'w-13 h-13 sm:w-16 sm:h-16 text-xl sm:text-2xl'
      : 'w-11 h-11 sm:w-12 sm:h-12 text-base sm:text-lg';

  const centerCircleClass = isLarge
    ? 'w-32 h-32 sm:w-40 sm:h-40'
    : 'w-24 h-24 sm:w-28 sm:h-28';

  const outerBorderClass =
    playerAccent === 'sky'
      ? 'border-sky-400/55 shadow-[0_0_60px_rgba(6,13,31,0.95),0_0_28px_rgba(56,189,248,0.14),inset_0_0_50px_rgba(56,189,248,0.06)]'
      : playerAccent === 'amber'
      ? 'border-[#F59E0B]/55 shadow-[0_0_60px_rgba(6,13,31,0.95),0_0_28px_rgba(245,158,11,0.14),inset_0_0_50px_rgba(245,158,11,0.06)]'
      : 'border-[#EAB308]/50 shadow-[0_0_70px_rgba(6,13,31,0.95),0_0_36px_rgba(234,179,8,0.14),inset_0_0_60px_rgba(234,179,8,0.07)]';

  const tickAngles = Array.from({ length: 24 }, (_, i) => i * 15);

  return (
    <div className="relative flex flex-col items-center justify-center select-none touch-none">
      {/* Main Circular Playing Field */}
      <div
        ref={containerRef}
        className={`relative ${containerSizeClass} rounded-full bg-[#071022] border-2 ${outerBorderClass} overflow-hidden`}
      >
        {/* Concentric reference rings, precision degree ticks & radial crosshairs */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="sd-arena-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(234,179,8,0.12)" />
              <stop offset="45%" stopColor="rgba(234,179,8,0.03)" />
              <stop offset="100%" stopColor="rgba(6,13,31,0)" />
            </radialGradient>
          </defs>

          {/* Subtle golden core radial aura */}
          <circle cx="50" cy="50" r="49" fill="url(#sd-arena-glow)" />

          {/* Crosshair guide axes */}
          <line x1="50" y1="3" x2="50" y2="97" stroke="rgba(234,179,8,0.08)" strokeWidth="0.25" />
          <line x1="3" y1="50" x2="97" y2="50" stroke="rgba(234,179,8,0.08)" strokeWidth="0.25" />

          {/* Precision perimeter ticks */}
          {tickAngles.map((deg) => {
            const isMajor = deg % 90 === 0;
            const rad = (deg * Math.PI) / 180;
            const rOuter = 49.2;
            const rInner = isMajor ? 47.0 : 48.0;
            return (
              <line
                key={`tick-${deg}`}
                x1={50 + Math.cos(rad) * rInner}
                y1={50 + Math.sin(rad) * rInner}
                x2={50 + Math.cos(rad) * rOuter}
                y2={50 + Math.sin(rad) * rOuter}
                stroke={isMajor ? 'rgba(234,179,8,0.55)' : 'rgba(234,179,8,0.22)'}
                strokeWidth={isMajor ? '0.45' : '0.25'}
              />
            );
          })}

          {/* Outer perimeter gold ring */}
          <circle
            cx="50"
            cy="50"
            r="49.2"
            fill="none"
            stroke="rgba(234,179,8,0.38)"
            strokeWidth="0.4"
          />

          {/* Orbital track rings */}
          {ringRadiiPct.map((rPct, idx) => (
            <circle
              key={`track-${idx}`}
              cx="50"
              cy="50"
              r={rPct}
              fill="none"
              stroke={idx === 0 ? 'rgba(234,179,8,0.42)' : 'rgba(234,179,8,0.24)'}
              strokeWidth="0.38"
              strokeDasharray={idx % 2 === 1 ? '1.8 1.6' : undefined}
            />
          ))}

          {/* Live Round Countdown Progress Ring around the perimeter */}
          {countdown === null && !roundBanner && round && (
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke={
                isSmartFlashing
                  ? '#F59E0B'
                  : progressRatio < 0.25
                  ? '#F97316'
                  : '#EAB308'
              }
              strokeWidth="0.75"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 50 50)"
              opacity="0.82"
            />
          )}
        </svg>

        {/* Orbiting Targets (Direct Tap / Click Interaction) */}
        {round && countdown === null && !isSmartFlashing && (
          <div className={`absolute inset-0 transition-opacity duration-200 ${playerCompletedTimeMs !== null && !roundBanner ? 'opacity-45' : 'opacity-100'}`}>
            {round.items.map((item) => {
              const showReveal = (Boolean(roundBanner) || playerCompletedTimeMs !== null) && item.isTarget;
              const isStepCorrect = correctItemId === item.id;
              const isWrongTap = wrongItemId === item.id;
              const isClickable =
                Boolean(onDirectSelectValue) &&
                !interactionDisabled &&
                playerCompletedTimeMs === null &&
                !isPaused &&
                !roundBanner;

              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    nodeRefs.current[item.id] = el;
                  }}
                  type="button"
                  disabled={!isClickable}
                  onPointerDown={(e) => {
                    if (isClickable && onDirectSelectValue) {
                      e.preventDefault();
                      onDirectSelectValue(item.value, item.id);
                    }
                  }}
                  onClick={(e) => {
                    // Keyboard accessibility (Enter / Space trigger detail === 0)
                    if (e.detail === 0 && isClickable && onDirectSelectValue) {
                      onDirectSelectValue(item.value, item.id);
                    }
                  }}
                  style={{
                    top: '50%',
                    left: '50%',
                    willChange: 'transform',
                  }}
                  className={`absolute ${nodeSizeClass} rounded-full flex items-center justify-center font-display font-bold tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#EAB308] ${
                    isClickable
                      ? 'cursor-pointer hover:border-[#FACC15] hover:bg-[#172B4F] active:bg-[#1E3560]'
                      : 'cursor-default'
                  } ${
                    showReveal || isStepCorrect
                      ? 'bg-[#112A22] border-2 border-emerald-400 text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.6)] z-20'
                      : isWrongTap
                      ? 'bg-[#2B121B] border-2 border-rose-500 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.55)] z-10'
                      : 'bg-[#0C1A33] border border-[#EAB308]/40 text-white shadow-[0_3px_14px_rgba(2,6,23,0.78)]'
                  }`}
                  aria-label={
                    isImageMode || isOddSignal || isSmartShape
                      ? getSymbolById(item.value).label
                      : isDualSignal
                      ? `${getSymbolById(item.secondaryValue || '').label} ${item.value}`
                      : `Number ${item.value}`
                  }
                >
                  {isDualSignal && item.secondaryValue ? (
                    <div className="flex flex-col items-center justify-center leading-none gap-0.5">
                      <CognitiveSymbolIcon
                        symbolId={item.secondaryValue}
                        className={isLarge ? 'w-4 h-4 sm:w-5 sm:h-5 text-[#FBBF24]' : 'w-3.5 h-3.5 text-[#FBBF24]'}
                      />
                      <span className={isLarge ? 'text-xs sm:text-sm font-bold text-white tabular-nums' : 'text-[11px] font-bold text-white tabular-nums'}>
                        {item.value}
                      </span>
                    </div>
                  ) : isImageMode || isOddSignal || isSmartShape ? (
                    <CognitiveSymbolIcon
                      symbolId={item.value}
                      className={
                        ringCount === 3
                          ? 'w-5 h-5 sm:w-6 sm:h-6'
                          : isLarge
                          ? 'w-6 h-6 sm:w-8 sm:h-8'
                          : 'w-5 h-5 sm:w-6 sm:h-6'
                      }
                    />
                  ) : (
                    <span>{item.value}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Central Focal Target Circle — Dominant Visual Anchor */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
          <div
            className={`${centerCircleClass} rounded-full flex flex-col items-center justify-center text-center px-2 transition-all duration-150 ${
              countdown === 'go'
                ? 'scale-105 bg-[#0B1E1A] border-2 border-emerald-400 shadow-[0_0_40px_rgba(16,185,129,0.55)]'
                : countdown !== null
                ? 'scale-95 bg-[#101829] border-2 border-amber-400/80 shadow-[0_0_28px_rgba(245,158,11,0.3)]'
                : roundBanner?.tone === 'gold'
                ? 'bg-[#171813] border-2 border-[#F59E0B] shadow-[0_0_36px_rgba(245,158,11,0.45)]'
                : roundBanner?.tone === 'emerald' || (!roundBanner && playerCompletedTimeMs !== null)
                ? 'bg-[#0B1E1A] border-2 border-emerald-400 shadow-[0_0_32px_rgba(16,185,129,0.4)]'
                : roundBanner?.tone === 'rose'
                ? 'bg-[#201118] border-2 border-rose-400 shadow-[0_0_32px_rgba(244,63,94,0.4)]'
                : 'bg-[#09152B] border-2 border-[#EAB308] shadow-[0_0_36px_rgba(234,179,8,0.34)]'
            }`}
          >
            {countdown !== null ? (
              <div className="flex flex-col items-center justify-center gap-2">
                <div className="flex items-center gap-2" aria-hidden="true">
                  {[0, 1, 2].map((dotIdx) => {
                    const isLit =
                      countdown === 'go'
                        ? true
                        : countdown === 'set'
                        ? dotIdx <= 1
                        : dotIdx === 0;
                    const litColor =
                      countdown === 'go'
                        ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.95)]'
                        : countdown === 'set'
                        ? 'bg-[#FACC15] shadow-[0_0_10px_rgba(250,204,21,0.9)]'
                        : 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]';
                    return (
                      <span
                        key={dotIdx}
                        className={`rounded-full transition-all duration-150 ${
                          isLarge ? 'w-3 h-3' : 'w-2.5 h-2.5'
                        } ${isLit ? litColor : 'bg-slate-700/80'}`}
                      />
                    );
                  })}
                </div>
                <span
                  className={`font-display font-extrabold tracking-widest uppercase leading-none ${
                    countdown === 'go'
                      ? `${isLarge ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'} text-emerald-300`
                      : countdown === 'set'
                      ? `${isLarge ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'} text-[#FDE047]`
                      : `${isLarge ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'} text-amber-300`
                  }`}
                >
                  {countdown === 'go' ? 'GO!' : countdown === 'set' ? 'SET' : 'READY'}
                </span>
              </div>
            ) : roundBanner ? (
              <>
                <span
                  className={`text-[11px] font-semibold leading-tight mb-1 ${
                    roundBanner.tone === 'gold'
                      ? 'text-[#FBBF24]'
                      : roundBanner.tone === 'emerald'
                      ? 'text-emerald-300'
                      : roundBanner.tone === 'rose'
                      ? 'text-rose-300'
                      : 'text-slate-300'
                  }`}
                >
                  {roundBanner.title}
                </span>
                <span className="font-mono-nums text-base sm:text-lg font-bold text-white tabular-nums leading-tight">
                  {roundBanner.subtitle}
                </span>
              </>
            ) : playerCompletedTimeMs !== null ? (
              <>
                <span className="text-[11px] font-semibold text-emerald-300 tracking-wide mb-0.5">
                  Answered
                </span>
                <span className="font-mono-nums text-xl sm:text-2xl font-bold text-white tabular-nums leading-none">
                  {(playerCompletedTimeMs / 1000).toFixed(2)}s
                </span>
              </>
            ) : round ? (
              <>
                <span className="text-[11px] font-medium text-[#F59E0B] tracking-wide mb-1">
                  {isSmartMode
                    ? isSmartFlashing
                      ? 'Target'
                      : 'Recall'
                    : isDualSignal
                    ? 'Find Symbol'
                    : isOddSignal
                    ? 'Spot Unique'
                    : targetHidden
                    ? 'Recall Target'
                    : 'Target'}
                </span>

                {isSmartMode && !isSmartFlashing ? (
                  isSmartNumber && round.targetValue.length > 1 ? (
                    <div className="flex items-center justify-center gap-2">
                      {Array.from({ length: round.targetValue.length }).map((_, idx) => {
                        const digit = enteredSequence[idx];
                        return (
                          <span
                            key={idx}
                            className={`font-display font-bold tabular-nums leading-none ${
                              isLarge ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
                            } ${digit ? 'text-emerald-300' : 'text-slate-500'}`}
                          >
                            {digit ?? '·'}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="font-display text-3xl font-bold text-slate-400 tracking-widest">
                      ?
                    </span>
                  )
                ) : !isSmartMode && targetHidden ? (
                  <span className="font-display text-2xl font-bold text-slate-400 tracking-widest">
                    ?
                  </span>
                ) : isImageMode || isSmartShape ? (
                  <div className="flex flex-col items-center gap-1">
                    <CognitiveSymbolIcon
                      symbolId={round.targetValue}
                      className={isLarge ? 'w-11 h-11 sm:w-12 sm:h-12 text-white' : 'w-9 h-9 sm:w-10 sm:h-10 text-white'}
                    />
                    <span className="text-xs font-medium text-slate-300">
                      {round.targetDisplay}
                    </span>
                  </div>
                ) : isDualSignal ? (
                  <div className="flex flex-col items-center gap-1">
                    <CognitiveSymbolIcon
                      symbolId={round.targetDisplay}
                      className={isLarge ? 'w-11 h-11 sm:w-12 sm:h-12 text-[#FDE047]' : 'w-9 h-9 sm:w-10 sm:h-10 text-[#FDE047]'}
                    />
                    <span className="text-xs font-medium text-slate-300">
                      {getSymbolById(round.targetDisplay).label}
                    </span>
                  </div>
                ) : isOddSignal ? (
                  <span className="font-display text-base sm:text-lg font-bold text-white leading-tight">
                    1× Only
                  </span>
                ) : (
                  <span
                    className={`font-display font-bold text-white tabular-nums leading-none ${
                      isLarge ? 'text-5xl sm:text-6xl' : 'text-4xl sm:text-5xl'
                    }`}
                  >
                    {round.targetDisplay}
                  </span>
                )}
              </>
            ) : (
              <span className="font-display text-sm font-semibold text-slate-400">Standby</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
