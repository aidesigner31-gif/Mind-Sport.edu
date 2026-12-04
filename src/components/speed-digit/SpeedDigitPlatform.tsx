import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Check,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { soundEngine } from '../../utils/audio';
import { CircularArena } from './CircularArena';
import { SmartCompetitionArena } from './SmartCompetitionArena';
import {
  DIFFICULTY_SPECS,
  SMART_MODULES,
  generateRoundForConfig,
  getInitials,
  loadLeaderboard,
  saveLeaderboardEntry,
} from './data';
import { ResultsLeaderboard } from './ResultsLeaderboard';
import {
  ChallengeRound,
  LeaderboardEntry,
  MatchSummary,
  PlatformView,
  PlayerMatchState,
  RoundOutcome,
  SmartModuleId,
  SpeedDigitCategory,
  SpeedDigitDifficulty,
  SpeedDigitMode,
  StartSignalStep,
} from './types';

interface SpeedDigitPlatformProps {
  onBackToMindSport: () => void;
}

function createInitialPlayer(id: 1 | 2, name: string): PlayerMatchState {
  return {
    id,
    name,
    initials: getInitials(name),
    score: 0,
    roundsWon: 0,
    correctCount: 0,
    attemptsCount: 0,
    totalResponseMs: 0,
    fastestResponseMs: null,
    lastResponseMs: null,
    streak: 0,
    bestStreak: 0,
    inputValue: '',
    status: 'idle',
    ready: false,
  };
}

const CATEGORY_CARDS: {
  id: SpeedDigitCategory;
  index: string;
  title: string;
  subtitle: string;
  description: string;
}[] = [
  {
    id: 'number',
    index: '01',
    title: 'Number Challenge',
    subtitle: 'Orbital numeric recognition',
    description:
      'Track moving numbers orbiting concentric golden rings and tap the target number directly on the circle at maximum reaction speed.',
  },
  {
    id: 'image',
    index: '02',
    title: 'Image Challenge',
    subtitle: 'Visual symbol identification',
    description:
      'Scan high-contrast rotating geometric symbols and select the matching visual target before time runs out.',
  },
  {
    id: 'smart',
    index: '03',
    title: 'Smart Challenge',
    subtitle: 'Flash memory & free motion',
    description:
      'A target number or shape flashes then vanishes. Choose Numbers only, Shapes only, or Mixed inside the same circular arena.',
  },
];

const SMART_MODE_TABS: { id: SmartModuleId; label: string }[] = [
  { id: 'numbers-flash', label: 'Numbers' },
  { id: 'shapes-flash', label: 'Shapes' },
  { id: 'mixed-flash', label: 'Mixed' },
];

