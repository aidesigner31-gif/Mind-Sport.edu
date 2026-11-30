import {
  ChallengeRound,
  LeaderboardEntry,
  OrbitalItem,
  SmartModuleId,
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
    id: 'dual-signal',
    title: 'Dual Signal Link',
    subtitle: 'Symbol-to-number visual tracking',
    ruleSummary: 'Locate the orbiting target symbol paired with its number and tap it directly on the circle.',
    inputType: 'keypad',
  },
  {
    id: 'odd-signal',
    title: 'Unique Signal Scan',
    subtitle: 'Rapid anomaly identification',
    ruleSummary: 'Spot the single orbiting symbol that appears only once in the ring and tap it directly.',
    inputType: 'symbol-pad',
  },
  {
    id: 'memory-ring',
    title: 'Memory Flash Lock',
    subtitle: 'Short-term visual retention under motion',
    ruleSummary: 'The target number flashes briefly before vanishing. Recall and tap it on the moving circle.',
    inputType: 'keypad',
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

export function generateSmartChallengeRound(
  roundNumber: number,
  difficulty: SpeedDigitDifficulty,
  smartModule: SmartModuleId,
  previousTarget?: string
): ChallengeRound {
  const spec = DIFFICULTY_SPECS[difficulty];
  const totalSlots = spec.itemsPerRing.reduce((a, b) => a + b, 0);

  if (smartModule === 'dual-signal') {
    // Each orbiting node pairs a unique symbol with a unique number.
    // The central cue shows the target symbol; players must track that symbol in the ring and enter its paired number!
    const ringCounts = spec.itemsPerRing.map((c) => Math.min(c, 8));
    const slotTotal = Math.min(
      COGNITIVE_SYMBOLS.length,
      ringCounts.reduce((a, b) => a + b, 0)
    );
    const chosenSymbols = shuffle(COGNITIVE_SYMBOLS).slice(0, slotTotal);
    const chosenNumbers = pickUniqueNumbers(slotTotal, Math.min(spec.numberMax, 69));

    let targetIdx = Math.floor(Math.random() * slotTotal);
    if (previousTarget && String(chosenNumbers[targetIdx]) === previousTarget) {
      targetIdx = (targetIdx + 1) % slotTotal;
    }

    const targetSym = chosenSymbols[targetIdx];
    const targetNum = String(chosenNumbers[targetIdx]);

    const items: OrbitalItem[] = [];
    let cursor = 0;
    ringCounts.forEach((count, ringIndex) => {
      const actualCount = Math.min(count, slotTotal - cursor);
      const randomPhase = Math.floor(Math.random() * 360);
      for (let i = 0; i < actualCount; i++) {
        const sym = chosenSymbols[cursor];
        const num = String(chosenNumbers[cursor]);
        items.push({
          id: `r${roundNumber}-dual-${ringIndex}-${i}`,
          ringIndex,
          angleOffsetDeg: (randomPhase + (360 / actualCount) * i) % 360,
          value: num,
          secondaryValue: sym.id,
          isTarget: cursor === targetIdx,
          isHighlighted: false, // Player must actively visually track the symbol!
        });
        cursor++;
      }
    });

    return {
      roundNumber,
      category: 'smart',
      smartModule,
      instruction: `Find ${targetSym.label} on the circle and tap it`,
      targetValue: targetNum,
      targetDisplay: targetSym.id, // Central display renders the symbol cue
      inputType: 'keypad',
      items,
    };
  }

  if (smartModule === 'odd-signal') {
    // One unique symbol appears once; all other slots repeat 3-4 distractor symbols multiple times.
    const shuffledSymbols = shuffle(COGNITIVE_SYMBOLS);
    let uniqueSym = shuffledSymbols[0];
    if (previousTarget && uniqueSym.id === previousTarget) {
      uniqueSym = shuffledSymbols[1];
    }
    const repeatingPool = shuffledSymbols.filter((s) => s.id !== uniqueSym.id).slice(0, 4);
    const extraDistractors = shuffledSymbols.filter(
      (s) => s.id !== uniqueSym.id && !repeatingPool.some((r) => r.id === s.id)
    );
    const padSymbols = shuffle([uniqueSym, ...repeatingPool, ...extraDistractors.slice(0, 3)]);

    const targetSlotIndex = Math.floor(Math.random() * totalSlots);
    const items: OrbitalItem[] = [];
    let cursor = 0;
    spec.itemsPerRing.forEach((ringCount, ringIndex) => {
      const randomPhase = Math.floor(Math.random() * 360);
      for (let i = 0; i < ringCount; i++) {
        const isUnique = cursor === targetSlotIndex;
        const sym = isUnique ? uniqueSym : repeatingPool[cursor % repeatingPool.length];
        items.push({
          id: `r${roundNumber}-odd-${ringIndex}-${i}`,
          ringIndex,
          angleOffsetDeg: (randomPhase + (360 / ringCount) * i) % 360,
          value: sym.id,
          isTarget: isUnique,
          isHighlighted: false,
        });
        cursor++;
      }
    });

    return {
      roundNumber,
      category: 'smart',
      smartModule,
      instruction: 'Tap the unique symbol appearing only once on the circle',
      targetValue: uniqueSym.id,
      targetDisplay: 'UNIQUE',
      inputType: 'symbol-pad',
      items,
      symbolOptions: padSymbols.map((s) => s.id),
    };
  }

  // memory-ring: Number Challenge variant where the central target flashes briefly then hides
  const baseRound = generateNumberChallengeRound(roundNumber, difficulty, previousTarget);
  return {
    ...baseRound,
    category: 'smart',
    smartModule: 'memory-ring',
    instruction: 'Memorize the target number and tap it on the moving circle',
    flashTargetMs: difficulty === 'master' ? 950 : difficulty === 'pro' ? 1250 : 1550,
  };
}

export function generateRoundForConfig(
  category: SpeedDigitCategory,
  roundNumber: number,
  difficulty: SpeedDigitDifficulty,
  smartModule: SmartModuleId = 'dual-signal',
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
