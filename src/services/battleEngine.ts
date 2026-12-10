import { BattleParticipant, DISCType } from '../types';

export interface BattleUnitConfig {
  type: DISCType;
  cost: number;
  hp: number;
  attack: number;
  speed: number; // pixels per second on a 640px logical lane
  range: number; // pixels
  attackIntervalMs: number;
  cooldownMs: number;
  roleZh: string;
  roleEn: string;
  skillZh: string;
  skillEn: string;
  color: string;
  lightBg: string;
}

/**
 * Strictly uses the 4 existing DISCover NCCU animals:
 * D = Tiger (老虎), I = Peacock (孔雀), S = Koala (無尾熊), C = Owl (貓頭鷹)
 */
export const BATTLE_UNITS: Record<DISCType, BattleUnitConfig> = {
  D: {
    type: 'D',
    cost: 15,
    hp: 120,
    attack: 28,
    speed: 62,
    range: 34,
    attackIntervalMs: 850,
    cooldownMs: 2200,
    roleZh: '近戰高攻・快速推進',
    roleEn: 'Melee Striker · Fast Push',
    skillZh: '猛虎突擊：首次命中造成 1.25 倍傷害',
    skillEn: 'Tiger Charge: 1.25x damage on first strike',
    color: '#D95933',
    lightBg: '#FDF1EA',
  },
  I: {
    type: 'I',
    cost: 10,
    hp: 95,
    attack: 10,
    speed: 44,
    range: 92,
    attackIntervalMs: 1150,
    cooldownMs: 2500,
    roleZh: '團隊支援・強化友軍',
    roleEn: 'Team Support · Ally Buff',
    skillZh: '孔雀鼓舞：周圍友軍攻擊 +30% 並緩慢回復生命',
    skillEn: 'Peacock Aura: +30% ATK & gentle heal to nearby allies',
    color: '#2E73BF',
    lightBg: '#EAF2FB',
  },
  S: {
    type: 'S',
    cost: 10,
    hp: 270,
    attack: 11,
    speed: 30,
    range: 32,
    attackIntervalMs: 1100,
    cooldownMs: 2000,
    roleZh: '前線防禦・高生命值',
    roleEn: 'Frontline Tank · High HP',
    skillZh: '尤加利護盾：承受傷害減免 25%，穩守陣線',
    skillEn: 'Eucalyptus Shield: 25% damage reduction on frontline',
    color: '#33994D',
    lightBg: '#EAF7EE',
  },
  C: {
    type: 'C',
    cost: 20,
    hp: 88,
    attack: 34,
    speed: 36,
    range: 170,
    attackIntervalMs: 1200,
    cooldownMs: 3000,
    roleZh: '遠程輸出・精準打擊',
    roleEn: 'Ranged Sniper · Long Reach',
    skillZh: '羽箭精算：遠距離發射羽箭，穿透前排壓制',
    skillEn: 'Precision Volley: Long-range feather projectiles',
    color: '#8A38F5',
    lightBg: '#F5EDFC',
  },
};

export const PERSONAL_BATTLE_POINT_CAP = 50;
export const BATTLE_DURATION_SECONDS = 180; // Max 3 minutes
export const CASTLE_MAX_HP = 500;

// DP (DISCover Points) Economy Rules
export const INITIAL_WELCOME_DP = 100;
export const MIDTERM_PULSE_REWARD_DP = 50;
export const FINAL_PEER_REVIEW_REWARD_DP = 50;
export const SECOND_MATCHING_FEE_DP = 50;
export const DP_PER_TWD = 2; // NT$1 = 2 DP
export const MIN_TOPUP_TWD = 30; // Minimum NT$30 = 60 DP

export interface FactionBalanceResult {
  factionACap: number;
  factionBCap: number;
  rawACap: number;
  rawBCap: number;
  severeImbalance: boolean;
  imbalanceReasonKey?: string;
}

/**
 * Dynamically calculates balanced faction point caps based on vote counts,
 * participant count, and each participant's available points (capped at 50 each).
 *
 * Example: 2v3 where every participant has >= 50 pts:
 * rawA = 100, rawB = 150 -> balanced A = 100, B = 105 (5% edge, never overwhelming).
 */