export const SpeedDigitPlatform: React.FC<SpeedDigitPlatformProps> = ({ onBackToMindSport }) => {
  // Navigation & Setup State
  const [view, setView] = useState<PlatformView>('hub');
  const [category, setCategory] = useState<SpeedDigitCategory>('number');
  const [mode, setMode] = useState<SpeedDigitMode>('single');
  const [difficulty, setDifficulty] = useState<SpeedDigitDifficulty>('pro');
  const [smartModule, setSmartModule] = useState<SmartModuleId>('mixed-flash');
  const [totalRounds, setTotalRounds] = useState<number>(8);
  const [opponentType, setOpponentType] = useState<'human' | 'ai'>('human');

  // Player Names & Ready Check
  const [p1Name, setP1Name] = useState<string>('Player 1');
  const [p2Name, setP2Name] = useState<string>('Player 2');
  const [p1Ready, setP1Ready] = useState<boolean>(true);
  const [p2Ready, setP2Ready] = useState<boolean>(true);

  // Active Match State
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<StartSignalStep | null>(null);
  const [currentRoundNum, setCurrentRoundNum] = useState<number>(1);
  const [activeRound, setActiveRound] = useState<ChallengeRound | null>(null);
  const [roundElapsedMs, setRoundElapsedMs] = useState<number>(0);
  const [matchElapsedSec, setMatchElapsedSec] = useState<number>(0);
  const [roundBanner, setRoundBanner] = useState<{
    title: string;
    subtitle: string;
    tone: 'gold' | 'emerald' | 'rose' | 'neutral';
  } | null>(null);

  const [player1, setPlayer1] = useState<PlayerMatchState>(() =>
    createInitialPlayer(1, 'Player 1')
  );
  const [player2, setPlayer2] = useState<PlayerMatchState>(() =>
    createInitialPlayer(2, 'Player 2')
  );
  const [roundOutcomes, setRoundOutcomes] = useState<RoundOutcome[]>([]);
  const [lastSummary, setLastSummary] = useState<MatchSummary | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [wrongItemByPlayer, setWrongItemByPlayer] = useState<{
    1: string | null;
    2: string | null;
  }>({ 1: null, 2: null });
  const [correctItemByPlayer, setCorrectItemByPlayer] = useState<{
    1: string | null;
    2: string | null;
  }>({ 1: null, 2: null });
  const [roundSubmissions, setRoundSubmissions] = useState<{
    1: number | null;
    2: number | null;
  }>({ 1: null, 2: null });
  const [smartPhase, setSmartPhase] = useState<'flash' | 'active'>('active');

  // Refs for deterministic timing & zero stale closures
  const roundResolvedRef = useRef<boolean>(false);
  const roundStartAtRef = useRef<number>(0);
  const activeRoundRef = useRef<ChallengeRound | null>(null);
  const roundSubmissionsRef = useRef<{ 1: number | null; 2: number | null }>({
    1: null,
    2: null,
  });
  const player1Ref = useRef<PlayerMatchState>(player1);
  const player2Ref = useRef<PlayerMatchState>(player2);
  const outcomesRef = useRef<RoundOutcome[]>([]);
  const nextRoundTimerRef = useRef<number | null>(null);
  const aiTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  const wrongClearTimersRef = useRef<Record<number, number>>({});
  const correctClearTimersRef = useRef<Record<number, number>>({});

  useEffect(() => {
    player1Ref.current = player1;
  }, [player1]);

  useEffect(() => {
    player2Ref.current = player2;
  }, [player2]);

  useEffect(() => {
    activeRoundRef.current = activeRound;
  }, [activeRound]);

  const clearAllTimers = useCallback(() => {
    if (nextRoundTimerRef.current) {
      window.clearTimeout(nextRoundTimerRef.current);
      nextRoundTimerRef.current = null;
    }
    if (aiTimerRef.current) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    if (countdownTimerRef.current) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (flashTimerRef.current) {
      window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = null;
    }
    (Object.values(wrongClearTimersRef.current) as number[]).forEach((t) =>
      window.clearTimeout(t)
    );
    wrongClearTimersRef.current = {};
    (Object.values(correctClearTimersRef.current) as number[]).forEach((t) =>
      window.clearTimeout(t)
    );
    correctClearTimersRef.current = {};
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const spec = DIFFICULTY_SPECS[difficulty];

  const finishMatch = useCallback(
    (finalP1: PlayerMatchState, finalP2: PlayerMatchState, outcomes: RoundOutcome[]) => {
      clearAllTimers();
      let winnerId: 1 | 2 | 'draw' = 1;
      if (mode === 'competition') {
        if (finalP1.score > finalP2.score) {
          winnerId = 1;
        } else if (finalP2.score > finalP1.score) {
          winnerId = 2;
        } else {
          // Tie-breaker: faster average response time
          const avg1 =
            finalP1.correctCount > 0
              ? finalP1.totalResponseMs / finalP1.correctCount
              : Number.MAX_SAFE_INTEGER;
          const avg2 =
            finalP2.correctCount > 0
              ? finalP2.totalResponseMs / finalP2.correctCount
              : Number.MAX_SAFE_INTEGER;
          winnerId = avg1 < avg2 ? 1 : avg2 < avg1 ? 2 : 'draw';
        }
      }

      const summary: MatchSummary = {
        id: `sd-${Date.now()}`,
        timestamp: Date.now(),
        category,
        smartModule: category === 'smart' ? smartModule : undefined,
        mode,
        difficulty,
        totalRounds,
        player1: finalP1,
        player2: mode === 'competition' ? finalP2 : undefined,
        winnerId,
        rounds: outcomes,
      };

      setLastSummary(summary);
      setView('results');

      // Record winner (or player 1 in single player) to persistent leaderboard
      const topPlayer =
        mode === 'competition' && winnerId === 2 ? finalP2 : finalP1;
      if (topPlayer.score > 0) {
        const avgMs =
          topPlayer.correctCount > 0
            ? Math.round(topPlayer.totalResponseMs / topPlayer.correctCount)
            : spec.roundTimeSec * 1000;
        const acc =
          topPlayer.attemptsCount > 0
            ? Math.round((topPlayer.correctCount / topPlayer.attemptsCount) * 100)
            : 100;

        const updatedBoard = saveLeaderboardEntry({
          id: `lb-${Date.now()}`,
          playerName: topPlayer.name,
          initials: topPlayer.initials,
          category,
          mode,
          difficulty,
          score: topPlayer.score,
          avgResponseMs: avgMs,
          accuracyPercent: acc,
          wins: topPlayer.roundsWon,
          dateLabel: 'Today',
        });
        setLeaderboard(updatedBoard);
      }

      try {
        soundEngine.playVictorySound();
        confetti({
          particleCount: 90,
          spread: 70,
          origin: { y: 0.55 },
          colors: ['#EAB308', '#F59E0B', '#FFFFFF', '#38BDF8'],
        });
      } catch {
        // Ignore audio/confetti failure
      }
    },
    [category, clearAllTimers, difficulty, mode, smartModule, spec.roundTimeSec, totalRounds]
  );

  const launchRound = useCallback(
    (roundNum: number, prevTarget?: string) => {
      clearAllTimers();
      roundResolvedRef.current = false;
      roundSubmissionsRef.current = { 1: null, 2: null };
      setRoundSubmissions({ 1: null, 2: null });
      setRoundBanner(null);
      setWrongItemByPlayer({ 1: null, 2: null });
      setCorrectItemByPlayer({ 1: null, 2: null });
      setSmartPhase(category === 'smart' ? 'flash' : 'active');
      setRoundElapsedMs(0);
      setCurrentRoundNum(roundNum);

      const generated = generateRoundForConfig(
        category,
        roundNum,
        difficulty,
        smartModule,
        prevTarget
      );
      setActiveRound(generated);
      activeRoundRef.current = generated;

      setPlayer1((p) => {
        const next: PlayerMatchState = { ...p, inputValue: '', status: 'ready' };
        player1Ref.current = next;
        return next;
      });
      setPlayer2((p) => {
        const next: PlayerMatchState = { ...p, inputValue: '', status: 'ready' };
        player2Ref.current = next;
        return next;
      });

      // Non-numeric start signal sequence (READY -> SET -> GO on Round 1; READY -> GO between rounds)
      const signalSteps: StartSignalStep[] =
        roundNum === 1 ? ['ready', 'set', 'go'] : ['ready', 'go'];
      let stepIdx = 0;
      setCountdown(signalSteps[0]);
      try {
        soundEngine.playBeep(false);
      } catch {
        // Ignore
      }

      countdownTimerRef.current = window.setInterval(() => {
        stepIdx += 1;
        if (stepIdx >= signalSteps.length) {
          if (countdownTimerRef.current) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          setCountdown(null);
          setPlayer1((p) => ({ ...p, status: 'playing' }));
          setPlayer2((p) => ({ ...p, status: 'playing' }));
          if (generated.category !== 'smart') {
            roundStartAtRef.current = performance.now();
          }
        } else {
          const nextStep = signalSteps[stepIdx];
          setCountdown(nextStep);
          try {
            soundEngine.playBeep(nextStep === 'go');
          } catch {
            // Ignore
          }
        }
      }, 360);
    },
    [category, clearAllTimers, difficulty, smartModule]
  );

  const startMatch = useCallback(
    (override?: {
      category?: SpeedDigitCategory;
      mode?: SpeedDigitMode;
      difficulty?: SpeedDigitDifficulty;
      smartModule?: SmartModuleId;
    }) => {
      const targetCat = override?.category ?? category;
      const targetMode = override?.mode ?? mode;
      const targetDiff = override?.difficulty ?? difficulty;
      const targetSmart = override?.smartModule ?? smartModule;

      if (override?.category) setCategory(targetCat);
      if (override?.mode) setMode(targetMode);
      if (override?.difficulty) setDifficulty(targetDiff);
      if (override?.smartModule) setSmartModule(targetSmart);

      clearAllTimers();

      const resolvedP1Name = p1Name.trim() || 'Player 1';
      const resolvedP2Name =
        opponentType === 'ai' ? 'AI Rival' : p2Name.trim() || 'Player 2';

      const freshP1 = createInitialPlayer(1, resolvedP1Name);
      const freshP2 = createInitialPlayer(2, resolvedP2Name);
      setPlayer1(freshP1);
      setPlayer2(freshP2);
      player1Ref.current = freshP1;
      player2Ref.current = freshP2;
      outcomesRef.current = [];
      setRoundOutcomes([]);
      setMatchElapsedSec(0);
      setIsPaused(false);
      setLastSummary(null);
      setView('playing');

      // Generate first round using exact resolved params
      roundResolvedRef.current = false;
      roundSubmissionsRef.current = { 1: null, 2: null };
      setRoundSubmissions({ 1: null, 2: null });
      setRoundBanner(null);
      setWrongItemByPlayer({ 1: null, 2: null });
      setCorrectItemByPlayer({ 1: null, 2: null });
      setSmartPhase(targetCat === 'smart' ? 'flash' : 'active');
      setRoundElapsedMs(0);
      setCurrentRoundNum(1);

      const firstRound = generateRoundForConfig(targetCat, 1, targetDiff, targetSmart);
      setActiveRound(firstRound);
      activeRoundRef.current = firstRound;

      const startSteps: StartSignalStep[] = ['ready', 'set', 'go'];
      let stepIdx = 0;
      setCountdown(startSteps[0]);
      try {
        soundEngine.playBeep(false);
      } catch {
        // Ignore
      }
      countdownTimerRef.current = window.setInterval(() => {
        stepIdx += 1;
        if (stepIdx >= startSteps.length) {
          if (countdownTimerRef.current) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          setCountdown(null);
          setPlayer1((p) => ({ ...p, status: 'playing' }));
          setPlayer2((p) => ({ ...p, status: 'playing' }));
          if (targetCat !== 'smart') {
            roundStartAtRef.current = performance.now();
          }
        } else {
          const nextStep = startSteps[stepIdx];
          setCountdown(nextStep);
          try {
            soundEngine.playBeep(nextStep === 'go');
          } catch {
            // Ignore
          }
        }
      }, 360);
    },
    [category, clearAllTimers, difficulty, mode, opponentType, p1Name, p2Name, smartModule]
  );

  const finalizeCompetitionRound = useCallback(() => {
    if (roundResolvedRef.current) return;
    roundResolvedRef.current = true;
    if (aiTimerRef.current) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }

    const round = activeRoundRef.current;
    if (!round) return;

    const p1Ms = roundSubmissionsRef.current[1];
    const p2Ms = roundSubmissionsRef.current[2];
    const p1Answered = p1Ms !== null;
    const p2Answered = p2Ms !== null;

    let nextP1 = player1Ref.current;
    let nextP2 = player2Ref.current;
    let winnerId: 1 | 2 | null = null;
    let fastestMs: number | null = null;

    if (p1Answered && p2Answered) {
      if (p1Ms! < p2Ms!) {
        winnerId = 1;
        fastestMs = p1Ms;
        nextP1 = { ...nextP1, roundsWon: nextP1.roundsWon + 1, status: 'winner' };
        nextP2 = { ...nextP2, status: 'correct' };
      } else if (p2Ms! < p1Ms!) {
        winnerId = 2;
        fastestMs = p2Ms;
        nextP2 = { ...nextP2, roundsWon: nextP2.roundsWon + 1, status: 'winner' };
        nextP1 = { ...nextP1, status: 'correct' };
      } else {
        winnerId = null;
        fastestMs = p1Ms;
        nextP1 = { ...nextP1, roundsWon: nextP1.roundsWon + 1, status: 'correct' };
        nextP2 = { ...nextP2, roundsWon: nextP2.roundsWon + 1, status: 'correct' };
      }
    } else if (p1Answered) {
      winnerId = 1;
      fastestMs = p1Ms;
      nextP1 = { ...nextP1, roundsWon: nextP1.roundsWon + 1, status: 'winner' };
      nextP2 = { ...nextP2, streak: 0, status: 'incorrect' };
    } else if (p2Answered) {
      winnerId = 2;
      fastestMs = p2Ms;
      nextP2 = { ...nextP2, roundsWon: nextP2.roundsWon + 1, status: 'winner' };
      nextP1 = { ...nextP1, streak: 0, status: 'incorrect' };
    } else {
      nextP1 = { ...nextP1, streak: 0, status: 'incorrect' };
      nextP2 = { ...nextP2, streak: 0, status: 'incorrect' };
    }

    player1Ref.current = nextP1;
    player2Ref.current = nextP2;
    setPlayer1(nextP1);
    setPlayer2(nextP2);

    const winnerName =
      winnerId === 1
        ? nextP1.name
        : winnerId === 2
        ? nextP2.name
        : p1Answered && p2Answered
        ? 'Both Correct'
        : 'No Winner';

    const outcome: RoundOutcome = {
      roundNumber: round.roundNumber,
      targetDisplay: round.targetValue,
      targetType: round.inputType === 'symbol-pad' ? 'symbol' : 'number',
      winnerId,
      winnerName,
      responseMs: fastestMs,
      p1Correct: p1Answered,
      p2Correct: p2Answered,
    };

    const nextOutcomes = [...outcomesRef.current, outcome];
    outcomesRef.current = nextOutcomes;
    setRoundOutcomes(nextOutcomes);

    if (p1Answered && p2Answered) {
      setRoundBanner({
        title:
          winnerId === 1
            ? `${nextP1.name} Faster`
            : winnerId === 2
            ? `${nextP2.name} Faster`
            : 'Both Correct',
        subtitle: `${(p1Ms! / 1000).toFixed(2)}s vs ${(p2Ms! / 1000).toFixed(2)}s`,
        tone: 'gold',
      });
    } else if (winnerId) {
      setRoundBanner({
        title: `${winnerName} Wins`,
        subtitle: fastestMs !== null ? `${(fastestMs / 1000).toFixed(2)}s` : 'Round Complete',
        tone: 'gold',
      });
    } else {
      try {
        soundEngine.playWrongSound();
      } catch {
        // Ignore
      }
      setRoundBanner({
        title: 'Time Expired',
        subtitle:
          round.inputType === 'keypad'
            ? `Target ${round.targetValue}`
            : round.targetDisplay,
        tone: 'rose',
      });
    }

    nextRoundTimerRef.current = window.setTimeout(() => {
      if (round.roundNumber >= totalRounds) {
        finishMatch(nextP1, nextP2, nextOutcomes);
      } else {
        launchRound(round.roundNumber + 1, round.targetValue);
      }
    }, 1350);
  }, [finishMatch, launchRound, totalRounds]);

  const concludeSingleRound = useCallback(
    (solved: boolean, responseMs: number | null) => {
      if (roundResolvedRef.current) return;
      roundResolvedRef.current = true;

      const round = activeRoundRef.current;
      if (!round) return;

      const timeLimitMs = DIFFICULTY_SPECS[difficulty].roundTimeSec * 1000;
      const speedRatio =
        responseMs !== null ? Math.max(0, 1 - responseMs / timeLimitMs) : 0;
      const roundPoints = solved ? 150 + Math.round(speedRatio * 100) : 0;

      let nextP1 = player1Ref.current;
      const nextP2 = player2Ref.current;

      if (solved) {
        const nextStreak = nextP1.streak + 1;
        nextP1 = {
          ...nextP1,
          score: nextP1.score + roundPoints,
          roundsWon: nextP1.roundsWon + 1,
          correctCount: nextP1.correctCount + 1,
          attemptsCount: nextP1.attemptsCount + 1,
          totalResponseMs: nextP1.totalResponseMs + (responseMs ?? 0),
          lastResponseMs: responseMs,
          fastestResponseMs:
            responseMs !== null &&
            (nextP1.fastestResponseMs === null || responseMs < nextP1.fastestResponseMs)
              ? responseMs
              : nextP1.fastestResponseMs,
          streak: nextStreak,
          bestStreak: Math.max(nextP1.bestStreak, nextStreak),
          status: 'correct',
        };
      } else {
        nextP1 = { ...nextP1, streak: 0, status: 'incorrect' };
      }

      player1Ref.current = nextP1;
      setPlayer1(nextP1);

      const outcome: RoundOutcome = {
        roundNumber: round.roundNumber,
        targetDisplay: round.targetValue,
        targetType: round.inputType === 'symbol-pad' ? 'symbol' : 'number',
        winnerId: solved ? 1 : null,
        winnerName: solved ? nextP1.name : 'No Winner',
        responseMs,
        p1Correct: solved,
        p2Correct: undefined,
      };

      const nextOutcomes = [...outcomesRef.current, outcome];
      outcomesRef.current = nextOutcomes;
      setRoundOutcomes(nextOutcomes);

      if (solved) {
        try {
          soundEngine.playCorrectSound(nextP1.streak);
        } catch {
          // Ignore
        }
        setRoundBanner({
          title: 'Correct',
          subtitle: responseMs !== null ? `${(responseMs / 1000).toFixed(2)}s` : `+${roundPoints}`,
          tone: 'emerald',
        });
      } else {
        try {
          soundEngine.playWrongSound();
        } catch {
          // Ignore
        }
        setRoundBanner({
          title: 'Time Expired',
          subtitle:
            round.inputType === 'keypad'
              ? `Target ${round.targetValue}`
              : round.targetDisplay,
          tone: 'rose',
        });
      }

      nextRoundTimerRef.current = window.setTimeout(() => {
        if (round.roundNumber >= totalRounds) {
          finishMatch(nextP1, nextP2, nextOutcomes);
        } else {
          launchRound(round.roundNumber + 1, round.targetValue);
        }
      }, 1350);
    },
    [difficulty, finishMatch, launchRound, totalRounds]
  );

  // Records a player's correct answer. In Competition mode, NEVER closes the round on the other player:
  // both players can answer independently until both finish or the round timer expires.
  const recordPlayerCorrectAnswer = useCallback(
    (playerId: 1 | 2, responseMs: number) => {
      if (roundResolvedRef.current) return;

      if (mode === 'single') {
        concludeSingleRound(true, responseMs);
        return;
      }

      // Already answered this round — ignore duplicate completion
      if (roundSubmissionsRef.current[playerId] !== null) return;

      const timeLimitMs = DIFFICULTY_SPECS[difficulty].roundTimeSec * 1000;
      const speedRatio = Math.max(0, 1 - responseMs / timeLimitMs);
      const roundPoints = 150 + Math.round(speedRatio * 100);

      roundSubmissionsRef.current = {
        ...roundSubmissionsRef.current,
        [playerId]: responseMs,
      };
      setRoundSubmissions({ ...roundSubmissionsRef.current });

      const updateCorrectPlayer = (prev: PlayerMatchState): PlayerMatchState => {
        const nextStreak = prev.streak + 1;
        return {
          ...prev,
          score: prev.score + roundPoints,
          correctCount: prev.correctCount + 1,
          attemptsCount: prev.attemptsCount + 1,
          totalResponseMs: prev.totalResponseMs + responseMs,
          lastResponseMs: responseMs,
          fastestResponseMs:
            prev.fastestResponseMs === null || responseMs < prev.fastestResponseMs
              ? responseMs
              : prev.fastestResponseMs,
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          status: 'correct',
        };
      };

      let streakForAudio = 1;
      if (playerId === 1) {
        const nextP1 = updateCorrectPlayer(player1Ref.current);
        player1Ref.current = nextP1;
        setPlayer1(nextP1);
        streakForAudio = nextP1.streak;
      } else {
        const nextP2 = updateCorrectPlayer(player2Ref.current);
        player2Ref.current = nextP2;
        setPlayer2(nextP2);
        streakForAudio = nextP2.streak;
      }

      try {
        soundEngine.playCorrectSound(streakForAudio);
      } catch {
        // Ignore
      }

      // Only conclude the round once BOTH players have submitted their answer!
      if (
        roundSubmissionsRef.current[1] !== null &&
        roundSubmissionsRef.current[2] !== null
      ) {
        finalizeCompetitionRound();
      }
    },
    [concludeSingleRound, difficulty, finalizeCompetitionRound, mode]
  );

  const isSmartFlashing = activeRound?.category === 'smart' && smartPhase === 'flash';

  // Smart Challenge: flash target centrally on empty screen, then vanish and launch active targets
  useEffect(() => {
    if (
      view !== 'playing' ||
      isPaused ||
      countdown !== null ||
      roundBanner ||
      !activeRound ||
      activeRound.category !== 'smart' ||
      smartPhase !== 'flash'
    ) {
      return;
    }

    try {
      soundEngine.playTargetActivate();
    } catch {
      // Ignore
    }

    const flashDuration = activeRound.flashTargetMs ?? 1100;
    flashTimerRef.current = window.setTimeout(() => {
      flashTimerRef.current = null;
      if (roundResolvedRef.current) return;
      setSmartPhase('active');
      roundStartAtRef.current = performance.now();
      try {
        soundEngine.playBeep(true);
      } catch {
        // Ignore
      }
    }, flashDuration);

    return () => {
      if (flashTimerRef.current) {
        window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = null;
      }
    };
  }, [view, isPaused, countdown, roundBanner, activeRound, smartPhase]);

  // Match clock & Round countdown timer
  useEffect(() => {
    if (view !== 'playing' || isPaused || countdown !== null || roundBanner || isSmartFlashing) {
      return;
    }

    const tickInterval = window.setInterval(() => {
      if (roundResolvedRef.current) return;
      const elapsed = Math.max(0, performance.now() - roundStartAtRef.current);
      setRoundElapsedMs(elapsed);
      if (elapsed >= spec.roundTimeSec * 1000) {
        if (mode === 'competition') {
          finalizeCompetitionRound();
        } else {
          concludeSingleRound(false, null);
        }
      }
    }, 50);

    const secInterval = window.setInterval(() => {
      setMatchElapsedSec((prev) => prev + 1);
    }, 1000);

    return () => {
      window.clearInterval(tickInterval);
      window.clearInterval(secInterval);
    };
  }, [
    view,
    isPaused,
    countdown,
    roundBanner,
    isSmartFlashing,
    mode,
    spec.roundTimeSec,
    concludeSingleRound,
    finalizeCompetitionRound,
  ]);

  // AI Rival timing in Competition mode (when opponentType === 'ai')
  useEffect(() => {
    if (
      view !== 'playing' ||
      mode !== 'competition' ||
      opponentType !== 'ai' ||
      isPaused ||
      countdown !== null ||
      roundBanner ||
      isSmartFlashing ||
      !activeRound ||
      roundSubmissionsRef.current[2] !== null
    ) {
      return;
    }

    const baseDelayMs =
      difficulty === 'master' ? 1650 : difficulty === 'pro' ? 2300 : 3000;
    const jitterMs = Math.floor(Math.random() * 1400);
    aiTimerRef.current = window.setTimeout(() => {
      if (roundResolvedRef.current || roundSubmissionsRef.current[2] !== null) return;
      const elapsed = Math.max(120, Math.round(performance.now() - roundStartAtRef.current));
      setPlayer2((p) => {
        const next = {
          ...p,
          inputValue: activeRound.inputType === 'keypad' ? activeRound.targetValue : '',
        };
        player2Ref.current = next;
        return next;
      });
      // Register AI's answer without locking out Player 1!
      recordPlayerCorrectAnswer(2, elapsed);
    }, baseDelayMs + jitterMs);

    return () => {
      if (aiTimerRef.current) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [
    view,
    mode,
    opponentType,
    isPaused,
    countdown,
    roundBanner,
    isSmartFlashing,
    activeRound,
    difficulty,
    recordPlayerCorrectAnswer,
  ]);

  const handleDirectTap = useCallback(
    (playerId: 1 | 2, submittedVal: string, itemId: string) => {
      if (
        view !== 'playing' ||
        isPaused ||
        countdown !== null ||
        roundResolvedRef.current ||
        !activeRoundRef.current
      ) {
        return;
      }
      if (playerId === 2 && opponentType === 'ai') return;
      if (mode === 'competition' && roundSubmissionsRef.current[playerId] !== null) return;

      const round = activeRoundRef.current;
      if (round.category === 'smart' && smartPhase === 'flash') return;

      const normalized = submittedVal.trim();
      if (!normalized) return;

      const triggerWrongFeedback = () => {
        try {
          soundEngine.playWrongSound();
        } catch {
          // Ignore
        }
        setWrongItemByPlayer((prev) => ({ ...prev, [playerId]: itemId }));

        const updateWrong = (prev: PlayerMatchState): PlayerMatchState => ({
          ...prev,
          attemptsCount: prev.attemptsCount + 1,
          streak: 0,
          status: 'incorrect',
        });

        if (playerId === 1) {
          setPlayer1((prev) => {
            const next = updateWrong(prev);
            player1Ref.current = next;
            return next;
          });
        } else {
          setPlayer2((prev) => {
            const next = updateWrong(prev);
            player2Ref.current = next;
            return next;
          });
        }

        if (wrongClearTimersRef.current[playerId]) {
          window.clearTimeout(wrongClearTimersRef.current[playerId]);
        }
        wrongClearTimersRef.current[playerId] = window.setTimeout(() => {
          setWrongItemByPlayer((prev) => ({ ...prev, [playerId]: null }));
          if (roundResolvedRef.current) return;
          if (mode === 'competition' && roundSubmissionsRef.current[playerId] !== null) return;
          const resetToPlaying = (prev: PlayerMatchState): PlayerMatchState => ({
            ...prev,
            status: 'playing',
          });
          if (playerId === 1) setPlayer1(resetToPlaying);
          else setPlayer2(resetToPlaying);
        }, 380);
      };

      // Smart Challenge — Number Round: tap individual 0-9 moving digits in exact target sequence
      if (round.category === 'smart' && round.smartKind === 'number') {
        const currentPlayer = playerId === 1 ? player1Ref.current : player2Ref.current;
        const currentPrefix = currentPlayer.inputValue;
        const expectedNextDigit = round.targetValue[currentPrefix.length];

        if (normalized === expectedNextDigit) {
          const nextPrefix = currentPrefix + normalized;

          if (playerId === 1) {
            const updatedP1 = { ...player1Ref.current, inputValue: nextPrefix };
            player1Ref.current = updatedP1;
            setPlayer1(updatedP1);
          } else {
            const updatedP2 = { ...player2Ref.current, inputValue: nextPrefix };
            player2Ref.current = updatedP2;
            setPlayer2(updatedP2);
          }

          setCorrectItemByPlayer((prev) => ({ ...prev, [playerId]: itemId }));
          if (correctClearTimersRef.current[playerId]) {
            window.clearTimeout(correctClearTimersRef.current[playerId]);
          }
          correctClearTimersRef.current[playerId] = window.setTimeout(() => {
            setCorrectItemByPlayer((prev) => ({ ...prev, [playerId]: null }));
          }, 260);

          if (nextPrefix === round.targetValue) {
            try {
              soundEngine.playPunchImpact(0.85);
            } catch {
              // Ignore
            }
            const elapsed = Math.max(80, Math.round(performance.now() - roundStartAtRef.current));
            recordPlayerCorrectAnswer(playerId, elapsed);
          } else {
            try {
              soundEngine.playTargetActivate();
            } catch {
              // Ignore
            }
          }
          return;
        }

        triggerWrongFeedback();
        return;
      }

      // Standard direct-tap exact match (Number Challenge, Image Challenge, Smart Shape rounds)
      if (normalized === round.targetValue) {
        try {
          soundEngine.playPunchImpact(0.85);
        } catch {
          // Ignore
        }
        const elapsed = Math.max(80, Math.round(performance.now() - roundStartAtRef.current));
        recordPlayerCorrectAnswer(playerId, elapsed);
      } else {
        triggerWrongFeedback();
      }
    },
    [countdown, isPaused, mode, opponentType, recordPlayerCorrectAnswer, smartPhase, view]
  );

  // Escape key toggles Pause during active play
  useEffect(() => {
    if (view !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view]);

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const openCategorySetup = (cat: SpeedDigitCategory, nextMode?: SpeedDigitMode) => {
    clearAllTimers();
    setCategory(cat);
    if (nextMode) setMode(nextMode);
    setView('setup');
  };

  const p1Leading = mode === 'competition' && player1.score > player2.score;
  const p2Leading = mode === 'competition' && player2.score > player1.score;

  const categoryTitle =
    category === 'number'
      ? 'Number Challenge'
      : category === 'image'
      ? 'Image Challenge'
      : 'Smart Challenge';

  return (
    <div
      className="min-h-screen w-full bg-[#060D1F] text-slate-100 font-body flex flex-col selection:bg-[#EAB308] selection:text-[#060D1F]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 0%, rgba(234, 179, 8, 0.08) 0%, rgba(6, 13, 31, 0) 52%)',
      }}
    >
      {/* Top Navigation Bar — Clean 3-Zone Contract */}
      <header className="w-full border-b border-slate-800/90 bg-[#060D1F]/95 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              clearAllTimers();
              setView('hub');
            }}
            className="font-display text-lg sm:text-xl font-bold tracking-[0.16em] text-white hover:text-[#FDE047] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="text-[#EAB308]">VISION</span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Vision Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            <button
              type="button"
              onClick={() => {
                clearAllTimers();
                setView('hub');
              }}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'hub'
                  ? 'border-[#EAB308] text-white'
                  : 'border-transparent hover:text-white'
              }`}
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => openCategorySetup('number')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                (view === 'setup' || view === 'playing') && category === 'number'
                  ? 'border-[#EAB308] text-white'
                  : 'border-transparent hover:text-white'
              }`}
            >
              Number Challenge
            </button>
            <button
              type="button"
              onClick={() => openCategorySetup('image')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                (view === 'setup' || view === 'playing') && category === 'image'
                  ? 'border-[#EAB308] text-white'
                  : 'border-transparent hover:text-white'
              }`}
            >
              Image Challenge
            </button>
            <button
              type="button"
              onClick={() => openCategorySetup('smart')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                (view === 'setup' || view === 'playing') && category === 'smart'
                  ? 'border-[#EAB308] text-white'
                  : 'border-transparent hover:text-white'
              }`}
            >
              Smart Challenge
            </button>
            <button
              type="button"
              onClick={() => {
                clearAllTimers();
                setView('leaderboard');
              }}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'leaderboard' || view === 'results'
                  ? 'border-[#EAB308] text-white'
                  : 'border-transparent hover:text-white'
              }`}
            >
              Leaderboard
            </button>
          </nav>

          {/* Zone 3: Single Primary Exit Action back to Mind Sport */}
          <button
            type="button"
            onClick={() => {
              clearAllTimers();
              onBackToMindSport();
            }}
            className="px-4 py-2 rounded-xl border border-slate-700 hover:border-[#EAB308]/60 bg-[#0B1528] text-xs sm:text-sm font-medium text-slate-200 hover:text-white flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#EAB308]" />
            <span>Mind Sport</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {/* ============================================================
            VIEW 1: MAIN GAME CATEGORIES HUB
           ============================================================ */}
        {view === 'hub' && (
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-8">
            {/* Hero Intro & Difficulty Profile Selector */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-800/80">
              <div className="max-w-2xl">
                <div className="text-xs font-medium text-[#F59E0B] tracking-wide mb-2">
                  Mind Sport Cognitive Arena · Three Independent Modules
                </div>
                <h1 className="font-display text-3xl sm:text-5xl font-bold text-white tracking-tight text-balance leading-[1.12]">
                  Visual recognition and reaction speed under orbital motion.
                </h1>
                <p className="text-sm sm:text-base text-slate-300 mt-3 leading-relaxed max-w-xl">
                  Launch any module directly in Single Player mode or start a symmetric
                  Two-Player Competition on the shared arena.
                </p>
              </div>

              {/* Difficulty Quick Selector */}
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
                  Difficulty
                </span>
                <div className="flex items-center p-1 rounded-xl bg-[#0B1528] border border-slate-800">
                  {(['standard', 'pro', 'master'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDifficulty(diff)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap cursor-pointer ${
                        difficulty === diff
                          ? 'bg-[#EAB308] text-[#060D1F]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Three Independent Game Category Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {CATEGORY_CARDS.map((card) => (
                <article
                  key={card.id}
                  className="group rounded-2xl bg-[#0B1528] border border-slate-800 hover:border-[#EAB308]/60 p-6 flex flex-col justify-between gap-6 transition-all duration-200"
                >
                  <div className="flex flex-col gap-5">
                    {/* Minimal Editorial Index & Title */}
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="font-mono-nums text-xs font-semibold text-[#EAB308] mb-1">
                          Category {card.index} · {card.subtitle}
                        </div>
                        <h2 className="font-display text-2xl font-bold text-white">
                          {card.title}
                        </h2>
                      </div>
                    </div>

                    {/* Clean Bespoke Circular Arena Preview SVG */}
                    <div className="w-full aspect-[16/10] rounded-xl bg-[#071022] border border-slate-800/80 flex items-center justify-center overflow-hidden">
                      <svg
                        viewBox="0 0 220 140"
                        className="w-full h-full max-w-[220px]"
                        aria-hidden="true"
                      >
                        <circle
                          cx="110"
                          cy="70"
                          r="56"
                          fill="none"
                          stroke="rgba(234,179,8,0.28)"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        <circle
                          cx="110"
                          cy="70"
                          r="38"
                          fill="none"
                          stroke="rgba(234,179,8,0.45)"
                          strokeWidth="1"
                        />
                        <circle
                          cx="110"
                          cy="70"
                          r="20"
                          fill="#0A1730"
                          stroke="#EAB308"
                          strokeWidth="1.8"
                          strokeDasharray={card.id === 'smart' ? '3 2.5' : undefined}
                        />

                        {card.id === 'number' && (
                          <>
                            <text
                              x="110"
                              y="76"
                              textAnchor="middle"
                              fill="#FFFFFF"
                              fontSize="16"
                              fontWeight="700"
                              fontFamily="Outfit, sans-serif"
                            >
                              22
                            </text>
                            {[
                              { x: 110, y: 18, v: '14' },
                              { x: 162, y: 46, v: '22', hi: true },
                              { x: 158, y: 102, v: '7' },
                              { x: 64, y: 104, v: '39' },
                              { x: 56, y: 48, v: '1' },
                            ].map((n, idx) => (
                              <g key={idx}>
                                <circle
                                  cx={n.x}
                                  cy={n.y}
                                  r="11"
                                  fill={n.hi ? '#1D1910' : '#0C1A33'}
                                  stroke={n.hi ? '#F59E0B' : 'rgba(234,179,8,0.35)'}
                                  strokeWidth={n.hi ? '1.6' : '1'}
                                />
                                <text
                                  x={n.x}
                                  y={n.y + 4}
                                  textAnchor="middle"
                                  fill={n.hi ? '#FDE047' : '#FFFFFF'}
                                  fontSize="9.5"
                                  fontWeight="700"
                                  fontFamily="Outfit, sans-serif"
                                >
                                  {n.v}
                                </text>
                              </g>
                            ))}
                          </>
                        )}

                        {card.id === 'image' && (
                          <>
                            <polygon
                              points="110,60 119,70 110,80 101,70"
                              fill="rgba(234,179,8,0.22)"
                              stroke="#FDE047"
                              strokeWidth="1.6"
                            />
                            <circle cx="110" cy="18" r="10" fill="#0C1A33" stroke="rgba(234,179,8,0.35)" />
                            <polygon points="110,13 115,22 105,22" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />

                            <circle cx="162" cy="52" r="11" fill="#1D1910" stroke="#F59E0B" strokeWidth="1.6" />
                            <polygon points="162,46 168,52 162,58 156,52" fill="none" stroke="#FDE047" strokeWidth="1.5" />

                            <circle cx="148" cy="110" r="10" fill="#0C1A33" stroke="rgba(234,179,8,0.35)" />
                            <rect x="144" y="106" width="8" height="8" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />

                            <circle cx="62" cy="96" r="10" fill="#0C1A33" stroke="rgba(234,179,8,0.35)" />
                            <circle cx="62" cy="96" r="4" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />

                            <circle cx="60" cy="44" r="10" fill="#0C1A33" stroke="rgba(234,179,8,0.35)" />
                            <path d="M56 44h8M60 40v8" stroke="#FFFFFF" strokeWidth="1.3" />
                          </>
                        )}

                        {card.id === 'smart' && (
                          <>
                            {/* Flashed center target inside circular medallion */}
                            {smartModule === 'shapes-flash' ? (
                              <polygon
                                points="110,60 119,70 110,80 101,70"
                                fill="rgba(234,179,8,0.22)"
                                stroke="#FDE047"
                                strokeWidth="1.6"
                              />
                            ) : (
                              <text
                                x="110"
                                y="76"
                                textAnchor="middle"
                                fill="#FDE047"
                                fontSize="15.5"
                                fontWeight="700"
                                fontFamily="Outfit, sans-serif"
                              >
                                12
                              </text>
                            )}

                            {smartModule === 'shapes-flash' ? (
                              <>
                                <circle cx="76" cy="34" r="10.5" fill="#1D1910" stroke="#F59E0B" strokeWidth="1.5" />
                                <polygon points="76,29 81,34 76,39 71,34" fill="none" stroke="#FDE047" strokeWidth="1.4" />

                                <circle cx="152" cy="42" r="10.5" fill="#0C1A33" stroke="rgba(234,179,8,0.35)" />
                                <polygon points="152,37 157,46 147,46" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />

                                <circle cx="148" cy="102" r="10.5" fill="#0C1A33" stroke="rgba(234,179,8,0.35)" />
                                <rect x="144" y="98" width="8" height="8" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />

                                <circle cx="64" cy="88" r="10.5" fill="#0C1A33" stroke="rgba(234,179,8,0.35)" />
                                <circle cx="64" cy="88" r="4" fill="none" stroke="#FFFFFF" strokeWidth="1.3" />

                                <circle cx="112" cy="116" r="10" fill="#0C1A33" stroke="rgba(234,179,8,0.42)" />
                                <path d="M108 116h8M112 112v8" stroke="#FFFFFF" strokeWidth="1.3" />
                              </>
                            ) : (
                              <>
                                {/* Orbiting circular 0-9 digits on the golden rings */}
                                {[
                                  { x: 76, y: 34, v: '1', hi: true },
                                  { x: 152, y: 42, v: '2', hi: true },
                                  { x: 148, y: 102, v: '7', hi: false },
                                  { x: 64, y: 88, v: '4', hi: false },
                                  ...(smartModule === 'numbers-flash'
                                    ? [{ x: 112, y: 116, v: '9', hi: false }]
                                    : []),
                                ].map((n, idx) => (
                                  <g key={idx}>
                                    <circle
                                      cx={n.x}
                                      cy={n.y}
                                      r="10.5"
                                      fill={n.hi ? '#1D1910' : '#0C1A33'}
                                      stroke={n.hi ? '#F59E0B' : 'rgba(234,179,8,0.35)'}
                                      strokeWidth={n.hi ? '1.5' : '1'}
                                    />
                                    <text
                                      x={n.x}
                                      y={n.y + 3.8}
                                      textAnchor="middle"
                                      fill={n.hi ? '#FDE047' : '#FFFFFF'}
                                      fontSize="9.5"
                                      fontWeight="700"
                                      fontFamily="Outfit, sans-serif"
                                    >
                                      {n.v}
                                    </text>
                                  </g>
                                ))}

                                {smartModule === 'mixed-flash' && (
                                  <>
                                    <circle
                                      cx="112"
                                      cy="116"
                                      r="10"
                                      fill="#0C1A33"
                                      stroke="rgba(234,179,8,0.42)"
                                      strokeWidth="1"
                                    />
                                    <polygon
                                      points="112,111 117,116 112,121 107,116"
                                      fill="none"
                                      stroke="#FDE047"
                                      strokeWidth="1.4"
                                    />
                                  </>
                                )}
                              </>
                            )}
                          </>
                        )}
                      </svg>
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed">{card.description}</p>

                    {/* Smart Challenge Direct Mode Selector: Numbers | Shapes | Mixed */}
                    {card.id === 'smart' && (
                      <div
                        role="group"
                        aria-label="Smart Challenge Content Mode"
                        className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#071022] border border-slate-800"
                      >
                        {SMART_MODE_TABS.map((tab) => {
                          const active = smartModule === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setSmartModule(tab.id)}
                              className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'bg-[#EAB308] text-[#060D1F]'
                                  : 'text-slate-300 hover:text-white hover:bg-[#11203B]'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Direct Category Action Row: Single (Primary) + Competition + Configure */}
                  <div className="pt-4 border-t border-slate-800/80 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        startMatch({
                          category: card.id,
                          mode: 'single',
                          smartModule: card.id === 'smart' ? smartModule : undefined,
                        })
                      }
                      className="flex-1 py-2.5 px-3.5 rounded-xl bg-[#EAB308] hover:bg-[#FACC15] text-[#060D1F] font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <User className="w-4 h-4" />
                      <span>Single</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        startMatch({
                          category: card.id,
                          mode: 'competition',
                          smartModule: card.id === 'smart' ? smartModule : undefined,
                        })
                      }
                      className="flex-1 py-2.5 px-3.5 rounded-xl bg-[#11203B] hover:bg-[#192D52] border border-slate-700 hover:border-[#EAB308]/60 text-white font-semibold text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Users className="w-4 h-4 text-[#EAB308]" />
                      <span>Competition</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openCategorySetup(card.id)}
                      aria-label={`Configure ${card.title}`}
                      className="p-2.5 rounded-xl bg-[#071022] hover:bg-[#11203B] border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
                    >
                      <Sliders className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Bottom Summary Strip (Unboxed Metrics & Quick Access) */}
            <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-slate-200 font-medium">Active Profile:</span>
                <span>{DIFFICULTY_SPECS[difficulty].label}</span>
                <span aria-hidden="true">·</span>
                <span>{DIFFICULTY_SPECS[difficulty].description}</span>
              </div>
              <button
                type="button"
                onClick={() => setView('leaderboard')}
                className="text-[#FBBF24] hover:text-[#FDE047] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>View Competition Leaderboard</span>
              </button>
            </div>
          </div>
        )}

        {/* ============================================================
            VIEW 2: COMPETITION / GAME SETUP DASHBOARD
           ============================================================ */}
        {view === 'setup' && (
          <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
              <div>
                <div className="text-xs font-medium text-[#F59E0B] mb-1">
                  Match Configuration · Vision Arena
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {categoryTitle} Setup
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setView('hub')}
                className="self-start sm:self-auto px-4 py-2 rounded-xl bg-[#0B1528] hover:bg-[#11203B] border border-slate-700 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Back to Categories
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Configuration Column */}
              <div className="lg:col-span-7 rounded-2xl bg-[#0B1528] border border-slate-800 p-6 flex flex-col gap-6">
                {/* Category Switcher */}
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-2.5">
                    Game Category
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {CATEGORY_CARDS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCategory(c.id)}
                        className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          category === c.id
                            ? 'bg-[#1A2018] border-[#EAB308] text-[#FDE047]'
                            : 'bg-[#071022] border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {c.title.replace(' Challenge', '')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Smart Challenge Modular Protocol Selector */}
                {category === 'smart' && (
                  <div className="pt-4 border-t border-slate-800">
                    <div className="flex items-center justify-between mb-2.5">
                      <label className="text-xs font-semibold text-[#FBBF24]">
                        Smart Challenge Module
                      </label>
                      <span className="text-xs text-slate-400">Modular rule architecture</span>
                    </div>
                    <div className="flex flex-col gap-2">
                      {SMART_MODULES.map((mod) => (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() => setSmartModule(mod.id)}
                          className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                            smartModule === mod.id
                              ? 'bg-[#171B16] border-[#EAB308] text-white'
                              : 'bg-[#071022] border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-semibold text-white">
                              {mod.title}
                            </span>
                            <span className="text-xs text-slate-400">{mod.subtitle}</span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{mod.ruleSummary}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Game Mode */}
                <div className="pt-4 border-t border-slate-800">
                  <label className="text-xs font-semibold text-slate-300 block mb-2.5">
                    Gameplay Mode
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setMode('single')}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                        mode === 'single'
                          ? 'bg-[#171B16] border-[#EAB308]'
                          : 'bg-[#071022] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-display text-sm font-bold text-white flex items-center gap-2">
                        <User className="w-4 h-4 text-[#EAB308]" />
                        <span>Single Player</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Focused solo arena tracking response time & accuracy.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMode('competition')}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                        mode === 'competition'
                          ? 'bg-[#171B16] border-[#EAB308]'
                          : 'bg-[#071022] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-display text-sm font-bold text-white flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#EAB308]" />
                        <span>Two-Player Competition</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Balanced split-screen duel with shared orbital arena.
                      </p>
                    </button>
                  </div>
                </div>

                {/* Difficulty & Round Count */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-2">
                      Difficulty Level
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['standard', 'pro', 'master'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDifficulty(d)}
                          className={`py-2 rounded-xl border text-xs font-semibold capitalize transition-colors cursor-pointer ${
                            difficulty === d
                              ? 'bg-[#EAB308] border-[#EAB308] text-[#060D1F]'
                              : 'bg-[#071022] border-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2">
                      {DIFFICULTY_SPECS[difficulty].description}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-300 block mb-2">
                      Match Length
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[5, 8, 10, 12].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setTotalRounds(r)}
                          className={`py-2 rounded-xl border text-xs font-semibold font-mono-nums tabular-nums transition-colors cursor-pointer ${
                            totalRounds === r
                              ? 'bg-[#EAB308] border-[#EAB308] text-[#060D1F]'
                              : 'bg-[#071022] border-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2">
                      {totalRounds} synchronized rounds · {spec.roundTimeSec}s per round
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Players & Ready Check */}
              <div className="lg:col-span-5 rounded-2xl bg-[#0B1528] border border-slate-800 p-6 flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-white">
                    {mode === 'competition' ? 'Competitors & Ready Check' : 'Player Profile'}
                  </h3>
                  {mode === 'competition' && (
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#071022] border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setOpponentType('human')}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          opponentType === 'human'
                            ? 'bg-[#17284A] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        2 Players
                      </button>
                      <button
                        type="button"
                        onClick={() => setOpponentType('ai')}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          opponentType === 'ai'
                            ? 'bg-[#17284A] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        vs AI Rival
                      </button>
                    </div>
                  )}
                </div>

                {/* Player 1 Card */}
                <div className="p-4 rounded-xl bg-[#071022] border border-slate-800 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-sky-300">
                      {mode === 'competition' ? 'Left Arena · Player 1' : 'Active Player'}
                    </span>
                    {mode === 'competition' && (
                      <button
                        type="button"
                        onClick={() => setP1Ready((r) => !r)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          p1Ready
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {p1Ready && <Check className="w-3 h-3" />}
                        <span>{p1Ready ? 'Ready' : 'Mark Ready'}</span>
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full border-2 border-sky-400/70 bg-sky-950/40 text-sky-200 flex items-center justify-center font-display text-sm font-bold shrink-0">
                      {getInitials(p1Name)}
                    </div>
                    <input
                      type="text"
                      value={p1Name}
                      onChange={(e) => setP1Name(e.target.value)}
                      maxLength={20}
                      placeholder="Player 1"
                      className="w-full px-3 py-2 rounded-lg bg-[#0B1528] border border-slate-700 text-sm font-medium text-white focus:outline-none focus:border-[#EAB308]"
                    />
                  </div>
                </div>

                {/* Player 2 Card (Competition Mode) */}
                {mode === 'competition' && (
                  <div className="p-4 rounded-xl bg-[#071022] border border-slate-800 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#FBBF24]">
                        Right Arena · {opponentType === 'ai' ? 'AI Rival' : 'Player 2'}
                      </span>
                      <button
                        type="button"
                        disabled={opponentType === 'ai'}
                        onClick={() => setP2Ready((r) => !r)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors disabled:cursor-default ${
                          opponentType === 'ai' || p2Ready
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                        }`}
                      >
                        {(opponentType === 'ai' || p2Ready) && <Check className="w-3 h-3" />}
                        <span>{opponentType === 'ai' || p2Ready ? 'Ready' : 'Mark Ready'}</span>
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full border-2 border-[#F59E0B]/70 bg-amber-950/40 text-amber-200 flex items-center justify-center font-display text-sm font-bold shrink-0">
                        {opponentType === 'ai' ? 'AI' : getInitials(p2Name)}
                      </div>
                      <input
                        type="text"
                        value={opponentType === 'ai' ? 'AI Rival' : p2Name}
                        disabled={opponentType === 'ai'}
                        onChange={(e) => setP2Name(e.target.value)}
                        maxLength={20}
                        placeholder="Player 2"
                        className="w-full px-3 py-2 rounded-lg bg-[#0B1528] border border-slate-700 text-sm font-medium text-white focus:outline-none focus:border-[#EAB308] disabled:opacity-60"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={mode === 'competition' && (!p1Ready || (opponentType === 'human' && !p2Ready))}
                  onClick={() => startMatch()}
                  className="mt-2 w-full py-3.5 px-6 rounded-xl bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-40 disabled:cursor-not-allowed text-[#060D1F] font-display font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>
                    {mode === 'competition' ? 'Start Competition' : 'Start Challenge'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            VIEW 3A: SINGLE PLAYER ARENA — ONE UNIFIED DIRECT-TAP SCREEN
           ============================================================ */}
        {view === 'playing' && mode === 'single' && (() => {
          const remainingSec = Math.max(0, spec.roundTimeSec - roundElapsedMs / 1000);
          const isTimeLow = remainingSec <= 3 && countdown === null && !roundBanner;
          const accuracyPct =
            player1.attemptsCount > 0
              ? Math.round((player1.correctCount / player1.attemptsCount) * 100)
              : 100;

          return (
            <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex-1 flex flex-col justify-between gap-2">
              {/* Compact Single-Row Command & Telemetry HUD */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-slate-800/90">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-tight">
                    {categoryTitle}
                  </h2>
                  <div className="text-xs text-slate-400 flex items-center gap-2 font-mono-nums tabular-nums">
                    <span>Single</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Round {currentRoundNum} / {totalRounds}
                    </span>
                  </div>
                </div>

                {/* Live Timer, Score, Accuracy & Streak */}
                <div className="flex items-center gap-5 sm:gap-7">
                  <div>
                    <div className="text-[11px] font-medium text-slate-400">Timer</div>
                    <div
                      className={`font-mono-nums text-xl sm:text-2xl font-bold tabular-nums leading-tight ${
                        isTimeLow && !isSmartFlashing ? 'text-[#F97316]' : 'text-white'
                      }`}
                    >
                      {countdown !== null || isSmartFlashing
                        ? `${spec.roundTimeSec.toFixed(1)}s`
                        : `${remainingSec.toFixed(1)}s`}
                    </div>
                  </div>
                  <div className="h-8 w-px bg-slate-800" aria-hidden="true" />
                  <div>
                    <div className="text-[11px] font-medium text-slate-400">Score</div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-[#FDE047] tabular-nums leading-tight">
                      {player1.score}
                    </div>
                  </div>
                  <div className="h-8 w-px bg-slate-800 hidden sm:block" aria-hidden="true" />
                  <div className="hidden sm:block">
                    <div className="text-[11px] font-medium text-slate-400">Accuracy</div>
                    <div className="font-mono-nums text-xl font-bold text-slate-200 tabular-nums leading-tight">
                      {accuracyPct}%
                    </div>
                  </div>
                  <div className="h-8 w-px bg-slate-800 hidden md:block" aria-hidden="true" />
                  <div className="hidden md:block">
                    <div className="text-[11px] font-medium text-slate-400">Streak</div>
                    <div className="font-mono-nums text-xl font-bold text-white tabular-nums leading-tight">
                      {player1.streak}
                    </div>
                  </div>
                </div>

                {/* Match Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  {category === 'smart' && (
                    <div
                      role="group"
                      aria-label="Smart Challenge Mode"
                      className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B1528] border border-slate-800"
                    >
                      {SMART_MODE_TABS.map((tab) => {
                        const active = smartModule === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              if (smartModule !== tab.id) {
                                startMatch({ category: 'smart', mode: 'single', smartModule: tab.id });
                              }
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#EAB308] text-[#060D1F]'
                                : 'text-slate-300 hover:text-white hover:bg-[#11203B]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => startMatch({ mode: 'competition' })}
                    className="px-3 py-1.5 rounded-xl bg-[#0B1528] hover:bg-[#11203B] border border-slate-700 hover:border-[#EAB308]/50 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Users className="w-3.5 h-3.5 text-[#EAB308]" />
                    <span>Competition</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPaused((p) => !p)}
                    className="px-3 py-1.5 rounded-xl bg-[#0B1528] hover:bg-[#11203B] border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{isPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startMatch()}
                    className="px-3 py-1.5 rounded-xl bg-[#0B1528] hover:bg-[#11203B] border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restart</span>
                  </button>
                </div>
              </div>

              {/* Centered Single-Screen Interactive Circular Arena — Unified Format */}
              <div className="flex-1 flex flex-col items-center justify-center gap-2.5">
                <p className="text-xs sm:text-sm font-semibold text-[#FBBF24] text-center">
                  {activeRound?.category === 'smart'
                    ? isSmartFlashing
                      ? activeRound.smartKind === 'number'
                        ? 'Memorize the flashed number before it disappears'
                        : 'Memorize the flashed shape before it disappears'
                      : activeRound.instruction
                    : activeRound?.instruction || 'Find and tap the target directly on the circle'}
                </p>

                <CircularArena
                  round={activeRound}
                  difficulty={difficulty}
                  isPaused={isPaused}
                  countdown={countdown}
                  smartPhase={activeRound?.category === 'smart' ? smartPhase : 'active'}
                  enteredSequence={player1.inputValue}
                  roundElapsedMs={roundElapsedMs}
                  roundTimeLimitSec={spec.roundTimeSec}
                  roundBanner={roundBanner}
                  sizeVariant="large"
                  playerAccent="gold"
                  wrongItemId={wrongItemByPlayer[1]}
                  correctItemId={correctItemByPlayer[1]}
                  onDirectSelectValue={(val, itemId) => handleDirectTap(1, val, itemId)}
                />
              </div>
            </div>
          );
        })()}

        {/* ============================================================
            VIEW 3B: TWO-PLAYER COMPETITION — DUAL DIRECT-TAP CIRCLES
           ============================================================ */}
        {view === 'playing' && mode === 'competition' && (() => {
          const totalMatchPts = player1.score + player2.score;
          const p1SharePct =
            totalMatchPts > 0 ? Math.round((player1.score / totalMatchPts) * 100) : 50;
          const remainingSec = Math.max(0, spec.roundTimeSec - roundElapsedMs / 1000);
          const p1Acc =
            player1.attemptsCount > 0
              ? Math.round((player1.correctCount / player1.attemptsCount) * 100)
              : 100;
          const p2Acc =
            player2.attemptsCount > 0
              ? Math.round((player2.correctCount / player2.attemptsCount) * 100)
              : 100;

          return (
            <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex-1 flex flex-col justify-between gap-3">
              {/* Competition Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 border-b border-slate-800/80">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                    {categoryTitle} · Competition
                  </h2>
                  <span aria-hidden="true" className="text-slate-600 hidden sm:inline">
                    |
                  </span>
                  <div className="text-xs text-slate-400 flex items-center gap-2 font-mono-nums tabular-nums">
                    <span className="text-[#FDE047] font-semibold">
                      Round {currentRoundNum} / {totalRounds}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {countdown !== null || isSmartFlashing
                        ? `${spec.roundTimeSec.toFixed(1)}s`
                        : `${remainingSec.toFixed(1)}s left`}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {category === 'smart' && (
                    <div
                      role="group"
                      aria-label="Smart Challenge Mode"
                      className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B1528] border border-slate-800"
                    >
                      {SMART_MODE_TABS.map((tab) => {
                        const active = smartModule === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              if (smartModule !== tab.id) {
                                startMatch({
                                  category: 'smart',
                                  mode: 'competition',
                                  smartModule: tab.id,
                                });
                              }
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#EAB308] text-[#060D1F]'
                                : 'text-slate-300 hover:text-white hover:bg-[#11203B]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => startMatch({ mode: 'single' })}
                    className="px-3 py-1.5 rounded-xl bg-[#0B1528] hover:bg-[#11203B] border border-slate-700 hover:border-[#EAB308]/50 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <User className="w-3.5 h-3.5 text-[#EAB308]" />
                    <span>Single</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPaused((p) => !p)}
                    className="px-3 py-1.5 rounded-xl bg-[#0B1528] hover:bg-[#11203B] border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    <span>{isPaused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startMatch()}
                    className="px-3 py-1.5 rounded-xl bg-[#0B1528] hover:bg-[#11203B] border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restart</span>
                  </button>
                </div>
              </div>

              {/* Head-to-Head Score Balance Strip */}
              <div className="w-full max-w-3xl mx-auto flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs font-mono-nums tabular-nums">
                  <span className="font-semibold text-sky-300">
                    {player1.name}: <strong className="text-white text-sm">{player1.score}</strong>
                  </span>
                  <span className="text-[#FBBF24] font-body font-medium hidden sm:inline">
                    {activeRound?.category === 'smart' && isSmartFlashing
                      ? 'Memorize the flashed target before it disappears'
                      : activeRound?.instruction || 'Both players answer before time runs out'}
                  </span>
                  <span className="font-semibold text-[#FBBF24]">
                    <strong className="text-white text-sm">{player2.score}</strong> : {player2.name}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden flex">
                  <div
                    className="h-full bg-sky-400 transition-[width] duration-300"
                    style={{ width: `${p1SharePct}%` }}
                  />
                  <div
                    className="h-full bg-[#F59E0B] transition-[width] duration-300"
                    style={{ width: `${100 - p1SharePct}%` }}
                  />
                </div>
              </div>

              {/* Competition Arena: Shared-Center Split Screen for Smart Challenge, Dual Circles for Number & Image */}
              {category === 'smart' || activeRound?.category === 'smart' ? (
                <SmartCompetitionArena
                  round={activeRound}
                  difficulty={difficulty}
                  isPaused={isPaused}
                  countdown={countdown}
                  smartPhase={smartPhase}
                  roundElapsedMs={roundElapsedMs}
                  roundTimeLimitSec={spec.roundTimeSec}
                  roundBanner={roundBanner}
                  player1={player1}
                  player2={player2}
                  p1Acc={p1Acc}
                  p2Acc={p2Acc}
                  p1Leading={p1Leading}
                  p2Leading={p2Leading}
                  opponentType={opponentType}
                  wrongItemByPlayer={wrongItemByPlayer}
                  correctItemByPlayer={correctItemByPlayer}
                  p1DoneTimeMs={roundSubmissions[1]}
                  p2DoneTimeMs={roundSubmissions[2]}
                  onDirectSelect={handleDirectTap}
                />
              ) : (
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 xl:gap-10 items-center">
                  {/* LEFT PLAYER ARENA */}
                  <section
                    aria-label={`${player1.name} Arena`}
                    className="flex flex-col items-center justify-center gap-3 w-full"
                  >
                    <div
                      className={`w-full max-w-[460px] flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#0B1528] border transition-colors ${
                        roundSubmissions[1] !== null && !roundBanner
                          ? 'border-emerald-400/70'
                          : 'border-sky-400/35'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full border-2 border-sky-400/70 bg-sky-950/50 text-sky-200 flex items-center justify-center font-display text-xs font-bold shrink-0">
                          {player1.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-sm font-semibold text-white truncate">
                              {player1.name}
                            </span>
                            {roundSubmissions[1] !== null && !roundBanner ? (
                              <span className="text-xs font-semibold text-emerald-300 font-mono-nums tabular-nums whitespace-nowrap">
                                · {(roundSubmissions[1] / 1000).toFixed(2)}s
                              </span>
                            ) : (
                              p1Leading && (
                                <span className="text-xs font-semibold text-[#FBBF24] whitespace-nowrap">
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
                      <div className="text-right shrink-0">
                        <div className="font-display text-2xl font-bold text-[#FDE047] tabular-nums leading-none">
                          {player1.score}
                        </div>
                        <div className="text-[11px] text-sky-300 mt-0.5">Left Arena</div>
                      </div>
                    </div>

                    <CircularArena
                      round={activeRound}
                      difficulty={difficulty}
                      isPaused={isPaused}
                      countdown={countdown}
                      roundElapsedMs={roundElapsedMs}
                      roundTimeLimitSec={spec.roundTimeSec}
                      roundBanner={roundBanner}
                      sizeVariant="competition"
                      playerAccent="sky"
                      playerCompletedTimeMs={roundSubmissions[1]}
                      wrongItemId={wrongItemByPlayer[1]}
                      onDirectSelectValue={(val, itemId) => handleDirectTap(1, val, itemId)}
                    />
                  </section>

                  {/* RIGHT PLAYER ARENA */}
                  <section
                    aria-label={`${player2.name} Arena`}
                    className="flex flex-col items-center justify-center gap-3 w-full"
                  >
                    <div
                      className={`w-full max-w-[460px] flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#0B1528] border transition-colors ${
                        roundSubmissions[2] !== null && !roundBanner
                          ? 'border-emerald-400/70'
                          : 'border-[#F59E0B]/35'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full border-2 border-[#F59E0B]/70 bg-amber-950/40 text-amber-200 flex items-center justify-center font-display text-xs font-bold shrink-0">
                          {player2.initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-sm font-semibold text-white truncate">
                              {player2.name}
                            </span>
                            {roundSubmissions[2] !== null && !roundBanner ? (
                              <span className="text-xs font-semibold text-emerald-300 font-mono-nums tabular-nums whitespace-nowrap">
                                · {(roundSubmissions[2] / 1000).toFixed(2)}s
                              </span>
                            ) : (
                              p2Leading && (
                                <span className="text-xs font-semibold text-[#FBBF24] whitespace-nowrap">
                                  · Leader
                                </span>
                              )
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono-nums tabular-nums">
                            Wins {player2.roundsWon} · Acc {p2Acc}%
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-display text-2xl font-bold text-[#FDE047] tabular-nums leading-none">
                          {player2.score}
                        </div>
                        <div className="text-[11px] text-[#FBBF24] mt-0.5">
                          {opponentType === 'ai' ? 'AI Rival' : 'Right Arena'}
                        </div>
                      </div>
                    </div>

                    <CircularArena
                      round={activeRound}
                      difficulty={difficulty}
                      isPaused={isPaused}
                      countdown={countdown}
                      roundElapsedMs={roundElapsedMs}
                      roundTimeLimitSec={spec.roundTimeSec}
                      roundBanner={roundBanner}
                      sizeVariant="competition"
                      playerAccent="amber"
                      playerCompletedTimeMs={roundSubmissions[2]}
                      wrongItemId={wrongItemByPlayer[2]}
                      interactionDisabled={opponentType === 'ai'}
                      onDirectSelectValue={(val, itemId) => handleDirectTap(2, val, itemId)}
                    />
                  </section>
                </div>
              )}
            </div>
          );
        })()}

        {/* ============================================================
            VIEW 4 & 5: COMPETITION RESULTS & LEADERBOARD
           ============================================================ */}
        {(view === 'results' || view === 'leaderboard') && (
          <ResultsLeaderboard
            mode={view}
            summary={lastSummary}
            leaderboard={leaderboard}
            onPlayAgain={() => startMatch()}
            onSwitchCategory={() => setView('hub')}
            onStartCompetition={() => openCategorySetup(category, 'competition')}
          />
        )}
      </main>

      {/* Pause Modal Overlay */}
      {view === 'playing' && isPaused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sd-pause-title"
          className="fixed inset-0 z-50 bg-[#040915]/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#0B1528] border border-[#EAB308]/40 p-6 flex flex-col gap-5 text-center">
            <div>
              <div className="text-xs font-medium text-[#F59E0B] mb-1">{categoryTitle}</div>
              <h3 id="sd-pause-title" className="font-display text-2xl font-bold text-white">
                Match Paused
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Round {currentRoundNum} of {totalRounds} · Clock {formatClock(matchElapsedSec)}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="w-full py-3 rounded-xl bg-[#EAB308] hover:bg-[#FACC15] text-[#060D1F] font-semibold text-sm transition-colors cursor-pointer"
              >
                Resume Match
              </button>
              <button
                type="button"
                onClick={() => startMatch()}
                className="w-full py-3 rounded-xl bg-[#11203B] hover:bg-[#192D52] border border-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Restart Match
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllTimers();
                  setIsPaused(false);
                  setView('hub');
                }}
                className="w-full py-2.5 rounded-xl text-slate-400 hover:text-white text-xs font-medium transition-colors cursor-pointer"
              >
                Return to Categories
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
