import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Activity,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Coins,
  ExternalLink,
  FolderOpen,
  Link2,
  Lock,
  LogOut,
  MessageCircle,
  Paperclip,
  Plus,
  QrCode,
  Send,
  ShieldCheck,
  Sparkles,
  Swords,
  Users,
  Video,
  Vote,
  X,
} from 'lucide-react';
import { Coupon, MeetingFormat } from '../types';
import { getUserMemberCode, useApp } from '../context/AppContext';
import { useI18n } from '../i18n/I18nContext';
import {
  GROWTH_ROLE_OPTIONS,
  PROJECT_ROLE_OPTIONS,
  getAcademicYearLabel,
  getBadgeLabel,
  getCommitmentLabel,
  getDepartmentLabel,
  getGoalLabel,
  getSkillLabel,
} from '../data/skills';
import { calculateTeamSkillRadar } from '../services/matchingEngine';
import { PERSONAL_DP_PERKS } from '../services/battleEngine';
import { MascotAvatar } from '../components/MascotIllustration';
import { SkillRadarChart } from '../components/ui/SkillRadarChart';
import { RoleGrowthModal } from '../components/ui/MatchModals';
import { CreatePollModal } from '../components/battle/CreatePollModal';
import { BattleArenaModal } from '../components/battle/BattleArenaModal';
import { TopUpDPModal } from '../components/wallet/TopUpDPModal';
import {
  AiPollSuggestionCard,
  BattleInviteCard,
  BattleResolutionCard,
  DecisionPollCard,
} from '../components/battle/ChatDecisionCards';
import {
  ActionSheet,
  Card,
  ConfirmDialog,
  DISCBadge,
  DangerButton,
  EmptyState,
  Modal,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SkillChip,
  SuccessButton,
} from '../components/ui/Primitives';