export function calculateDynamicFactionCaps(
  participants: BattleParticipant[],
  votesA: number,
  votesB: number
): FactionBalanceResult {
  const membersA = participants.filter((p) => p.faction === 'A');
  const membersB = participants.filter((p) => p.faction === 'B');

  const rawACap = membersA.reduce((sum, p) => sum + Math.min(PERSONAL_BATTLE_POINT_CAP, p.personalBudgetCap), 0);
  const rawBCap = membersB.reduce((sum, p) => sum + Math.min(PERSONAL_BATTLE_POINT_CAP, p.personalBudgetCap), 0);

  if (membersA.length === 0 || membersB.length === 0) {
    return {
      factionACap: rawACap,
      factionBCap: rawBCap,
      rawACap,
      rawBCap,
      severeImbalance: true,
      imbalanceReasonKey: 'battle.errorSingleFaction',
    };
  }

  const minRaw = Math.min(rawACap, rawBCap);
  const maxRaw = Math.max(rawACap, rawBCap);

  // Check severe resource shortage / imbalance
  if (minRaw < 20 || (maxRaw > 0 && minRaw / maxRaw < 0.35)) {
    return {
      factionACap: rawACap,
      factionBCap: rawBCap,
      rawACap,
      rawBCap,
      severeImbalance: true,
      imbalanceReasonKey: 'battle.errorImbalance',
    };
  }

  if (votesA === votesB) {
    return {
      factionACap: minRaw,
      factionBCap: minRaw,
      rawACap,
      rawBCap,
      severeImbalance: false,
    };
  }

  const voteDiff = Math.abs(votesA - votesB);
  const desiredEdge = Math.round(minRaw * 0.05 * Math.min(voteDiff, 2));
  const majorityIsB = votesB > votesA;

  if (majorityIsB) {
    const cappedB = Math.min(rawBCap, minRaw + Math.max(5, desiredEdge));
    return {
      factionACap: minRaw,
      factionBCap: Math.max(minRaw, cappedB),
      rawACap,
      rawBCap,
      severeImbalance: false,
    };
  } else {
    const cappedA = Math.min(rawACap, minRaw + Math.max(5, desiredEdge));
    return {
      factionACap: Math.max(minRaw, cappedA),
      factionBCap: minRaw,
      rawACap,
      rawBCap,
      severeImbalance: false,
    };
  }
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Randomly assigns one of the 4 DISC animals to each participant.
 * Completely independent of their actual DISC personality test result.
 * Prioritizes avoiding duplicate animals within the same faction.
 */
export function assignRandomBattleAnimals(
  participants: Array<Omit<BattleParticipant, 'assignedAnimal'>>
): BattleParticipant[] {
  const factionA = participants.filter((p) => p.faction === 'A');
  const factionB = participants.filter((p) => p.faction === 'B');

  const dealForFaction = (group: Array<Omit<BattleParticipant, 'assignedAnimal'>>): BattleParticipant[] => {
    let pool = shuffleArray<DISCType>(['D', 'I', 'S', 'C']);
    return group.map((member) => {
      if (pool.length === 0) {
        pool = shuffleArray<DISCType>(['D', 'I', 'S', 'C']);
      }
      const animal = pool.pop()!;
      return {
        ...member,
        assignedAnimal: animal,
      };
    });
  };

  return [...dealForFaction(factionA), ...dealForFaction(factionB)];
}

const SENSITIVE_PATTERNS = [
  /成績|分數|評分|配分|給分|佔比|加分|扣分/,
  /踢人|退組|去留|除名|開除|退出|換組員/,
  /隱私|個資|個人資料|個人權益|學號|身分證/,
  /\b(grade|grading|score|kick|remove member|expel|privacy|personal rights|personal data)\b/i,
];

export function isSensitiveDecisionTopic(topic: string): boolean {
  return SENSITIVE_PATTERNS.some((rx) => rx.test(topic));
}

const CONFLICT_KEYWORDS = [
  /不同意|反對|不認同|我覺得不行|不太同意|這樣不好|吵|僵持|決不定|兩難|到底要|算了|還是覺得|各有意見|意見分歧|卡住|選哪個|猶豫/,
  /\b(disagree|against|opposed|stuck|deadlock|can't decide|cannot decide|argue|not sure which|conflicted|torn between|tie)\b/i,
];

/**
 * Lightweight, privacy-safe client-side detector for discussion tension / disagreement
 * in recent team messages. Only called when the team has consented to AI chat analysis.
 */
export function shouldSuggestAnonymousPoll(recentTexts: string[]): boolean {
  if (recentTexts.length < 2) return false;
  const windowTexts = recentTexts.slice(-5);
  let conflictHits = 0;
  for (const txt of windowTexts) {
    if (CONFLICT_KEYWORDS.some((rx) => rx.test(txt))) {
      conflictHits += 1;
    }
  }
  return conflictHits >= 1;
}

export interface TeamTreasuryPerk {
  perkId: string;
  cost: number;
  merchantZh: string;
  merchantEn: string;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  discountZh: string;
  discountEn: string;
  codePrefix: string;
}

export const TEAM_TREASURY_PERKS: TeamTreasuryPerk[] = [
  {
    perkId: 'treasury_aptcafe_drinks',
    cost: 80,
    merchantZh: '小公寓咖啡',
    merchantEn: 'Apt. Cafe',
    titleZh: '小組共識飲品折抵券（全組 95 折）',
    titleEn: 'Team Consensus Drinks Voucher (5% Off)',
    descZh: '使用小組公點數兌換，全組於小公寓咖啡開會點餐皆享 95 折優惠。',
    descEn: 'Redeem with Team Shared DP for 5% off drinks for your whole team at Apt. Cafe.',
    discountZh: '全組 95 折',
    discountEn: '5% OFF Team',
    codePrefix: 'NCCU-TEAM-APT95',
  },
  {
    perkId: 'treasury_aptcafe_dessert',
    cost: 300,
    merchantZh: '小公寓咖啡',
    merchantEn: 'Apt. Cafe',
    titleZh: '慶功開會分享點心組兌換券（全組一張）',
    titleEn: 'Team Celebration Sharing Platter Voucher (1 per Team)',
    descZh: '實體討論或期中發表慶功專用，可用小組公點數於小公寓咖啡兌換分享點心一組（全組共用一張）。',
    descEn: 'Celebrate milestones with a complimentary sharing snack set at Apt. Cafe (one shared voucher for the whole team).',
    discountZh: '全組一張',
    discountEn: '1 per Team',
    codePrefix: 'NCCU-TEAM-CAKE',
  },
  {
    perkId: 'treasury_print_pack',
    cost: 120,
    merchantZh: '政大校園影印合作店',
    merchantEn: 'NCCU Campus Print Partner',
    titleZh: '期末書面報告彩印補助券（折抵 NT$10）',
    titleEn: 'Final Report Color Print Credit (NT$10 Off)',
    descZh: '適用小組期末報告、海報輸出與簡報講義印製，折抵 NT$10。',
    descEn: 'Applicable to team final reports, posters, and presentation handouts (NT$10 off).',
    discountZh: '折 NT$10',
    discountEn: 'NT$10 Off',
    codePrefix: 'NCCU-PRINT-10',
  },
];

export const PERSONAL_DP_PERKS: TeamTreasuryPerk[] = [
  {
    perkId: 'personal_aptcafe_10',
    cost: 20,
    merchantZh: '小公寓咖啡',
    merchantEn: 'Apt. Cafe',
    titleZh: '個人飲品現折 NT$10 使用券',
    titleEn: 'NT$10 Off Any Drink Voucher',
    descZh: '以個人 DP 兌換，於小公寓咖啡消費任一飲品即可折抵 NT$10。',
    descEn: 'Redeem with personal DP for NT$10 off any drink at Apt. Cafe.',
    discountZh: '折 NT$10',
    discountEn: 'NT$10 Off',
    codePrefix: 'NCCU-DP-DRINK10',
  },
  {
    perkId: 'personal_print_25',
    cost: 50,
    merchantZh: '政大校園影印合作店',
    merchantEn: 'NCCU Campus Print Partner',
    titleZh: '個人講義與報告列印 NT$25 折抵券',
    titleEn: 'NT$25 Campus Print Credit Voucher',
    descZh: '適用政大周邊合作影印店，黑白／彩色列印與裝訂皆可折抵 NT$25。',
    descEn: 'Valid at partner campus print shops for NT$25 off B&W/color printing and binding.',
    discountZh: '折 NT$25',
    discountEn: 'NT$25 Off',
    codePrefix: 'NCCU-DP-PRINT25',
  },
  {
    perkId: 'personal_bookstore_20',
    cost: 40,
    merchantZh: '政大校園書局與文具合作店',
    merchantEn: 'NCCU Campus Bookstore Partner',
    titleZh: '參考書與文具 NT$20 折抵券',
    titleEn: 'NT$20 Bookstore & Stationery Voucher',
    descZh: '購買課堂用書、筆記本或簡報配件滿額即可直接折抵 NT$20。',
    descEn: 'Save NT$20 on textbooks, notebooks, and presentation supplies.',
    discountZh: '折 NT$20',
    discountEn: 'NT$20 Off',
    codePrefix: 'NCCU-DP-BOOK20',
  },
];
