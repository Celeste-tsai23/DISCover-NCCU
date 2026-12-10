import {
  CommitmentLevel,
  CourseEnrollment,
  CourseGoalCode,
  DISCType,
  MatchExplanationItem,
  MatchResult,
  PublicProfile,
  RadarCategory,
  SkillDefinition,
  Team,
} from '../types';
import { getCommitmentLabel, getGoalLabel, getSkillLabel, SKILL_MAP } from '../data/skills';

const GOAL_MATRIX: Record<Exclude<CourseGoalCode, 'F'>, Record<Exclude<CourseGoalCode, 'F'>, number>> = {
  A: { A: 100, B: 85, C: 25, D: 55, E: 80 },
  B: { A: 85, B: 100, C: 45, D: 75, E: 90 },
  C: { A: 25, B: 45, C: 100, D: 70, E: 25 },
  D: { A: 55, B: 75, C: 70, D: 100, E: 65 },
  E: { A: 80, B: 90, C: 25, D: 65, E: 100 },
};

const COMMITMENT_DIFF_SCORES: Record<number, number> = {
  0: 100,
  1: 75,
  2: 40,
  3: 10,
};

function computeCommitmentScore(a?: CommitmentLevel, b?: CommitmentLevel): number | null {
  if (!a || !b) return null;
  const diff = Math.abs(a - b);
  return COMMITMENT_DIFF_SCORES[diff] ?? 10;
}

function computeGoalScore(
  studentGoal?: CourseGoalCode,
  studentCustomClosest?: Exclude<CourseGoalCode, 'F'>,
  teamGoal?: CourseGoalCode
): number | null {
  if (!studentGoal || !teamGoal) return null;
  const resolvedStudent = studentGoal === 'F' ? studentCustomClosest : studentGoal;
  const resolvedTeam = teamGoal === 'F' ? undefined : teamGoal;
  if (!resolvedStudent || !resolvedTeam) return null;
  return GOAL_MATRIX[resolvedStudent][resolvedTeam];
}

function computeDISCScore(
  candidatePrimary: DISCType | null,
  candidateSecondary: DISCType | null,
  teamDISCs: DISCType[]
): number | null {
  if (!candidatePrimary || teamDISCs.length === 0) return null;
  const set = new Set(teamDISCs);
  if (!set.has(candidatePrimary)) return 100;
  if (candidateSecondary && !set.has(candidateSecondary)) return 85;
  return 65;
}

/**
 * Deterministic Smart Matching Engine (Master Spec Part 19)
 * Weights:
 * - Skill Compatibility: 0.30
 * - Commitment Alignment: 0.25
 * - Goal Alignment: 0.25
 * - DISC Complementarity: 0.20
 * Proportional weight redistribution for missing factors.
 * Returns insufficientData = true if < 2 valid factors.
 */
