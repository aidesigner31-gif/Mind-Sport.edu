import {
  ChallengeRound,
  LeaderboardEntry,
  OrbitalItem,
  SmartModuleId,
  SmartRoundKind,
  SpeedDigitCategory,
  SpeedDigitDifficulty,
  SymbolDef,
} from './types';

export interface DifficultySpec {
  id: SpeedDigitDifficulty;
  label: string;
  rings: number;
  itemsPerRing: number[];
  /** Degrees per second for each ring; positive = clockwise, negative = counterclockwise */
  ringSpeedsDegPerSec: number[];
  roundTimeSec: number;
  numberMax: number;
  description: string;
}

export const DIFFICULTY_SPECS: Record<SpeedDigitDifficulty, DifficultySpec> = {
  standard: {
    id: 'standard',
    label: 'Standard',
    rings: 2,
    itemsPerRing: [6, 8],
    ringSpeedsDegPerSec: [18, -13],
    roundTimeSec: 12,
    numberMax: 49,
    description: '2 orbital rings · 14 moving targets · steady pace',
  },
  pro: {
    id: 'pro',
    label: 'Pro',
    rings: 2,
    itemsPerRing: [8, 12],
    ringSpeedsDegPerSec: [30, -24],
    roundTimeSec: 10,
    numberMax: 89,
    description: '2 orbital rings · 20 moving targets · competitive pace',
  },
  master: {
    id: 'master',
    label: 'Master',
    rings: 3,
    itemsPerRing: [6, 10, 12],
    ringSpeedsDegPerSec: [42, -34, 26],
    roundTimeSec: 8,
    numberMax: 99,
    description: '3 orbital rings · 28 moving targets · tournament pace',
  },
};

export interface SmartModuleMeta {
  id: SmartModuleId;
  title: string;
  subtitle: string;
  ruleSummary: string;
  inputType: 'keypad' | 'symbol-pad';
}

export const SMART_MODULES: SmartModuleMeta[] = [
  {
    id: 'mixed-flash',
    title: 'Mixed Flash',
    subtitle: 'Numbers & shapes in one game',
    ruleSummary:
      'A number or shape flashes then vanishes. Tap the moving 0–9 digits in sequence (e.g. 1 then 2 for 12) or tap the matching moving shape.',
    inputType: 'keypad',
  },
  {
    id: 'numbers-flash',
    title: 'Numbers Flash',
    subtitle: '0–9 free-moving digit sequence',
    ruleSummary:
      'A 1-digit or 2-digit number flashes then disappears. Catch and tap the moving 0–9 digits in exact order.',
    inputType: 'keypad',
  },
  {
    id: 'shapes-flash',
    title: 'Shapes Flash',
    subtitle: 'Free-moving visual symbols',
    ruleSummary:
      'A target shape flashes then vanishes. Spot and tap the matching shape gliding inside the circular arena.',
    inputType: 'symbol-pad',
  },
];

export const COGNITIVE_SYMBOLS: SymbolDef[] = [
  { id: 'compass', label: 'Compass', code: 'CMP' },
  { id: 'crown', label: 'Crown', code: 'CRN' },
  { id: 'prism', label: 'Prism', code: 'PRS' },
  { id: 'anchor', label: 'Anchor', code: 'ANC' },
  { id: 'crescent', label: 'Crescent', code: 'CRS' },
  { id: 'hourglass', label: 'Hourglass', code: 'HRG' },
  { id: 'shield', label: 'Shield', code: 'SHD' },
  { id: 'bolt', label: 'Bolt', code: 'BLT' },
  { id: 'diamond', label: 'Diamond', code: 'DMD' },
  { id: 'orbit', label: 'Orbit', code: 'ORB' },
  { id: 'cube', label: 'Cube', code: 'CUB' },
  { id: 'key', label: 'Key', code: 'KEY' },
  { id: 'star', label: 'Star', code: 'STR' },
  { id: 'hexagon', label: 'Hexagon', code: 'HEX' },
  { id: 'target', label: 'Crosshair', code: 'TRG' },
  { id: 'wave', label: 'Pulse', code: 'PLS' },
];