/** Shared Cafe Perks & Personal DP Voucher Store Modal (F3.2 & Profile Hub) */
export const CafePerksModal: React.FC<{
  open: boolean;
  onClose: () => void;
  initialTab?: 'vouchers' | 'store';
}> = ({ open, onClose, initialTab = 'vouchers' }) => {
  const { db, currentUser, redeemCoupon, redeemPersonalPerk, pushToast } = useApp();
  const { lang, t } = useI18n();
  const [activeTab, setActiveTab] = useState<'vouchers' | 'store'>(initialTab);
  const [topUpOpen, setTopUpOpen] = useState(false);

  useEffect(() => {
    if (open) setActiveTab(initialTab);
  }, [open, initialTab]);

  const coupons: Coupon[] = currentUser ? db.coupons[currentUser.userId] || [] : [];
  const myBalance = currentUser?.points ?? 0;

  const handleBuyPersonalPerk = (perkId: string, title: string, cost: number) => {
    const res = redeemPersonalPerk(perkId);
    if (!res.ok) {
      pushToast(t(res.errorKey || 'dp.insufficientDP'), 'error');
      setTopUpOpen(true);
      return;
    }
    pushToast(t('dp.redeemPersonalSuccess', { cost, title }), 'success');
    setActiveTab('vouchers');
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title={t('perks.title')}>
        <div className="space-y-4">
          {/* Live DP Balance + Top-Up Header */}
          <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8]">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#C87A14]" />
              <span className="text-[12px] text-[#6E665E]">{t('dp.currentBalance')}:</span>
              <strong className="text-[15px] font-extrabold text-[#1E1917] tabular-nums">
                {myBalance} DP
              </strong>
            </div>
            <button
              type="button"
              onClick={() => setTopUpOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-[#DF7373] hover:bg-[#C95E5E] text-white text-[12px] font-bold cursor-pointer transition-colors"
            >
              {t('dp.topUpBtn')}
            </button>
          </div>

          {/* 2-Tab Switcher: My Vouchers vs Personal DP Store */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F6EEE0]">
            <button
              type="button"
              onClick={() => setActiveTab('vouchers')}
              className={`py-2 px-3 rounded-xl text-[12px] font-bold transition-colors cursor-pointer ${
                activeTab === 'vouchers'
                  ? 'bg-white text-[#1E1917] shadow-sm'
                  : 'text-[#6E665E] hover:text-[#1E1917]'
              }`}
            >
              {t('dp.myVouchersTab')} ({coupons.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('store')}
              className={`py-2 px-3 rounded-xl text-[12px] font-bold transition-colors cursor-pointer ${
                activeTab === 'store'
                  ? 'bg-white text-[#C05252] shadow-sm'
                  : 'text-[#6E665E] hover:text-[#1E1917]'
              }`}
            >
              {t('dp.personalStoreTitle')}
            </button>
          </div>

          {activeTab === 'vouchers' ? (
            <div className="space-y-3">
              <p className="text-[12px] text-[#6E665E] leading-relaxed">{t('perks.demoNotice')}</p>
              {coupons.map((c) => {
                const isRedeemed = c.status === 'REDEEMED';
                return (
                  <div
                    key={c.couponId}
                    className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Coffee className="w-4 h-4 text-[#C05252]" />
                          <span className="text-[13px] font-bold text-[#6E665E]">
                            {lang === 'zh-TW' ? c.merchantNameZh : c.merchantNameEn}
                          </span>
                        </div>
                        <h4 className="text-[15px] font-bold text-[#1E1917] mt-1">
                          {lang === 'zh-TW' ? c.titleZh : c.titleEn}
                        </h4>
                        <p className="text-[12px] text-[#6E665E] mt-0.5">
                          {lang === 'zh-TW' ? c.rulesZh : c.rulesEn}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-[#FAE8E8] text-[#C05252] text-[12px] font-bold shrink-0">
                        {lang === 'zh-TW' ? c.discountLabelZh : c.discountLabelEn}
                      </span>
                    </div>

                    {/* Stylized Demo QR + Code Box */}
                    <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-dashed border-[#D5CBBF]">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-lg bg-[#FAF7F2] flex items-center justify-center text-[#1E1917]">
                          <QrCode className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-[13px] font-mono font-bold text-[#1E1917] tracking-wider">
                            {c.redemptionCode}
                          </p>
                          <p className="text-[11px] text-[#736B63]">
                            {t('perks.validUntil', { date: c.expirationAt })}
                          </p>
                        </div>
                      </div>
                      {isRedeemed ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EAF7EE] text-[#226B36] text-[12px] font-bold">
                          <Check className="w-3.5 h-3.5" />
                          {t('perks.redeemed')}
                        </span>
                      ) : (
                        <PrimaryButton
                          type="button"
                          className="!min-h-[38px] !py-1.5 !px-3.5 !text-[12px]"
                          onClick={() => {
                            const res = redeemCoupon(c.couponId);
                            if (res.ok) {
                              pushToast(t('perks.redeemed'), 'success');
                            }
                          }}
                        >
                          {t('perks.redeem')}
                        </PrimaryButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[12px] text-[#6E665E] leading-relaxed">
                {t('dp.personalStoreSubtitle')}
              </p>
              {PERSONAL_DP_PERKS.map((perk) => {
                const title = lang === 'zh-TW' ? perk.titleZh : perk.titleEn;
                const merchant = lang === 'zh-TW' ? perk.merchantZh : perk.merchantEn;
                const desc = lang === 'zh-TW' ? perk.descZh : perk.descEn;
                const discount = lang === 'zh-TW' ? perk.discountZh : perk.discountEn;
                const canAfford = myBalance >= perk.cost;

                return (
                  <div
                    key={perk.perkId}
                    className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#C05252]">
                          {merchant} · {discount}
                        </p>
                        <h4 className="text-[14px] font-bold text-[#1E1917] mt-0.5">{title}</h4>
                        <p className="text-[12px] text-[#6E665E] mt-0.5 leading-snug">{desc}</p>
                      </div>
                      <span className="text-[13px] font-extrabold text-[#1E1917] tabular-nums shrink-0">
                        {perk.cost} DP
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      {canAfford ? (
                        <PrimaryButton
                          type="button"
                          className="!min-h-[38px] !py-1.5 !px-3.5 !text-[12px]"
                          onClick={() => handleBuyPersonalPerk(perk.perkId, title, perk.cost)}
                        >
                          {t('dp.redeemPersonalBtn', { cost: perk.cost })}
                        </PrimaryButton>
                      ) : (
                        <SecondaryButton
                          type="button"
                          className="!min-h-[38px] !py-1.5 !px-3.5 !text-[12px]"
                          onClick={() => setTopUpOpen(true)}
                        >
                          <Coins className="w-3.5 h-3.5 text-[#C87A14]" />
                          {t('dp.topUpBtn')} ({t('battle.notEnoughPts')})
                        </SecondaryButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Modal>

      <TopUpDPModal open={topUpOpen} onClose={() => setTopUpOpen(false)} />
    </>
  );
};

/** My Teams Hub (/my-teams) */
export const MyTeamsPage: React.FC = () => {
  const navigate = useNavigate();
  const { db, currentUser, getConfirmedMembers } = useApp();
  const { lang, t } = useI18n();

  const myConfirmedTeams = useMemo(() => {
    if (!currentUser) return [];
    const teamIds = db.memberships
      .filter((m) => m.userId === currentUser.userId && m.membershipStatus === 'CONFIRMED')
      .map((m) => ({ teamId: m.teamId, membership: m }));

    return teamIds
      .map(({ teamId, membership }) => {
        const team = db.teams[teamId];
        if (!team || team.projectStatus === 'DISBANDED') return null;
        return {
          team,
          membership,
          course: db.courses[team.courseId],
          members: getConfirmedMembers(teamId),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [db.memberships, db.teams, db.courses, currentUser, getConfirmedMembers]);

  if (!currentUser) return null;

  return (
    <div className="space-y-5">
      <PageHeader title={t('teams.myTeamsTitle')} />

      {myConfirmedTeams.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title={t('teams.emptyTitle')}
          description={t('teams.emptyDesc')}
          action={
            <PrimaryButton type="button" onClick={() => navigate('/courses')}>
              {t('teams.goExplore')}
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {myConfirmedTeams.map(({ team, membership, course, members }) => {
            const roleLabel =
              PROJECT_ROLE_OPTIONS.find((r) => r.id === membership.assignedRoles[0])?.[
                lang === 'zh-TW' ? 'zh' : 'en'
              ] || (membership.isLeader ? t('common.leader') : t('common.member'));

            return (
              <Card key={team.teamId} className="flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E8E2D8] text-[11px] font-bold text-[#6E665E]">
                        {course
                          ? `${course.courseCode} · ${lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn}`
                          : team.courseId}
                      </span>
                      <h2 className="text-[19px] font-bold text-[#1E1917] mt-1.5">{team.teamName}</h2>
                      <p className="text-[13px] text-[#6E665E] mt-0.5">
                        {lang === 'zh-TW' ? team.projectTopicZh : team.projectTopicEn}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#FAE8E8] text-[#C05252] text-[12px] font-bold tabular-nums shrink-0">
                      {t('common.membersCount', { current: members.length, max: team.capacity })}
                    </span>
                  </div>

                  {/* Member Avatars */}
                  <div className="flex flex-wrap items-center gap-2">
                    {members.map((m) => (
                      <div
                        key={m.user.userId}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#E8E2D8]"
                      >
                        <MascotAvatar type={m.profile.primaryDISC} size="xs" />
                        <span className="text-[12px] font-semibold text-[#1E1917]">
                          {m.user.fullName}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-1 text-[12px] text-[#6E665E]">
                    <p>
                      <strong className="text-[#1E1917]">{t('passport.role')}:</strong> {roleLabel}
                    </p>
                    {team.nextMeetingText && (
                      <p className="text-[#226B36] font-semibold">
                        {t('teams.nextMeeting', { time: team.nextMeetingText })}
                      </p>
                    )}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <PrimaryButton
                    type="button"
                    className="!min-h-[42px] !text-[13px]"
                    onClick={() => navigate(`/teams/${team.teamId}/chat`)}
                  >
                    <MessageCircle className="w-4 h-4" />
                    {t('teams.openChat')}
                  </PrimaryButton>
                  <SecondaryButton
                    type="button"
                    className="!min-h-[42px] !text-[13px]"
                    onClick={() => navigate(`/teams/${team.teamId}/members`)}
                  >
                    <Users className="w-4 h-4" />
                    {t('teams.viewRoster')}
                  </SecondaryButton>
                  <SecondaryButton
                    type="button"
                    className="!min-h-[40px] !text-[12px]"
                    onClick={() => navigate(`/teams/${team.teamId}/scheduler`)}
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#C05252]" />
                    {t('teams.openScheduler')}
                  </SecondaryButton>
                  <SecondaryButton
                    type="button"
                    className="!min-h-[40px] !text-[12px]"
                    onClick={() => navigate(`/teams/${team.teamId}/pulse-check`)}
                  >
                    <Activity className="w-3.5 h-3.5 text-[#2E73BF]" />
                    {t('teams.openPulse')}
                  </SecondaryButton>
                  {course?.peerReviewOpen && (
                    <SuccessButton
                      type="button"
                      className="col-span-2 !min-h-[42px] !text-[13px]"
                      onClick={() => navigate(`/teams/${team.teamId}/peer-review`)}
                    >
                      <Award className="w-4 h-4" />
                      {t('teams.openReview')}
                    </SuccessButton>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

/** F1: Team Match Success Celebration (/teams/:teamId/success) */
export const TeamSuccessPage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const { db, currentUser, getConfirmedMembers } = useApp();
  const { lang, t } = useI18n();
  const confettiFired = useRef(false);

  const team = teamId ? db.teams[teamId] : undefined;
  const members = team ? getConfirmedMembers(team.teamId) : [];
  const isFull = team ? members.length >= team.capacity : false;
  const isLeader = Boolean(team && currentUser && team.leaderId === currentUser.userId);

  useEffect(() => {
    if (confettiFired.current || !team) return;
    confettiFired.current = true;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      try {
        confetti({
          particleCount: 75,
          spread: 68,
          origin: { y: 0.62 },
          colors: ['#F08B8B', '#D95933', '#2E73BF', '#33994D', '#8A38F5'],
        });
      } catch {
        // ignore canvas errors
      }
    }
  }, [team]);

  if (!team || !currentUser) {
    return (
      <EmptyState
        icon={<Users className="w-6 h-6" />}
        title={t('teams.emptyTitle')}
        action={
          <PrimaryButton type="button" onClick={() => navigate('/my-teams')}>
            {t('teams.myTeamsTitle')}
          </PrimaryButton>
        }
      />
    );
  }

  const headline = isFull
    ? isLeader
      ? t('teams.successLeaderCompleteTitle')
      : t('teams.successFullTitle')
    : t('teams.successJoinedTitle');

  return (
    <div className="space-y-6 py-4">
      <Card className="text-center py-8 px-6 bg-gradient-to-b from-[#FAE8E8]/55 to-white border-[#F08B8B]/40">
        <div className="w-16 h-16 rounded-full bg-[#EAF7EE] text-[#33994D] flex items-center justify-center mx-auto mb-4 shadow-sm">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <span className="inline-block px-3 py-1 rounded-full bg-white border border-[#E8E2D8] text-[12px] font-bold text-[#C05252] mb-2">
          {team.teamName} · {t('common.membersCount', { current: members.length, max: team.capacity })}
        </span>
        <h1 className="text-[26px] font-bold text-[#1E1917]">{headline}</h1>
        <p className="text-[14px] text-[#6E665E] mt-2 max-w-md mx-auto leading-relaxed">
          {t('teams.successSubtitle')}
        </p>

        {/* Revealed Team Roster */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 text-left">
          {members.map((m) => {
            const isMe = m.user.userId === currentUser.userId;
            return (
              <div
                key={m.user.userId}
                className={`flex items-center gap-3 p-3.5 rounded-2xl border ${
                  isMe ? 'bg-[#FAE8E8]/70 border-[#F08B8B]' : 'bg-[#FAF7F2] border-[#E8E2D8]'
                }`}
              >
                <MascotAvatar type={m.profile.primaryDISC} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[14px] font-bold text-[#1E1917] truncate">
                      {m.user.fullName}
                    </span>
                    {isMe && (
                      <span className="px-2 py-0.5 rounded-full bg-[#C05252] text-white text-[10px] font-bold">
                        {t('common.you')}
                      </span>
                    )}
                    {m.isLeader && (
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8E2D8] text-[#6E665E] text-[10px] font-bold">
                        {t('common.leader')}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#6E665E] mt-0.5 truncate">
                    {getDepartmentLabel(m.profile.department, lang)} ·{' '}
                    {getAcademicYearLabel(m.profile.academicYear, lang)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-left text-[12px] text-[#6E665E] space-y-1">
          <p>
            <strong className="text-[#1E1917]">{t('team.goalLabel')}:</strong>{' '}
            {getGoalLabel(team.primaryGoal, lang, team.customGoal)}
          </p>
          <p>
            <strong className="text-[#1E1917]">{t('team.meetingPrefLabel')}:</strong>{' '}
            {lang === 'zh-TW' ? team.meetingPreferencesZh : team.meetingPreferencesEn}
          </p>
        </div>

        <div className="mt-6 space-y-2.5">
          <PrimaryButton fullWidth type="button" onClick={() => navigate(`/teams/${team.teamId}/chat`)}>
            <MessageCircle className="w-4 h-4" />
            {t('teams.openChat')}
          </PrimaryButton>
          <SecondaryButton
            fullWidth
            type="button"
            onClick={() => navigate(`/teams/${team.teamId}/members`)}
          >
            <Users className="w-4 h-4" />
            {t('teams.viewRoster')}
          </SecondaryButton>
        </div>
      </Card>
    </div>
  );
};

/** F2: Team Members & Skills Radar (/teams/:teamId/members) */
export const TeamMembersPage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const { db, currentUser, getConfirmedMembers, getTeamSeatStatus, withdrawRequest, leaveTeam, pushToast } = useApp();
  const { lang, t } = useI18n();
  const [leaveOpen, setLeaveOpen] = useState(false);

  const team = teamId ? db.teams[teamId] : undefined;
  const members = team ? getConfirmedMembers(team.teamId) : [];
  const seatStatus = team ? getTeamSeatStatus(team.teamId) : null;
  const isConfirmedMember = Boolean(
    currentUser && members.some((m) => m.user.userId === currentUser.userId)
  );
  const isLeader = Boolean(team && currentUser && team.leaderId === currentUser.userId);

  const radarSummary = useMemo(() => {
    if (!team) return null;
    return calculateTeamSkillRadar(
      team,
      members.map((m) => m.profile)
    );
  }, [team, members]);

  if (!team || !currentUser || !isConfirmedMember) {
    return (
      <div className="space-y-4">
        <PageHeader backTo="/my-teams" title={t('teams.rosterTitle')} />
        <EmptyState
          icon={<Lock className="w-6 h-6" />}
          title={t('chat.accessDenied')}
          action={
            <PrimaryButton type="button" onClick={() => navigate('/my-teams')}>
              {t('teams.myTeamsTitle')}
            </PrimaryButton>
          }
        />
      </div>
    );
  }

  const course = db.courses[team.courseId];

  const handleLeaveConfirm = () => {
    if (isLeader) {
      pushToast(t('teams.leaderCannotLeave'), 'error');
      setLeaveOpen(false);
      return;
    }
    const res = leaveTeam(team.teamId);
    if (res.ok) {
      pushToast(lang === 'zh-TW' ? '已離開隊伍，你可以重新加入其他隊伍。' : 'You have left the team.', 'info');
      navigate('/my-teams');
    } else if (res.errorKey) {
      pushToast(t(res.errorKey), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        backTo="/my-teams"
        title={t('teams.rosterTitle')}
        rightSlot={
          <PrimaryButton
            type="button"
            className="!min-h-[40px] !py-1.5 !px-3.5 !text-[13px]"
            onClick={() => navigate(`/teams/${team.teamId}/chat`)}
          >
            <MessageCircle className="w-4 h-4" />
            {t('teams.openChat')}
          </PrimaryButton>
        }
      />

      {/* Team Summary Header Card */}
      <Card className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[20px] font-bold text-[#1E1917]">{team.teamName}</h2>
            <p className="text-[13px] text-[#6E665E]">
              {course ? `${course.courseCode} · ${lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn}` : ''}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#FAE8E8] text-[#C05252] text-[12px] font-bold tabular-nums">
            {t('common.membersCount', { current: members.length, max: team.capacity })}
          </span>
        </div>
        <p className="text-[13px] text-[#6E665E]">
          {lang === 'zh-TW' ? team.projectTopicZh : team.projectTopicEn}
        </p>
      </Card>

      {/* Dynamic 4-Axis Skills Radar */}
      {radarSummary && (
        <Card>
          <SkillRadarChart summary={radarSummary} />
        </Card>
      )}

      {/* Official Roster Cards (Real names revealed, NO studentId/email/gender) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {members.map((m) => {
          const isMe = m.user.userId === currentUser.userId;
          const roleLabels = m.assignedRoles.map(
            (rid) =>
              PROJECT_ROLE_OPTIONS.find((r) => r.id === rid)?.[lang === 'zh-TW' ? 'zh' : 'en'] || rid
          );
          const growthOpt = GROWTH_ROLE_OPTIONS.find((g) => g.id === m.growthRole);
          const visiblePortfolios = m.profile.portfolioLinks.filter((p) => p.visibility !== 'private');

          return (
            <Card
              key={m.user.userId}
              className={isMe ? '!bg-[#FAE8E8]/55 !border-[#F08B8B]' : ''}
            >
              <div className="flex items-start gap-3.5">
                <MascotAvatar type={m.profile.primaryDISC} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-[16px] font-bold text-[#1E1917]">{m.user.fullName}</h3>
                    {isMe && (
                      <span className="px-2 py-0.5 rounded-full bg-[#C05252] text-white text-[10px] font-bold">
                        {t('common.you')}
                      </span>
                    )}
                    {m.isLeader && (
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8E2D8] text-[#6E665E] text-[10px] font-bold">
                        {t('common.leader')}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#6E665E] mt-0.5">
                    {getDepartmentLabel(m.profile.department, lang)} ·{' '}
                    {getAcademicYearLabel(m.profile.academicYear, lang)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.profile.primaryDISC && <DISCBadge type={m.profile.primaryDISC} />}
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-[12px]">
                <div>
                  <span className="font-semibold text-[#6E665E]">{t('passport.role')}: </span>
                  <span className="font-semibold text-[#1E1917]">{roleLabels.join(', ')}</span>
                </div>

                {growthOpt && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5EDFC] text-[#6B28C7] font-semibold">
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {t('passport.growthRole')}: {lang === 'zh-TW' ? growthOpt.zh : growthOpt.en}
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {Array.from(new Set([...m.profile.topSkillIds, ...m.profile.hardSkillIds]))
                    .slice(0, 5)
                    .map((sid) => (
                      <SkillChip
                        key={sid}
                        label={getSkillLabel(sid, lang, m.profile.customSkills)}
                        selected={m.profile.topSkillIds.includes(sid)}
                      />
                    ))}
                </div>

                {m.profile.positiveBadges.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {m.profile.positiveBadges.map((b) => (
                      <span
                        key={b.badgeId}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EAF7EE] text-[#226B36] text-[11px] font-semibold"
                      >
                        <Award className="w-3 h-3" />
                        {getBadgeLabel(b.badgeId, lang)} ×{b.count}
                      </span>
                    ))}
                  </div>
                )}

                {visiblePortfolios.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-2">
                    {visiblePortfolios.map((p) => (
                      <a
                        key={p.id}
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#2E73BF] hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        {p.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Pending 48h Reserved Known-Teammate Invitations */}
      {seatStatus && seatStatus.activeReservedRequests.length > 0 && (
        <Card className="p-5 bg-[#FFFDF8] border-[#F5D7A8] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[15px] font-bold text-[#8A530B] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#B86A00]" />
              <span>{t('team.reservedSectionTitle')}</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FCF0E5] text-[#B7561F] text-[12px] font-bold tabular-nums">
              {seatStatus.activeReservedCount}
            </span>
          </div>
          <p className="text-[12px] text-[#6E542B] leading-relaxed">
            {t('team.reservedSectionHint', { open: seatStatus.openSlotsForNewMembers })}
          </p>
          <div className="space-y-2">
            {seatStatus.activeReservedRequests.map((req) => {
              const invitedUser = db.users[req.candidateUserId];
              const memberCode = invitedUser ? getUserMemberCode(invitedUser) : req.candidateUserId;
              const hoursLeft = Math.max(
                0,
                Math.ceil((new Date(req.expiresAt).getTime() - Date.now()) / (1000 * 3600))
              );
              return (
                <div
                  key={req.requestId}
                  className="p-3 rounded-xl bg-white border border-[#E8E2D8] flex flex-wrap items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] font-semibold text-[#6E665E]">
                        {lang === 'zh-TW' ? '組員 ID' : 'Member ID'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#FAE8E8] text-[#C05252] text-[12px] font-extrabold tabular-nums">
                        {memberCode}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#B86A00] font-semibold tabular-nums mt-0.5">
                      {t('request.expiresIn', { hours: hoursLeft })}
                    </p>
                  </div>
                  {isLeader && (
                    <SecondaryButton
                      type="button"
                      onClick={() => {
                        withdrawRequest(req.requestId);
                        pushToast(t('request.withdrawn'), 'info');
                      }}
                      className="!min-h-[34px] !py-1 !px-3 !text-[12px]"
                    >
                      {t('request.withdraw')}
                    </SecondaryButton>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Quick Collaboration & Leave Team Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap gap-2">
          <SecondaryButton type="button" onClick={() => navigate(`/teams/${team.teamId}/scheduler`)}>
            <Calendar className="w-4 h-4 text-[#C05252]" />
            {t('teams.openScheduler')}
          </SecondaryButton>
          <SecondaryButton type="button" onClick={() => navigate(`/teams/${team.teamId}/pulse-check`)}>
            <Activity className="w-4 h-4 text-[#2E73BF]" />
            {t('teams.openPulse')}
          </SecondaryButton>
        </div>

        {isLeader ? (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[12px] font-semibold text-[#736B63]">
            <Lock className="w-3.5 h-3.5" />
            <span>{t('teams.leaderCannotLeave')}</span>
          </span>
        ) : (
          <DangerButton type="button" onClick={() => setLeaveOpen(true)}>
            <LogOut className="w-4 h-4" />
            {t('teams.leaveTeam')}
          </DangerButton>
        )}
      </div>

      {!isLeader && (
        <ConfirmDialog
          open={leaveOpen}
          onClose={() => setLeaveOpen(false)}
          onConfirm={handleLeaveConfirm}
          title={t('teams.leaveConfirmWithName', { teamName: team.teamName })}
          body={t('teams.leaveConfirmBody')}
          confirmLabel={t('teams.leaveTeam')}
          danger
        />
      )}
    </div>
  );
};

/** F3: Team Collaboration Chatroom (/teams/:teamId/chat) */
export const TeamChatPage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    getConfirmedMembers,
    sendChatMessage,
    updateTeamShortcuts,
    setGrowthRole,
    setTeamAiChatConsent,
    dismissAiPollSuggestion,
    createDecisionBattle,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const [draftText, setDraftText] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [linksOpen, setLinksOpen] = useState(false);
  const [teamsUrl, setTeamsUrl] = useState('');
  const [driveUrl, setDriveUrl] = useState('');
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [battleLauncherOpen, setBattleLauncherOpen] = useState(false);
  const [activeBattleId, setActiveBattleId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const team = teamId ? db.teams[teamId] : undefined;
  const course = team ? db.courses[team.courseId] : undefined;
  const members = team ? getConfirmedMembers(team.teamId) : [];
  const myMember = currentUser ? members.find((m) => m.user.userId === currentUser.userId) : undefined;
  const convId = team ? `conv_${team.teamId}` : '';
  const messages = convId ? db.messages[convId] || [] : [];
  const aiConsented = Boolean(team && db.aiChatConsentByTeam?.[team.teamId]);

  const eligibleBattlePolls = useMemo(() => {
    if (!team) return [];
    return Object.values(db.decisionPolls || {})
      .filter((p) => {
        if (p.teamId !== team.teamId) return false;
        if (p.status !== 'CLOSED' || p.isSensitiveTopic || p.battleTriggeredId) return false;
        const isDeadlocked = Boolean(p.deadlockReason) || p.objectionUserIds.length > 0;
        if (!isDeadlocked) return false;
        const counts = new Set(Object.values(p.votesByUser));
        return p.options.length === 2 || counts.size <= 2;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [team, db.decisionPolls]);

  useEffect(() => {
    if (team) {
      setTeamsUrl(team.teamsLink || '');
      setDriveUrl(team.driveLink || '');
    }
  }, [team]);

  useEffect(() => {
    if (myMember && !myMember.roleGrowthPrompted) {
      setRoleModalOpen(true);
    }
  }, [myMember]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (!team || !currentUser || !myMember) {
    return (
      <div className="space-y-4">
        <PageHeader backTo="/my-teams" title={t('chat.title')} />
        <EmptyState
          icon={<Lock className="w-6 h-6" />}
          title={t('chat.accessDenied')}
          action={
            <PrimaryButton type="button" onClick={() => navigate('/my-teams')}>
              {t('teams.myTeamsTitle')}
            </PrimaryButton>
          }
        />
      </div>
    );
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftText.trim()) return;
    sendChatMessage(convId, draftText);
    setDraftText('');
  };

  const handleAttachDemo = () => {
    setSheetOpen(false);
    sendChatMessage(
      convId,
      lang === 'zh-TW' ? '我上傳了最新的專案提案簡報草稿，歡迎大家檢視！' : 'Uploaded our latest project proposal draft for everyone to review!',
      { name: `${team.teamName.replace(/\s+/g, '_')}_Sprint_Proposal.pdf`, sizeLabel: '2.4 MB' }
    );
    pushToast(lang === 'zh-TW' ? '已傳送專案檔案附件' : 'Project attachment sent', 'info');
  };

  const handleSaveLinks = (e: React.FormEvent) => {
    e.preventDefault();
    const validTeams = !teamsUrl.trim() || /^https:\/\//i.test(teamsUrl.trim());
    const validDrive = !driveUrl.trim() || /^https:\/\//i.test(driveUrl.trim());
    if (!validTeams || !validDrive) {
      pushToast(t('skills.urlInvalid'), 'error');
      return;
    }
    updateTeamShortcuts(team.teamId, teamsUrl.trim() || undefined, driveUrl.trim() || undefined);
    setLinksOpen(false);
    pushToast(t('common.saved'), 'success');
  };

  return (
    <div className="flex flex-col h-[100dvh] sm:h-[calc(100dvh-3rem)] sm:max-h-[860px] w-full bg-white sm:rounded-[22px] sm:border sm:border-[#E8E2D8] sm:shadow-card overflow-hidden">
      {/* Top Chat Bar */}
      <div className="px-3 sm:px-4 py-2.5 sm:py-3 bg-white border-b border-[#E8E2D8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => navigate('/my-teams')}
            aria-label={t('common.back')}
            className="h-9 min-w-[36px] px-2 sm:px-3 rounded-full bg-[#F6EEE0] hover:bg-[#EDE2D0] text-[12px] font-bold text-[#1E1917] inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">{t('common.back')}</span>
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-[15px] sm:text-[16px] font-bold text-[#1E1917] truncate">
              {team.teamName}{' '}
              <span className="text-[12px] font-semibold text-[#C05252] tabular-nums">
                ({members.length}/{team.capacity})
              </span>
            </h1>
            <p className="text-[11px] text-[#6E665E] truncate">
              {course ? (lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn) : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate(`/teams/${team.teamId}/members`)}
            title={t('teams.viewRoster')}
            className="w-9 h-9 rounded-full bg-[#FAF7F2] hover:bg-[#FAE8E8] text-[#1E1917] hover:text-[#C05252] flex items-center justify-center cursor-pointer"
          >
            <Users className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setLinksOpen(true)}
            title={t('chat.toolsTitle')}
            className="w-9 h-9 rounded-full bg-[#FAF7F2] hover:bg-[#FAE8E8] text-[#1E1917] hover:text-[#C05252] flex items-center justify-center cursor-pointer"
          >
            <Link2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/teams/${team.teamId}/treasury`)}
            title={t('chat.toolTreasury')}
            className="w-9 h-9 rounded-full bg-[#FFF6EB] hover:bg-[#FCEBD3] text-[#B86A00] flex items-center justify-center cursor-pointer"
          >
            <Coins className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* AI Consensus Helper Consent Bar (explicit opt-in required for chat analysis) */}
      <div className="px-3 sm:px-4 py-2 bg-[#FAF7F2] border-b border-[#E8E2D8] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <Sparkles className={`w-3.5 h-3.5 shrink-0 ${aiConsented ? 'text-[#C05252]' : 'text-[#8A8078]'}`} />
          <p className="text-[11px] text-[#5B524B] truncate" title={t('aiPoll.consentDesc')}>
            <span className="font-bold text-[#1E1917]">{t('aiPoll.consentTitle')}</span>
            {' · '}
            {aiConsented ? t('aiPoll.consentEnabled') : t('aiPoll.consentDisabled')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const next = !aiConsented;
            setTeamAiChatConsent(team.teamId, next);
            pushToast(next ? t('aiPoll.consentEnabled') : t('aiPoll.consentDisabled'), 'info');
          }}
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${
            aiConsented
              ? 'bg-[#FAE8E8] text-[#C05252] border border-[#F08B8B]/60'
              : 'bg-white text-[#5B524B] border border-[#E8E2D8] hover:border-[#F08B8B]'
          }`}
        >
          {aiConsented ? t('aiPoll.consentEnabled') : t('aiPoll.consentEnable')}
        </button>
      </div>

      {/* Optional Peer Review Open Banner */}
      {course?.peerReviewOpen && (
        <div className="px-4 py-2.5 bg-[#EAF7EE] border-b border-[#BDE4C9] flex items-center justify-between gap-3 shrink-0">
          <p className="text-[12px] font-semibold text-[#226B36] leading-snug">
            {t('chat.peerReviewBanner')}
          </p>
          <button
            type="button"
            onClick={() => navigate(`/teams/${team.teamId}/peer-review`)}
            className="px-3 py-1.5 rounded-full bg-[#33994D] text-white text-[12px] font-bold shrink-0 cursor-pointer"
          >
            {t('chat.goPeerReview')}
          </button>
        </div>
      )}

      {/* Message List */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 sm:px-4 py-3.5 sm:py-4 space-y-3.5 bg-[#FAF7F2]">
        {messages.map((msg) => {
          if (msg.messageType === 'ai_poll_suggestion') {
            return (
              <AiPollSuggestionCard
                key={msg.messageId}
                message={msg}
                onStartPoll={() => setPollModalOpen(true)}
                onDismiss={() => dismissAiPollSuggestion(convId, msg.messageId)}
              />
            );
          }

          if (msg.messageType === 'decision_poll_card') {
            return (
              <DecisionPollCard
                key={msg.messageId}
                message={msg}
                teamId={team.teamId}
                totalMembers={members.length}
                onOpenCreatePoll={() => setPollModalOpen(true)}
                onOpenBattleArena={(bId) => setActiveBattleId(bId)}
                onOpenTreasury={() => navigate(`/teams/${team.teamId}/treasury`)}
              />
            );
          }

          if (msg.messageType === 'battle_invite_card') {
            return (
              <BattleInviteCard
                key={msg.messageId}
                message={msg}
                teamId={team.teamId}
                totalMembers={members.length}
                onOpenCreatePoll={() => setPollModalOpen(true)}
                onOpenBattleArena={(bId) => setActiveBattleId(bId)}
                onOpenTreasury={() => navigate(`/teams/${team.teamId}/treasury`)}
              />
            );
          }

          if (msg.messageType === 'battle_resolution_card') {
            return (
              <BattleResolutionCard
                key={msg.messageId}
                message={msg}
                teamId={team.teamId}
                totalMembers={members.length}
                onOpenCreatePoll={() => setPollModalOpen(true)}
                onOpenBattleArena={(bId) => setActiveBattleId(bId)}
                onOpenTreasury={() => navigate(`/teams/${team.teamId}/treasury`)}
              />
            );
          }

          if (msg.messageType === 'system') {
            return (
              <div key={msg.messageId} className="flex justify-center">
                <span className="px-3.5 py-1.5 rounded-full bg-[#F6EEE0] border border-[#E8E2D8] text-[12px] font-medium text-[#6E665E] text-center">
                  {msg.systemKey ? t(msg.systemKey, msg.systemParams) : msg.textContent}
                </span>
              </div>
            );
          }

          const isMe = msg.senderId === currentUser.userId;
          const senderUser = db.users[msg.senderId];
          const senderProfile = db.profiles[msg.senderId];
          const timeStr = new Date(msg.createdAt).toLocaleTimeString(lang === 'zh-TW' ? 'zh-TW' : 'en-US', {
            hour: '2-digit',
            minute: '2-digit',
          });

          return (
            <div key={msg.messageId} className={`flex items-end gap-2 ${isMe ? 'justify-end' : 'justify-start'}`}>
              {!isMe && <MascotAvatar type={senderProfile?.primaryDISC ?? null} size="xs" />}
              <div className={`max-w-[82%] sm:max-w-[78%] min-w-0 space-y-1 ${isMe ? 'items-end flex flex-col' : ''}`}>
                {!isMe && (
                  <span className="text-[11px] font-semibold text-[#6E665E] px-1">
                    {senderUser?.fullName || senderProfile?.anonymousId}
                  </span>
                )}
                <div
                  className={`max-w-full px-3.5 py-2.5 rounded-2xl text-[14px] leading-relaxed break-words ${
                    isMe
                      ? 'bg-[#DF7373] text-white rounded-br-sm'
                      : 'bg-white text-[#1E1917] border border-[#E8E2D8] rounded-bl-sm'
                  }`}
                >
                  {msg.textContent && <p className="break-words">{msg.textContent}</p>}
                  {msg.attachment && (
                    <div
                      className={`mt-2 flex items-center gap-2 p-2.5 rounded-xl text-[12px] ${
                        isMe ? 'bg-white/15 text-white' : 'bg-[#FAF7F2] text-[#1E1917] border border-[#E8E2D8]'
                      }`}
                    >
                      <Paperclip className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold truncate">{msg.attachment.name}</p>
                        <p className="text-[11px] opacity-80">{msg.attachment.sizeLabel}</p>
                      </div>
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-[#736B63] px-1 tabular-nums">{timeStr}</span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="px-2.5 sm:px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E8E2D8] flex items-center gap-2 shrink-0"
      >
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label={t('chat.actionSheetTitle')}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#F6EEE0] hover:bg-[#FAE8E8] text-[#C05252] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <Plus className="w-5 h-5" />
        </button>
        <input
          type="text"
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          placeholder={t('chat.placeholder')}
          className="flex-1 min-w-0 min-h-[42px] sm:min-h-[44px] px-3.5 sm:px-4 rounded-full bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[16px] sm:text-[14px] text-[#1E1917]"
        />
        <button
          type="submit"
          disabled={!draftText.trim()}
          aria-label={t('chat.send')}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#DF7373] hover:bg-[#C05252] disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* "+" Micro-Tools ActionSheet */}
      <ActionSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={t('chat.actionSheetTitle')}>
        <div className="space-y-2.5">
          {/* 1. 開會排程 */}
          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              navigate(`/teams/${team.teamId}/scheduler`);
            }}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#FAE8E8] border border-[#E8E2D8] text-left cursor-pointer transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EAF2FB] text-[#2E73BF] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#1E1917]">{t('chat.toolScheduler')}</p>
              <p className="text-[12px] text-[#6E665E]">{t('chat.toolSchedulerDesc')}</p>
            </div>
          </button>

          {/* 2. 上傳檔案 */}
          <button
            type="button"
            onClick={handleAttachDemo}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#FAE8E8] border border-[#E8E2D8] text-left cursor-pointer transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F5EDFC] text-[#8A38F5] flex items-center justify-center shrink-0">
              <Paperclip className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#1E1917]">{t('chat.toolAttachment')}</p>
              <p className="text-[12px] text-[#6E665E]">{t('chat.toolAttachmentDesc')}</p>
            </div>
          </button>

          {/* 3. 匿名投票 */}
          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              setPollModalOpen(true);
            }}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#FAE8E8] border border-[#E8E2D8] text-left cursor-pointer transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FAE8E8] text-[#C05252] flex items-center justify-center shrink-0">
              <Vote className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#1E1917]">{t('chat.toolAnonymousPoll')}</p>
              <p className="text-[12px] text-[#6E665E]">{t('chat.toolAnonymousPollDesc')}</p>
            </div>
          </button>

          {/* 4. 決策戰鬥 */}
          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              setBattleLauncherOpen(true);
            }}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#FAE8E8] border border-[#E8E2D8] text-left cursor-pointer transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FDF1EA] text-[#D95933] flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#1E1917]">{t('chat.toolBattleMode')}</p>
              <p className="text-[12px] text-[#6E665E]">{t('chat.toolBattleModeDesc')}</p>
            </div>
          </button>

          {/* 5. 小組公點數 */}
          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              navigate(`/teams/${team.teamId}/treasury`);
            }}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#FAE8E8] border border-[#E8E2D8] text-left cursor-pointer transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FFF6EB] text-[#B86A00] flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#1E1917]">{t('chat.toolTreasury')}</p>
              <p className="text-[12px] text-[#6E665E]">{t('chat.toolTreasuryDesc')}</p>
            </div>
          </button>

          {/* 6. 期中匿名狀態回報 */}
          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              navigate(`/teams/${team.teamId}/pulse-check`);
            }}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#FAE8E8] border border-[#E8E2D8] text-left cursor-pointer transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EAF7EE] text-[#33994D] flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#1E1917]">{t('chat.toolPulse')}</p>
              <p className="text-[12px] text-[#6E665E]">{t('chat.toolPulseDesc')}</p>
            </div>
          </button>

          {/* 7. 期末同儕互評 */}
          <button
            type="button"
            onClick={() => {
              setSheetOpen(false);
              navigate(`/teams/${team.teamId}/peer-review`);
            }}
            className="w-full flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#FAE8E8] border border-[#E8E2D8] text-left cursor-pointer transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FCF0E5] text-[#C05252] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[14px] font-bold text-[#1E1917]">{t('chat.toolPeerReview')}</p>
              <p className="text-[12px] text-[#6E665E]">{t('chat.toolPeerReviewDesc')}</p>
            </div>
          </button>
        </div>
      </ActionSheet>

      {/* External Workspace Shortcuts Modal */}
      <Modal open={linksOpen} onClose={() => setLinksOpen(false)} title={t('chat.toolsTitle')}>
        <form onSubmit={handleSaveLinks} className="space-y-4">
          <p className="text-[12px] text-[#6E665E]">{t('chat.shortcutUnset')}</p>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[13px] font-bold text-[#1E1917]">
                  <Video className="w-4 h-4 text-[#2E73BF]" />
                  {t('chat.teamsShortcut')}
                </span>
                {team.teamsLink && (
                  <a
                    href={team.teamsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-[#2E73BF] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {t('common.view')}
                  </a>
                )}
              </div>
              <input
                type="url"
                value={teamsUrl}
                onChange={(e) => setTeamsUrl(e.target.value)}
                placeholder="https://meet.google.com/..."
                className="w-full rounded-lg bg-white border border-[#E8E2D8] px-3 py-2 text-[13px]"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-[13px] font-bold text-[#1E1917]">
                  <FolderOpen className="w-4 h-4 text-[#33994D]" />
                  {t('chat.driveShortcut')}
                </span>
                {team.driveLink && (
                  <a
                    href={team.driveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-[#33994D] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {t('common.view')}
                  </a>
                )}
              </div>
              <input
                type="url"
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full rounded-lg bg-white border border-[#E8E2D8] px-3 py-2 text-[13px]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <SecondaryButton type="button" onClick={() => setLinksOpen(false)} className="flex-1">
              {t('common.cancel')}
            </SecondaryButton>
            <PrimaryButton type="submit" className="flex-1">
              {t('chat.saveLinks')}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <CreatePollModal
        open={pollModalOpen}
        onClose={() => setPollModalOpen(false)}
        teamId={team.teamId}
      />

      {/* Battle Mode Quick Launcher Modal */}
      <Modal
        open={battleLauncherOpen}
        onClose={() => setBattleLauncherOpen(false)}
        title={t('battle.title')}
      >
        <div className="space-y-4">
          <p className="text-[13px] text-[#5B524B] leading-relaxed">
            {t('poll.needPollFirst')}
          </p>

          {eligibleBattlePolls.length > 0 && (
            <div className="space-y-2">
              {eligibleBattlePolls.map((poll) => (
                <div
                  key={poll.pollId}
                  className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-2.5"
                >
                  <p className="text-[14px] font-bold text-[#1E1917]">{poll.topic}</p>
                  <PrimaryButton
                    type="button"
                    fullWidth
                    className="!min-h-[40px] !py-2 !text-[13px]"
                    onClick={() => {
                      const res = createDecisionBattle(team.teamId, {
                        pollId: poll.pollId,
                        isDemoMode: false,
                      });
                      if (!res.ok) {
                        pushToast(t(res.errorKey || 'battle.errorImbalance'), 'error');
                        return;
                      }
                      setBattleLauncherOpen(false);
                      pushToast(t('battle.inviteTitle'), 'success');
                    }}
                  >
                    <Swords className="w-4 h-4 shrink-0" />
                    <span>{t('poll.launchBattle')}</span>
                  </PrimaryButton>
                </div>
              ))}
            </div>
          )}

          <div className="p-3.5 rounded-2xl bg-[#F6EEE0] space-y-1.5 text-[12px] text-[#5B524B] leading-relaxed">
            <p className="font-bold text-[#1E1917]">{t('battle.demoBadge')}</p>
            <p>{t('battle.voluntaryNotice')}</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <PrimaryButton
              type="button"
              className="flex-1 !min-h-[42px] !text-[13px]"
              onClick={() => {
                setBattleLauncherOpen(false);
                setPollModalOpen(true);
              }}
            >
              <Vote className="w-4 h-4 shrink-0" />
              <span>{t('poll.createTitle')}</span>
            </PrimaryButton>
            <SecondaryButton
              type="button"
              className="flex-1 !min-h-[42px] !text-[13px]"
              onClick={() => {
                const res = createDecisionBattle(team.teamId, { isDemoMode: true });
                if (res.ok && res.data) {
                  setBattleLauncherOpen(false);
                  setActiveBattleId(res.data.battleId);
                } else {
                  pushToast(t(res.errorKey || 'battle.errorImbalance'), 'error');
                }
              }}
            >
              <Swords className="w-4 h-4 shrink-0 text-[#C05252]" />
              <span>{t('poll.launchDemoBattle')}</span>
            </SecondaryButton>
          </div>
        </div>
      </Modal>

      <BattleArenaModal
        battleId={activeBattleId}
        onClose={() => setActiveBattleId(null)}
      />

      <RoleGrowthModal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        onSelect={(roleId) => {
          setGrowthRole(team.teamId, roleId);
          if (roleId) {
            pushToast(t('common.saved'), 'success');
          }
        }}
      />
    </div>
  );
};

const MAX_SCHEDULER_DATES = 14;
const WEEKDAYS_ZH = ['日', '一', '二', '三', '四', '五', '六'];
const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultNextDays(count = 5): string[] {
  const base = new Date();
  return Array.from({ length: count }, (_, idx) => {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + idx);
    return toLocalIsoDate(dt);
  });
}

function parseIsoDateParts(iso: string): { year: number; month: number; day: number; weekday: number } {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return { year: y || dt.getFullYear(), month: m || dt.getMonth() + 1, day: d || dt.getDate(), weekday: dt.getDay() };
}

function formatFullDateWithWeekday(iso: string, lang: 'zh-TW' | 'en-US'): string {
  const { year, month, day, weekday } = parseIsoDateParts(iso);
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  const wd = lang === 'zh-TW' ? `週${WEEKDAYS_ZH[weekday]}` : WEEKDAYS_EN[weekday];
  return `${year}/${mm}/${dd} (${wd})`;
}

/** F3.3: In-App Meeting Scheduler (/teams/:teamId/scheduler) */
export const MeetingSchedulerPage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const {
    db,
    currentUser,
    getConfirmedMembers,
    createMeetingPoll,
    togglePollSlot,
    confirmPollSlot,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const team = teamId ? db.teams[teamId] : undefined;
  const members = team ? getConfirmedMembers(team.teamId) : [];
  const polls = team ? db.polls[team.teamId] || [] : [];
  const [selectedPollId, setSelectedPollId] = useState<string>(polls[0]?.pollId || '');
  const [newOpen, setNewOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<MeetingFormat>('hybrid');

  // When2Meet-style calendar state (Year / Month / Day multi-select)
  const todayRef = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toLocalIsoDate(todayRef), [todayRef]);
  const [calYear, setCalYear] = useState<number>(() => todayRef.getFullYear());
  const [calMonth, setCalMonth] = useState<number>(() => todayRef.getMonth()); // 0-11
  const [selectedDates, setSelectedDates] = useState<string[]>(() => getDefaultNextDays(5));
  const [dragMode, setDragMode] = useState<'add' | 'remove' | null>(null);
  const [startHour, setStartHour] = useState<number>(14);
  const [endHour, setEndHour] = useState<number>(22);

  useEffect(() => {
    if (!dragMode) return;
    const stopDrag = () => setDragMode(null);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    return () => {
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
    };
  }, [dragMode]);

  useEffect(() => {
    if (polls.length > 0 && !polls.some((p) => p.pollId === selectedPollId)) {
      setSelectedPollId(polls[0].pollId);
    }
  }, [polls, selectedPollId]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(calMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ iso: `${calYear}-${mStr}-${dStr}`, day: d });
    }
    return cells;
  }, [calYear, calMonth]);

  const yearOptions = useMemo(() => {
    const baseYear = todayRef.getFullYear();
    return Array.from({ length: 6 }, (_, i) => baseYear - 1 + i);
  }, [todayRef]);

  const selectedDateSet = useMemo(() => new Set(selectedDates), [selectedDates]);

  const applyDateSelection = (iso: string, mode: 'add' | 'remove') => {
    setSelectedDates((prev) => {
      const exists = prev.includes(iso);
      if (mode === 'add') {
        if (exists) return prev;
        if (prev.length >= MAX_SCHEDULER_DATES) {
          pushToast(t('scheduler.maxDatesNotice'), 'info');
          return prev;
        }
        return [...prev, iso].sort();
      }
      if (!exists) return prev;
      return prev.filter((d) => d !== iso);
    });
  };

  const handleDatePointerDown = (iso: string) => {
    const mode: 'add' | 'remove' = selectedDateSet.has(iso) ? 'remove' : 'add';
    setDragMode(mode);
    applyDateSelection(iso, mode);
  };

  const handleDatePointerEnter = (iso: string) => {
    if (!dragMode) return;
    applyDateSelection(iso, dragMode);
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  const openNewPollModal = () => {
    setCalYear(todayRef.getFullYear());
    setCalMonth(todayRef.getMonth());
    setSelectedDates(getDefaultNextDays(5));
    setStartHour(14);
    setEndHour(22);
    setNewTitle('');
    setNewType('hybrid');
    setNewOpen(true);
  };

  const activePoll = polls.find((p) => p.pollId === selectedPollId) || polls[0];

  const pollSpansMultipleYears = useMemo(() => {
    if (!activePoll || activePoll.dates.length === 0) return false;
    const years = new Set(activePoll.dates.map((d) => d.slice(0, 4)));
    return years.size > 1;
  }, [activePoll]);

  const pollDateRangeLabel = useMemo(() => {
    if (!activePoll || activePoll.dates.length === 0) return '';
    const first = activePoll.dates[0].replace(/-/g, '/');
    const last = activePoll.dates[activePoll.dates.length - 1].replace(/-/g, '/');
    return first === last ? first : `${first} – ${last}`;
  }, [activePoll]);

  // Compute best slots
  const slotRanking = useMemo(() => {
    if (!activePoll) return [];
    const results: Array<{ slotId: string; date: string; hour: number; count: number; label: string }> = [];
    for (const date of activePoll.dates) {
      for (const hour of activePoll.hours) {
        const slotId = `${date}_${hour}`;
        const count = Object.values(activePoll.availabilities).filter((arr) => arr.includes(slotId)).length;
        if (count > 0) {
          const fullDate = formatFullDateWithWeekday(date, lang);
          results.push({
            slotId,
            date,
            hour,
            count,
            label: `${fullDate} ${String(hour).padStart(2, '0')}:00–${String(hour + 1).padStart(2, '0')}:00`,
          });
        }
      }
    }
    return results.sort((a, b) => b.count - a.count).slice(0, 4);
  }, [activePoll, lang]);

  if (!team || !currentUser) return null;

  const isLeader = team.leaderId === currentUser.userId;
  const totalMembers = Math.max(1, members.length);

  const handleCreatePoll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    if (selectedDates.length === 0) {
      pushToast(t('scheduler.noDatesSelected'), 'error');
      return;
    }
    const safeEnd = Math.max(startHour + 1, endHour);
    const hours = Array.from({ length: safeEnd - startHour }, (_, idx) => startHour + idx);
    const createdId = createMeetingPoll(team.teamId, newTitle.trim(), newType, selectedDates, hours);
    if (createdId) {
      setSelectedPollId(createdId);
    }
    setNewTitle('');
    setNewOpen(false);
    pushToast(t('common.saved'), 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        backTo={`/teams/${team.teamId}/chat`}
        title={t('scheduler.title')}
        rightSlot={
          <SecondaryButton
            type="button"
            className="!min-h-[38px] !py-1.5 !px-3 !text-[12px]"
            onClick={openNewPollModal}
          >
            <Plus className="w-4 h-4" />
            {t('scheduler.newPoll')}
          </SecondaryButton>
        }
      />

      {!activePoll ? (
        <EmptyState
          icon={<Calendar className="w-6 h-6" />}
          title={t('scheduler.newPoll')}
          action={
            <PrimaryButton type="button" onClick={openNewPollModal}>
              {t('scheduler.createPollBtn')}
            </PrimaryButton>
          }
        />
      ) : (
        <>
          <Card className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-[18px] font-bold text-[#1E1917]">{activePoll.meetingTitle}</h2>
                <p className="text-[12px] text-[#6E665E] mt-0.5 tabular-nums">
                  {pollDateRangeLabel ? `${pollDateRangeLabel} · ` : ''}
                  {t('scheduler.timezone')}
                </p>
              </div>
              {polls.length > 1 && (
                <select
                  value={activePoll.pollId}
                  onChange={(e) => setSelectedPollId(e.target.value)}
                  className="rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] px-3 py-1.5 text-[12px] font-semibold"
                >
                  {polls.map((p) => (
                    <option key={p.pollId} value={p.pollId}>
                      {p.meetingTitle}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {activePoll.status === 'CONFIRMED' && activePoll.selectedMeetingLabel && (
              <div className="p-3.5 rounded-xl bg-[#EAF7EE] border border-[#BDE4C9] text-[#226B36] text-[13px] font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{t('scheduler.confirmedBanner', { label: activePoll.selectedMeetingLabel })}</span>
              </div>
            )}

            <p className="text-[13px] text-[#6E665E]">{t('scheduler.tapHint')}</p>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#6E665E]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded bg-[#FAF7F2] border border-[#E8E2D8]" />
                {t('scheduler.legendNone')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded bg-[#FAE8E8]" />
                {t('scheduler.legendSome')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded bg-[#F08B8B]" />
                {t('scheduler.legendMost')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded bg-[#33994D]" />
                {t('scheduler.legendAll')}
              </span>
            </div>

            {/* Heatmap Grid */}
            <div className="overflow-x-auto pb-1">
              <div style={{ minWidth: `${Math.max(440, 72 + activePoll.dates.length * 68)}px` }}>
                <div
                  className="grid gap-1.5 mb-1.5"
                  style={{ gridTemplateColumns: `64px repeat(${activePoll.dates.length}, minmax(0, 1fr))` }}
                >
                  <div />
                  {activePoll.dates.map((d) => {
                    const parts = parseIsoDateParts(d);
                    const mmdd = `${String(parts.month).padStart(2, '0')}/${String(parts.day).padStart(2, '0')}`;
                    const wd = lang === 'zh-TW' ? `週${WEEKDAYS_ZH[parts.weekday]}` : WEEKDAYS_EN[parts.weekday];
                    return (
                      <div key={d} className="text-center py-1 leading-tight">
                        {pollSpansMultipleYears && (
                          <div className="text-[10px] font-semibold text-[#8A8078] tabular-nums">{parts.year}</div>
                        )}
                        <div className="text-[12px] font-bold text-[#1E1917] tabular-nums">{mmdd}</div>
                        <div className="text-[11px] font-medium text-[#6E665E]">{wd}</div>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  {activePoll.hours.map((hour) => (
                    <div
                      key={hour}
                      className="grid gap-1.5 items-center"
                      style={{ gridTemplateColumns: `64px repeat(${activePoll.dates.length}, minmax(0, 1fr))` }}
                    >
                      <div className="text-[11px] font-semibold text-[#6E665E] tabular-nums pr-2 text-right">
                        {String(hour).padStart(2, '0')}:00
                      </div>
                      {activePoll.dates.map((date) => {
                        const slotId = `${date}_${hour}`;
                        const count = Object.values(activePoll.availabilities).filter((arr) =>
                          arr.includes(slotId)
                        ).length;
                        const myPicked = (activePoll.availabilities[currentUser.userId] || []).includes(slotId);
                        const ratio = count / totalMembers;

                        let cellStyle = 'bg-[#FAF7F2] text-[#736B63] border-[#E8E2D8]';
                        if (count >= totalMembers && totalMembers > 0) {
                          cellStyle = 'bg-[#33994D] text-white border-[#2A7E3F]';
                        } else if (ratio >= 0.6) {
                          cellStyle = 'bg-[#F08B8B] text-white border-[#DF7373]';
                        } else if (count > 0) {
                          cellStyle = 'bg-[#FAE8E8] text-[#C05252] border-[#F08B8B]/60';
                        }

                        return (
                          <button
                            key={slotId}
                            type="button"
                            onClick={() => togglePollSlot(team.teamId, activePoll.pollId, slotId)}
                            className={`h-10 rounded-lg border text-[12px] font-bold tabular-nums transition-all cursor-pointer relative ${cellStyle} ${
                              myPicked ? 'ring-2 ring-[#1E1917] ring-offset-1' : ''
                            }`}
                          >
                            {count}/{totalMembers}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Top Recommended Slots */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-bold text-[#1E1917]">{t('scheduler.bestSlots')}</h3>
              {!isLeader && (
                <span className="text-[11px] text-[#736B63]">{t('scheduler.leaderOnlyConfirm')}</span>
              )}
            </div>

            {slotRanking.length === 0 ? (
              <p className="text-[13px] text-[#6E665E]">{t('scheduler.tapHint')}</p>
            ) : (
              <div className="space-y-2">
                {slotRanking.map((slot) => (
                  <div
                    key={slot.slotId}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8]"
                  >
                    <div>
                      <p className="text-[14px] font-bold text-[#1E1917] tabular-nums">{slot.label}</p>
                      <p className="text-[12px] text-[#6E665E]">
                        {t('scheduler.availableCount', { count: slot.count, total: totalMembers })}
                      </p>
                    </div>
                    {isLeader && (
                      <SuccessButton
                        type="button"
                        className="!min-h-[38px] !py-1.5 !px-3.5 !text-[12px]"
                        onClick={() => {
                          confirmPollSlot(team.teamId, activePoll.pollId, slot.slotId, slot.label);
                          pushToast(t('scheduler.confirmedBanner', { label: slot.label }), 'success');
                        }}
                      >
                        {t('scheduler.confirmSlot')}
                      </SuccessButton>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}

      {/* Create New Poll Modal (When2Meet-style Year/Month/Day Picker) */}
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title={t('scheduler.newPoll')} maxWidthClass="max-w-xl">
        <form onSubmit={handleCreatePoll} className="space-y-4">
          <div>
            <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
              {t('scheduler.pollTitleLabel')}
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={t('scheduler.pollTitlePlaceholder')}
              className="w-full min-h-[44px] rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] px-3.5 text-[14px]"
            />
          </div>

          {/* When2Meet-style Year/Month/Day Interactive Calendar */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[13px] font-bold text-[#1E1917]">
                {t('scheduler.selectDatesLabel')}
              </label>
              <span className="text-[12px] font-bold text-[#C05252] tabular-nums">
                {t('scheduler.selectedCount', { count: selectedDates.length })}
              </span>
            </div>
            <p className="text-[12px] text-[#6E665E]">{t('scheduler.selectDatesHint')}</p>

            <div className="rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] p-3.5 space-y-3 select-none">
              {/* Calendar Header: Prev / Year Select / Month Select / Next / Today */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous Month"
                  className="w-8 h-8 rounded-lg bg-white border border-[#E8E2D8] hover:border-[#F08B8B] text-[#1E1917] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <select
                    value={calYear}
                    onChange={(e) => setCalYear(Number(e.target.value))}
                    aria-label="Year"
                    className="h-8 rounded-lg bg-white border border-[#E8E2D8] px-2.5 text-[13px] font-bold text-[#1E1917] tabular-nums cursor-pointer"
                  >
                    {yearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {t('scheduler.yearSuffix', { year: yr })}
                      </option>
                    ))}
                  </select>

                  <select
                    value={calMonth}
                    onChange={(e) => setCalMonth(Number(e.target.value))}
                    aria-label="Month"
                    className="h-8 rounded-lg bg-white border border-[#E8E2D8] px-2.5 text-[13px] font-bold text-[#1E1917] tabular-nums cursor-pointer"
                  >
                    {Array.from({ length: 12 }, (_, idx) => (
                      <option key={idx} value={idx}>
                        {lang === 'zh-TW' ? t('scheduler.monthSuffix', { month: idx + 1 }) : MONTHS_EN[idx]}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      setCalYear(todayRef.getFullYear());
                      setCalMonth(todayRef.getMonth());
                    }}
                    className="h-8 px-2.5 rounded-lg bg-white border border-[#E8E2D8] hover:border-[#F08B8B] text-[12px] font-semibold text-[#5B524B] cursor-pointer"
                  >
                    {t('scheduler.jumpToday')}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next Month"
                  className="w-8 h-8 rounded-lg bg-white border border-[#E8E2D8] hover:border-[#F08B8B] text-[#1E1917] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 text-center">
                {(lang === 'zh-TW' ? WEEKDAYS_ZH : WEEKDAYS_EN).map((dayLabel, idx) => (
                  <div
                    key={dayLabel}
                    className={`text-[11px] font-bold py-1 ${
                      idx === 0 || idx === 6 ? 'text-[#C05252]' : 'text-[#6E665E]'
                    }`}
                  >
                    {dayLabel}
                  </div>
                ))}
              </div>

              {/* Date Cells (Click or Drag to Multi-Select) */}
              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((cell, idx) => {
                  if (!cell) {
                    return <div key={`empty_${idx}`} className="h-9" />;
                  }
                  const isSelected = selectedDateSet.has(cell.iso);
                  const isToday = cell.iso === todayIso;
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handleDatePointerDown(cell.iso);
                      }}
                      onPointerEnter={() => handleDatePointerEnter(cell.iso)}
                      className={`h-9 rounded-lg border text-[13px] tabular-nums transition-all cursor-pointer flex items-center justify-center ${
                        isSelected
                          ? 'bg-[#DF7373] border-[#C05252] text-white font-bold shadow-sm'
                          : isToday
                          ? 'bg-[#FAE8E8] border-[#F08B8B] text-[#C05252] font-bold hover:bg-[#F5D6D6]'
                          : 'bg-white border-[#E8E2D8] text-[#1E1917] font-medium hover:border-[#F08B8B] hover:bg-[#FFF9F8]'
                      }`}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>

              {/* Quick Actions & Selected Dates Chips */}
              <div className="pt-2 border-t border-[#E8E2D8] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCalYear(todayRef.getFullYear());
                        setCalMonth(todayRef.getMonth());
                        setSelectedDates(getDefaultNextDays(5));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#E8E2D8] hover:border-[#F08B8B] text-[11px] font-semibold text-[#5B524B] cursor-pointer"
                    >
                      {t('scheduler.quickNext5')}
                    </button>
                    {selectedDates.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedDates([])}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#E8E2D8] hover:border-[#F08B8B] text-[11px] font-semibold text-[#C05252] cursor-pointer"
                      >
                        {t('scheduler.clearDates')}
                      </button>
                    )}
                  </div>
                </div>

                {selectedDates.length === 0 ? (
                  <p className="text-[12px] text-[#C05252] font-semibold">{t('scheduler.noDatesSelected')}</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-[84px] overflow-y-auto pr-0.5">
                    {selectedDates.map((iso) => (
                      <span
                        key={iso}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-[#F08B8B]/70 text-[11px] font-semibold text-[#1E1917] tabular-nums"
                      >
                        {formatFullDateWithWeekday(iso, lang)}
                        <button
                          type="button"
                          onClick={() => setSelectedDates((prev) => prev.filter((d) => d !== iso))}
                          aria-label={`Remove ${iso}`}
                          className="text-[#8A8078] hover:text-[#C05252] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Time Window Selector (No earlier than / No later than) */}
          <div>
            <label className="flex items-center gap-1.5 text-[13px] font-bold text-[#1E1917] mb-2">
              <Clock className="w-4 h-4 text-[#DF7373]" />
              {t('scheduler.timeRangeLabel')}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-[11px] font-semibold text-[#6E665E] mb-1">
                  {t('scheduler.earliestTime')}
                </span>
                <select
                  value={startHour}
                  onChange={(e) => {
                    const nextStart = Number(e.target.value);
                    setStartHour(nextStart);
                    if (endHour <= nextStart) {
                      setEndHour(Math.min(23, nextStart + 1));
                    }
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] px-3 text-[13px] font-semibold text-[#1E1917] tabular-nums cursor-pointer"
                >
                  {Array.from({ length: 15 }, (_, idx) => 8 + idx).map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-[11px] font-semibold text-[#6E665E] mb-1">
                  {t('scheduler.latestTime')}
                </span>
                <select
                  value={endHour}
                  onChange={(e) => setEndHour(Number(e.target.value))}
                  className="w-full min-h-[40px] rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] px-3 text-[13px] font-semibold text-[#1E1917] tabular-nums cursor-pointer"
                >
                  {Array.from({ length: 23 - startHour }, (_, idx) => startHour + 1 + idx).map((h) => (
                    <option key={h} value={h}>
                      {String(h).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-bold text-[#1E1917] mb-2">
              {t('course.prefMeetingType')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['online', 'in_person', 'hybrid'] as MeetingFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setNewType(fmt)}
                  className={`min-h-[42px] rounded-xl border text-[13px] font-semibold cursor-pointer ${
                    newType === fmt
                      ? 'bg-[#FAE8E8] border-[#F08B8B] text-[#C05252]'
                      : 'bg-[#FAF7F2] border-[#E8E2D8] text-[#1E1917]'
                  }`}
                >
                  {fmt === 'online'
                    ? t('course.meetingOnline')
                    : fmt === 'in_person'
                    ? t('course.meetingInPerson')
                    : t('course.meetingHybrid')}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <SecondaryButton type="button" onClick={() => setNewOpen(false)} className="flex-1">
              {t('common.cancel')}
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={!newTitle.trim() || selectedDates.length === 0} className="flex-1">
              {t('scheduler.createPollBtn')}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};

/** F3.4: Anonymous Midterm Pulse Check (/teams/:teamId/pulse-check) */
export const MidtermPulsePage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const { db, currentUser, submitPulseCheck, pushToast } = useApp();
  const { t } = useI18n();

  const team = teamId ? db.teams[teamId] : undefined;
  const campaign = team ? db.pulseCampaigns[team.teamId] : undefined;
  const alreadySubmitted = Boolean(
    campaign && currentUser && campaign.submittedUserIds.includes(currentUser.userId)
  );

  const [progress, setProgress] = useState<'on_track' | 'slightly_delayed' | 'seriously_delayed'>('on_track');
  const [comm, setComm] = useState<'very_smooth' | 'still_adjusting' | 'difficulties'>('very_smooth');
  const [suggestion, setSuggestion] = useState('');

  if (!team || !currentUser) return null;

  const responseCount = campaign?.responses.length || 0;
  const threshold = campaign?.aggregationThreshold || 3;
  const unlocked = responseCount >= threshold;

  const thermometerStatus = useMemo(() => {
    if (!campaign || !unlocked) return null;
    const score = campaign.responses.reduce((acc, r) => {
      const p = r.progressResponse === 'on_track' ? 2 : r.progressResponse === 'slightly_delayed' ? 1 : 0;
      const c = r.communicationResponse === 'very_smooth' ? 2 : r.communicationResponse === 'still_adjusting' ? 1 : 0;
      return acc + p + c;
    }, 0);
    const avg = score / campaign.responses.length;
    if (avg >= 3) return { label: t('pulse.statusSmooth'), cls: 'bg-[#EAF7EE] text-[#226B36] border-[#BDE4C9]' };
    if (avg >= 1.8) return { label: t('pulse.statusAdjust'), cls: 'bg-[#FFF5E6] text-[#B86A00] border-[#F5D7A8]' };
    return { label: t('pulse.statusTalk'), cls: 'bg-[#FDF1F1] text-[#B93838] border-[#F2C6C6]' };
  }, [campaign, unlocked, t]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitPulseCheck(team.teamId, {
      progressResponse: progress,
      communicationResponse: comm,
      optionalSuggestion: suggestion,
    });
    if (res.ok) {
      const bonus = res.data?.pointsAwarded || 0;
      pushToast(
        bonus > 0 ? `${t('pulse.thanks')} +${bonus} DP` : t('pulse.thanks'),
        'success'
      );
    }
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <PageHeader backTo={`/teams/${team.teamId}/chat`} title={t('pulse.title')} />

      <Card className="space-y-3">
        <p className="text-[14px] text-[#6E665E] leading-relaxed">{t('pulse.subtitle')}</p>
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FBF2DF] border border-[#F2DCAD] text-[#8A530B] text-[12px] font-semibold leading-relaxed">
          <Coins className="w-4 h-4 shrink-0 mt-0.5 text-[#C87A14]" />
          <span>{t('pulse.rewardNotice')}</span>
        </div>
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#EAF7EE] text-[#226B36] text-[12px] leading-relaxed">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t('pulse.privacyNote')}</span>
        </div>
      </Card>

      {/* Anonymous Form or Thank-You State */}
      {alreadySubmitted ? (
        <Card className="text-center py-8 space-y-2">
          <div className="w-12 h-12 rounded-full bg-[#EAF7EE] text-[#33994D] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="text-[18px] font-bold text-[#1E1917]">{t('pulse.thanks')}</h2>
          <p className="text-[13px] text-[#6E665E]">{t('pulse.thanksDesc')}</p>
        </Card>
      ) : (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[14px] font-bold text-[#1E1917] mb-2.5">{t('pulse.q1')}</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['on_track', 'slightly_delayed', 'seriously_delayed'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setProgress(opt)}
                    className={`min-h-[46px] px-3 py-2.5 rounded-xl border text-[13px] font-semibold cursor-pointer ${
                      progress === opt
                        ? 'bg-[#FAE8E8] border-[#F08B8B] text-[#C05252]'
                        : 'bg-[#FAF7F2] border-[#E8E2D8] text-[#1E1917]'
                    }`}
                  >
                    {t(`pulse.q1.${opt}`)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[14px] font-bold text-[#1E1917] mb-2.5">{t('pulse.q2')}</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['very_smooth', 'still_adjusting', 'difficulties'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setComm(opt)}
                    className={`min-h-[46px] px-3 py-2.5 rounded-xl border text-[13px] font-semibold cursor-pointer ${
                      comm === opt
                        ? 'bg-[#FAE8E8] border-[#F08B8B] text-[#C05252]'
                        : 'bg-[#FAF7F2] border-[#E8E2D8] text-[#1E1917]'
                    }`}
                  >
                    {t(`pulse.q2.${opt}`)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[14px] font-bold text-[#1E1917] mb-1.5">{t('pulse.q3')}</label>
              <textarea
                rows={3}
                value={suggestion}
                onChange={(e) => setSuggestion(e.target.value)}
                placeholder={t('pulse.q3Placeholder')}
                className="w-full rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none px-3.5 py-2.5 text-[14px]"
              />
            </div>

            <PrimaryButton fullWidth type="submit">
              {t('pulse.submit')}
            </PrimaryButton>
          </form>
        </Card>
      )}

      {/* Team Collaboration Thermometer (privacy-threshold gated) */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[16px] font-bold text-[#1E1917] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#C05252]" />
            {t('pulse.thermometerTitle')}
          </h3>
          <span className="text-[12px] font-bold text-[#6E665E] tabular-nums">
            {responseCount}/{threshold}
          </span>
        </div>

        {!unlocked ? (
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[13px] text-[#6E665E]">
            {t('pulse.thresholdWaiting', { current: responseCount, threshold })}
          </div>
        ) : (
          <div className="space-y-3">
            {thermometerStatus && (
              <div className={`p-4 rounded-xl border font-bold text-[15px] text-center ${thermometerStatus.cls}`}>
                {thermometerStatus.label}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8]">
                <p className="text-[12px] text-[#6E665E]">{t('pulse.q1.on_track')}</p>
                <p className="text-[20px] font-bold text-[#1E1917] tabular-nums mt-0.5">
                  {Math.round(
                    ((campaign?.responses.filter((r) => r.progressResponse === 'on_track').length || 0) /
                      responseCount) *
                      100
                  )}
                  %
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8]">
                <p className="text-[12px] text-[#6E665E]">{t('pulse.q2.very_smooth')}</p>
                <p className="text-[20px] font-bold text-[#1E1917] tabular-nums mt-0.5">
                  {Math.round(
                    ((campaign?.responses.filter((r) => r.communicationResponse === 'very_smooth').length || 0) /
                      responseCount) *
                      100
                  )}
                  %
                </p>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
