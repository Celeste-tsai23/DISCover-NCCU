import { DISCAssessment, DISCScores, DISCType } from '../types';
import { DISC_QUESTIONS } from '../data/discQuestions';

const TRAITS: DISCType[] = ['D', 'I', 'S', 'C'];

/**
 * Largest-remainder method so rounded integer percentages always sum to 100.
 */
export function largestRemainderRound(rawScores: DISCScores, total = 80): DISCScores {
  if (total <= 0) return { D: 25, I: 25, S: 25, C: 25 };
  const exact = TRAITS.map((trait) => {
    const val = (rawScores[trait] / total) * 100;
    return { trait, floor: Math.floor(val), remainder: val - Math.floor(val) };
  });

  let sum = exact.reduce((acc, item) => acc + item.floor, 0);
  const remaining = 100 - sum;

  exact.sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    return rawScores[b.trait] - rawScores[a.trait];
  });

  const result: DISCScores = { D: 0, I: 0, S: 0, C: 0 };
  exact.forEach((item, idx) => {
    result[item.trait] = item.floor + (idx < remaining ? 1 : 0);
  });

  return result;
}

/**
 * Deterministic DISC Scoring Engine (Master Spec Part 10)
 * - Q01-Q20: +2 points per selected trait (40 points total)
 * - Q21-Q24: rank 1 = +4, rank 2 = +3, rank 3 = +2, rank 4 = +1 (40 points total)
 * - Total raw points = 80
 * - Tie-breaking:
 *   1. Sum of points in Q21-Q24
 *   2. Number of #1 rankings in Q21-Q24
 *   3. Order in Q24
 * - Mixed Style flag if top two raw scores differ by <= 2
 */
export function calculateDISCScores(
  userId: string,
  answers: Record<string, { optionId: string; trait: DISCType }>,
  rankings: Record<string, DISCType[]>
): DISCAssessment {
  const rawScores: DISCScores = { D: 0, I: 0, S: 0, C: 0 };
  const rankingSums: DISCScores = { D: 0, I: 0, S: 0, C: 0 };
  const firstPlaceCounts: DISCScores = { D: 0, I: 0, S: 0, C: 0 };

  // Q01-Q20
  for (let i = 1; i <= 20; i++) {
    const qId = `Q${String(i).padStart(2, '0')}`;
    const ans = answers[qId];
    if (ans && TRAITS.includes(ans.trait)) {
      rawScores[ans.trait] += 2;
    }
  }

  // Q21-Q24
  for (let i = 21; i <= 24; i++) {
    const qId = `Q${String(i).padStart(2, '0')}`;
    const rankOrder = rankings[qId];
    if (Array.isArray(rankOrder) && rankOrder.length === 4) {
      rankOrder.forEach((trait, idx) => {
        const pts = 4 - idx; // 4, 3, 2, 1
        rawScores[trait] += pts;
        rankingSums[trait] += pts;
        if (idx === 0) firstPlaceCounts[trait] += 1;
      });
    }
  }

  const q24Order = rankings['Q24'] || ['D', 'I', 'S', 'C'];

  const sortedTraits = [...TRAITS].sort((a, b) => {
    if (rawScores[b] !== rawScores[a]) return rawScores[b] - rawScores[a];
    if (rankingSums[b] !== rankingSums[a]) return rankingSums[b] - rankingSums[a];
    if (firstPlaceCounts[b] !== firstPlaceCounts[a]) return firstPlaceCounts[b] - firstPlaceCounts[a];
    return q24Order.indexOf(a) - q24Order.indexOf(b);
  });

  const primaryType = sortedTraits[0];
  const secondaryType = sortedTraits[1];
  const isMixed = rawScores[primaryType] - rawScores[secondaryType] <= 2;

  const totalRaw = rawScores.D + rawScores.I + rawScores.S + rawScores.C;
  const normalizedScores = largestRemainderRound(rawScores, totalRaw || 80);

  return {
    assessmentId: `assess_${userId}_${Date.now()}`,
    userId,
    version: 'v2.0',
    answers,
    rankings,
    rawScores,
    normalizedScores,
    primaryType,
    secondaryType,
    isMixed,
    completedAt: new Date().toISOString(),
  };
}

export const QUICK_DISC_QUESTION_IDS = ['Q01', 'Q06', 'Q11'] as const;

/**
 * 3-Question Quick Demo DISC Scoring
 * Uses the user's 3 real choices with a gentle baseline so all 4 traits display a clean 100% chart
 * while guaranteeing the chosen traits deterministically decide the archetype.
 */
export function calculateQuickDISCScores(
  userId: string,
  answers: Record<string, { optionId: string; trait: DISCType }>
): DISCAssessment {
  const rawScores: DISCScores = { D: 6, I: 6, S: 6, C: 6 };
  const weights = [20, 18, 16]; // slight tie-breaker weighting across the 3 questions
  const pickedOrder: DISCType[] = [];

  QUICK_DISC_QUESTION_IDS.forEach((qId, idx) => {
    const ans = answers[qId];
    if (ans && TRAITS.includes(ans.trait)) {
      rawScores[ans.trait] += weights[idx];
      pickedOrder.push(ans.trait);
    }
  });

  const sortedTraits = [...TRAITS].sort((a, b) => {
    if (rawScores[b] !== rawScores[a]) return rawScores[b] - rawScores[a];
    const ia = pickedOrder.indexOf(a);
    const ib = pickedOrder.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return TRAITS.indexOf(a) - TRAITS.indexOf(b);
  });

  const primaryType = sortedTraits[0];
  const secondaryType = sortedTraits[1];
  const isMixed = rawScores[primaryType] - rawScores[secondaryType] <= 4;
  const totalRaw = rawScores.D + rawScores.I + rawScores.S + rawScores.C;
  const normalizedScores = largestRemainderRound(rawScores, totalRaw || 78);

  return {
    assessmentId: `assess_quick_${userId}_${Date.now()}`,
    userId,
    version: 'v2.0-quick-3q',
    answers,
    rankings: {},
    rawScores,
    normalizedScores,
    primaryType,
    secondaryType,
    isMixed,
    completedAt: new Date().toISOString(),
  };
}

/**
 * Generates deterministic-safe shuffled option orders for Q01-Q20 when starting a new quiz
 */
export function createShuffledOptionOrders(): Record<string, string[]> {
  const orders: Record<string, string[]> = {};
  for (const q of DISC_QUESTIONS) {
    if (q.type === 'single') {
      const ids = q.options.map((o) => o.optionId);
      for (let i = ids.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      orders[q.id] = ids;
    }
  }
  return orders;
}