export function getSymbolById(id: string): SymbolDef {
  return COGNITIVE_SYMBOLS.find((s) => s.id === id) || COGNITIVE_SYMBOLS[0];
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickUniqueNumbers(count: number, maxVal: number, forceInclude?: number): number[] {
  const set = new Set<number>();
  if (forceInclude !== undefined) {
    set.add(forceInclude);
  }
  // Ensure clean mix of 1-digit and 2-digit numbers (like Target 22, Target 1)
  while (set.size < count) {
    const n = Math.floor(Math.random() * maxVal) + 1;
    set.add(n);
  }
  return shuffle(Array.from(set));
}

export function generateNumberChallengeRound(
  roundNumber: number,
  difficulty: SpeedDigitDifficulty,
  previousTarget?: string
): ChallengeRound {
  const spec = DIFFICULTY_SPECS[difficulty];
  const totalSlots = spec.itemsPerRing.reduce((a, b) => a + b, 0);

  // Pick a clear target (alternating mix of single-digit and double-digit numbers like 22, 1, 47, 8)
  let targetNum =
    roundNumber % 3 === 2
      ? Math.floor(Math.random() * 9) + 1
      : Math.floor(Math.random() * (spec.numberMax - 10)) + 10;

  if (previousTarget && String(targetNum) === previousTarget) {
    targetNum = ((targetNum + 7) % spec.numberMax) + 1;
  }

  const numbers = pickUniqueNumbers(totalSlots, spec.numberMax, targetNum);
  const items: OrbitalItem[] = [];
  let cursor = 0;

  spec.itemsPerRing.forEach((ringCount, ringIndex) => {
    const randomPhase = Math.floor(Math.random() * 360);
    for (let i = 0; i < ringCount; i++) {
      const val = String(numbers[cursor++]);
      items.push({
        id: `r${roundNumber}-ring${ringIndex}-i${i}`,
        ringIndex,
        angleOffsetDeg: (randomPhase + (360 / ringCount) * i) % 360,
        value: val,
        isTarget: val === String(targetNum),
        isHighlighted: false,
      });
    }
  });

  return {
    roundNumber,
    category: 'number',
    instruction: 'Find and tap the target number directly on the circle',
    targetValue: String(targetNum),
    targetDisplay: String(targetNum),
    inputType: 'keypad',
    items,
  };
}

export function generateImageChallengeRound(
  roundNumber: number,
  difficulty: SpeedDigitDifficulty,
  previousTarget?: string
): ChallengeRound {
  const spec = DIFFICULTY_SPECS[difficulty];
  const totalSlots = spec.itemsPerRing.reduce((a, b) => a + b, 0);

  const pool = shuffle(COGNITIVE_SYMBOLS);
  let targetSym = pool[0];
  if (previousTarget && targetSym.id === previousTarget) {
    targetSym = pool[1];
  }

  // Build 8 distinct symbol choices for the player selection pad (includes target)
  const distractors = pool.filter((s) => s.id !== targetSym.id);
  const padSymbols = shuffle([targetSym, ...distractors.slice(0, 7)]);

  // Distribute symbols on the rings with the target guaranteed on a random slot
  const targetSlotIndex = Math.floor(Math.random() * totalSlots);
  const items: OrbitalItem[] = [];
  let cursor = 0;

  spec.itemsPerRing.forEach((ringCount, ringIndex) => {
    const randomPhase = Math.floor(Math.random() * 360);
    for (let i = 0; i < ringCount; i++) {
      const isTargetSlot = cursor === targetSlotIndex;
      const sym = isTargetSlot
        ? targetSym
        : distractors[(cursor + roundNumber * 3) % distractors.length];

      items.push({
        id: `r${roundNumber}-img-${ringIndex}-${i}`,
        ringIndex,
        angleOffsetDeg: (randomPhase + (360 / ringCount) * i) % 360,
        value: sym.id,
        isTarget: isTargetSlot,
        isHighlighted: false,
      });
      cursor++;
    }
  });

  return {
    roundNumber,
    category: 'image',
    instruction: 'Find and tap the matching symbol directly on the circle',
    targetValue: targetSym.id,
    targetDisplay: targetSym.label,
    inputType: 'symbol-pad',
    items,
    symbolOptions: padSymbols.map((s) => s.id),
  };
}

function buildOrbitalItems(
  roundNumber: number,
  values: string[],
  ringCounts: number[],
  isTargetFn: (val: string) => boolean,
  prefix: string
): OrbitalItem[] {
  const items: OrbitalItem[] = [];
  let cursor = 0;

  ringCounts.forEach((count, ringIndex) => {
    const randomPhase = Math.floor(Math.random() * 360);
    for (let i = 0; i < count && cursor < values.length; i++) {
      const val = values[cursor++];
      items.push({
        id: `r${roundNumber}-${prefix}-${ringIndex}-${i}-${val}`,
        ringIndex,
        angleOffsetDeg: (randomPhase + (360 / count) * i) % 360,
        value: val,
        isTarget: isTargetFn(val),
        isHighlighted: false,
      });
    }
  });

  return items;
}

export function generateSmartChallengeRound(
  roundNumber: number,
  difficulty: SpeedDigitDifficulty,
  smartModule: SmartModuleId,
  previousTarget?: string
): ChallengeRound {
  const spec = DIFFICULTY_SPECS[difficulty];
  const flashMs = difficulty === 'master' ? 850 : difficulty === 'pro' ? 1100 : 1400;

  // Mixed mode alternates numbers and shapes within the same game (odd rounds = number, even rounds = shape)
  const smartKind: SmartRoundKind =
    smartModule === 'numbers-flash'
      ? 'number'
      : smartModule === 'shapes-flash'
      ? 'shape'
      : roundNumber % 2 === 1
      ? 'number'
      : 'shape';

  if (smartKind === 'number') {
    // Mix 2-digit numbers (like 12, 34, 47) and 1-digit numbers (like 1, 5, 9)
    const pickSingleDigit = roundNumber > 1 && roundNumber % 3 === 0;
    let targetNum = pickSingleDigit
      ? Math.floor(Math.random() * 9) + 1
      : Math.floor(Math.random() * (spec.numberMax - 10)) + 10;

    if (previousTarget && String(targetNum) === previousTarget) {
      targetNum = pickSingleDigit
        ? ((targetNum + 3) % 9) + 1
        : Math.max(10, (targetNum + 13) % spec.numberMax);
    }

    const targetStr = String(targetNum);
    // Always orbit the 10 individual digits 0 through 9 on the concentric golden rings
    const digits = shuffle(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
    const ringCounts = spec.rings === 3 ? [3, 3, 4] : [4, 6];
    const items = buildOrbitalItems(
      roundNumber,
      digits,
      ringCounts,
      (val) => targetStr.includes(val),
      'smart-num'
    );

    return {
      roundNumber,
      category: 'smart',
      smartModule,
      smartKind: 'number',
      instruction:
        targetStr.length > 1
          ? 'Memorize the number, then tap its orbiting digits in order on the circle'
          : 'Memorize the digit, then tap it directly on the circle',
      targetValue: targetStr,
      targetDisplay: targetStr,
      inputType: 'keypad',
      items,
      flashTargetMs: flashMs,
    };
  }

  // Shape round: flash a shape in the center, hide it, then orbit distinct shapes on the golden rings
  const pool = shuffle(COGNITIVE_SYMBOLS);
  let targetSym = pool[0];
  if (previousTarget && targetSym.id === previousTarget) {
    targetSym = pool[1];
  }
  const ringCounts =
    difficulty === 'master' ? [3, 4, 5] : difficulty === 'pro' ? [4, 6] : [4, 4];
  const shapeCount = ringCounts.reduce((a, b) => a + b, 0);
  const distractors = pool.filter((s) => s.id !== targetSym.id).slice(0, shapeCount - 1);
  const chosenShapes = shuffle([targetSym, ...distractors]);
  const items = buildOrbitalItems(
    roundNumber,
    chosenShapes.map((s) => s.id),
    ringCounts,
    (val) => val === targetSym.id,
    'smart-shape'
  );

  return {
    roundNumber,
    category: 'smart',
    smartModule,
    smartKind: 'shape',
    instruction: 'Memorize the shape, then tap the matching symbol directly on the circle',
    targetValue: targetSym.id,
    targetDisplay: targetSym.label,
    inputType: 'symbol-pad',
    items,
    symbolOptions: chosenShapes.map((s) => s.id),
    flashTargetMs: flashMs,
  };
}

export function generateRoundForConfig(
  category: SpeedDigitCategory,
  roundNumber: number,
  difficulty: SpeedDigitDifficulty,
  smartModule: SmartModuleId = 'mixed-flash',
  previousTarget?: string
): ChallengeRound {
  if (category === 'number') {
    return generateNumberChallengeRound(roundNumber, difficulty, previousTarget);
  }
  if (category === 'image') {
    return generateImageChallengeRound(roundNumber, difficulty, previousTarget);
  }
  return generateSmartChallengeRound(roundNumber, difficulty, smartModule, previousTarget);
}

// Persistent Leaderboard Storage
const LEADERBOARD_KEY = 'speed_digit_leaderboard_v1';

const SEED_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'seed-1',
    playerName: 'Layla Mansour',
    initials: 'LM',
    category: 'number',
    mode: 'competition',
    difficulty: 'master',
    score: 1840,
    avgResponseMs: 920,
    accuracyPercent: 98,
    wins: 9,
    dateLabel: 'Arena Record',
  },
  {
    id: 'seed-2',
    playerName: 'Omar Haddad',
    initials: 'OH',
    category: 'number',
    mode: 'competition',
    difficulty: 'pro',
    score: 1620,
    avgResponseMs: 1140,
    accuracyPercent: 95,
    wins: 7,
    dateLabel: 'Arena Record',
  },
  {
    id: 'seed-3',
    playerName: 'Nadia Al-Karim',
    initials: 'NK',
    category: 'image',
    mode: 'competition',
    difficulty: 'pro',
    score: 1580,
    avgResponseMs: 1080,
    accuracyPercent: 96,
    wins: 8,
    dateLabel: 'Arena Record',
  },
  {
    id: 'seed-4',
    playerName: 'Youssef Tariq',
    initials: 'YT',
    category: 'smart',
    mode: 'single',
    difficulty: 'master',
    score: 1490,
    avgResponseMs: 1320,
    accuracyPercent: 92,
    wins: 6,
    dateLabel: 'Arena Record',
  },
  {
    id: 'seed-5',
    playerName: 'Sara Al-Farsi',
    initials: 'SF',
    category: 'image',
    mode: 'single',
    difficulty: 'standard',
    score: 1350,
    avgResponseMs: 1290,
    accuracyPercent: 94,
    wins: 5,
    dateLabel: 'Arena Record',
  },
];

export function loadLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return SEED_LEADERBOARD;
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return SEED_LEADERBOARD;
    const parsed = JSON.parse(raw) as LeaderboardEntry[];
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_LEADERBOARD;
    return parsed;
  } catch {
    return SEED_LEADERBOARD;
  }
}

export function saveLeaderboardEntry(entry: LeaderboardEntry): LeaderboardEntry[] {
  const existing = loadLeaderboard();
  const next = [entry, ...existing]
    .sort((a, b) => b.score - a.score || a.avgResponseMs - b.avgResponseMs)
    .slice(0, 24);
  try {
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return 'PL';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}
