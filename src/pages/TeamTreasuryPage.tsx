import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Coffee,
  Coins,
  Gift,
  Lock,
  QrCode,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n/I18nContext';
import { TEAM_TREASURY_PERKS } from '../services/battleEngine';
import { CafePerksModal } from './CollaborationPages';
import {
  Card,
  EmptyState,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
} from '../components/ui/Primitives';

export const TeamTreasuryPage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    getConfirmedMembers,
    getTeamTreasury,
    redeemTeamTreasuryPerk,
    redeemCoupon,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const [perksOpen, setPerksOpen] = useState(false);

  const team = teamId ? db.teams[teamId] : undefined;
  const members = team ? getConfirmedMembers(team.teamId) : [];
  const myMember = currentUser
    ? members.find((m) => m.user.userId === currentUser.userId)
    : undefined;

  if (!team || !currentUser || !myMember) {
    return (
      <div className="space-y-4">
        <PageHeader backTo="/my-teams" title={t('treasury.title')} />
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

  const treasury = getTeamTreasury(team.teamId);
  const userCoupons = db.coupons[currentUser.userId] || [];
  const firstMeetingCoupon = userCoupons.find((c) => c.couponId.startsWith('cpn_aptcafe_'));

  const handleRedeem = (perkId: string, title: string) => {
    const res = redeemTeamTreasuryPerk(team.teamId, perkId);
    if (!res.ok) {
      pushToast(
        lang === 'zh-TW' ? '小組公點數餘額不足，無法兌換此使用券。' : 'Insufficient Team Shared DP balance.',
        'error'
      );
      return;
    }
    pushToast(t('treasury.redeemSuccess', { title }), 'success');
  };

  return (
    <div className="space-y-5 max-w-2xl mx-auto pb-8">
      <PageHeader
        backTo={`/teams/${team.teamId}/chat`}
        backLabel={t('treasury.backToChat')}
        title={t('treasury.title')}
        rightSlot={
          <SecondaryButton
            type="button"
            onClick={() => setPerksOpen(true)}
            className="!min-h-[38px] !py-1.5 !px-3 !text-[12px]"
          >
            <Coffee className="w-4 h-4 text-[#C05252]" />
            <span>{t('perks.title')}</span>
          </SecondaryButton>
        }
      />

      {/* Balance & Collective Ownership Summary */}
      <Card className="space-y-4">
        <p className="text-[13px] font-bold text-[#6E665E]">{team.teamName}</p>
        <div className="grid grid-cols-2 gap-3 tabular-nums">
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-1">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#6E665E]">
              <Coins className="w-4 h-4 text-[#C05252] shrink-0" />
              <span>{t('treasury.balanceLabel')}</span>
            </div>
            <p className="text-[28px] font-bold text-[#1E1917] leading-tight">
              {t('treasury.pointsUnit', { pts: treasury.balance })}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-1">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#6E665E]">
              <ArrowDownLeft className="w-4 h-4 text-[#226B36] shrink-0" />
              <span>{t('treasury.totalContribLabel')}</span>
            </div>
            <p className="text-[28px] font-bold text-[#226B36] leading-tight">
              {t('treasury.pointsUnit', { pts: treasury.totalBattleContributions })}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F6EEE0] text-[#5B524B] text-[12px] leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-[#C05252] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold text-[#1E1917]">{t('treasury.platformCutLabel')}</p>
            <p>{t('treasury.subtitle')}</p>
          </div>
        </div>
      </Card>

      {/* First In-Person Meeting Team Welcome Voucher (Apt. Cafe 10% Off) */}
      {firstMeetingCoupon && (
        <Card className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold text-[#1E1917] flex items-center gap-2">
              <Coffee className="w-4 h-4 text-[#C05252]" />
              <span>
                {lang === 'zh-TW' ? '小組專屬見面禮（合作福利）' : 'Team Welcome Voucher (Partner Perk)'}
              </span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FAE8E8] text-[#C05252] text-[11px] font-bold">
              {lang === 'zh-TW' ? firstMeetingCoupon.discountLabelZh : firstMeetingCoupon.discountLabelEn}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-3">
            <div>
              <p className="text-[11px] font-bold text-[#C05252]">
                {lang === 'zh-TW' ? firstMeetingCoupon.merchantNameZh : firstMeetingCoupon.merchantNameEn}
              </p>
              <h3 className="text-[15px] font-bold text-[#1E1917] mt-0.5">
                {lang === 'zh-TW' ? firstMeetingCoupon.titleZh : firstMeetingCoupon.titleEn}
              </h3>
              <p className="text-[12px] text-[#6E665E] mt-1 leading-relaxed">
                {lang === 'zh-TW' ? firstMeetingCoupon.rulesZh : firstMeetingCoupon.rulesEn}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-dashed border-[#D5CBBF]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#FAF7F2] flex items-center justify-center text-[#1E1917] shrink-0">
                  <QrCode className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-mono font-bold text-[#1E1917] tracking-wider truncate">
                    {firstMeetingCoupon.redemptionCode}
                  </p>
                  <p className="text-[11px] text-[#736B63]">
                    {t('perks.validUntil', { date: firstMeetingCoupon.expirationAt })}
                  </p>
                </div>
              </div>
              {firstMeetingCoupon.status === 'REDEEMED' ? (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EAF7EE] text-[#226B36] text-[12px] font-bold shrink-0">
                  <Check className="w-3.5 h-3.5" />
                  {t('perks.redeemed')}
                </span>
              ) : (
                <PrimaryButton
                  type="button"
                  className="!min-h-[38px] !py-1.5 !px-3.5 !text-[12px] shrink-0"
                  onClick={() => {
                    const res = redeemCoupon(firstMeetingCoupon.couponId);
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
        </Card>
      )}

      {/* Redeemable Team Perks */}
      <Card className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-[#1E1917] flex items-center gap-2">
            <Gift className="w-4 h-4 text-[#C05252]" />
            <span>{t('treasury.perksTitle')}</span>
          </h2>
          <span className="text-[12px] font-semibold text-[#6E665E] tabular-nums">
            {t('treasury.pointsUnit', { pts: treasury.balance })}
          </span>
        </div>

        <div className="space-y-3">
          {TEAM_TREASURY_PERKS.map((perk) => {
            const title = lang === 'zh-TW' ? perk.titleZh : perk.titleEn;
            const merchant = lang === 'zh-TW' ? perk.merchantZh : perk.merchantEn;
            const desc = lang === 'zh-TW' ? perk.descZh : perk.descEn;
            const discount = lang === 'zh-TW' ? perk.discountZh : perk.discountEn;
            const canAfford = treasury.balance >= perk.cost;
            const diff = Math.max(0, perk.cost - treasury.balance);

            return (
              <div
                key={perk.perkId}
                className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[11px] font-bold text-[#C05252]">
                      {merchant} · {discount}
                    </p>
                    <h3 className="text-[14px] font-bold text-[#1E1917] leading-snug">{title}</h3>
                  </div>
                  <span className="text-[13px] font-bold text-[#1E1917] tabular-nums shrink-0">
                    {t('treasury.pointsUnit', { pts: perk.cost })}
                  </span>
                </div>

                <p className="text-[12px] text-[#6E665E] leading-relaxed">{desc}</p>

                <div className="pt-1 flex items-center justify-between gap-2">
                  {canAfford ? (
                    <PrimaryButton
                      type="button"
                      onClick={() => handleRedeem(perk.perkId, title)}
                      className="!min-h-[40px] !py-2 !px-4 !text-[13px]"
                    >
                      {t('treasury.redeemBtn', { cost: perk.cost })}
                    </PrimaryButton>
                  ) : (
                    <p className="text-[12px] font-semibold text-[#736B63] tabular-nums">
                      {t('treasury.insufficientBalance', { diff })}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Transaction Ledger */}
      <Card className="space-y-3.5">
        <h2 className="text-[16px] font-bold text-[#1E1917]">{t('treasury.ledgerTitle')}</h2>

        {treasury.transactions.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[13px] text-[#6E665E] leading-relaxed">
            {t('treasury.ledgerEmpty')}
          </div>
        ) : (
          <div className="divide-y divide-[#F1ECE4]">
            {treasury.transactions.map((tx) => {
              const isPositive = tx.amount > 0;
              const typeLabel =
                tx.type === 'BATTLE_CONTRIBUTION'
                  ? t('treasury.typeBattle')
                  : tx.type === 'PERK_REDEMPTION'
                  ? t('treasury.typePerk')
                  : t('treasury.typeRefund');

              const timeLabel = new Date(tx.createdAt).toLocaleString(
                lang === 'zh-TW' ? 'zh-TW' : 'en-US',
                { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
              );

              return (
                <div
                  key={tx.txId}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        tx.type === 'BATTLE_CONTRIBUTION'
                          ? 'bg-[#EAF7EE] text-[#226B36]'
                          : tx.type === 'PERK_REDEMPTION'
                          ? 'bg-[#FAE8E8] text-[#C05252]'
                          : 'bg-[#F6EEE0] text-[#6E665E]'
                      }`}
                    >
                      {tx.type === 'BATTLE_CONTRIBUTION' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : tx.type === 'PERK_REDEMPTION' ? (
                        <ArrowUpRight className="w-4 h-4" />
                      ) : (
                        <RotateCcw className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-[#1E1917]">{typeLabel}</p>
                      <p className="text-[12px] text-[#6E665E] leading-snug">
                        {lang === 'zh-TW' ? tx.descriptionZh : tx.descriptionEn}
                      </p>
                      <p className="text-[11px] text-[#8A8078] mt-0.5 tabular-nums">{timeLabel}</p>
                    </div>
                  </div>

                  <span
                    className={`text-[14px] font-bold tabular-nums shrink-0 ${
                      isPositive ? 'text-[#226B36]' : 'text-[#C05252]'
                    }`}
                  >
                    {isPositive ? '+' : ''}
                    {tx.amount} DP
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <CafePerksModal open={perksOpen} onClose={() => setPerksOpen(false)} />
    </div>
  );
};
