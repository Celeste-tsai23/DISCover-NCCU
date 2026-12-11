import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Check,
  Coffee,
  Coins,
  Copy,
  Download,
  ExternalLink,
  Gift,
  LogOut,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { getUserMemberCode, useApp } from '../context/AppContext';
import { useI18n } from '../i18n/I18nContext';
import { DISC_ARCHETYPES } from '../data/discQuestions';
import {
  getAcademicYearLabel,
  getBadgeLabel,
  getDepartmentLabel,
  getSkillLabel,
} from '../data/skills';
import { MascotAvatar } from '../components/MascotIllustration';
import { CafePerksModal } from './CollaborationPages';
import { TopUpDPModal } from '../components/wallet/TopUpDPModal';
import {
  Card,
  DISCBadge,
  DangerButton,
  LanguageSwitcher,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SkillChip,
} from '../components/ui/Primitives';

/** Profile & Settings Hub (/profile) */
export const ProfileHubPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    currentProfile,
    getMyDPTransactions,
    logout,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();
  const [perksOpen, setPerksOpen] = useState(false);
  const [perksInitialTab, setPerksInitialTab] = useState<'vouchers' | 'store'>('vouchers');
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [idCopied, setIdCopied] = useState(false);

  if (!currentUser || !currentProfile) return null;

  const memberCode = getUserMemberCode(currentUser);
  const myPassports = Object.values(db.passports).filter((p) => p.userId === currentUser.userId);
  const discMeta = currentProfile.primaryDISC ? DISC_ARCHETYPES[currentProfile.primaryDISC] : null;

  const handleCopyMemberId = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(memberCode).catch(() => {});
    }
    setIdCopied(true);
    pushToast(
      lang === 'zh-TW'
        ? `已複製組員 ID：${memberCode}`
        : `Copied Member ID: ${memberCode}`,
      'success'
    );
    setTimeout(() => setIdCopied(false), 2000);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: {
        fullName: currentUser.fullName,
        email: currentUser.email,
        department: currentUser.department,
        academicYear: currentUser.academicYear,
        anonymousId: currentUser.anonymousId,
        points: currentUser.points,
      },
      profile: currentProfile,
      assessment: db.assessments[currentUser.userId] || null,
      passports: myPassports,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DISCover_NCCU_Data_${currentUser.anonymousId.replace(/[^A-Za-z0-9]/g, '')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(t('profile.exportedMsg'), 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t('profile.hubTitle')} rightSlot={<LanguageSwitcher compact />} />

      {/* Identity Header Card */}
      <Card className="bg-gradient-to-br from-[#FAE8E8]/55 to-white space-y-4">
        {/* Top Member ID Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white/90 border border-[#F08B8B]/40">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-[12px] font-bold text-[#6E665E]">
              {lang === 'zh-TW' ? '我的組員 ID' : 'My Member ID'}
            </span>
            <span className="px-2.5 py-0.5 rounded-lg bg-[#FAE8E8] text-[#C05252] text-[14px] font-extrabold tracking-wider tabular-nums">
              {memberCode}
            </span>
            <span className="text-[11px] text-[#736B63]">
              {lang === 'zh-TW'
                ? '（登記已有組別時提供給組長輸入）'
                : '(Share with your leader when registering an existing team)'}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyMemberId}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] hover:bg-[#FAE8E8] border border-[#E8E2D8] text-[12px] font-bold text-[#1E1917] transition-colors cursor-pointer shrink-0"
          >
            {idCopied ? (
              <Check className="w-3.5 h-3.5 text-[#33994D]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#C05252]" />
            )}
            <span>{idCopied ? (lang === 'zh-TW' ? '已複製' : 'Copied') : lang === 'zh-TW' ? '複製 ID' : 'Copy ID'}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <MascotAvatar type={currentProfile.primaryDISC} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[22px] font-bold text-[#1E1917]">{currentUser.fullName}</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E8E2D8] text-[12px] font-bold text-[#6E665E]">
                  {currentUser.anonymousId}
                </span>
              </div>
              <p className="text-[13px] text-[#6E665E] mt-0.5">
                {getDepartmentLabel(currentProfile.department, lang)} ·{' '}
                {getAcademicYearLabel(currentProfile.academicYear, lang)}
              </p>
              <p className="text-[12px] text-[#736B63] mt-0.5">{currentUser.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {currentProfile.primaryDISC && <DISCBadge type={currentProfile.primaryDISC} showFullTitle size="md" />}
          </div>
        </div>
      </Card>

      {/* My DP Wallet Card */}
      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-bold text-[#1E1917] flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#C87A14]" />
              {t('dp.walletTitle')}
            </h3>
            <p className="text-[28px] font-extrabold text-[#1E1917] tabular-nums leading-tight mt-1">
              {currentUser.points} DP
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PrimaryButton
              type="button"
              onClick={() => setTopUpOpen(true)}
              className="!min-h-[42px] !py-2 !px-4 !text-[13px]"
            >
              <PlusCircle className="w-4 h-4" />
              {t('dp.topUpBtn')}
            </PrimaryButton>
            <SecondaryButton
              type="button"
              onClick={() => {
                setPerksInitialTab('store');
                setPerksOpen(true);
              }}
              className="!min-h-[42px] !py-2 !px-4 !text-[13px]"
            >
              <Gift className="w-4 h-4 text-[#C05252]" />
              {t('dp.personalStoreTitle')}
            </SecondaryButton>
          </div>
        </div>

        {/* Earn & Use Quick Guide */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-1.5">
            <p className="font-bold text-[#226B36]">{t('dp.earnRulesTitle')}</p>
            <ul className="space-y-1 text-[#5B524B] list-disc pl-4">
              <li>{t('dp.earnRule1')}</li>
              <li>{t('dp.earnRule2')}</li>
              <li>{t('dp.earnRule3')}</li>
            </ul>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-1.5">
            <p className="font-bold text-[#C05252]">{t('dp.useRulesTitle')}</p>
            <ul className="space-y-1 text-[#5B524B] list-disc pl-4">
              <li>{t('dp.useRule1')}</li>
              <li>{t('dp.useRule2')}</li>
              <li>{t('dp.useRule3')}</li>
            </ul>
          </div>
        </div>

        {/* Recent DP Activity Ledger */}
        <div className="space-y-2">
          <p className="text-[13px] font-bold text-[#1E1917]">{t('dp.ledgerTitle')}</p>
          {getMyDPTransactions().length === 0 ? (
            <p className="text-[12px] text-[#736B63]">{t('dp.ledgerEmpty')}</p>
          ) : (
            <div className="divide-y divide-[#F1ECE4] rounded-2xl border border-[#E8E2D8] bg-[#FAF7F2] px-3.5">
              {getMyDPTransactions()
                .slice(0, 6)
                .map((tx) => {
                  const positive = tx.amount > 0;
                  return (
                    <div key={tx.txId} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            positive
                              ? 'bg-[#EAF7EE] text-[#226B36]'
                              : 'bg-[#FAE8E8] text-[#C05252]'
                          }`}
                        >
                          {positive ? (
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          )}
                        </span>
                        <span className="text-[12px] text-[#1E1917] truncate">
                          {lang === 'zh-TW' ? tx.descriptionZh : tx.descriptionEn}
                        </span>
                      </div>
                      <span
                        className={`text-[13px] font-bold tabular-nums shrink-0 ${
                          positive ? 'text-[#226B36]' : 'text-[#C05252]'
                        }`}
                      >
                        {positive ? '+' : ''}
                        {tx.amount} DP
                      </span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* DISC Teaming Archetype */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[16px] font-bold text-[#1E1917] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C05252]" />
              {t('profile.discSection')}
            </h3>
          </div>

          {discMeta ? (
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-2">
              <p className="text-[15px] font-bold text-[#1E1917]">
                {discMeta.type}-{lang === 'zh-TW' ? discMeta.animalZh : discMeta.animalEn} ·{' '}
                {lang === 'zh-TW' ? discMeta.titleZh : discMeta.titleEn}
              </p>
              <p className="text-[13px] text-[#6E665E] leading-relaxed">
                {lang === 'zh-TW' ? discMeta.strengthZh : discMeta.strengthEn}
              </p>
            </div>
          ) : null}

          <PrimaryButton fullWidth type="button" onClick={() => navigate('/assessment/results')}>
            {t('assessment.results')}
          </PrimaryButton>
        </Card>

        {/* Campus Cafe Perks (Apt. Cafe) */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[16px] font-bold text-[#1E1917] flex items-center gap-2">
              <Coffee className="w-4 h-4 text-[#C05252]" />
              {t('profile.pointsPerksSection')}
            </h3>
            <span className="px-3 py-1 rounded-full bg-[#EAF7EE] text-[#226B36] text-[12px] font-bold">
              {t('profile.pointsBalance')}
            </span>
          </div>
          <p className="text-[13px] text-[#6E665E] leading-relaxed">{t('chat.toolPerksDesc')}</p>
          <SecondaryButton
            fullWidth
            type="button"
            onClick={() => {
              setPerksInitialTab('vouchers');
              setPerksOpen(true);
            }}
          >
            <Coffee className="w-4 h-4 text-[#C05252]" />
            {t('perks.title')}
          </SecondaryButton>
        </Card>

        {/* Skills & Portfolio */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[16px] font-bold text-[#1E1917] flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#2E73BF]" />
              {t('profile.skillsSection')}
            </h3>
            <SecondaryButton
              type="button"
              className="!min-h-[36px] !py-1 !px-3 !text-[12px]"
              onClick={() => navigate('/profile/skills')}
            >
              {t('common.edit')}
            </SecondaryButton>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {Array.from(
              new Set([
                ...currentProfile.topSkillIds,
                ...currentProfile.hardSkillIds,
                ...currentProfile.softSkillIds,
              ])
            ).map((sid) => (
              <SkillChip
                key={sid}
                label={getSkillLabel(sid, lang, currentProfile.customSkills)}
                selected={currentProfile.topSkillIds.includes(sid)}
              />
            ))}
          </div>

          {currentProfile.languageCertificates.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {currentProfile.languageCertificates.map((lc) => (
                <span
                  key={lc.id}
                  className="px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-[#E8E2D8] text-[11px] font-semibold text-[#6E665E]"
                >
                  {lc.label} · {t('common.selfReported')}
                </span>
              ))}
            </div>
          )}

          {currentProfile.portfolioLinks.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {currentProfile.portfolioLinks.map((pl) => (
                <a
                  key={pl.id}
                  href={pl.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[12px] font-bold text-[#2E73BF] hover:border-[#2E73BF]"
                >
                  <span className="truncate">{pl.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </Card>

        {/* Positive Badges & Digital Project Passports */}
        <Card className="space-y-4">
          <h3 className="text-[16px] font-bold text-[#1E1917] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#33994D]" />
            {t('profile.passportsSection')}
          </h3>

          {currentProfile.positiveBadges.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {currentProfile.positiveBadges.map((b) => (
                <span
                  key={b.badgeId}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF7EE] text-[#226B36] text-[11px] font-bold"
                >
                  <Award className="w-3.5 h-3.5" />
                  {getBadgeLabel(b.badgeId, lang)} ×{b.count}
                </span>
              ))}
            </div>
          )}

          {myPassports.length === 0 ? (
            <p className="text-[13px] text-[#6E665E]">
              {lang === 'zh-TW'
                ? '完成期末互評後，你的數位專案徽章將自動出現在這裡。'
                : 'Your Digital Project Badges will appear here after completing peer review.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {myPassports.map((p) => {
                const c = db.courses[p.courseId];
                return (
                  <button
                    key={p.passportId}
                    type="button"
                    onClick={() => navigate(`/passport/${p.passportId}`)}
                    className="w-full text-left p-3.5 rounded-xl bg-[#FAF7F2] hover:bg-[#FAE8E8]/60 border border-[#E8E2D8] hover:border-[#F08B8B] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[14px] font-bold text-[#1E1917]">
                        {lang === 'zh-TW' ? p.projectTitleZh : p.projectTitleEn}
                      </p>
                      <span className="text-[11px] font-bold text-[#C05252]">{t('common.view')} →</span>
                    </div>
                    <p className="text-[12px] text-[#6E665E] mt-0.5">
                      {c ? `${c.courseCode} · ${lang === 'zh-TW' ? c.courseNameZh : c.courseNameEn}` : p.courseId} ·{' '}
                      {p.completionDate}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Privacy & Account Settings */}
      <Card className="space-y-4">
        <h3 className="text-[16px] font-bold text-[#1E1917] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#6B28C7]" />
          {t('profile.settingsSection')}
        </h3>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <span className="text-[13px] font-semibold text-[#6E665E]">{t('profile.languageLabel')}</span>
            <LanguageSwitcher />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SecondaryButton type="button" onClick={handleExportJson}>
              <Download className="w-4 h-4" />
              {t('profile.exportData')}
            </SecondaryButton>
            <DangerButton
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              <LogOut className="w-4 h-4" />
              {t('auth.logout')}
            </DangerButton>
          </div>
        </div>
      </Card>

      <CafePerksModal
        open={perksOpen}
        onClose={() => setPerksOpen(false)}
        initialTab={perksInitialTab}
      />
      <TopUpDPModal open={topUpOpen} onClose={() => setTopUpOpen(false)} />
    </div>
  );
};
