import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Clock,
  GripVertical,
  Info,
  Sparkles,
} from 'lucide-react';
import { DISCType } from '../types';
import { DISC_ARCHETYPES, DISC_QUESTIONS } from '../data/discQuestions';
import { QUICK_DISC_QUESTION_IDS } from '../services/discScoring';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n/I18nContext';
import { DISCQuadrantHero, MascotArtwork } from '../components/MascotIllustration';
import {
  Card,
  DISCBadge,
  LanguageSwitcher,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
} from '../components/ui/Primitives';

/** B1: Profile Setup (/onboarding) */
export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { db, currentUser } = useApp();
  const { t } = useI18n();

  const existingDraft = currentUser ? db.assessmentDrafts[currentUser.userId] : undefined;
  const answeredCount = existingDraft ? Object.keys(existingDraft.answers).length : 0;

  return (
    <div className="py-2">
      <PageHeader backTo="/login" rightSlot={<LanguageSwitcher compact />} />

      <div className="mb-6">
        <h1 className="text-[24px] font-bold text-[#1E1917]">{t('profile.setup')}</h1>
        <p className="text-[14px] text-[#6E665E] mt-2 leading-relaxed">{t('profile.setupDesc')}</p>
      </div>

      <Card className="p-5 space-y-4">
        <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8]">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h2 className="text-[15px] font-bold text-[#1E1917]">{t('profile.step1Title')}</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FAE8E8] text-[#C05252] text-[11px] font-semibold whitespace-nowrap">
              {t('profile.step1Time')}
            </span>
          </div>
          <p className="text-[13px] text-[#6E665E] leading-relaxed">{t('profile.step1Desc')}</p>
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8]">
          <h2 className="text-[15px] font-bold text-[#1E1917] mb-1.5">{t('profile.step2Title')}</h2>
          <p className="text-[13px] text-[#6E665E] leading-relaxed">{t('profile.step2Desc')}</p>
        </div>

        <div className="pt-2 space-y-2.5">
          {answeredCount > 0 ? (
            <PrimaryButton
              fullWidth
              type="button"
              onClick={() => navigate(`/assessment/${(existingDraft?.currentQuestionIndex ?? 0) + 1}`)}
            >
              <span>{t('assessment.resume', { num: (existingDraft?.currentQuestionIndex ?? 0) + 1 })}</span>
              <ArrowRight className="w-4 h-4" />
            </PrimaryButton>
          ) : (
            <PrimaryButton fullWidth type="button" onClick={() => navigate('/assessment/intro')}>
              <span>{t('assessment.start')}</span>
              <ArrowRight className="w-4 h-4" />
            </PrimaryButton>
          )}
        </div>
      </Card>
    </div>
  );
};

