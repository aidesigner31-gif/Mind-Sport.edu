import React, { useEffect, useRef, useState } from 'react';
import { getSymbolById } from './data';
import { CognitiveSymbolIcon } from './CognitiveSymbolIcon';
import { ChallengeRound, PlayerMatchState, SpeedDigitDifficulty, StartSignalStep } from './types';

interface SmartCompetitionArenaProps {
  round: ChallengeRound | null;
  difficulty: SpeedDigitDifficulty;
  isPaused: boolean;
  countdown: StartSignalStep | null;
  smartPhase: 'flash' | 'active';
  roundElapsedMs: number;
  roundTimeLimitSec: number;
  roundBanner: {
    title: string;
    subtitle: string;
    tone: 'gold' | 'emerald' | 'rose' | 'neutral';
  } | null;
  player1: PlayerMatchState;
  player2: PlayerMatchState;
  p1Acc: number;
  p2Acc: number;
  p1Leading: boolean;
  p2Leading: boolean;
  opponentType: 'human' | 'ai';
  wrongItemByPlayer: { 1: string | null; 2: string | null };
  correctItemByPlayer: { 1: string | null; 2: string | null };
  p1DoneTimeMs?: number | null;
  p2DoneTimeMs?: number | null;
  onDirectSelect: (playerId: 1 | 2, value: string, itemId: string) => void;
}

