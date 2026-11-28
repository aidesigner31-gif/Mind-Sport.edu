export type SpeedDigitCategory = 'number' | 'image' | 'smart';

export type SpeedDigitMode = 'single' | 'competition';

export type SpeedDigitDifficulty = 'standard' | 'pro' | 'master';

export type SmartModuleId = 'dual-signal' | 'odd-signal' | 'memory-ring';

export type PlatformView = 'hub' | 'setup' | 'playing' | 'results' | 'leaderboard';

export type PlayerStatus = 'idle' | 'ready' | 'playing' | 'correct' | 'incorrect' | 'winner';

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
  secondaryValue?: string; // Optional paired symbol/number for Smart Challenge
  isTarget: boolean;
  isHighlighted?: boolean;
}

export interface ChallengeRound {
  roundNumber: number;
  category: SpeedDigitCategory;
  smartModule?: SmartModuleId;
  /** The prompt instruction shown cleanly above or inside the central arena */
  instruction: string;
  /** Target value to match (numeric string for Number/Smart-number, symbol ID for Image/Smart-symbol) */
  targetValue: string;
  /** Display label for the target (e.g., "22" or symbol label) */
  targetDisplay: string;
  /** Whether the expected input is numeric keypad or symbol pad */
  inputType: 'keypad' | 'symbol-pad';
  /** Orbiting items around the circular rings */
  items: OrbitalItem[];
  /** Candidate symbol IDs for symbol-pad rounds */
  symbolOptions?: string[];
  /** Optional brief visibility window in ms (for Smart Challenge Memory Ring) */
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