/** B2: DISC Introduction (/assessment/intro) */
export const AssessmentIntroPage: React.FC = () => {
  const navigate = useNavigate();
  const { getOrInitAssessmentDraft, updateAssessmentDraft, quickDemoMode, setQuickDemoMode } = useApp();
  const { lang, t } = useI18n();

  const handleStart = () => {
    getOrInitAssessmentDraft();
    updateAssessmentDraft((d) => ({ ...d, currentQuestionIndex: 0 }));
    navigate('/assessment/1');
  };

  return (
    <div className="py-2">
      <PageHeader backTo="/onboarding" rightSlot={<LanguageSwitcher compact />} />

      <h1 className="text-[24px] font-bold text-[#1E1917] mb-4">{t('assessment.introTitle')}</h1>

      <DISCQuadrantHero className="mb-5" />

      <Card className="p-5 space-y-4">
        {/* Quick 3-Question Demo vs Full 24-Question Mode Selector */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#F6EEE0] border border-[#E8E2D8]">
          <button
            type="button"
            onClick={() => setQuickDemoMode(true)}
            className={`min-h-[42px] px-3 py-2 rounded-xl text-[13px] font-bold transition-all cursor-pointer ${
              quickDemoMode
                ? 'bg-white text-[#C05252] shadow-sm'
                : 'text-[#6E665E] hover:text-[#1E1917]'
            }`}
          >
            {lang === 'zh-TW' ? '快速體驗（3 題）' : 'Quick Tour (3Q)'}
          </button>
          <button
            type="button"
            onClick={() => setQuickDemoMode(false)}
            className={`min-h-[42px] px-3 py-2 rounded-xl text-[13px] font-bold transition-all cursor-pointer ${
              !quickDemoMode
                ? 'bg-white text-[#C05252] shadow-sm'
                : 'text-[#6E665E] hover:text-[#1E1917]'
            }`}
          >
            {lang === 'zh-TW' ? '完整測驗（24 題）' : 'Full Quiz (24Q)'}
          </button>
        </div>

        <p className="text-[14px] text-[#1E1917] leading-relaxed font-medium">
          {t('assessment.introBody')}
        </p>

        <div className="space-y-2 text-[13px] text-[#6E665E]">
          <p className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C05252] shrink-0" />
            <span>
              {quickDemoMode
                ? lang === 'zh-TW'
                  ? '快速體驗模式：僅需完成 3 題情境題，即可即時測出你的 DISC 動物類型！'
                  : 'Quick Tour Mode: Answer just 3 scenario questions to instantly reveal your DISC archetype!'
                : t('assessment.introMeta1')}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#C05252] shrink-0" />
            <span>
              {quickDemoMode
                ? lang === 'zh-TW'
                  ? '約 30 秒即可完成 · 依你的真實選擇計算結果'
                  : '~30 seconds · Calculated directly from your 3 choices'
                : t('assessment.introMeta2')}
            </span>
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] flex items-start gap-2.5 text-[12px] text-[#6E665E] leading-relaxed">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#736B63]" />
          <span>{t('assessment.introDisclaimer')}</span>
        </div>

        <PrimaryButton fullWidth type="button" onClick={handleStart}>
          <span>{t('assessment.beginBtn')}</span>
          <ArrowRight className="w-4 h-4" />
        </PrimaryButton>
      </Card>
    </div>
  );
};