interface BodyState {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export const SmartCompetitionArena: React.FC<SmartCompetitionArenaProps> = ({
  round,
  difficulty,
  isPaused,
  countdown,
  smartPhase,
  roundElapsedMs,
  roundTimeLimitSec,
  roundBanner,
  player1,
  player2,
  p1Acc,
  p2Acc,
  p1Leading,
  p2Leading,
  opponentType,
  wrongItemByPlayer,
  correctItemByPlayer,
  p1DoneTimeMs = null,
  p2DoneTimeMs = null,
  onDirectSelect,
}) => {
  const leftZoneRef = useRef<HTMLDivElement | null>(null);
  const rightZoneRef = useRef<HTMLDivElement | null>(null);
  const leftNodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const rightNodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const leftBodiesRef = useRef<BodyState[]>([]);
  const rightBodiesRef = useRef<BodyState[]>([]);
  const lastFrameRef = useRef<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const isNumberRound = round?.smartKind !== 'shape';
  const items = round?.items ?? [];

  const baseSpeedPx =
    difficulty === 'master' ? 145 : difficulty === 'pro' ? 108 : 76;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const getCenterExcludeRadius = (zoneWidth: number, itemDiameter: number) => {
    // Central medallion radius scales with viewport width (~64px mobile, 80px sm, 88px md+)
    const medallionRadius = zoneWidth < 260 ? 64 : zoneWidth < 380 ? 78 : 88;
    return medallionRadius + itemDiameter / 2 + 12;
  };

  // Seed independent moving bodies for Left Player 1 and Right Player 2
  useEffect(() => {
    if (!round || items.length === 0) return;

    const seedSide = (
      el: HTMLDivElement | null,
      side: 'left' | 'right',
      nodeMap: Record<string, HTMLButtonElement | null>
    ): BodyState[] => {
      const width = el?.clientWidth || 440;
      const height = el?.clientHeight || 420;
      const itemDiameter = width < 280 ? 44 : 56;
      const pad = itemDiameter / 2 + 12;
      const excludeR = getCenterExcludeRadius(width, itemDiameter);
      const centerAnchorX = side === 'left' ? width : 0;
      const centerAnchorY = height / 2;

      // Distribute across clean grid cells inside each player's half, avoiding the shared center circle
      const count = items.length;
      const cols = width < 300 ? 3 : 4;
      const rows = Math.ceil(count / cols);
      const candidates: { x: number; y: number }[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const rx = pad + ((c + 0.5) / cols) * Math.max(40, width - pad * 2);
          const ry = pad + ((r + 0.5) / rows) * Math.max(40, height - pad * 2);
          candidates.push({ x: rx, y: ry });
        }
      }

      // Deterministic-ish per-side shuffle so left and right sides have lively independent motion
      const offsetSeed = side === 'left' ? round.roundNumber * 3 : round.roundNumber * 7 + 5;

      const seeded: BodyState[] = items.map((item, idx) => {
        const slot = candidates[(idx + offsetSeed) % candidates.length] ?? {
          x: width * 0.5,
          y: height * 0.5,
        };
        let x = slot.x;
        let y = slot.y;

        // Push clear of the shared central circle notch
        const dx = x - centerAnchorX;
        const dy = y - centerAnchorY;
        const dist = Math.hypot(dx, dy);
        if (dist < excludeR) {
          const nx = dist > 0.01 ? dx / dist : side === 'left' ? -1 : 1;
          const ny = dist > 0.01 ? dy / dist : idx % 2 === 0 ? -1 : 1;
          x = Math.max(pad, Math.min(width - pad, centerAnchorX + nx * (excludeR + 8)));
          y = Math.max(pad, Math.min(height - pad, centerAnchorY + ny * (excludeR + 8)));
        }

        // Emphasize vertical + diagonal floating motion ("فوق وتحت وهيك")
        const angle = ((idx * 137.5 + offsetSeed * 41) % 360) * (Math.PI / 180);
        const speed = baseSpeedPx * (0.86 + ((idx * 19) % 28) / 100) * (reducedMotion ? 0.18 : 1);
        const vx = Math.cos(angle) * speed * 0.85;
        const vy = Math.sin(angle) * speed * 1.1;

        return {
          id: item.id,
          x,
          y,
          vx: Math.abs(vx) < 24 ? (idx % 2 === 0 ? 32 : -32) : vx,
          vy: Math.abs(vy) < 34 ? (idx % 2 === 0 ? 48 : -48) : vy,
        };
      });

      for (const b of seeded) {
        const node = nodeMap[b.id];
        if (node) {
          node.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
      }

      return seeded;
    };

    leftBodiesRef.current = seedSide(leftZoneRef.current, 'left', leftNodeRefs.current);
    rightBodiesRef.current = seedSide(rightZoneRef.current, 'right', rightNodeRefs.current);
  }, [round?.roundNumber, round?.targetValue, smartPhase, baseSpeedPx, reducedMotion]);

  // Continuous 60fps dual-side free motion with wall bounce, central-circle deflection & soft separation
  useEffect(() => {
    if (!round || countdown !== null || smartPhase !== 'active') return;

    let rafId = 0;
    lastFrameRef.current = null;

    const stepSide = (
      el: HTMLDivElement | null,
      bodies: BodyState[],
      nodeMap: Record<string, HTMLButtonElement | null>,
      side: 'left' | 'right',
      dt: number
    ) => {
      if (!el) return;
      const width = el.clientWidth;
      const height = el.clientHeight;
      if (width <= 0 || height <= 0) return;

      const itemDiameter = width < 280 ? 44 : 56;
      const pad = itemDiameter / 2 + 10;
      const minDist = itemDiameter + 8;
      const excludeR = getCenterExcludeRadius(width, itemDiameter);
      const centerAnchorX = side === 'left' ? width : 0;
      const centerAnchorY = height / 2;

      const keepClearOfBoundsAndCenter = (b: BodyState) => {
        // Wall bounds
        if (b.x < pad) {
          b.x = pad;
          b.vx = Math.abs(b.vx);
        } else if (b.x > width - pad) {
          b.x = width - pad;
          b.vx = -Math.abs(b.vx);
        }
        if (b.y < pad) {
          b.y = pad;
          b.vy = Math.abs(b.vy);
        } else if (b.y > height - pad) {
          b.y = height - pad;
          b.vy = -Math.abs(b.vy);
        }

        // Deflect cleanly around the shared central circle on the dividing line
        const dx = b.x - centerAnchorX;
        const dy = b.y - centerAnchorY;
        const dist = Math.hypot(dx, dy);
        if (dist < excludeR && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          b.x = Math.max(pad, Math.min(width - pad, centerAnchorX + nx * excludeR));
          b.y = Math.max(pad, Math.min(height - pad, centerAnchorY + ny * excludeR));
          const inwardDot = b.vx * nx + b.vy * ny;
          if (inwardDot < 0) {
            b.vx -= 2 * inwardDot * nx;
            b.vy -= 2 * inwardDot * ny;
          }
        }
      };

      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        keepClearOfBoundsAndCenter(b);
      }

      // Pairwise elastic separation so nodes never overlap
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0.01 && distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const dvx = a.vx - b.vx;
            const dvy = a.vy - b.vy;
            const impact = dvx * nx + dvy * ny;
            if (impact > 0) {
              a.vx -= impact * nx;
              a.vy -= impact * ny;
              b.vx += impact * nx;
              b.vy += impact * ny;
            }

            keepClearOfBoundsAndCenter(a);
            keepClearOfBoundsAndCenter(b);
          }
        }
      }

      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        const node = nodeMap[b.id];
        if (node) {
          node.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
      }
    };

    const tick = (now: number) => {
      if (lastFrameRef.current !== null && !isPaused && !roundBanner) {
        const dt = Math.min(0.04, (now - lastFrameRef.current) / 1000);
        stepSide(leftZoneRef.current, leftBodiesRef.current, leftNodeRefs.current, 'left', dt);
        stepSide(rightZoneRef.current, rightBodiesRef.current, rightNodeRefs.current, 'right', dt);
      }
      lastFrameRef.current = now;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [round, countdown, smartPhase, isPaused, roundBanner]);

  const progressRatio = Math.max(
    0,
    Math.min(1, 1 - roundElapsedMs / (roundTimeLimitSec * 1000))
  );
  const ringCircumference = 2 * Math.PI * 46;
  const strokeDashoffset =
    smartPhase === 'flash' ? 0 : ringCircumference * (1 - progressRatio);

  const isSmartFlashing = smartPhase === 'flash';
  const showActiveItems = Boolean(round) && countdown === null && !isSmartFlashing;
  const targetDigitsCount = isNumberRound && round ? round.targetValue.length : 0;

  const renderPlayerNodes = (
    playerId: 1 | 2,
    nodeMap: Record<string, HTMLButtonElement | null>,
    disabled: boolean
  ) => {
    const wrongId = wrongItemByPlayer[playerId];
    const correctId = correctItemByPlayer[playerId];
    const isPlayerDone =
      (playerId === 1 ? p1DoneTimeMs !== null : p2DoneTimeMs !== null) && !roundBanner;
    const accentRing =
      playerId === 1 ? 'border-sky-400/50 hover:border-sky-300' : 'border-[#F59E0B]/50 hover:border-[#FACC15]';

    return items.map((item) => {
      const showReveal = (Boolean(roundBanner) || isPlayerDone) && item.isTarget;
      const isStepCorrect = correctId === item.id;
      const isWrongTap = wrongId === item.id;
      const isClickable = !disabled && !isPlayerDone && !isPaused && !roundBanner;

      return (
        <button
          key={`${playerId}-${item.id}`}
          ref={(el) => {
            nodeMap[item.id] = el;
          }}
          type="button"
          disabled={!isClickable}
          onPointerDown={(e) => {
            if (isClickable) {
              e.preventDefault();
              onDirectSelect(playerId, item.value, item.id);
            }
          }}
          onClick={(e) => {
            if (e.detail === 0 && isClickable) {
              onDirectSelect(playerId, item.value, item.id);
            }
          }}
          style={{
            top: 0,
            left: 0,
            willChange: 'transform',
          }}
          className={`absolute w-11 h-11 sm:w-14 sm:h-14 rounded-full flex items-center justify-center font-display text-lg sm:text-2xl font-bold tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#EAB308] ${
            isClickable ? 'cursor-pointer hover:bg-[#172B4F] active:bg-[#1E3560]' : 'cursor-default'
          } ${
            showReveal || isStepCorrect
              ? 'bg-[#112A22] border-2 border-emerald-400 text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.58)] z-20'
              : isWrongTap
              ? 'bg-[#2B121B] border-2 border-rose-500 text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.55)] z-20'
              : `bg-[#0C1A33] border ${accentRing} text-white shadow-[0_5px_16px_rgba(2,6,23,0.78)]`
          }`}
          aria-label={
            !isNumberRound ? getSymbolById(item.value).label : `Digit ${item.value}`
          }
        >
          {!isNumberRound ? (
            <CognitiveSymbolIcon
              symbolId={item.value}
              className="w-5 h-5 sm:w-7 sm:h-7"
            />
          ) : (
            <span>{item.value}</span>
          )}
        </button>
      );
    });
  };

  return (
    <div className="w-full flex-1 flex flex-col gap-3 select-none touch-none">
      {/* Dual Competitor HUD Row (Left Player 1 | Right Player 2) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        {/* Player 1 Left Header Card */}
        <div
          className={`flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 rounded-xl bg-[#0B1528] border transition-colors ${
            p1DoneTimeMs !== null && !roundBanner
              ? 'border-emerald-400/70'
              : 'border-sky-400/35'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 border-sky-400/70 bg-sky-950/50 text-sky-200 flex items-center justify-center font-display text-xs font-bold shrink-0">
              {player1.initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-xs sm:text-sm font-semibold text-white truncate">
                  {player1.name}
                </span>
                {p1DoneTimeMs !== null && !roundBanner ? (
                  <span className="text-[11px] font-semibold text-emerald-300 font-mono-nums tabular-nums whitespace-nowrap">
                    · {(p1DoneTimeMs / 1000).toFixed(2)}s
                  </span>
                ) : (
                  p1Leading && (
                    <span className="text-[11px] font-semibold text-[#FBBF24] whitespace-nowrap hidden sm:inline">
                      · Leader
                    </span>
                  )
                )}
              </div>
              <div className="text-[11px] text-slate-400 font-mono-nums tabular-nums">
                Wins {player1.roundsWon} · Acc {p1Acc}%
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Player 1 independent digit sequence slots */}
            {showActiveItems && isNumberRound && targetDigitsCount > 1 && !roundBanner && (
              <div className="hidden sm:flex items-center gap-1.5">
                {Array.from({ length: targetDigitsCount }).map((_, idx) => {
                  const digit = player1.inputValue[idx];
                  return (
                    <span
                      key={idx}
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-display text-sm font-bold tabular-nums border ${
                        digit
                          ? 'bg-[#0C251D] border-emerald-400 text-emerald-300'
                          : 'bg-[#071022] border-sky-400/40 text-slate-500'
                      }`}
                    >
                      {digit ?? '·'}
                    </span>
                  );
                })}
              </div>
            )}
            <div className="text-right">
              <div className="font-display text-xl sm:text-2xl font-bold text-[#FDE047] tabular-nums leading-none">
                {player1.score}
              </div>
              <div className="text-[10px] sm:text-[11px] text-sky-300 mt-0.5">Left</div>
            </div>
          </div>
        </div>

        {/* Player 2 Right Header Card */}
        <div
          className={`flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 rounded-xl bg-[#0B1528] border transition-colors ${
            p2DoneTimeMs !== null && !roundBanner
              ? 'border-emerald-400/70'
              : 'border-[#F59E0B]/35'
          }`}
        >
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-left">
              <div className="font-display text-xl sm:text-2xl font-bold text-[#FDE047] tabular-nums leading-none">
                {player2.score}
              </div>
              <div className="text-[10px] sm:text-[11px] text-[#FBBF24] mt-0.5">
                {opponentType === 'ai' ? 'AI Rival' : 'Right'}
              </div>
            </div>
            {/* Player 2 independent digit sequence slots */}
            {showActiveItems && isNumberRound && targetDigitsCount > 1 && !roundBanner && (
              <div className="hidden sm:flex items-center gap-1.5">
                {Array.from({ length: targetDigitsCount }).map((_, idx) => {
                  const digit = player2.inputValue[idx];
                  return (
                    <span
                      key={idx}
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-display text-sm font-bold tabular-nums border ${
                        digit
                          ? 'bg-[#0C251D] border-emerald-400 text-emerald-300'
                          : 'bg-[#071022] border-[#F59E0B]/40 text-slate-500'
                      }`}
                    >
                      {digit ?? '·'}
                    </span>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 min-w-0 justify-end">
            <div className="min-w-0 text-right">
              <div className="flex items-center justify-end gap-1.5">
                {p2DoneTimeMs !== null && !roundBanner ? (
                  <span className="text-[11px] font-semibold text-emerald-300 font-mono-nums tabular-nums whitespace-nowrap">
                    {(p2DoneTimeMs / 1000).toFixed(2)}s ·
                  </span>
                ) : (
                  p2Leading && (
                    <span className="text-[11px] font-semibold text-[#FBBF24] whitespace-nowrap hidden sm:inline">
                      Leader ·
                    </span>
                  )
                )}
                <span className="font-display text-xs sm:text-sm font-semibold text-white truncate">
                  {player2.name}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-mono-nums tabular-nums">
                Wins {player2.roundsWon} · Acc {p2Acc}%
              </div>
            </div>
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 border-[#F59E0B]/70 bg-amber-950/40 text-amber-200 flex items-center justify-center font-display text-xs font-bold shrink-0">
              {player2.initials}
            </div>
          </div>
        </div>
      </div>

      {/* Unified Split-Screen Arena with Center Divider & Shared Central Target Circle */}
      <div className="relative w-full flex-1 min-h-[380px] h-[min(calc(100vh-285px),540px)] rounded-2xl bg-[#071022] border border-slate-800/90 shadow-[0_0_60px_rgba(6,13,31,0.92)] overflow-hidden grid grid-cols-2">
        {/* LEFT PLAYER 1 ZONE */}
        <section
          ref={leftZoneRef}
          aria-label={`${player1.name} Zone`}
          className="relative h-full overflow-hidden border-r border-[#EAB308]/30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 28% 50%, rgba(56, 189, 248, 0.06) 0%, rgba(7, 16, 34, 0) 68%)',
          }}
        >
          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              p1DoneTimeMs !== null && !roundBanner ? 'opacity-35' : 'opacity-100'
            }`}
          >
            {showActiveItems && renderPlayerNodes(1, leftNodeRefs.current, false)}
          </div>

          {p1DoneTimeMs !== null && !roundBanner && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center pr-16 sm:pr-24">
              <div className="px-4 py-2.5 rounded-xl bg-[#0B1E1A]/90 border border-emerald-400/75 text-center shadow-[0_0_24px_rgba(16,185,129,0.28)]">
                <div className="text-[11px] font-semibold text-emerald-300">Answered</div>
                <div className="font-mono-nums text-lg font-bold text-white tabular-nums">
                  {(p1DoneTimeMs / 1000).toFixed(2)}s
                </div>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PLAYER 2 ZONE */}
        <section
          ref={rightZoneRef}
          aria-label={`${player2.name} Zone`}
          className="relative h-full overflow-hidden"
          style={{
            backgroundImage:
              'radial-gradient(circle at 72% 50%, rgba(245, 158, 11, 0.06) 0%, rgba(7, 16, 34, 0) 68%)',
          }}
        >
          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              p2DoneTimeMs !== null && !roundBanner ? 'opacity-35' : 'opacity-100'
            }`}
          >
            {showActiveItems &&
              renderPlayerNodes(2, rightNodeRefs.current, opponentType === 'ai')}
          </div>

          {p2DoneTimeMs !== null && !roundBanner && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center pl-16 sm:pl-24">
              <div className="px-4 py-2.5 rounded-xl bg-[#0B1E1A]/90 border border-emerald-400/75 text-center shadow-[0_0_24px_rgba(16,185,129,0.28)]">
                <div className="text-[11px] font-semibold text-emerald-300">Answered</div>
                <div className="font-mono-nums text-lg font-bold text-white tabular-nums">
                  {(p2DoneTimeMs / 1000).toFixed(2)}s
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Vertical Golden Divider Line connecting into the Shared Central Circle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-gradient-to-b from-[#EAB308]/20 via-[#EAB308]/60 to-[#EAB308]/20 z-20"
        />

        {/* SHARED CENTRAL TARGET CIRCLE (Middle of Both Players) */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30">
          <div
            className={`relative w-32 h-32 sm:w-40 sm:h-40 md:w-44 md:h-44 rounded-full flex flex-col items-center justify-center text-center px-3 transition-all duration-150 ${
              countdown === 'go'
                ? 'scale-105 bg-[#0B1E1A] border-2 border-emerald-400 shadow-[0_0_46px_rgba(6,13,31,0.98),0_0_40px_rgba(16,185,129,0.55)]'
                : countdown !== null
                ? 'scale-95 bg-[#101829] border-2 border-amber-400/80 shadow-[0_0_46px_rgba(6,13,31,0.98),0_0_28px_rgba(245,158,11,0.3)]'
                : roundBanner?.tone === 'gold'
                ? 'bg-[#171813] border-2 border-[#F59E0B] shadow-[0_0_46px_rgba(6,13,31,0.98),0_0_32px_rgba(245,158,11,0.45)]'
                : roundBanner?.tone === 'emerald'
                ? 'bg-[#0B1E1A] border-2 border-emerald-400 shadow-[0_0_46px_rgba(6,13,31,0.98),0_0_30px_rgba(16,185,129,0.4)]'
                : roundBanner?.tone === 'rose'
                ? 'bg-[#201118] border-2 border-rose-400 shadow-[0_0_46px_rgba(6,13,31,0.98),0_0_30px_rgba(244,63,94,0.4)]'
                : 'bg-[#09152B] border-2 border-[#EAB308] shadow-[0_0_50px_rgba(6,13,31,0.98),0_0_34px_rgba(234,179,8,0.34)]'
            }`}
          >
            {/* Outer Live Circular Countdown Ring around the Shared Center Circle */}
            {countdown === null && !roundBanner && round && (
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                aria-hidden="true"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="46"
                  fill="none"
                  stroke="rgba(234,179,8,0.16)"
                  strokeWidth="2.2"
                />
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
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={strokeDashoffset}
                  transform="rotate(-90 50 50)"
                  style={{ transition: 'stroke-dashoffset 60ms linear' }}
                />
              </svg>
            )}

            {countdown !== null ? (
              <div className="flex flex-col items-center justify-center gap-2.5">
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
                        className={`w-3 h-3 rounded-full transition-all duration-150 ${
                          isLit ? litColor : 'bg-slate-700/80'
                        }`}
                      />
                    );
                  })}
                </div>
                <span
                  className={`font-display font-extrabold tracking-widest uppercase leading-none ${
                    countdown === 'go'
                      ? 'text-3xl sm:text-4xl text-emerald-300'
                      : countdown === 'set'
                      ? 'text-2xl sm:text-3xl text-[#FDE047]'
                      : 'text-xl sm:text-2xl text-amber-300'
                  }`}
                >
                  {countdown === 'go' ? 'GO!' : countdown === 'set' ? 'SET' : 'READY'}
                </span>
              </div>
            ) : roundBanner ? (
              <>
                <span
                  className={`text-xs sm:text-sm font-semibold leading-tight mb-1 ${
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
              isSmartFlashing ? (
                <>
                  <span className="text-[11px] font-medium text-[#F59E0B] tracking-wide mb-1">
                    {isNumberRound ? 'Target' : 'Shape'}
                  </span>
                  {isNumberRound ? (
                    <span className="font-display text-5xl sm:text-6xl font-bold text-white tabular-nums leading-none">
                      {round.targetDisplay}
                    </span>
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <CognitiveSymbolIcon
                        symbolId={round.targetValue}
                        className="w-11 h-11 sm:w-13 sm:h-13 text-[#FDE047]"
                      />
                      <span className="text-xs font-medium text-slate-200">
                        {round.targetDisplay}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <span className="text-[11px] font-medium text-[#F59E0B] tracking-wide mb-1">
                    Recall
                  </span>
                  <span className="font-display text-3xl sm:text-4xl font-bold text-slate-400 tracking-widest leading-none">
                    ?
                  </span>
                </>
              )
            ) : (
              <span className="font-display text-sm font-semibold text-slate-400">Standby</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