export function calculateMatchScore(
  candidateProfile: PublicProfile,
  candidateEnrollment: CourseEnrollment | undefined,
  team: Team,
  teamMemberProfiles: PublicProfile[],
  lang: 'zh-TW' | 'en-US'
): MatchResult {
  const candidateSkills = new Set([
    ...candidateProfile.hardSkillIds,
    ...candidateProfile.softSkillIds,
  ]);

  // 1. Skill Compatibility (0.30)
  let skillScore: number | null = null;
  const matchedSkillIds: string[] = [];
  if (team.requiredSkills && team.requiredSkills.length > 0) {
    const totalWeight = team.requiredSkills.reduce((acc, s) => acc + s.weight, 0);
    let matchedWeight = 0;
    for (const req of team.requiredSkills) {
      if (candidateSkills.has(req.skillId)) {
        matchedWeight += req.weight;
        matchedSkillIds.push(req.skillId);
      }
    }
    skillScore = totalWeight > 0 ? (matchedWeight / totalWeight) * 100 : null;
  }

  // 2. Commitment Alignment (0.25)
  const commitmentScore = computeCommitmentScore(
    candidateEnrollment?.weeklyCommitment,
    team.weeklyCommitment
  );

  // 3. Goal Alignment (0.25)
  const goalScore = computeGoalScore(
    candidateEnrollment?.primaryGoal,
    candidateEnrollment?.customGoalClosest,
    team.primaryGoal
  );

  // 4. DISC Complementarity (0.20)
  const existingTeamDISCs = [
    ...teamMemberProfiles
      .map((p) => p.primaryDISC)
      .filter((t): t is DISCType => t !== null),
    ...team.pendingRegisteredMembers.map((m) => m.discType),
  ];
  const discScore = computeDISCScore(
    candidateProfile.primaryDISC,
    candidateProfile.secondaryDISC,
    existingTeamDISCs
  );

  const components: Array<{ score: number | null; weight: number }> = [
    { score: skillScore, weight: 0.3 },
    { score: commitmentScore, weight: 0.25 },
    { score: goalScore, weight: 0.25 },
    { score: discScore, weight: 0.2 },
  ];

  const valid = components.filter((c) => c.score !== null);
  if (valid.length < 2) {
    return {
      score: null,
      insufficientData: true,
      breakdown: {
        skills: skillScore !== null ? Math.round(skillScore) : null,
        commitment: commitmentScore,
        goal: goalScore,
        disc: discScore,
      },
      explanations: [],
    };
  }

  const totalValidWeight = valid.reduce((acc, c) => acc + c.weight, 0);
  const weightedSum = valid.reduce((acc, c) => acc + (c.score as number) * c.weight, 0);
  const finalScore = Math.round(weightedSum / totalValidWeight);

  // Truthful explainable reasons (strictly data-backed, 2-3 items)
  const explanations: MatchExplanationItem[] = [];

  if (matchedSkillIds.length > 0) {
    const names = matchedSkillIds
      .slice(0, 2)
      .map((id) => getSkillLabel(id, lang, candidateProfile.customSkills))
      .join(lang === 'zh-TW' ? '、' : ' & ');
    explanations.push({
      key: 'match.reason.skills',
      params: { skills: names },
    });
  }

  if (commitmentScore !== null && commitmentScore >= 75 && candidateEnrollment?.weeklyCommitment) {
    if (commitmentScore === 100) {
      explanations.push({
        key: 'match.reason.commitmentExact',
        params: { commitment: getCommitmentLabel(team.weeklyCommitment, lang, true) },
      });
    } else {
      explanations.push({
        key: 'match.reason.commitmentClose',
        params: { commitment: getCommitmentLabel(team.weeklyCommitment, lang, true) },
      });
    }
  }

  if (goalScore !== null && goalScore >= 80) {
    if (goalScore === 100) {
      explanations.push({
        key: 'match.reason.goalExact',
        params: { goal: getGoalLabel(team.primaryGoal, lang, team.customGoal) },
      });
    } else {
      explanations.push({
        key: 'match.reason.goalAligned',
        params: { goal: getGoalLabel(team.primaryGoal, lang, team.customGoal) },
      });
    }
  }

  if (discScore === 100 && candidateProfile.primaryDISC && explanations.length < 3) {
    explanations.push({
      key: 'match.reason.discNew',
      params: { disc: candidateProfile.primaryDISC },
    });
  } else if (discScore === 85 && candidateProfile.secondaryDISC && explanations.length < 3) {
    explanations.push({
      key: 'match.reason.discSecondary',
      params: { disc: candidateProfile.secondaryDISC },
    });
  }

  return {
    score: finalScore,
    insufficientData: false,
    breakdown: {
      skills: skillScore !== null ? Math.round(skillScore) : null,
      commitment: commitmentScore,
      goal: goalScore,
      disc: discScore,
    },
    explanations: explanations.slice(0, 3),
  };
}

export interface RadarDatum {
  category: RadarCategory;
  labelZh: string;
  labelEn: string;
  coverage: number | null; // null = Not Assessed
  assessed: boolean;
}

export interface TeamRadarSummary {
  data: RadarDatum[];
  overallCoverage: number | null;
}

/**
 * Team 4-Axis Skill Coverage Matrix:
 * Combines each dimension's existing team capability (distinct skills held by confirmed members
 * in that radarCategory, including custom skills) with fulfillment of explicit team.requiredSkills.
 */
