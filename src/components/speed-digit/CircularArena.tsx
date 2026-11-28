import React, { useEffect, useRef, useState } from 'react';
import { DIFFICULTY_SPECS, getSymbolById } from './data';
import { CognitiveSymbolIcon } from './CognitiveSymbolIcon';
import { ChallengeRound, SpeedDigitDifficulty } from './types';

interface CircularArenaProps {
  round: ChallengeRound | null;
  difficulty: SpeedDigitDifficulty;
  isPaused: boolean;
  countdown: number | null;
  roundElapsedMs: number;
  roundTimeLimitSec: number;
  roundBanner: {
    title: string;
    subtitle: string;
    tone: 'gold' | 'emerald' | 'rose' | 'neutral';
  } | null;
  /** Only enabled in Single Player when clicking an orbiting symbol/item directly is desired */
  onDirectSelectValue?: (value: string) => void;
  /** Compact sizing for split-screen desktop or mobile viewports */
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

  // Radius fractions (relative to half of arena width) engineered for zero overlap
  const ringRadiiPct =
    ringCount === 3
      ? [25.5, 36, 45.5]
      : [30.5, 43.5];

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
  }, [round, difficulty, isPaused, countdown, roundBanner, reducedMotion, ringCount]);

  const progressRatio = Math.max(
    0,
    Math.min(1, 1 - roundElapsedMs / (roundTimeLimitSec * 1000))
  );
  const ringCircumference = 2 * Math.PI * 46;
  const strokeDashoffset = ringCircumference * (1 - progressRatio);

  const isDualSignal = round?.category === 'smart' && round.smartModule === 'dual-signal';
  const isOddSignal = round?.category === 'smart' && round.smartModule === 'odd-signal';
  const isImageMode = round?.category === 'image';

  const isLarge = sizeVariant === 'large';

  const containerSizeClass =
    sizeVariant === 'competition'
      ? 'w-[min(86vw,370px)] sm:w-[400px] xl:w-[440px] aspect-square'
      : 'w-[min(90vw,410px)] sm:w-[470px] lg:w-[510px] xl:w-[540px] aspect-square';

  const nodeSizeClass =
    ringCount === 3
      ? isDualSignal
        ? 'w-12 h-11 text-xs'
        : isLarge
        ? 'w-10 h-10 sm:w-11 sm:h-11 text-sm sm:text-base'
        : 'w-9 h-9 sm:w-10 sm:h-10 text-sm sm:text-base'
      : isDualSignal
      ? 'w-14 h-12 text-xs'
      : isLarge
      ? 'w-12 h-12 sm:w-14 sm:h-14 text-lg sm:text-xl'
      : 'w-11 h-11 sm:w-12 sm:h-12 text-base sm:text-lg';

  const centerCircleClass = isLarge
    ? 'w-32 h-32 sm:w-36 sm:h-36'
    : 'w-28 h-28 sm:w-32 sm:h-32';

  const tickAngles = Array.from({ length: 24 }, (_, i) => i * 15);

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Main Circular Playing Field */}
      <div
        ref={containerRef}
        className={`relative ${containerSizeClass} rounded-full bg-[#071022] border-2 border-[#EAB308]/45 shadow-[0_0_70px_rgba(6,13,31,0.95),0_0_32px_rgba(234,179,8,0.12),inset_0_0_60px_rgba(234,179,8,0.07)] overflow-hidden`}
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
              stroke={progressRatio < 0.25 ? '#F97316' : '#EAB308'}
              strokeWidth="0.75"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={strokeDashoffset}
              transform="rotate(-90 50 50)"
              opacity="0.82"
            />
          )}
        </svg>

        {/* Orbiting Targets (Numbers / Symbols / Dual-Signal Pairs) */}
        {round && countdown === null && (
          <div className="absolute inset-0">
            {round.items.map((item) => {
              const showHighlight =
                (item.isHighlighted && !targetHidden) || (Boolean(roundBanner) && item.isTarget);
              const isClickable = Boolean(onDirectSelectValue) && !isPaused && !roundBanner;

              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    nodeRefs.current[item.id] = el;
                  }}
                  type="button"
                  disabled={!isClickable}
                  onClick={() => {
                    if (isClickable && onDirectSelectValue) {
                      onDirectSelectValue(item.value);
                    }
                  }}
                  style={{
                    top: '50%',
                    left: '50%',
                    willChange: 'transform',
                  }}
                  className={`absolute ${nodeSizeClass} rounded-full flex items-center justify-center font-display font-bold tabular-nums transition-colors duration-150 ${
                    isClickable ? 'cursor-pointer hover:border-[#F59E0B]' : 'cursor-default'
                  } ${
                    showHighlight
                      ? 'bg-[#1D1910] border-2 border-[#F59E0B] text-[#FDE047] shadow-[0_0_22px_rgba(245,158,11,0.52)] z-10'
                      : 'bg-[#0C1A33] border border-[#EAB308]/35 text-white shadow-[0_2px_12px_rgba(2,6,23,0.75)]'
                  }`}
                  aria-label={
                    isImageMode || isOddSignal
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
                        className="w-3.5 h-3.5 text-[#FBBF24]"
                      />
                      <span className="text-[11px] font-bold text-white tabular-nums">
                        {item.value}
                      </span>
                    </div>
                  ) : isImageMode || isOddSignal ? (
                    <CognitiveSymbolIcon
                      symbolId={item.value}
                      className={
                        ringCount === 3
                          ? 'w-4 h-4 sm:w-5 sm:h-5'
                          : isLarge
                          ? 'w-6 h-6 sm:w-7 sm:h-7'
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
            className={`${centerCircleClass} rounded-full flex flex-col items-center justify-center text-center px-2 transition-colors duration-200 ${
              roundBanner?.tone === 'gold'
                ? 'bg-[#171813] border-2 border-[#F59E0B] shadow-[0_0_36px_rgba(245,158,11,0.45)]'
                : roundBanner?.tone === 'emerald'
                ? 'bg-[#0B1E1A] border-2 border-emerald-400 shadow-[0_0_32px_rgba(16,185,129,0.4)]'
                : roundBanner?.tone === 'rose'
                ? 'bg-[#201118] border-2 border-rose-400 shadow-[0_0_32px_rgba(244,63,94,0.4)]'
                : 'bg-[#09152B] border-2 border-[#EAB308] shadow-[0_0_36px_rgba(234,179,8,0.34)]'
            }`}
          >
            {countdown !== null ? (
              <>
                <span className="text-[11px] font-medium text-[#FBBF24] tracking-wide mb-0.5">
                  Get Ready
                </span>
                <span className="font-display text-5xl font-bold text-white tabular-nums leading-none">
                  {countdown}
                </span>
              </>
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
                <span className="font-mono-nums text-lg sm:text-xl font-bold text-white tabular-nums leading-none">
                  {roundBanner.subtitle}
                </span>
              </>
            ) : round ? (
              <>
                <span className="text-[11px] font-medium text-[#F59E0B] tracking-wide mb-1">
                  {isDualSignal
                    ? 'Find Symbol'
                    : isOddSignal
                    ? 'Spot Unique'
                    : targetHidden
                    ? 'Recall Target'
                    : 'Target'}
                </span>

                {targetHidden ? (
                  <span className="font-display text-2xl font-bold text-slate-400 tracking-widest">
                    ?
                  </span>
                ) : isImageMode ? (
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