/** B3: Interactive DISC Questionnaire (24Q Full or 3Q Quick Demo) (/assessment/:questionId) */
export const AssessmentQuestionPage: React.FC = () => {
  const { questionId } = useParams();
  const navigate = useNavigate();
  const { quickDemoMode, getOrInitAssessmentDraft, updateAssessmentDraft, completeDISCAssessment } = useApp();
  const { lang, t } = useI18n();

  const activeQuestions = useMemo(() => {
    if (!quickDemoMode) return DISC_QUESTIONS;
    return QUICK_DISC_QUESTION_IDS.map(
      (id) => DISC_QUESTIONS.find((q) => q.id === id) || DISC_QUESTIONS[0]
    );
  }, [quickDemoMode]);

  const totalQuestions = activeQuestions.length;
  const qNum = Math.min(totalQuestions, Math.max(1, parseInt(questionId || '1', 10) || 1));
  const question = activeQuestions[qNum - 1];
  const draft = getOrInitAssessmentDraft();

  const [error, setError] = useState('');
  const [calculating, setCalculating] = useState(false);

  // Sync currentQuestionIndex in draft
  useEffect(() => {
    setError('');
    if (draft.currentQuestionIndex !== qNum - 1) {
      updateAssessmentDraft((d) => ({ ...d, currentQuestionIndex: qNum - 1 }));
    }
  }, [qNum]);

  // Options for Q01-Q20 preserve saved shuffled order across language switches
  const singleOptions = useMemo(() => {
    if (question.type !== 'single') return [];
    const savedOrder = draft.optionOrders[question.id];
    if (!savedOrder) return question.options;
    return savedOrder
      .map((optId) => question.options.find((o) => o.optionId === optId))
      .filter((o): o is NonNullable<typeof o> => Boolean(o));
  }, [question, draft.optionOrders]);

  // Ranking order for Q21-Q24
  const rankingOrder: DISCType[] =
    draft.rankings[question.id] || ['D', 'I', 'S', 'C'];
  const rankingConfirmed = Boolean(draft.rankingConfirmed?.[question.id]);

  const selectedAnswer = draft.answers[question.id];

  const handleSelectSingle = (optionId: string, trait: DISCType) => {
    setError('');
    updateAssessmentDraft((d) => ({
      ...d,
      answers: { ...d.answers, [question.id]: { optionId, trait } },
    }));
  };

  const moveRankItem = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= rankingOrder.length) return;
    const next = [...rankingOrder];
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    setError('');
    updateAssessmentDraft((d) => ({
      ...d,
      rankings: { ...d.rankings, [question.id]: next },
      rankingConfirmed: { ...d.rankingConfirmed, [question.id]: true },
    }));
  };

  const confirmCurrentRanking = () => {
    setError('');
    updateAssessmentDraft((d) => ({
      ...d,
      rankings: { ...d.rankings, [question.id]: rankingOrder },
      rankingConfirmed: { ...d.rankingConfirmed, [question.id]: true },
    }));
  };

  const canContinue = question.type === 'single' ? Boolean(selectedAnswer) : rankingConfirmed;

  const handleNext = () => {
    if (!canContinue) {
      setError(t('assessment.incompleteError'));
      return;
    }
    if (qNum < totalQuestions) {
      navigate(`/assessment/${qNum + 1}`);
    } else {
      setCalculating(true);
      completeDISCAssessment({ quickMode: quickDemoMode });
      setTimeout(() => {
        navigate('/assessment/results');
      }, 550);
    }
  };

  const handlePrev = () => {
    if (qNum > 1) {
      navigate(`/assessment/${qNum - 1}`);
    } else {
      navigate('/assessment/intro');
    }
  };

  if (calculating) {
    return (
      <div className="min-h-[75dvh] flex flex-col items-center justify-center text-center px-6">
        <div className="flex items-center gap-2.5 mb-5">
          <span className="w-3.5 h-3.5 rounded-full bg-[#F08B8B] animate-bounce" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#F2C94C] animate-bounce [animation-delay:120ms]" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#2E73BF] animate-bounce [animation-delay:240ms]" />
        </div>
        <h2 className="text-[20px] font-bold text-[#1E1917]">{t('assessment.calculating')}</h2>
      </div>
    );
  }

  const progressPercent = Math.round((qNum / totalQuestions) * 100);

  return (
    <div className="py-2">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <button
          type="button"
          onClick={() => navigate('/assessment/intro')}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-full bg-[#F6EEE0] text-[13px] font-semibold text-[#1E1917] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('common.back')}</span>
        </button>
        <span className="text-[13px] font-bold text-[#6E665E] tabular-nums">
          {t('assessment.progress', { current: qNum, total: totalQuestions })}
        </span>
        <LanguageSwitcher compact />
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2.5 rounded-full bg-[#E8E2D8] overflow-hidden mb-6">
        <div
          className="h-full rounded-full bg-[#F08B8B] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Question Context */}
      <div className="mb-5">
        <p className="text-[12px] font-semibold text-[#C05252] mb-1">
          {lang === 'zh-TW' ? `${question.categoryZh} · ${question.topicZh}` : `${question.categoryEn} · ${question.topicEn}`}
        </p>
        <h1 className="text-[21px] sm:text-[22px] font-bold text-[#1E1917] leading-snug">
          {qNum}. {lang === 'zh-TW' ? question.promptZh : question.promptEn}
        </h1>
      </div>

      {/* Single Choice (Q01-Q20) */}
      {question.type === 'single' ? (
        <div className="space-y-3">
          {singleOptions.map((opt) => {
            const isSelected = selectedAnswer?.optionId === opt.optionId;
            return (
              <button
                key={opt.optionId}
                type="button"
                onClick={() => handleSelectSingle(opt.optionId, opt.trait)}
                className={`w-full text-left p-4 sm:p-5 rounded-[16px] border-2 transition-all cursor-pointer flex items-center justify-between gap-3 shadow-card ${
                  isSelected
                    ? 'bg-[#FAE8E8] border-[#F08B8B] text-[#C05252]'
                    : 'bg-white border-transparent hover:border-[#E8E2D8] text-[#1E1917]'
                }`}
              >
                <span className="text-[15px] font-medium leading-relaxed">
                  {lang === 'zh-TW' ? opt.textZh : opt.textEn}
                </span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                    isSelected
                      ? 'bg-[#DF7373] border-[#DF7373] text-white'
                      : 'border-[#E8E2D8] bg-[#FAF7F2]'
                  }`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        /* Ranking Question (Q21-Q24) */
        <div className="space-y-3">
          <p className="text-[13px] text-[#6E665E] bg-[#F6EEE0]/70 px-4 py-3 rounded-xl leading-relaxed">
            {t('assessment.rankingHint')}
          </p>

          {rankingOrder.map((trait, index) => {
            const opt = question.options.find((o) => o.trait === trait)!;
            return (
              <div
                key={opt.optionId}
                className={`p-4 rounded-[16px] bg-white border transition-all shadow-card flex items-center gap-3 ${
                  rankingConfirmed ? 'border-[#F08B8B]/60' : 'border-[#E8E2D8]'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-[#FAE8E8] text-[#C05252] font-bold text-[14px] flex items-center justify-center shrink-0 tabular-nums">
                  {index + 1}
                </div>
                <GripVertical className="w-4 h-4 text-[#C2B8AC] shrink-0 hidden sm:block" />
                <p className="flex-1 text-[14px] sm:text-[15px] font-medium text-[#1E1917] leading-snug">
                  {lang === 'zh-TW' ? opt.textZh : opt.textEn}
                </p>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveRankItem(index, -1)}
                    aria-label="Move up"
                    className="w-9 h-9 rounded-xl bg-[#FAF7F2] hover:bg-[#FAE8E8] disabled:opacity-35 flex items-center justify-center text-[#1E1917] cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={index === 3}
                    onClick={() => moveRankItem(index, 1)}
                    aria-label="Move down"
                    className="w-9 h-9 rounded-xl bg-[#FAF7F2] hover:bg-[#FAE8E8] disabled:opacity-35 flex items-center justify-center text-[#1E1917] cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[12px] text-[#6E665E]">
              {rankingConfirmed ? t('assessment.rankingConfirmed') : t('assessment.rankingConfirmNotice')}
            </span>
            {!rankingConfirmed && (
              <SecondaryButton type="button" onClick={confirmCurrentRanking} className="!min-h-[38px] !py-1.5 !text-[13px]">
                <Check className="w-4 h-4 text-[#33994D]" />
                <span>{t('assessment.rankingConfirmBtn')}</span>
              </SecondaryButton>
            )}
          </div>
        </div>
      )}

      {error && (
        <p className="mt-4 text-[13px] font-medium text-[#B93838] bg-[#FDF1F1] px-4 py-2.5 rounded-xl">
          {error}
        </p>
      )}

      {/* Footer Nav */}
      <div className="mt-7 flex items-center justify-between gap-3">
        <SecondaryButton type="button" onClick={handlePrev}>
          <ArrowLeft className="w-4 h-4" />
          <span>{t('common.previous')}</span>
        </SecondaryButton>
        <PrimaryButton type="button" onClick={handleNext} disabled={!canContinue} className="flex-1 sm:flex-none sm:min-w-[180px]">
          <span>{qNum === totalQuestions ? t('assessment.results') : t('assessment.next')}</span>
          <ArrowRight className="w-4 h-4" />
        </PrimaryButton>
      </div>
    </div>
  );
};

/** B4: Dynamic DISC Results Page (/assessment/results) */
export const AssessmentResultsPage: React.FC = () => {
  const navigate = useNavigate();
  const { db, currentUser, currentProfile } = useApp();
  const { lang, t } = useI18n();

  const assessment = currentUser ? db.assessments[currentUser.userId] : undefined;
  const primaryType: DISCType = assessment?.primaryType || currentProfile?.primaryDISC || 'C';
  const secondaryType: DISCType = assessment?.secondaryType || currentProfile?.secondaryDISC || 'S';
  const isMixed = assessment?.isMixed ?? currentProfile?.isMixedDISC ?? false;
  const normalized = assessment?.normalizedScores || currentProfile?.discNormalized || { D: 20, I: 18, S: 25, C: 37 };

  const primaryMeta = DISC_ARCHETYPES[primaryType];
  const traits = lang === 'zh-TW' ? primaryMeta.traitsZh : primaryMeta.traitsEn;
  const complements = lang === 'zh-TW' ? primaryMeta.complementZh : primaryMeta.complementEn;
  const roles = lang === 'zh-TW' ? primaryMeta.suggestedRolesZh : primaryMeta.suggestedRolesEn;

  return (
    <div className="py-2 space-y-5">
      <PageHeader
        title={t('assessment.archetype')}
        backTo={currentUser?.profileCompleted ? '/profile' : '/onboarding'}
        rightSlot={<LanguageSwitcher compact />}
      />

      {/* Hero Mascot Illustration Card */}
      <Card className="p-6 flex flex-col items-center text-center">
        <div
          style={{ backgroundColor: primaryMeta.lightBg }}
          className="w-44 h-44 rounded-3xl flex items-center justify-center mb-4"
        >
          <MascotArtwork type={primaryType} size={156} withLetter />
        </div>

        <h2 className="text-[24px] font-bold text-[#1E1917]">
          {lang === 'zh-TW' ? primaryMeta.titleZh : primaryMeta.titleEn}
        </h2>
        <p style={{ color: primaryMeta.color }} className="text-[14px] font-semibold mt-1">
          {lang === 'zh-TW' ? primaryMeta.subtitleZh : primaryMeta.subtitleEn}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
          {isMixed && (
            <span className="px-3 py-1 rounded-full bg-[#FAE8E8] text-[#C05252] text-[12px] font-bold">
              {t('assessment.mixedBadge', { primary: primaryType, secondary: secondaryType })}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#6E665E]">
            <span>{t('assessment.secondaryLabel')}:</span>
            <DISCBadge type={secondaryType} />
          </span>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mt-4">
          {traits.map((tr) => (
            <span
              key={tr}
              className="px-3.5 py-1.5 rounded-full bg-[#FAF7F2] border border-[#E8E2D8] text-[13px] font-semibold text-[#1E1917]"
            >
              {tr}
            </span>
          ))}
        </div>
      </Card>

      {/* 4-Type Normalized Bar Chart */}
      <Card className="p-5">
        <h3 className="text-[16px] font-bold text-[#1E1917] mb-3">{t('assessment.breakdownTitle')}</h3>
        <div className="space-y-3">
          {(['D', 'I', 'S', 'C'] as DISCType[]).map((type) => {
            const meta = DISC_ARCHETYPES[type];
            const pct = normalized[type];
            return (
              <div key={type}>
                <div className="flex items-center justify-between text-[13px] mb-1">
                  <span className="font-semibold text-[#1E1917]">
                    {meta.emoji} {type} · {lang === 'zh-TW' ? meta.animalZh : meta.animalEn}
                  </span>
                  <span className="font-bold tabular-nums" style={{ color: meta.color }}>
                    {pct}%
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#FAF7F2] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: meta.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[12px] text-[#736B63] mt-3 leading-relaxed">{t('assessment.breakdownNote')}</p>
      </Card>

      {/* Strengths, Watch-outs, Communication, Complementarity */}
      <Card className="p-5 space-y-4">
        <div>
          <h3 className="text-[15px] font-bold text-[#1E1917] mb-1">{t('assessment.coreStrength')}</h3>
          <p className="text-[14px] text-[#6E665E] leading-relaxed">
            {lang === 'zh-TW' ? primaryMeta.strengthZh : primaryMeta.strengthEn}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E8E2D8]">
          <h3 className="text-[15px] font-bold text-[#1E1917] mb-1">{t('assessment.watchOut')}</h3>
          <p className="text-[14px] text-[#6E665E] leading-relaxed">
            {lang === 'zh-TW' ? primaryMeta.watchOutZh : primaryMeta.watchOutEn}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E8E2D8]">
          <h3 className="text-[15px] font-bold text-[#1E1917] mb-1">{t('assessment.commStyle')}</h3>
          <p className="text-[14px] text-[#6E665E] leading-relaxed">
            {lang === 'zh-TW' ? primaryMeta.commStyleZh : primaryMeta.commStyleEn}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E8E2D8]">
          <h3 className="text-[15px] font-bold text-[#1E1917] mb-1.5">{t('assessment.complement')}</h3>
          <ul className="space-y-1 text-[14px] text-[#6E665E]">
            {complements.map((c, idx) => (
              <li key={idx}>• {c}</li>
            ))}
          </ul>
          <p className="text-[12px] text-[#736B63] mt-1.5">{t('assessment.complementNote')}</p>
        </div>

        <div className="pt-3 border-t border-[#E8E2D8]">
          <h3 className="text-[15px] font-bold text-[#1E1917] mb-2">{t('assessment.suggestedRoles')}</h3>
          <div className="flex flex-wrap gap-2">
            {roles.map((r) => (
              <span
                key={r}
                className="px-3 py-1 rounded-full bg-[#F6EEE0] text-[12px] font-semibold text-[#1E1917]"
              >
                {r}
              </span>
            ))}
          </div>
        </div>
      </Card>

      {/* Actions */}
      <div className="pt-1">
        <PrimaryButton fullWidth type="button" onClick={() => navigate('/profile/skills')}>
          <span>{t('assessment.nextSkills')}</span>
          <ArrowRight className="w-4 h-4" />
        </PrimaryButton>
      </div>
    </div>
  );
};
