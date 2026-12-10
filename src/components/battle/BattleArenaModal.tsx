import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  Coins,
  PlusCircle,
  Shield,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DISCType } from '../../types';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { DISC_ARCHETYPES } from '../../data/discQuestions';
import {
  BATTLE_DURATION_SECONDS,
  BATTLE_UNITS,
  CASTLE_MAX_HP,
  PERSONAL_BATTLE_POINT_CAP,
} from '../../services/battleEngine';
import { battleSound } from '../../services/battleSound';
import { MascotArtwork } from '../MascotIllustration';
import { PrimaryButton, SecondaryButton } from '../ui/Primitives';
import { TopUpDPModal } from '../wallet/TopUpDPModal';

interface BattleArenaModalProps {
  battleId: string | null;
  onClose: () => void;
}

type ArenaStage = 'CONFIGURING' | 'ACTIVE' | 'FINISHED' | 'ABORTED';

interface SimUnit {
  id: string;
  faction: 'A' | 'B';
  type: DISCType;
  ownerId: string;
  x: number; // 0..640 logical coordinates
  yOffset: number; // slight vertical stagger (-10..10)
  hp: number;
  maxHp: number;
  attack: number;
  speed: number;
  range: number;
  attackIntervalMs: number;
  lastAttackAt: number;
  lastAuraAt: number;
  buffUntil: number;
  firstStrikeUsed: boolean;
  hitFlashUntil: number;
  attackAnimUntil: number;
  spawnedAt: number;
}

interface SimProjectile {
  id: string;
  faction: 'A' | 'B';
  x: number;
  targetX: number;
  speed: number;
  damage: number;
  color: string;
}

interface SimEffect {
  id: string;
  x: number;
  y: number;
  text?: string;
  kind: 'damage' | 'heal' | 'aura' | 'hit';
  color: string;
  expiresAt: number;
}

const LANE_WIDTH = 640;
const CASTLE_A_X = 56;
const CASTLE_B_X = 584;
const ALL_ANIMALS: DISCType[] = ['D', 'I', 'S', 'C'];
const MIN_UNIT_COST = Math.min(...ALL_ANIMALS.map((a) => BATTLE_UNITS[a].cost));
const IDLE_AUTO_END_SECONDS = 5;
const IDLE_GRACE_MS = 3000;

