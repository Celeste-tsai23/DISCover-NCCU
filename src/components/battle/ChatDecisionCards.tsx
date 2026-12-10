import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Coins,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Vote,
} from 'lucide-react';
import { ChatMessage } from '../../types';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { PrimaryButton, SecondaryButton } from '../ui/Primitives';

interface ChatCardProps {
  message: ChatMessage;
  teamId: string;
  totalMembers: number;
  onOpenCreatePoll: () => void;
  onOpenBattleArena: (battleId: string) => void;
  onOpenTreasury: () => void;
}

/** 1. AI Consensus Suggestion Card */
export const AiPollSuggestionCard: React.FC<{
  message: ChatMessage;
  onStartPoll: () => void;
  onDismiss: () => void;
}> = ({ message, onStartPoll, onDismiss }) => {
  const { t } = useI18n();

  if (message.aiSuggestionDismissed) {
    return (
      <div className="flex justify-center">
        <p className="text-[12px] text-[#736B63] text-center px-3 py-1.5">
          {t('aiPoll.dismissedNote')}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md w-full bg-white rounded-[20px] border border-[#E8E2D8] p-4 shadow-card space-y-3">
      <div className="flex items-center gap-2 text-[12px] font-bold text-[#C05252]">
        <Sparkles className="w-4 h-4 shrink-0" />
        <span>{t('aiPoll.suggestionTag')}</span>
      </div>
      <p className="text-[14px] font-medium text-[#1E1917] leading-relaxed">
        {t('aiPoll.suggestionText')}
      </p>
      <div className="flex items-center gap-2.5 pt-1">
        <PrimaryButton
          type="button"
          onClick={onStartPoll}
          className="flex-1 !min-h-[40px] !py-2 !px-3 !text-[13px]"
        >
          <Vote className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">{t('aiPoll.startPollBtn')}</span>
        </PrimaryButton>
        <SecondaryButton
          type="button"
          onClick={onDismiss}
          className="!min-h-[40px] !py-2 !px-3.5 !text-[13px] whitespace-nowrap"
        >
          {t('aiPoll.dismissBtn')}
        </SecondaryButton>
      </div>
    </div>
  );
};

/** 2. Interactive Anonymous Decision Poll Card */
export const DecisionPollCard: React.FC<ChatCardProps> = ({
  message,
  teamId,
  totalMembers,
  onOpenBattleArena,
}) => {
  const {
    db,
    currentUser,
    castDecisionVote,
    simulateTeammateVotes,
    closeDecisionPoll,
    raisePollObjection,
    startRunoffPoll,
    createDecisionBattle,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const poll = message.pollId ? db.decisionPolls?.[message.pollId] : undefined;
  const [selectedOption, setSelectedOption] = useState<string>('');

  if (!poll || !currentUser) return null;

  const myVote = poll.votesByUser[currentUser.userId];
  const activeSelection = selectedOption || myVote || '';
  const votedCount = Object.keys(poll.votesByUser).length;
  const deadlineLabel = new Date(poll.deadline).toLocaleTimeString(
    lang === 'zh-TW' ? 'zh-TW' : 'en-US',
    { hour: '2-digit', minute: '2-digit' }
  );

  // Tally results ONLY when poll is closed or resolved
  const tally: Record<string, number> = {};
  poll.options.forEach((o) => {
    tally[o.optionId] = 0;
  });
  Object.values(poll.votesByUser).forEach((optId) => {
    if (tally[optId] !== undefined) tally[optId] += 1;
  });
  const totalVotes = Object.values(tally).reduce((s, n) => s + n, 0);
  const sortedOptions = [...poll.options].sort((a, b) => tally[b.optionId] - tally[a.optionId]);
  const nonZeroOptionsCount = poll.options.filter((o) => tally[o.optionId] > 0).length;
  const needsRunoff =
    poll.status !== 'OPEN' &&
    poll.options.length > 2 &&
    nonZeroOptionsCount > 2 &&
    Boolean(poll.deadlockReason);

  const canLaunchOfficialBattle =
    poll.status !== 'OPEN' &&
    !poll.isSensitiveTopic &&
    !poll.battleTriggeredId &&
    !needsRunoff &&
    Boolean(poll.deadlockReason) &&
    totalVotes >= 2;

  const winningOption = poll.options.find((o) => o.optionId === poll.winningOptionId);

  const handleCast = () => {
    if (!activeSelection) return;
    const res = castDecisionVote(poll.pollId, activeSelection);
    if (res.ok) {
      pushToast(t('poll.myVoteSaved'), 'success');
    }
  };

  const handleLaunchBattle = (isDemoMode: boolean) => {
    const res = createDecisionBattle(teamId, { pollId: poll.pollId, isDemoMode });
    if (!res.ok || !res.data) {
      pushToast(t(res.errorKey || 'poll.needPollFirst'), 'error');
      return;
    }
    if (isDemoMode) {
      onOpenBattleArena(res.data.battleId);
    } else {
      pushToast(t('battle.inviteTitle'), 'info');
    }
  };

  return (
    <div className="mx-auto max-w-md w-full bg-white rounded-[20px] border border-[#E8E2D8] p-4 shadow-card space-y-3.5">
      {/* Header metadata (clean unboxed text with typographic separators) */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2 text-[12px] text-[#6E665E]">
          <span className="font-bold text-[#C05252] flex items-center gap-1.5">
            <Vote className="w-3.5 h-3.5" />
            {poll.isRunoff ? t('poll.runoffTag') : t('poll.cardTitle')}
          </span>
          <span className="tabular-nums">
            {poll.status === 'OPEN'
              ? t('poll.statusOpen')
              : poll.status === 'RESOLVED'
              ? t('poll.statusResolved')
              : t('poll.statusClosed')}
            {' · '}
            {t('poll.deadlineAt', { time: deadlineLabel })}
          </span>
        </div>
        <h3 className="text-[15px] font-bold text-[#1E1917] leading-snug">{poll.topic}</h3>
      </div>

      {/* OPEN STATE: Only participation count shown; individual votes hidden */}
      {poll.status === 'OPEN' ? (
        <div className="space-y-2.5">
          <div className="space-y-2">
            {poll.options.map((opt) => {
              const checked = activeSelection === opt.optionId;
              return (
                <button
                  key={opt.optionId}
                  type="button"
                  onClick={() => setSelectedOption(opt.optionId)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-colors cursor-pointer min-h-[44px] ${
                    checked
                      ? 'bg-[#FAE8E8]/70 border-[#F08B8B] text-[#1E1917]'
                      : 'bg-[#FAF7F2] border-[#E8E2D8] text-[#1E1917] hover:bg-[#F6EEE0]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      checked ? 'border-[#C05252] bg-[#C05252]' : 'border-[#A69E95] bg-white'
                    }`}
                  >
                    {checked && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                  <span className="text-[13px] font-semibold flex-1">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[12px] text-[#6E665E] pt-0.5 tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              {t('poll.votedCount', { count: votedCount, total: Math.max(totalMembers, votedCount) })}
            </span>
            {myVote && (
              <span className="text-[#226B36] font-semibold inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                {t('poll.castVote')}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <PrimaryButton
              type="button"
              disabled={!activeSelection}
              onClick={handleCast}
              className="flex-1 !min-h-[40px] !py-2 !px-3 !text-[13px]"
            >
              {myVote ? t('poll.changeVote') : t('poll.castVote')}
            </PrimaryButton>
            {votedCount < totalMembers && (
              <SecondaryButton
                type="button"
                onClick={() => simulateTeammateVotes(poll.pollId)}
                className="!min-h-[40px] !py-2 !px-3 !text-[12px] whitespace-nowrap"
              >
                {t('poll.simulateTeammates')}
              </SecondaryButton>
            )}
            <SecondaryButton
              type="button"
              disabled={votedCount === 0}
              onClick={() => closeDecisionPoll(poll.pollId)}
              className="!min-h-[40px] !py-2 !px-3 !text-[12px] whitespace-nowrap"
            >
              {t('poll.closeAndTally')}
            </SecondaryButton>
          </div>
        </div>
      ) : (
        /* CLOSED / RESOLVED STATE: Aggregate tallies & proportions only */
        <div className="space-y-3">
          <div className="space-y-2">
            {sortedOptions.map((opt) => {
              const count = tally[opt.optionId] || 0;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
              const isWinner = poll.status === 'RESOLVED' && poll.winningOptionId === opt.optionId;
              return (
                <div key={opt.optionId} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className={`font-semibold ${isWinner ? 'text-[#226B36]' : 'text-[#1E1917]'}`}>
                      {opt.label}
                    </span>
                    <span className="text-[12px] font-bold text-[#6E665E] tabular-nums shrink-0">
                      {t('poll.votesUnit', { count })} · {pct}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#FAF7F2] overflow-hidden border border-[#E8E2D8]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isWinner ? 'bg-[#33994D]' : 'bg-[#F08B8B]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Outcome status & next actions */}
          {poll.status === 'RESOLVED' && winningOption && !poll.battleTriggeredId && (
            <div className="p-3 rounded-xl bg-[#EAF7EE] border border-[#BDE4C9] space-y-2">
              <p className="text-[13px] font-bold text-[#226B36] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t('poll.consensusReached', { option: winningOption.label })}</span>
              </p>
              {!poll.isSensitiveTopic && (
                <button
                  type="button"
                  onClick={() => raisePollObjection(poll.pollId)}
                  className="text-[12px] font-semibold text-[#6E665E] hover:text-[#C05252] underline cursor-pointer"
                >
                  {t('poll.raiseObjection')}
                </button>
              )}
            </div>
          )}

          {poll.isSensitiveTopic && (
            <div className="p-3 rounded-xl bg-[#FFF6EB] border border-[#F2D3A8] text-[12px] text-[#8A530B] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{t('poll.sensitiveNoBattle')}</span>
            </div>
          )}

          {poll.battleTriggeredId && (
            <p className="text-[12px] text-[#6E665E] bg-[#FAF7F2] px-3 py-2 rounded-xl border border-[#E8E2D8]">
              {t('poll.alreadyBattled')}
            </p>
          )}

          {needsRunoff && !poll.isSensitiveTopic && !poll.battleTriggeredId && (
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-2.5">
              <p className="text-[12px] text-[#6E665E]">{t('poll.needRunoff')}</p>
              <PrimaryButton
                type="button"
                fullWidth
                className="!min-h-[40px] !py-2 !text-[13px]"
                onClick={() => startRunoffPoll(poll.pollId)}
              >
                {t('poll.startRunoff')}
              </PrimaryButton>
            </div>
          )}

          {canLaunchOfficialBattle && (
            <div className="p-3.5 rounded-xl bg-[#FAE8E8]/55 border border-[#F08B8B]/60 space-y-2.5">
              <p className="text-[12px] font-semibold text-[#9E3C3C] leading-relaxed">
                {poll.deadlockReason === 'TIE'
                  ? t('poll.deadlockTie')
                  : poll.deadlockReason === 'CLOSE_MARGIN'
                  ? t('poll.deadlockClose')
                  : t('poll.deadlockObjection')}
              </p>
              <div className="flex flex-wrap gap-2">
                <PrimaryButton
                  type="button"
                  onClick={() => handleLaunchBattle(false)}
                  className="flex-1 !min-h-[40px] !py-2 !px-3 !text-[13px]"
                >
                  <Swords className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{t('poll.launchBattle')}</span>
                </PrimaryButton>
                <SecondaryButton
                  type="button"
                  onClick={() => handleLaunchBattle(true)}
                  className="!min-h-[40px] !py-2 !px-3 !text-[12px] whitespace-nowrap"
                >
                  {t('poll.launchDemoBattle')}
                </SecondaryButton>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/** 3. Battle Invite & Consent Card */
export const BattleInviteCard: React.FC<ChatCardProps> = ({ message, onOpenBattleArena }) => {
  const {
    db,
    currentUser,
    consentToBattle,
    simulateOtherBattleConsents,
    abortDecisionBattle,
  } = useApp();
  const { t } = useI18n();

  const battle = message.battleId ? db.decisionBattles?.[message.battleId] : undefined;
  if (!battle || !currentUser) return null;

  const agreedCount = battle.participants.filter((p) => p.consented).length;
  const totalCount = battle.participants.length;
  const myParticipant = battle.participants.find((p) => p.userId === currentUser.userId);
  const allConsented = totalCount > 0 && agreedCount === totalCount;
  const factionACount = battle.participants.filter((p) => p.faction === 'A').length;
  const factionBCount = battle.participants.filter((p) => p.faction === 'B').length;

  return (
    <div className="mx-auto max-w-md w-full bg-white rounded-[20px] border border-[#F08B8B]/60 p-4 shadow-card space-y-3.5">
      <div className="flex items-center justify-between gap-2 text-[12px]">
        <span className="font-bold text-[#C05252] flex items-center gap-1.5">
          <Swords className="w-4 h-4" />
          {t('battle.inviteTitle')}
        </span>
        <span className="text-[#6E665E] font-medium">
          {battle.isDemoMode ? t('battle.demoBadge') : t('battle.officialBadge')}
        </span>
      </div>

      <h3 className="text-[15px] font-bold text-[#1E1917] leading-snug">{battle.topic}</h3>

      {/* Two Factions Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="p-3 rounded-xl bg-[#FAE8E8]/55 border border-[#F08B8B]/50 space-y-1">
          <p className="text-[11px] font-bold text-[#C05252]">
            {t('battle.factionA')} · {t('battle.factionMembers', { count: factionACount })}
          </p>
          <p className="text-[13px] font-bold text-[#1E1917] leading-snug">{battle.factionA.label}</p>
          <p className="text-[11px] text-[#6E665E] tabular-nums">
            {t('battle.pointCapLabel', { cap: battle.factionA.teamCap })}
          </p>
        </div>

        <div className="p-3 rounded-xl bg-[#EAF2FB]/70 border border-[#2E73BF]/30 space-y-1">
          <p className="text-[11px] font-bold text-[#2E73BF]">
            {t('battle.factionB')} · {t('battle.factionMembers', { count: factionBCount })}
          </p>
          <p className="text-[13px] font-bold text-[#1E1917] leading-snug">{battle.factionB.label}</p>
          <p className="text-[11px] text-[#6E665E] tabular-nums">
            {t('battle.pointCapLabel', { cap: battle.factionB.teamCap })}
          </p>
        </div>
      </div>

      {/* Rules, Privacy & Voluntary Notice */}
      <div className="space-y-1.5 text-[12px] text-[#6E665E] bg-[#FAF7F2] p-3 rounded-xl border border-[#E8E2D8] leading-relaxed">
        <p className="font-semibold text-[#1E1917]">{t('battle.bindingNotice')}</p>
        <p>{t('battle.privacyReminder')}</p>
        <p>{t('battle.voluntaryNotice')}</p>
      </div>

      {/* Severe Imbalance Guard */}
      {battle.severeImbalance ? (
        <div className="p-3 rounded-xl bg-[#FFF6EB] border border-[#F2D3A8] text-[12px] text-[#8A530B] space-y-2">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t(battle.imbalanceReasonKey || 'battle.errorImbalance')}</span>
          </div>
          {battle.status !== 'ABORTED' && (
            <SecondaryButton
              type="button"
              fullWidth
              className="!min-h-[38px] !text-[12px]"
              onClick={() => abortDecisionBattle(battle.battleId, 'DECLINED')}
            >
              {t('battle.returnToDiscussion')}
            </SecondaryButton>
          )}
        </div>
      ) : battle.status === 'ABORTED' ? (
        <p className="text-[12px] font-semibold text-[#736B63] text-center py-1">
          {t('battle.abortedTitle')}
        </p>
      ) : battle.status === 'FINISHED' ? (
        <p className="text-[12px] font-semibold text-[#226B36] text-center py-1">
          {t('battle.victoryTitle')}
        </p>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[12px] font-semibold text-[#6E665E] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#C05252]" />
              {t('battle.consentProgress', { agreed: agreedCount, total: totalCount })}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {allConsented ? (
              <PrimaryButton
                type="button"
                fullWidth
                onClick={() => onOpenBattleArena(battle.battleId)}
                className="!min-h-[42px] !text-[13px]"
              >
                <Swords className="w-4 h-4" />
                <span>{t('battle.enterArena')}</span>
              </PrimaryButton>
            ) : (
              <>
                {myParticipant && !myParticipant.consented ? (
                  <PrimaryButton
                    type="button"
                    onClick={() => consentToBattle(battle.battleId)}
                    className="flex-1 !min-h-[40px] !py-2 !px-3 !text-[13px]"
                  >
                    {t('battle.agreeJoin')}
                  </PrimaryButton>
                ) : (
                  <span className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[#EAF7EE] text-[#226B36] text-[12px] font-bold">
                    <Check className="w-4 h-4" />
                    {t('battle.agreedDone')}
                  </span>
                )}
                <SecondaryButton
                  type="button"
                  onClick={() => simulateOtherBattleConsents(battle.battleId)}
                  className="!min-h-[40px] !py-2 !px-3 !text-[12px] whitespace-nowrap"
                >
                  {t('battle.demoAgreeOthers')}
                </SecondaryButton>
                <SecondaryButton
                  type="button"
                  onClick={() => abortDecisionBattle(battle.battleId, 'DECLINED')}
                  className="w-full !min-h-[38px] !py-1.5 !text-[12px]"
                >
                  {t('battle.declineBattle')}
                </SecondaryButton>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/** 4. Official Final Decision Resolution Announcement Card */
export const BattleResolutionCard: React.FC<ChatCardProps> = ({ message, onOpenTreasury }) => {
  const { db } = useApp();
  const { t } = useI18n();

  const battle = message.battleId ? db.decisionBattles?.[message.battleId] : undefined;
  if (!battle) return null;

  const winnerLabel =
    battle.winnerFaction === 'A'
      ? `${t('battle.factionA')} (${battle.factionA.label})`
      : battle.winnerFaction === 'B'
      ? `${t('battle.factionB')} (${battle.factionB.label})`
      : battle.winnerFaction === 'DRAW_POLL_WINNER'
      ? t('battle.drawPollFallback')
      : t('battle.drawReturnNotice');

  return (
    <div className="mx-auto max-w-md w-full bg-white rounded-[20px] border border-[#BDE4C9] p-4 shadow-card space-y-3">
      <div className="flex items-center gap-2 text-[13px] font-bold text-[#226B36]">
        <Trophy className="w-4 h-4 shrink-0" />
        <span>{t('battle.resolutionCardTitle')}</span>
      </div>

      <dl className="space-y-2 text-[13px]">
        <div className="flex flex-col gap-0.5 pb-2 border-b border-[#F1ECE4]">
          <dt className="text-[11px] font-semibold text-[#736B63]">{t('battle.resTopic')}</dt>
          <dd className="font-bold text-[#1E1917]">{battle.topic}</dd>
        </div>

        <div className="flex flex-col gap-0.5 pb-2 border-b border-[#F1ECE4]">
          <dt className="text-[11px] font-semibold text-[#736B63]">{t('battle.resPollResult')}</dt>
          <dd className="text-[#1E1917] tabular-nums">
            {battle.factionA.label} ({t('poll.votesUnit', { count: battle.factionA.voteCount })}) ·{' '}
            {battle.factionB.label} ({t('poll.votesUnit', { count: battle.factionB.voteCount })})
          </dd>
        </div>

        <div className="flex flex-col gap-0.5 pb-2 border-b border-[#F1ECE4]">
          <dt className="text-[11px] font-semibold text-[#736B63]">{t('battle.resWinner')}</dt>
          <dd className="font-semibold text-[#C05252]">{winnerLabel}</dd>
        </div>

        <div className="p-3 rounded-xl bg-[#EAF7EE] border border-[#BDE4C9] space-y-0.5">
          <dt className="text-[11px] font-bold text-[#226B36]">{t('battle.resFinalDecision')}</dt>
          <dd className="text-[14px] font-bold text-[#1E1917]">
            {battle.winningOptionLabel || t('battle.drawReturnNotice')}
          </dd>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 tabular-nums">
          <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8]">
            <dt className="text-[11px] text-[#736B63]">{t('battle.resPointsSpent')}</dt>
            <dd className="text-[15px] font-bold text-[#1E1917]">
              {t('treasury.pointsUnit', { pts: battle.totalPointsSpent })}
            </dd>
          </div>
          <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8]">
            <dt className="text-[11px] text-[#736B63]">{t('battle.resTreasuryAdded')}</dt>
            <dd className="text-[15px] font-bold text-[#226B36]">
              +{t('treasury.pointsUnit', { pts: battle.treasuryAdded })}
            </dd>
          </div>
        </div>
      </dl>

      <SecondaryButton
        type="button"
        fullWidth
        onClick={onOpenTreasury}
        className="!min-h-[40px] !py-2 !text-[13px]"
      >
        <Coins className="w-4 h-4 text-[#C05252]" />
        <span>{t('battle.openTreasuryBtn')}</span>
      </SecondaryButton>
    </div>
  );
};
