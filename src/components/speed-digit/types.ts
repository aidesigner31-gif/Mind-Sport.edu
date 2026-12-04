export type SpeedDigitCategory = 'number' | 'image' | 'smart';

export type SpeedDigitMode = 'single' | 'competition';

export type SpeedDigitDifficulty = 'standard' | 'pro' | 'master';

export type SmartModuleId = 'mixed-flash' | 'numbers-flash' | 'shapes-flash';

export type SmartRoundKind = 'number' | 'shape';

export type PlatformView = 'hub' | 'setup' | 'playing' | 'results' | 'leaderboard';

export type PlayerStatus = 'idle' | 'ready' | 'playing' | 'correct' | 'incorrect' | 'winner';

export type StartSignalStep = 'ready' | 'set' | 'go';

export interface SymbolDef {
  id: string;
  label: string;
  /** Short key label for quick identification */
  code: string;
}

export interface OrbitalItem {
  id: string;
  ringIndex: number; // 0 = inner, 1 = middle, 2 = outer
  angleOffsetDeg: number; // Base position around the ring (0..360)
  value: string; // Display number string or symbol id
  secondaryValue?: string; // Optional paired symbol/number
  isTarget: boolean;
  isHighlighted?: boolean;
}

export interface FreeFloatingItem {
  id: string;
  value: string; // '0'..'9' for digit rounds, or symbolId for shape rounds
  kind: 'digit' | 'shape';
  /** Normalized initial position (0.12 .. 0.88) inside the open screen */
  startX: number;
  startY: number;
  /** Initial velocity direction in radians */
  angleRad: number;
  /** Relative speed multiplier */
  speedScale: number;
}

export interface ChallengeRound {
  roundNumber: number;
  category: SpeedDigitCategory;
  smartModule?: SmartModuleId;
  /** For Smart Challenge: whether this round flashes a number (0-9 sequence) or a shape */
  smartKind?: SmartRoundKind;
  /** The prompt instruction shown cleanly above or inside the arena */
  instruction: string;
  /** Target value to match (numeric string like "12" or "1", or symbol ID) */
  targetValue: string;
  /** Display label for the target (e.g., "12" or symbol label) */
  targetDisplay: string;
  /** Whether the expected target is numeric or symbol (used for results display) */
  inputType: 'keypad' | 'symbol-pad';
  /** Orbiting items around the circular rings (Number & Image challenges) */
  items: OrbitalItem[];
  /** Free-floating items across the open screen (Smart Challenge) */
  freeItems?: FreeFloatingItem[];
  /** Candidate symbol IDs for symbol rounds */
  symbolOptions?: string[];
  /** Brief flash visibility window in ms before the target vanishes */
  flashTargetMs?: number;
}

export interface PlayerMatchState {
  id: 1 | 2;
  name: string;
  initials: string;
  score: number;
  roundsWon: number;
  correctCount: number;
  attemptsCount: number;
  totalResponseMs: number;
  fastestResponseMs: number | null;
  lastResponseMs: number | null;
  streak: number;
  bestStreak: number;
  inputValue: string;
  status: PlayerStatus;
  ready: boolean;
}

export interface RoundOutcome {
  roundNumber: number;
  targetDisplay: string;
  targetType: 'number' | 'symbol';
  winnerId: 1 | 2 | null; // null = timeout / single-player miss
  winnerName: string;
  responseMs: number | null;
  p1Correct: boolean;
  p2Correct?: boolean;
}

export interface MatchSummary {
  id: string;
  timestamp: number;
  category: SpeedDigitCategory;
  smartModule?: SmartModuleId;
  mode: SpeedDigitMode;
  difficulty: SpeedDigitDifficulty;
  totalRounds: number;
  player1: PlayerMatchState;
  player2?: PlayerMatchState;
  winnerId: 1 | 2 | 'draw';
  rounds: RoundOutcome[];
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  initials: string;
  category: SpeedDigitCategory;
  mode: SpeedDigitMode;
  difficulty: SpeedDigitDifficulty;
  score: number;
  avgResponseMs: number;
  accuracyPercent: number;
  wins: number;
  dateLabel: string;
}