export function calculateTeamSkillRadar(
  team: Team,
  confirmedMemberProfiles: PublicProfile[]
): TeamRadarSummary {
  const memberSkillSet = new Set<string>();
  const customSkillMap: Record<string, SkillDefinition> = {};

  for (const p of confirmedMemberProfiles) {
    p.hardSkillIds.forEach((s) => memberSkillSet.add(s));
    p.softSkillIds.forEach((s) => memberSkillSet.add(s));
    p.topSkillIds.forEach((s) => memberSkillSet.add(s));
    for (const cs of p.customSkills || []) {
      customSkillMap[cs.id] = cs;
    }
  }

  const categories: Array<{ id: RadarCategory; labelZh: string; labelEn: string }> = [
    { id: 'dev', labelZh: '程式開發', labelEn: 'Programming & Dev' },
    { id: 'business', labelZh: '商業架構', labelEn: 'Business Architecture' },
    { id: 'design', labelZh: '簡報設計', labelEn: 'Presentation & Design' },
    { id: 'execution', labelZh: '專案推進', labelEn: 'Project Execution' },
  ];

  // 1. Collect explicit required skills per category
  const categorySpecs: Record<RadarCategory, Array<{ skillId: string; weight: number }>> = {
    dev: [],
    business: [],
    design: [],
    execution: [],
  };

  for (const req of team.requiredSkills) {
    const def = SKILL_MAP[req.skillId] || customSkillMap[req.skillId];
    if (def) {
      categorySpecs[def.radarCategory].push({ skillId: req.skillId, weight: req.weight });
    }
  }

  // 2. Collect existing members' own skills per category
  const memberCategorySkills: Record<RadarCategory, Set<string>> = {
    dev: new Set(),
    business: new Set(),
    design: new Set(),
    execution: new Set(),
  };

  for (const skillId of memberSkillSet) {
    const def = SKILL_MAP[skillId] || customSkillMap[skillId];
    if (def) {
      memberCategorySkills[def.radarCategory].add(skillId);
    }
  }

  const getMemberCapabilityScore = (distinctSkillCount: number): number => {
    if (distinctSkillCount <= 0) return 0;
    if (distinctSkillCount === 1) return 50;
    if (distinctSkillCount === 2) return 75;
    if (distinctSkillCount === 3) return 90;
    return 100;
  };

  const hasAnyMembers = confirmedMemberProfiles.length > 0;

  const data: RadarDatum[] = categories.map((cat) => {
    const specs = categorySpecs[cat.id];
    const memberCap = getMemberCapabilityScore(memberCategorySkills[cat.id].size);

    if (!hasAnyMembers && specs.length === 0) {
      return {
        category: cat.id,
        labelZh: cat.labelZh,
        labelEn: cat.labelEn,
        coverage: null,
        assessed: false,
      };
    }

    if (specs.length === 0) {
      return {
        category: cat.id,
        labelZh: cat.labelZh,
        labelEn: cat.labelEn,
        coverage: memberCap,
        assessed: true,
      };
    }

    const totalWeight = specs.reduce((acc, s) => acc + s.weight, 0);
    const coveredWeight = specs.reduce((acc, s) => acc + (memberSkillSet.has(s.skillId) ? s.weight : 0), 0);
    const reqCoverage = totalWeight > 0 ? Math.round((coveredWeight / totalWeight) * 100) : 0;

    // Blend existing member skills in this dimension (60%) with explicit required skill fulfillment (40%),
    // and ensure meeting 100% of explicit requirements with strong member coverage reaches up to 100%.
    const blended = Math.min(100, Math.round(memberCap * 0.6 + reqCoverage * 0.4));
    const coverage = reqCoverage === 100 ? Math.max(blended, 90) : blended;

    return {
      category: cat.id,
      labelZh: cat.labelZh,
      labelEn: cat.labelEn,
      coverage,
      assessed: true,
    };
  });

  const assessedValues = data.filter((d) => d.assessed && d.coverage !== null).map((d) => d.coverage as number);
  const overallCoverage =
    assessedValues.length > 0
      ? Math.round(assessedValues.reduce((a, b) => a + b, 0) / assessedValues.length)
      : null;

  return { data, overallCoverage };
}