function formatTimer(sec: number): string {
  const clamped = Math.max(0, Math.ceil(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const BattleArenaModal: React.FC<BattleArenaModalProps> = ({ battleId, onClose }) => {
  const {
    db,
    currentUser,
    spendBattleDeployDP,
    completeDecisionBattle,
    abortDecisionBattle,
  } = useApp();
  const { lang, t } = useI18n();

  const battle = battleId ? db.decisionBattles?.[battleId] : undefined;

  const [stage, setStage] = useState<ArenaStage>('CONFIGURING');
  const [muted, setMuted] = useState(false);
  const [topUpOpen, setTopUpOpen] = useState(false);

  const myParticipant = useMemo(() => {
    if (!battle || !currentUser) return undefined;
    return (
      battle.participants.find((p) => p.userId === currentUser.userId) ||
      battle.participants[0]
    );
  }, [battle, currentUser]);

  const myFaction: 'A' | 'B' = myParticipant?.faction || 'A';

  const maxAllowedBudget = useMemo(() => {
    if (!battle) return PERSONAL_BATTLE_POINT_CAP;
    if (battle.isDemoMode) return PERSONAL_BATTLE_POINT_CAP;
    return Math.min(PERSONAL_BATTLE_POINT_CAP, Math.max(0, currentUser?.points ?? 0));
  }, [battle, currentUser?.points]);

  const [chosenBudget, setChosenBudget] = useState<number>(PERSONAL_BATTLE_POINT_CAP);

  // Track exact DP already deducted in real time from currentUser during this battle
  const deductedByMeRef = useRef<number>(0);
  const actualUserPointsRef = useRef<number>(currentUser?.points ?? 0);

  useEffect(() => {
    actualUserPointsRef.current = currentUser?.points ?? 0;
  }, [currentUser?.points]);

  // Live reactive HUD snapshot synced from the animation loop
  const [hud, setHud] = useState({
    baseHpA: CASTLE_MAX_HP,
    baseHpB: CASTLE_MAX_HP,
    timeLeft: BATTLE_DURATION_SECONDS,
    myPointsLeft: PERSONAL_BATTLE_POINT_CAP,
    myBudgetTotal: PERSONAL_BATTLE_POINT_CAP,
    myFactionLeft: 100,
    enemyFactionLeft: 100,
    factionASpent: 0,
    factionBSpent: 0,
    cooldownPctByAnimal: { D: 0, I: 0, S: 0, C: 0 } as Record<DISCType, number>,
    cooldownSecByAnimal: { D: 0, I: 0, S: 0, C: 0 } as Record<DISCType, number>,
    units: [] as SimUnit[],
    projectiles: [] as SimProjectile[],
    effects: [] as SimEffect[],
    castleAHit: false,
    castleBHit: false,
    idleCountdownLeft: null as number | null,
    idleEndReason: null as 'NO_POINTS' | 'IDLE' | null,
  });

  const [finalOutcome, setFinalOutcome] = useState<{
    winnerFaction: 'A' | 'B' | 'DRAW_POLL_WINNER' | 'DRAW_RETURN_DISCUSSION';
    finalBaseHpA: number;
    finalBaseHpB: number;
    factionASpent: number;
    factionBSpent: number;
  } | null>(null);

  // Mutable simulation ref for smooth 60fps gameplay without stale closures
  const simRef = useRef<{
    running: boolean;
    baseHpA: number;
    baseHpB: number;
    timeLeft: number;
    units: SimUnit[];
    projectiles: SimProjectile[];
    effects: SimEffect[];
    spentByUser: Record<string, number>;
    capByUser: Record<string, number>;
    factionASpent: number;
    factionBSpent: number;
    factionACap: number;
    factionBCap: number;
    lastDeployByUnit: Record<string, number>;
    castleAHitUntil: number;
    castleBHitUntil: number;
    botNextCheckAt: number;
    emptyFieldSinceMs: number | null;
    idleCountdownLeft: number | null;
    idleEndReason: 'NO_POINTS' | 'IDLE' | null;
  } | null>(null);

  // Reset modal stage whenever opened for a battle
  useEffect(() => {
    if (!battle) return;
    setStage('CONFIGURING');
    setFinalOutcome(null);
    deductedByMeRef.current = 0;
    const defaultBudget = battle.isDemoMode
      ? PERSONAL_BATTLE_POINT_CAP
      : Math.min(PERSONAL_BATTLE_POINT_CAP, Math.max(0, currentUser?.points ?? 0));
    setChosenBudget(defaultBudget);
    battleSound.muted = muted;
  }, [battle?.battleId]);

  // Clamp chosenBudget if user balance changes while configuring
  useEffect(() => {
    if (stage !== 'CONFIGURING') return;
    setChosenBudget((prev) => Math.min(prev, maxAllowedBudget));
  }, [maxAllowedBudget, stage]);

  useEffect(() => {
    battleSound.muted = muted;
  }, [muted]);

  const spawnUnitInSim = useCallback(
    (participantId: string, faction: 'A' | 'B', animal: DISCType, nowMs: number): boolean => {
      const sim = simRef.current;
      if (!sim || !sim.running) return false;
      const cfg = BATTLE_UNITS[animal];
      const userSpent = sim.spentByUser[participantId] || 0;
      const userCap = sim.capByUser[participantId] || 0;
      const cdKey = `${participantId}_${animal}`;
      const lastDeploy = sim.lastDeployByUnit[cdKey] ?? -10000;

      if (nowMs - lastDeploy < cfg.cooldownMs) return false;
      if (userSpent + cfg.cost > userCap) return false;
      if (faction === 'A' && sim.factionASpent + cfg.cost > sim.factionACap) return false;
      if (faction === 'B' && sim.factionBSpent + cfg.cost > sim.factionBCap) return false;

      // Deduct DP immediately upon successful deployment
      sim.spentByUser[participantId] = userSpent + cfg.cost;
      if (faction === 'A') sim.factionASpent += cfg.cost;
      else sim.factionBSpent += cfg.cost;
      sim.lastDeployByUnit[cdKey] = nowMs;

      const unit: SimUnit = {
        id: `u_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
        faction,
        type: animal,
        ownerId: participantId,
        x: faction === 'A' ? CASTLE_A_X + 26 : CASTLE_B_X - 26,
        yOffset: (Math.random() - 0.5) * 20,
        hp: cfg.hp,
        maxHp: cfg.hp,
        attack: cfg.attack,
        speed: cfg.speed,
        range: cfg.range,
        attackIntervalMs: cfg.attackIntervalMs,
        lastAttackAt: 0,
        lastAuraAt: nowMs,
        buffUntil: 0,
        firstStrikeUsed: false,
        hitFlashUntil: 0,
        attackAnimUntil: 0,
        spawnedAt: nowMs,
      };
      sim.units.push(unit);
      return true;
    },
    []
  );

  const handlePlayerDeploy = useCallback(
    (animal: DISCType) => {
      if (!battle || !myParticipant || stage !== 'ACTIVE') return;
      const sim = simRef.current;
      if (!sim || !sim.running) return;
      const nowMs = performance.now();
      const cfg = BATTLE_UNITS[animal];
      const cdKey = `${myParticipant.userId}_${animal}`;
      const lastDeploy = sim.lastDeployByUnit[cdKey] ?? -10000;
      const mySpent = sim.spentByUser[myParticipant.userId] || 0;
      const myCap = sim.capByUser[myParticipant.userId] || 0;
      const myFactionLeft =
        myParticipant.faction === 'A'
          ? sim.factionACap - sim.factionASpent
          : sim.factionBCap - sim.factionBSpent;

      // Validate before deducting DP
      if (nowMs - lastDeploy < cfg.cooldownMs) return;
      if (mySpent + cfg.cost > myCap) return;
      if (myFactionLeft < cfg.cost) return;

      // Instant DP deduction when deploying in official mode
      if (!battle.isDemoMode) {
        const paid = spendBattleDeployDP(battle.battleId, cfg.cost);
        if (!paid) return;
        deductedByMeRef.current += cfg.cost;
      }

      const ok = spawnUnitInSim(myParticipant.userId, myParticipant.faction, animal, nowMs);
      if (ok) {
        battleSound.playDeploy();
      }
    },
    [battle, myParticipant, stage, spendBattleDeployDP, spawnUnitInSim]
  );

  const startActiveBattle = useCallback(() => {
    if (!battle || !myParticipant) return;
    deductedByMeRef.current = 0;

    const myFinalBudget = Math.max(0, Math.min(chosenBudget, maxAllowedBudget));
    const capByUser: Record<string, number> = {};
    const spentByUser: Record<string, number> = {};
    battle.participants.forEach((p) => {
      capByUser[p.userId] =
        p.userId === myParticipant.userId ? myFinalBudget : p.personalBudgetCap;
      spentByUser[p.userId] = 0;
    });

    simRef.current = {
      running: true,
      baseHpA: CASTLE_MAX_HP,
      baseHpB: CASTLE_MAX_HP,
      timeLeft: BATTLE_DURATION_SECONDS,
      units: [],
      projectiles: [],
      effects: [],
      spentByUser,
      capByUser,
      factionASpent: 0,
      factionBSpent: 0,
      factionACap: battle.factionA.teamCap,
      factionBCap: battle.factionB.teamCap,
      lastDeployByUnit: {},
      castleAHitUntil: 0,
      castleBHitUntil: 0,
      botNextCheckAt: performance.now() + 900,
      emptyFieldSinceMs: null,
      idleCountdownLeft: null,
      idleEndReason: null,
    };

    setHud({
      baseHpA: CASTLE_MAX_HP,
      baseHpB: CASTLE_MAX_HP,
      timeLeft: BATTLE_DURATION_SECONDS,
      myPointsLeft: myFinalBudget,
      myBudgetTotal: myFinalBudget,
      myFactionLeft: myFaction === 'A' ? battle.factionA.teamCap : battle.factionB.teamCap,
      enemyFactionLeft: myFaction === 'A' ? battle.factionB.teamCap : battle.factionA.teamCap,
      factionASpent: 0,
      factionBSpent: 0,
      cooldownPctByAnimal: { D: 0, I: 0, S: 0, C: 0 },
      cooldownSecByAnimal: { D: 0, I: 0, S: 0, C: 0 },
      units: [],
      projectiles: [],
      effects: [],
      castleAHit: false,
      castleBHit: false,
      idleCountdownLeft: null,
      idleEndReason: null,
    });
    setStage('ACTIVE');
  }, [battle, myParticipant, myFaction, chosenBudget, maxAllowedBudget]);

  const finalizeBattle = useCallback(
    (
      winnerFaction: 'A' | 'B' | 'DRAW_POLL_WINNER' | 'DRAW_RETURN_DISCUSSION',
      hpA: number,
      hpB: number
    ) => {
      const sim = simRef.current;
      if (!battle || !sim || !myParticipant) return;
      sim.running = false;
      const result = {
        winnerFaction,
        finalBaseHpA: Math.max(0, Math.round(hpA)),
        finalBaseHpB: Math.max(0, Math.round(hpB)),
        factionASpent: sim.factionASpent,
        factionBSpent: sim.factionBSpent,
      };
      setFinalOutcome(result);
      setStage('FINISHED');

      completeDecisionBattle(battle.battleId, {
        ...result,
        spentByUserId: { ...sim.spentByUser },
        alreadyDeductedByUserId: { [myParticipant.userId]: deductedByMeRef.current },
      });

      battleSound.playVictory();
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reduced) {
        try {
          confetti({
            particleCount: 70,
            spread: 65,
            origin: { y: 0.6 },
            colors: ['#F08B8B', '#D95933', '#2E73BF', '#33994D', '#8A38F5'],
          });
        } catch {
          // ignore
        }
      }
    },
    [battle, myParticipant, completeDecisionBattle]
  );

  // Main 60fps real-time horizontal tower defense loop
  useEffect(() => {
    if (stage !== 'ACTIVE' || !battle || !myParticipant) return;
    let rafId = 0;
    let lastFrameMs = performance.now();
    let lastUiSyncMs = 0;

    const step = (nowMs: number) => {
      const sim = simRef.current;
      if (!sim || !sim.running) return;

      const dtSec = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
      lastFrameMs = nowMs;

      sim.timeLeft = Math.max(0, sim.timeLeft - dtSec);

      // Automated deployment for other participants (teammates & opposing faction bots)
      // Bots can also freely pick among all 4 DISC animals
      if (nowMs >= sim.botNextCheckAt) {
        sim.botNextCheckAt = nowMs + 1450 + Math.random() * 900;
        const autoPlayers = battle.participants.filter((p) => p.userId !== myParticipant.userId);
        if (autoPlayers.length > 0) {
          for (const side of ['A', 'B'] as const) {
            const factionLeft =
              side === 'A'
                ? sim.factionACap - sim.factionASpent
                : sim.factionBCap - sim.factionBSpent;
            const candidates = autoPlayers.filter((p) => {
              if (p.faction !== side) return false;
              const spent = sim.spentByUser[p.userId] || 0;
              const cap = sim.capByUser[p.userId] || 0;
              return cap - spent >= 10 && factionLeft >= 10;
            });
            if (candidates.length > 0 && Math.random() < 0.72) {
              const chosen = candidates[Math.floor(Math.random() * candidates.length)];
              const remaining = (sim.capByUser[chosen.userId] || 0) - (sim.spentByUser[chosen.userId] || 0);
              const affordableAnimals = ALL_ANIMALS.filter((a) => {
                const cost = BATTLE_UNITS[a].cost;
                return cost <= remaining && cost <= factionLeft;
              });
              if (affordableAnimals.length > 0) {
                const pickedAnimal =
                  affordableAnimals[Math.floor(Math.random() * affordableAnimals.length)];
                spawnUnitInSim(chosen.userId, chosen.faction, pickedAnimal, nowMs);
              }
            }
          }
        }
      }

      // 1. Peacock Support Aura pulse (buffs & gently heals nearby allies)
      for (const u of sim.units) {
        if (u.hp <= 0) continue;
        if (u.type === 'I' && nowMs - u.lastAuraAt >= 2200) {
          u.lastAuraAt = nowMs;
          let buffedAny = false;
          for (const ally of sim.units) {
            if (ally.faction === u.faction && ally.hp > 0 && Math.abs(ally.x - u.x) <= 115) {
              ally.buffUntil = nowMs + 3000;
              if (ally.hp < ally.maxHp) {
                ally.hp = Math.min(ally.maxHp, ally.hp + 12);
              }
              buffedAny = true;
            }
          }
          if (buffedAny) {
            sim.effects.push({
              id: `eff_aura_${nowMs}_${u.id}`,
              x: u.x,
              y: 120 + u.yOffset,
              text: '+ATK',
              kind: 'aura',
              color: '#2E73BF',
              expiresAt: nowMs + 750,
            });
            battleSound.playBuff();
          }
        }
      }

      // 2. Unit movement & targeting
      for (const u of sim.units) {
        if (u.hp <= 0) continue;
        const dir = u.faction === 'A' ? 1 : -1;
        const enemyBaseX = u.faction === 'A' ? CASTLE_B_X : CASTLE_A_X;

        let targetUnit: SimUnit | null = null;
        let minDist = Infinity;
        for (const other of sim.units) {
          if (other.faction === u.faction || other.hp <= 0) continue;
          const dist = (other.x - u.x) * dir;
          if (dist >= -14 && dist <= u.range && dist < minDist) {
            minDist = dist;
            targetUnit = other;
          }
        }

        const distToEnemyBase = (enemyBaseX - u.x) * dir;
        const inBaseRange = distToEnemyBase <= u.range + 16;

        if (targetUnit || inBaseRange) {
          if (nowMs - u.lastAttackAt >= u.attackIntervalMs) {
            u.lastAttackAt = nowMs;
            u.attackAnimUntil = nowMs + 220;
            let dmg = u.attack;
            if (u.buffUntil > nowMs) dmg = Math.round(dmg * 1.3);
            if (u.type === 'D' && !u.firstStrikeUsed) {
              dmg = Math.round(dmg * 1.25);
              u.firstStrikeUsed = true;
            }

            if (u.type === 'C') {
              const targetX = targetUnit ? targetUnit.x : enemyBaseX;
              sim.projectiles.push({
                id: `proj_${nowMs}_${Math.random().toString(36).slice(2, 5)}`,
                faction: u.faction,
                x: u.x + dir * 16,
                targetX,
                speed: 290,
                damage: dmg,
                color: '#8A38F5',
              });
            } else if (targetUnit) {
              const mitigated =
                targetUnit.type === 'S' ? Math.max(4, Math.round(dmg * 0.75)) : dmg;
              targetUnit.hp -= mitigated;
              targetUnit.hitFlashUntil = nowMs + 160;
              sim.effects.push({
                id: `eff_dmg_${nowMs}_${Math.random().toString(36).slice(2, 5)}`,
                x: targetUnit.x,
                y: 112 + targetUnit.yOffset,
                text: `-${mitigated}`,
                kind: 'damage',
                color: u.faction === 'A' ? '#C05252' : '#2E73BF',
                expiresAt: nowMs + 550,
              });
              battleSound.playHit();
            } else if (inBaseRange) {
              if (u.faction === 'A') {
                sim.baseHpB = Math.max(0, sim.baseHpB - dmg);
                sim.castleBHitUntil = nowMs + 180;
              } else {
                sim.baseHpA = Math.max(0, sim.baseHpA - dmg);
                sim.castleAHitUntil = nowMs + 180;
              }
              sim.effects.push({
                id: `eff_base_${nowMs}_${Math.random().toString(36).slice(2, 5)}`,
                x: enemyBaseX,
                y: 88,
                text: `-${dmg}`,
                kind: 'damage',
                color: '#B93838',
                expiresAt: nowMs + 600,
              });
              battleSound.playHit();
            }
          }
        } else {
          u.x += dir * u.speed * dtSec;
          u.x = Math.max(CASTLE_A_X + 12, Math.min(CASTLE_B_X - 12, u.x));
        }
      }

      // 3. Projectiles update
      const survivingProjectiles: SimProjectile[] = [];
      for (const proj of sim.projectiles) {
        const dir = proj.faction === 'A' ? 1 : -1;
        proj.x += dir * proj.speed * dtSec;
        const reached = (proj.targetX - proj.x) * dir <= 10;
        if (reached) {
          let hitEnemy: SimUnit | null = null;
          let closest = 38;
          for (const u of sim.units) {
            if (u.faction === proj.faction || u.hp <= 0) continue;
            const d = Math.abs(u.x - proj.targetX);
            if (d < closest) {
              closest = d;
              hitEnemy = u;
            }
          }
          if (hitEnemy) {
            const mitigated =
              hitEnemy.type === 'S' ? Math.max(5, Math.round(proj.damage * 0.75)) : proj.damage;
            hitEnemy.hp -= mitigated;
            hitEnemy.hitFlashUntil = nowMs + 160;
            sim.effects.push({
              id: `eff_pdmg_${nowMs}_${Math.random().toString(36).slice(2, 5)}`,
              x: hitEnemy.x,
              y: 108 + hitEnemy.yOffset,
              text: `-${mitigated}`,
              kind: 'damage',
              color: '#8A38F5',
              expiresAt: nowMs + 550,
            });
            battleSound.playHit();
          } else {
            if (proj.faction === 'A') {
              sim.baseHpB = Math.max(0, sim.baseHpB - proj.damage);
              sim.castleBHitUntil = nowMs + 180;
            } else {
              sim.baseHpA = Math.max(0, sim.baseHpA - proj.damage);
              sim.castleAHitUntil = nowMs + 180;
            }
            sim.effects.push({
              id: `eff_pbase_${nowMs}_${Math.random().toString(36).slice(2, 5)}`,
              x: proj.faction === 'A' ? CASTLE_B_X : CASTLE_A_X,
              y: 88,
              text: `-${proj.damage}`,
              kind: 'damage',
              color: '#8A38F5',
              expiresAt: nowMs + 600,
            });
            battleSound.playHit();
          }
        } else {
          survivingProjectiles.push(proj);
        }
      }
      sim.projectiles = survivingProjectiles;

      // Clean up defeated units & expired effects
      sim.units = sim.units.filter((u) => u.hp > 0);
      sim.effects = sim.effects.filter((e) => e.expiresAt > nowMs);

      // 4. Empty battlefield & no-further-attack 5-second auto-finish check
      const canAnyoneAfford = battle.participants.some((p) => {
        const userRemain = (sim.capByUser[p.userId] || 0) - (sim.spentByUser[p.userId] || 0);
        const factionRemain =
          p.faction === 'A' ? sim.factionACap - sim.factionASpent : sim.factionBCap - sim.factionBSpent;
        if (userRemain < MIN_UNIT_COST || factionRemain < MIN_UNIT_COST) return false;
        if (!battle.isDemoMode && p.userId === myParticipant.userId) {
          return actualUserPointsRef.current >= MIN_UNIT_COST;
        }
        return true;
      });

      const fieldEmpty = sim.units.length === 0 && sim.projectiles.length === 0;
      if (!fieldEmpty) {
        sim.emptyFieldSinceMs = null;
        sim.idleCountdownLeft = null;
        sim.idleEndReason = null;
      } else {
        if (sim.emptyFieldSinceMs === null) {
          sim.emptyFieldSinceMs = nowMs;
        }
        if (!canAnyoneAfford) {
          sim.idleEndReason = 'NO_POINTS';
          sim.idleCountdownLeft =
            sim.idleCountdownLeft === null
              ? IDLE_AUTO_END_SECONDS
              : Math.max(0, sim.idleCountdownLeft - dtSec);
        } else if (nowMs - sim.emptyFieldSinceMs >= IDLE_GRACE_MS) {
          sim.idleEndReason = 'IDLE';
          sim.idleCountdownLeft =
            sim.idleCountdownLeft === null
              ? IDLE_AUTO_END_SECONDS
              : Math.max(0, sim.idleCountdownLeft - dtSec);
        }
      }

      // 5. Victory, Auto-Finish & Timeout checks
      if (sim.baseHpB <= 0) {
        finalizeBattle('A', sim.baseHpA, 0);
        return;
      }
      if (sim.baseHpA <= 0) {
        finalizeBattle('B', 0, sim.baseHpB);
        return;
      }
      if (sim.timeLeft <= 0 || (sim.idleCountdownLeft !== null && sim.idleCountdownLeft <= 0)) {
        if (sim.baseHpA > sim.baseHpB) {
          finalizeBattle('A', sim.baseHpA, sim.baseHpB);
        } else if (sim.baseHpB > sim.baseHpA) {
          finalizeBattle('B', sim.baseHpA, sim.baseHpB);
        } else if (battle.factionA.voteCount !== battle.factionB.voteCount) {
          finalizeBattle('DRAW_POLL_WINNER', sim.baseHpA, sim.baseHpB);
        } else {
          finalizeBattle('DRAW_RETURN_DISCUSSION', sim.baseHpA, sim.baseHpB);
        }
        return;
      }

      // Sync React HUD at ~24fps
      if (nowMs - lastUiSyncMs >= 40) {
        lastUiSyncMs = nowMs;
        const cooldownPctByAnimal = {} as Record<DISCType, number>;
        const cooldownSecByAnimal = {} as Record<DISCType, number>;
        for (const a of ALL_ANIMALS) {
          const last = sim.lastDeployByUnit[`${myParticipant.userId}_${a}`] ?? -10000;
          const elapsed = nowMs - last;
          const totalCd = BATTLE_UNITS[a].cooldownMs;
          const remainMs = Math.max(0, totalCd - elapsed);
          cooldownPctByAnimal[a] = Math.max(0, Math.min(1, remainMs / totalCd));
          cooldownSecByAnimal[a] = Number((remainMs / 1000).toFixed(1));
        }

        const mySpent = sim.spentByUser[myParticipant.userId] || 0;
        const myCap = sim.capByUser[myParticipant.userId] || 0;
        const factionALeft = Math.max(0, sim.factionACap - sim.factionASpent);
        const factionBLeft = Math.max(0, sim.factionBCap - sim.factionBSpent);

        setHud({
          baseHpA: Math.round(sim.baseHpA),
          baseHpB: Math.round(sim.baseHpB),
          timeLeft: sim.timeLeft,
          myPointsLeft: Math.max(0, myCap - mySpent),
          myBudgetTotal: myCap,
          myFactionLeft: myFaction === 'A' ? factionALeft : factionBLeft,
          enemyFactionLeft: myFaction === 'A' ? factionBLeft : factionALeft,
          factionASpent: sim.factionASpent,
          factionBSpent: sim.factionBSpent,
          cooldownPctByAnimal,
          cooldownSecByAnimal,
          units: [...sim.units],
          projectiles: [...sim.projectiles],
          effects: [...sim.effects],
          castleAHit: sim.castleAHitUntil > nowMs,
          castleBHit: sim.castleBHitUntil > nowMs,
          idleCountdownLeft: sim.idleCountdownLeft,
          idleEndReason: sim.idleEndReason,
        });
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (simRef.current) simRef.current.running = false;
    };
  }, [stage, battle, myParticipant, myFaction, spawnUnitInSim, finalizeBattle]);

  const handleFaultAbort = () => {
    if (!battle) return;
    if (simRef.current) simRef.current.running = false;
    abortDecisionBattle(battle.battleId, 'FAULT_ABORT', deductedByMeRef.current);
    deductedByMeRef.current = 0;
    setStage('ABORTED');
  };

  if (!battleId || !battle || !myParticipant) return null;

  const unitsCountA = hud.units.filter((u) => u.faction === 'A').length;
  const unitsCountB = hud.units.filter((u) => u.faction === 'B').length;
  const budgetPresets = [0, 20, 35, 50].filter((v, i, arr) => v <= maxAllowedBudget && arr.indexOf(v) === i);
  if (maxAllowedBudget > 0 && !budgetPresets.includes(maxAllowedBudget)) {
    budgetPresets.push(maxAllowedBudget);
  }

  return (
    <>
      <div className="fixed inset-0 z-50 bg-[#1E1917]/60 backdrop-blur-[3px] flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
        <div className="w-full max-w-xl bg-[#FAF7F2] rounded-[24px] border border-[#E8E2D8] shadow-modal overflow-hidden my-auto max-h-[95dvh] flex flex-col">
          {/* Top Modal Header */}
          <div className="px-4 py-3 bg-white border-b border-[#E8E2D8] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[12px] font-bold text-[#C05252]">
                <Swords className="w-4 h-4 shrink-0" />
                <span className="truncate">{t('battle.title')}</span>
              </div>
              <p className="text-[11px] text-[#6E665E] truncate">
                {battle.isDemoMode ? t('battle.demoBadge') : t('battle.officialBadge')}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? t('battle.unmute') : t('battle.mute')}
                className="w-9 h-9 rounded-full bg-[#FAF7F2] hover:bg-[#F6EEE0] text-[#6E665E] flex items-center justify-center cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (simRef.current) simRef.current.running = false;
                  onClose();
                }}
                aria-label={t('common.close')}
                className="w-9 h-9 rounded-full bg-[#FAF7F2] hover:bg-[#FAE8E8] text-[#6E665E] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
            {/* =============================================================== */}
            {/* STAGE 1: ANONYMOUS ENTRY, PERSONAL DP BUDGET & 4-ANIMAL ROSTER  */}
            {/* =============================================================== */}
            {stage === 'CONFIGURING' && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[12px] font-semibold text-[#6E665E]">
                      {t('battle.yourAlias')}:{' '}
                      <strong className="text-[#1E1917]">{myParticipant.anonymousAlias}</strong> ·{' '}
                      <strong className={myFaction === 'A' ? 'text-[#C05252]' : 'text-[#2E73BF]'}>
                        {myFaction === 'A' ? t('battle.factionA') : t('battle.factionB')}
                      </strong>
                    </span>
                    {!battle.isDemoMode && (
                      <span className="text-[12px] font-bold text-[#9A5B0C] bg-[#FBF2DF] px-2.5 py-0.5 rounded-full tabular-nums">
                        {currentUser?.points ?? 0} DP
                      </span>
                    )}
                  </div>
                  <h2 className="text-[19px] font-bold text-[#1E1917]">{t('battle.configTitle')}</h2>
                  <p className="text-[12px] text-[#6E665E] leading-relaxed">
                    {t('battle.configSubtitle')}
                  </p>
                </div>

                {/* User-Controlled Personal DP Budget Selector (0..min(50, balance)) */}
                <div className="bg-white rounded-2xl border border-[#F08B8B]/60 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[13px] font-bold text-[#1E1917]">
                        {t('battle.personalBudgetLabel')}
                      </p>
                      <p className="text-[11px] text-[#6E665E] tabular-nums">
                        {t('battle.personalCapRule', {
                          actual: battle.isDemoMode
                            ? PERSONAL_BATTLE_POINT_CAP
                            : currentUser?.points ?? 0,
                        })}
                      </p>
                    </div>
                    <span className="text-[22px] font-extrabold text-[#C05252] tabular-nums shrink-0">
                      {chosenBudget} DP
                    </span>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={maxAllowedBudget}
                    step={5}
                    value={chosenBudget}
                    onChange={(e) => setChosenBudget(Number(e.target.value))}
                    className="w-full accent-[#DF7373] cursor-pointer"
                  />

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {budgetPresets.map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setChosenBudget(val)}
                          className={`px-2.5 py-1 rounded-xl text-[12px] font-bold tabular-nums transition-colors cursor-pointer ${
                            chosenBudget === val
                              ? 'bg-[#DF7373] text-white'
                              : 'bg-[#FAF7F2] text-[#6E665E] border border-[#E8E2D8] hover:bg-[#F6EEE0]'
                          }`}
                        >
                          {val} DP
                        </button>
                      ))}
                    </div>

                    {!battle.isDemoMode && (
                      <button
                        type="button"
                        onClick={() => setTopUpOpen(true)}
                        className="inline-flex items-center gap-1 text-[12px] font-bold text-[#C05252] hover:underline cursor-pointer"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>{t('battle.topUpBeforeFight')}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Dynamic Balance Comparison */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white rounded-2xl border border-[#F08B8B]/60 p-3.5 space-y-1">
                    <p className="text-[11px] font-bold text-[#C05252]">{t('battle.factionA')}</p>
                    <p className="text-[13px] font-bold text-[#1E1917] line-clamp-1">
                      {battle.factionA.label}
                    </p>
                    <p className="text-[18px] font-bold text-[#C05252] tabular-nums">
                      {t('treasury.pointsUnit', { pts: battle.factionA.teamCap })}
                    </p>
                    <p className="text-[11px] text-[#736B63] tabular-nums">
                      {t('battle.rawCapNote', { raw: battle.factionA.rawCap })}
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-[#2E73BF]/40 p-3.5 space-y-1">
                    <p className="text-[11px] font-bold text-[#2E73BF]">{t('battle.factionB')}</p>
                    <p className="text-[13px] font-bold text-[#1E1917] line-clamp-1">
                      {battle.factionB.label}
                    </p>
                    <p className="text-[18px] font-bold text-[#2E73BF] tabular-nums">
                      {t('treasury.pointsUnit', { pts: battle.factionB.teamCap })}
                    </p>
                    <p className="text-[11px] text-[#736B63] tabular-nums">
                      {t('battle.rawCapNote', { raw: battle.factionB.rawCap })}
                    </p>
                  </div>
                </div>

                {/* All 4 Animal Unit Cards (Freely Deployable) */}
                <div className="space-y-2">
                  <p className="text-[12px] font-bold text-[#C05252]">
                    {t('battle.allUnitsPlayable')}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ALL_ANIMALS.map((animalType) => {
                      const cfg = BATTLE_UNITS[animalType];
                      const meta = DISC_ARCHETYPES[animalType];
                      return (
                        <div
                          key={animalType}
                          className="p-3 rounded-2xl border border-[#E8E2D8] bg-white flex items-start gap-3"
                        >
                          <div
                            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                            style={{ backgroundColor: cfg.lightBg }}
                          >
                            <MascotArtwork type={animalType} size={42} withLetter={false} />
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[14px] font-bold text-[#1E1917]">
                                {lang === 'zh-TW' ? meta.animalZh : meta.animalEn}
                              </span>
                              <span className="text-[12px] font-bold text-[#C05252] tabular-nums">
                                {t('battle.unitCost', { cost: cfg.cost })}
                              </span>
                            </div>
                            <p className="text-[11px] font-semibold text-[#6E665E]">
                              {lang === 'zh-TW' ? cfg.roleZh : cfg.roleEn}
                            </p>
                            <p className="text-[11px] text-[#736B63] tabular-nums">
                              {t('battle.unitHp', { hp: cfg.hp })} · {t('battle.unitAtk', { atk: cfg.attack })} ·{' '}
                              {t('battle.unitCooldown', { sec: (cfg.cooldownMs / 1000).toFixed(1) })}
                            </p>
                            <p className="text-[11px] text-[#6E665E] leading-snug pt-0.5">
                              {lang === 'zh-TW' ? cfg.skillZh : cfg.skillEn}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <PrimaryButton type="button" fullWidth onClick={startActiveBattle}>
                  <Swords className="w-4 h-4" />
                  <span>{t('battle.startFight')}</span>
                </PrimaryButton>
              </div>
            )}

            {/* =============================================================== */}
            {/* STAGE 2: ACTIVE HORIZONTAL TOWER DEFENSE GAMEPLAY               */}
            {/* =============================================================== */}
            {stage === 'ACTIVE' && (
              <div className="space-y-3">
                {/* Top HUD: Base HP A | Countdown Timer | Base HP B */}
                <div className="bg-white rounded-2xl border border-[#E8E2D8] p-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#C05252] tabular-nums">
                      <span className="truncate">{t('battle.factionA')}</span>
                      <span>
                        {hud.baseHpA}/{CASTLE_MAX_HP}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#FAF7F2] border border-[#E8E2D8] overflow-hidden">
                      <div
                        className="h-full bg-[#DF7373] transition-all duration-100"
                        style={{ width: `${(hud.baseHpA / CASTLE_MAX_HP) * 100}%` }}
                      />
                    </div>
                  </div>

                  <div className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-center shrink-0">
                    <div className="flex items-center justify-center gap-1 text-[10px] font-semibold text-[#736B63]">
                      <Timer className="w-3 h-3" />
                      <span>{t('battle.timeLeft')}</span>
                    </div>
                    <p className="text-[16px] font-bold text-[#1E1917] tabular-nums leading-tight">
                      {formatTimer(hud.timeLeft)}
                    </p>
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#2E73BF] tabular-nums">
                      <span>
                        {hud.baseHpB}/{CASTLE_MAX_HP}
                      </span>
                      <span className="truncate">{t('battle.factionB')}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#FAF7F2] border border-[#E8E2D8] overflow-hidden">
                      <div
                        className="h-full bg-[#2E73BF] transition-all duration-100 ml-auto"
                        style={{ width: `${(hud.baseHpB / CASTLE_MAX_HP) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Horizontal NCCU Campus Meadow Battlefield */}
                <div className="relative w-full aspect-[16/7] min-h-[200px] rounded-[20px] border border-[#E8E2D8] overflow-hidden bg-gradient-to-b from-[#EAF4FA] via-[#FAF7F2] to-[#E5F2DF] select-none">
                  <svg
                    viewBox="0 0 640 260"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <circle cx="320" cy="48" r="24" fill="#FDE6B8" opacity="0.8" />
                    <path
                      d="M0 155 Q110 82 225 132 T465 112 T640 148 L640 260 L0 260 Z"
                      fill="#D8EAD2"
                    />
                    <path
                      d="M0 175 Q170 120 330 158 T640 152 L640 260 L0 260 Z"
                      fill="#C6E0BE"
                    />
                    <ellipse cx="145" cy="48" rx="34" ry="12" fill="#FFFFFF" opacity="0.75" />
                    <ellipse cx="495" cy="60" rx="40" ry="13" fill="#FFFFFF" opacity="0.75" />
                    <rect x="0" y="176" width="640" height="84" fill="#B7D9AB" />
                    <rect x="0" y="196" width="640" height="44" fill="#F6EEE0" />
                    <line x1="0" y1="196" x2="640" y2="196" stroke="#E2D6C3" strokeWidth="2" />
                    <line x1="0" y1="240" x2="640" y2="240" stroke="#E2D6C3" strokeWidth="2" />

                    {/* Left Castle (Faction A) */}
                    <g transform={hud.castleAHit ? 'translate(-2, 0)' : 'translate(0, 0)'}>
                      <rect x="16" y="128" width="54" height="88" rx="6" fill="#E88B8B" stroke="#C05252" strokeWidth="2" />
                      <rect x="12" y="116" width="14" height="18" rx="3" fill="#DF7373" />
                      <rect x="36" y="116" width="14" height="18" rx="3" fill="#DF7373" />
                      <rect x="60" y="116" width="14" height="18" rx="3" fill="#DF7373" />
                      <path d="M33 216 V186 Q43 176 53 186 V216 Z" fill="#8C4848" />
                      <line x1="43" y1="90" x2="43" y2="118" stroke="#8C4848" strokeWidth="3" />
                      <polygon points="43,92 67,100 43,108" fill="#C05252" />
                      <text x="51" y="103" fontSize="9" fontWeight="700" fill="#FFFFFF">A</text>
                    </g>

                    {/* Right Castle (Faction B) */}
                    <g transform={hud.castleBHit ? 'translate(2, 0)' : 'translate(0, 0)'}>
                      <rect x="570" y="128" width="54" height="88" rx="6" fill="#639CD6" stroke="#2E73BF" strokeWidth="2" />
                      <rect x="566" y="116" width="14" height="18" rx="3" fill="#4685C9" />
                      <rect x="590" y="116" width="14" height="18" rx="3" fill="#4685C9" />
                      <rect x="614" y="116" width="14" height="18" rx="3" fill="#4685C9" />
                      <path d="M587 216 V186 Q597 176 607 186 V216 Z" fill="#1F4D80" />
                      <line x1="597" y1="90" x2="597" y2="118" stroke="#1F4D80" strokeWidth="3" />
                      <polygon points="597,92 573,100 597,108" fill="#2E73BF" />
                      <text x="585" y="103" fontSize="9" fontWeight="700" fill="#FFFFFF">B</text>
                    </g>
                  </svg>

                  {/* Active Units Layer */}
                  {hud.units.map((u) => {
                    const leftPct = (u.x / LANE_WIDTH) * 100;
                    const topPct = 64 + (u.yOffset / 260) * 100;
                    const facingRight = u.faction === 'A';
                    const hpPct = Math.max(0, Math.min(100, (u.hp / u.maxHp) * 100));
                    const now = performance.now();
                    const isAttacking = u.attackAnimUntil > now;
                    const isHit = u.hitFlashUntil > now;
                    const isBuffed = u.buffUntil > now;
                    const bob = Math.sin(now / 130 + u.spawnedAt) * 2.5;

                    return (
                      <div
                        key={u.id}
                        style={{
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                          transform: `translate(-50%, -50%) translateY(${bob}px) scale(${
                            isAttacking ? 1.12 : 1
                          })`,
                        }}
                        className="absolute pointer-events-none transition-transform duration-75"
                      >
                        <div className="w-9 h-1.5 rounded-full bg-white/90 border border-[#E8E2D8] overflow-hidden mx-auto mb-0.5">
                          <div
                            className={`h-full ${u.faction === 'A' ? 'bg-[#DF7373]' : 'bg-[#2E73BF]'}`}
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                        <div
                          className={`relative rounded-full p-0.5 ${
                            isBuffed ? 'ring-2 ring-[#F4CE65]' : ''
                          } ${isHit ? 'brightness-125' : ''}`}
                          style={{
                            transform: facingRight ? 'scaleX(1)' : 'scaleX(-1)',
                          }}
                        >
                          <MascotArtwork type={u.type} size={40} withLetter={false} />
                        </div>
                      </div>
                    );
                  })}

                  {/* Owl Projectiles */}
                  {hud.projectiles.map((p) => {
                    const leftPct = (p.x / LANE_WIDTH) * 100;
                    return (
                      <div
                        key={p.id}
                        style={{
                          left: `${leftPct}%`,
                          top: '56%',
                          backgroundColor: p.color,
                        }}
                        className="absolute w-3.5 h-1.5 rounded-full shadow-sm pointer-events-none -translate-x-1/2"
                      />
                    );
                  })}

                  {/* Floating Damage / Aura Effects */}
                  {hud.effects.map((eff) => {
                    const leftPct = (eff.x / LANE_WIDTH) * 100;
                    const topPct = (eff.y / 260) * 100;
                    return (
                      <span
                        key={eff.id}
                        style={{
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                          color: eff.color,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 text-[12px] font-extrabold pointer-events-none drop-shadow-sm tabular-nums"
                      >
                        {eff.text}
                      </span>
                    );
                  })}

                  {/* 5-Second Empty-Battlefield Auto-Finish Countdown Overlay */}
                  {hud.idleCountdownLeft !== null && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center p-3 pointer-events-none">
                      <div className="bg-white/95 backdrop-blur-sm border-2 border-[#DF7373] rounded-2xl px-4 py-2.5 shadow-lg text-center max-w-[86%] space-y-1.5">
                        <p className="text-[11px] font-bold text-[#C05252]">
                          {hud.idleEndReason === 'NO_POINTS'
                            ? t('battle.autoEndNoPoints')
                            : t('battle.autoEndIdle')}
                        </p>
                        <div className="flex items-center justify-center gap-2">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#DF7373] text-white text-[18px] font-extrabold tabular-nums">
                            {Math.max(1, Math.ceil(hud.idleCountdownLeft))}
                          </span>
                          <span className="text-[14px] font-bold text-[#1E1917] tabular-nums">
                            {t('battle.autoEndCountdown', {
                              sec: Math.max(1, Math.ceil(hud.idleCountdownLeft)),
                            })}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#FAF7F2] border border-[#E8E2D8] overflow-hidden">
                          <div
                            className="h-full bg-[#DF7373] transition-all duration-75"
                            style={{
                              width: `${Math.max(0, Math.min(100, (hud.idleCountdownLeft / IDLE_AUTO_END_SECONDS) * 100))}%`,
                            }}
                          />
                        </div>
                        {hud.idleEndReason === 'IDLE' && (
                          <p className="text-[10px] font-semibold text-[#6E665E]">
                            {t('battle.autoEndCancelHint')}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Live DP Telemetry */}
                <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                  <div className="bg-white rounded-2xl border border-[#E8E2D8] px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[12px] text-[#6E665E]">{t('battle.myRemainingPts')}</span>
                    <span className="text-[15px] font-bold text-[#C05252]">
                      {hud.myPointsLeft} / {hud.myBudgetTotal} DP
                    </span>
                  </div>
                  <div className="bg-white rounded-2xl border border-[#E8E2D8] px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[12px] text-[#6E665E]">
                      {t('battle.factionRemainingPts')}
                    </span>
                    <span className="text-[15px] font-bold text-[#1E1917]">
                      {hud.myFactionLeft} /{' '}
                      {myFaction === 'A' ? battle.factionA.teamCap : battle.factionB.teamCap} DP
                    </span>
                  </div>
                </div>

                {/* 4-Animal Interactive Deploy Deck (Immediate DP Deduction) */}
                <div className="bg-white rounded-2xl border border-[#E8E2D8] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E665E] tabular-nums">
                    <span className="truncate font-semibold text-[#1E1917]">
                      {myParticipant.anonymousAlias} · {t('battle.deployImmediateNote')}
                    </span>
                    <span className="shrink-0">
                      {t('battle.activeUnits', { a: unitsCountA, b: unitsCountB })}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ALL_ANIMALS.map((animalType) => {
                      const cfg = BATTLE_UNITS[animalType];
                      const meta = DISC_ARCHETYPES[animalType];
                      const animalName = lang === 'zh-TW' ? meta.animalZh : meta.animalEn;
                      const cdPct = hud.cooldownPctByAnimal[animalType] || 0;
                      const cdSec = hud.cooldownSecByAnimal[animalType] || 0;
                      const hasEnough =
                        hud.myPointsLeft >= cfg.cost &&
                        hud.myFactionLeft >= cfg.cost &&
                        (battle.isDemoMode || (currentUser?.points ?? 0) >= cfg.cost);
                      const canDeploy = cdPct <= 0.01 && hasEnough;

                      return (
                        <button
                          key={animalType}
                          type="button"
                          disabled={!canDeploy}
                          onClick={() => handlePlayerDeploy(animalType)}
                          className="relative rounded-2xl border border-[#E8E2D8] bg-[#FAF7F2] hover:bg-[#FFF5F5] hover:border-[#F08B8B] disabled:opacity-55 disabled:hover:bg-[#FAF7F2] disabled:hover:border-[#E8E2D8] p-2.5 flex flex-col items-center gap-1 overflow-hidden transition-all cursor-pointer disabled:cursor-not-allowed active:scale-[0.97]"
                        >
                          {/* Cooldown sweep */}
                          {cdPct > 0.01 && (
                            <div
                              className="absolute inset-0 bg-[#1E1917]/25 pointer-events-none origin-bottom"
                              style={{ transform: `scaleY(${cdPct})` }}
                            />
                          )}

                          <div
                            className="relative z-10 w-11 h-11 rounded-xl flex items-center justify-center"
                            style={{ backgroundColor: cfg.lightBg }}
                          >
                            <MascotArtwork type={animalType} size={36} withLetter={false} />
                          </div>

                          <span className="relative z-10 text-[13px] font-bold text-[#1E1917] leading-tight">
                            {animalName}
                          </span>

                          <span
                            className={`relative z-10 px-2 py-0.5 rounded-lg text-[11px] font-extrabold tabular-nums ${
                              cdPct > 0.01
                                ? 'bg-[#2B2623] text-white'
                                : hasEnough
                                ? 'bg-[#DF7373] text-white'
                                : 'bg-[#D9D0C6] text-[#6E665E]'
                            }`}
                          >
                            {cdPct > 0.01
                              ? t('battle.deployCooldown', { sec: cdSec.toFixed(1) })
                              : hasEnough
                              ? `-${cfg.cost} DP`
                              : t('battle.notEnoughPts')}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-0.5 text-[11px]">
                    {!battle.isDemoMode ? (
                      <span className="text-[#6E665E] tabular-nums">
                        {t('dp.currentBalance')}: <strong className="text-[#1E1917]">{currentUser?.points ?? 0} DP</strong>
                      </span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={handleFaultAbort}
                      className="inline-flex items-center gap-1 font-semibold text-[#736B63] hover:text-[#B93838] cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t('battle.abortRefund')}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* =============================================================== */}
            {/* STAGE 3: FINISHED RESULT SUMMARY                                */}
            {/* =============================================================== */}
            {stage === 'FINISHED' && finalOutcome && (
              <div className="bg-white rounded-[20px] border border-[#E8E2D8] p-5 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#EAF7EE] text-[#33994D] flex items-center justify-center mx-auto">
                  <Trophy className="w-8 h-8" />
                </div>

                <div className="space-y-1">
                  <p className="text-[12px] font-bold text-[#C05252]">
                    {finalOutcome.winnerFaction === 'A'
                      ? t('battle.winnerBanner', { faction: t('battle.factionA') })
                      : finalOutcome.winnerFaction === 'B'
                      ? t('battle.winnerBanner', { faction: t('battle.factionB') })
                      : finalOutcome.winnerFaction === 'DRAW_POLL_WINNER'
                      ? t('battle.drawPollFallback')
                      : t('battle.drawReturnNotice')}
                  </p>
                  <h2 className="text-[22px] font-bold text-[#1E1917]">{t('battle.victoryTitle')}</h2>
                  <p className="text-[12px] text-[#6E665E] tabular-nums">
                    {t('battle.factionA')} {finalOutcome.finalBaseHpA} HP · {t('battle.factionB')}{' '}
                    {finalOutcome.finalBaseHpB} HP
                  </p>
                </div>

                {finalOutcome.winnerFaction !== 'DRAW_RETURN_DISCUSSION' && (
                  <div className="p-3.5 rounded-2xl bg-[#EAF7EE] border border-[#BDE4C9] text-left space-y-1">
                    <p className="text-[11px] font-bold text-[#226B36]">
                      {t('battle.finalDecisionLabel')}
                    </p>
                    <p className="text-[15px] font-bold text-[#1E1917]">
                      {finalOutcome.winnerFaction === 'A'
                        ? battle.factionA.label
                        : finalOutcome.winnerFaction === 'B'
                        ? battle.factionB.label
                        : battle.factionA.voteCount >= battle.factionB.voteCount
                        ? battle.factionA.label
                        : battle.factionB.label}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 text-left tabular-nums">
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8]">
                    <p className="text-[11px] text-[#736B63]">{t('battle.totalSpentLabel')}</p>
                    <p className="text-[16px] font-bold text-[#1E1917]">
                      {t('treasury.pointsUnit', {
                        pts: finalOutcome.factionASpent + finalOutcome.factionBSpent,
                      })}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8]">
                    <p className="text-[11px] text-[#736B63]">{t('battle.treasuryAddedLabel')}</p>
                    <p className="text-[16px] font-bold text-[#226B36] inline-flex items-center gap-1">
                      <Coins className="w-4 h-4" />+
                      {t('treasury.pointsUnit', {
                        pts: battle.isDemoMode
                          ? 0
                          : finalOutcome.factionASpent + finalOutcome.factionBSpent,
                      })}
                    </p>
                  </div>
                </div>

                {battle.isDemoMode && (
                  <div className="p-3 rounded-xl bg-[#FFF6EB] border border-[#F2D3A8] text-[12px] text-[#8A530B] flex items-start gap-2 text-left">
                    <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{t('battle.demoResultNote')}</span>
                  </div>
                )}

                <PrimaryButton type="button" fullWidth onClick={onClose}>
                  {t('battle.backToChat')}
                </PrimaryButton>
              </div>
            )}

            {/* =============================================================== */}
            {/* STAGE 4: SAFE FAULT ABORT + FULL REFUND                         */}
            {/* =============================================================== */}
            {stage === 'ABORTED' && (
              <div className="bg-white rounded-[20px] border border-[#E8E2D8] p-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#FFF6EB] text-[#8A530B] flex items-center justify-center mx-auto">
                  <Shield className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-[20px] font-bold text-[#1E1917]">{t('battle.abortedTitle')}</h2>
                  <p className="text-[13px] text-[#6E665E] leading-relaxed">
                    {t('battle.abortedDesc')}
                  </p>
                </div>
                <SecondaryButton type="button" fullWidth onClick={onClose}>
                  {t('battle.returnToDiscussion')}
                </SecondaryButton>
              </div>
            )}
          </div>
        </div>
      </div>

      <TopUpDPModal
        open={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        onSuccess={(_added, newBalance) => {
          setChosenBudget(Math.min(PERSONAL_BATTLE_POINT_CAP, newBalance));
        }}
      />
    </>
  );
};
