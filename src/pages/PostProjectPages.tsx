import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Lock,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { BadgeId, Language, ProjectPassport } from '../types';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n/I18nContext';
import { DISC_ARCHETYPES } from '../data/discQuestions';
import {
  GROWTH_ROLE_OPTIONS,
  POSITIVE_BADGES,
  getAcademicYearLabel,
  getBadgeLabel,
  getDepartmentLabel,
  getSkillLabel,
} from '../data/skills';
import { BrandLogo } from '../components/BrandLogo';
import { MascotAvatar } from '../components/MascotIllustration';
import {
  Card,
  DISCBadge,
  EmptyState,
  Modal,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SkillChip,
} from '../components/ui/Primitives';

/** G1: Peer Review & Private Feedback (/teams/:teamId/peer-review) */
export const PeerReviewPage: React.FC = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const { db, currentUser, getConfirmedMembers, submitPeerReviews, pushToast } = useApp();
  const { lang, t } = useI18n();

  const team = teamId ? db.teams[teamId] : undefined;
  const members = team ? getConfirmedMembers(team.teamId) : [];
  const otherMembers = currentUser ? members.filter((m) => m.user.userId !== currentUser.userId) : [];

  const rewardKey =
    currentUser && team ? `${currentUser.userId}_${team.courseId}_${team.teamId}` : '';
  const alreadyReviewed = Boolean(rewardKey && db.rewardClaimedKeys.includes(rewardKey));
  const existingPassport = Object.values(db.passports).find(
    (p) => p.teamId === team?.teamId && p.userId === currentUser?.userId
  );
  const [tipModalOpen, setTipModalOpen] = useState(false);
  const tipShownRef = useRef(false);

  useEffect(() => {
    if (!alreadyReviewed && !tipShownRef.current && team) {
      tipShownRef.current = true;
      setTipModalOpen(true);
    }
  }, [alreadyReviewed, team]);

  const [formState, setFormState] = useState<
    Record<
      string,
      {
        badges: BadgeId[];
        willingness: number;
        ghosting: boolean;
        delivery: boolean;
        comment: string;
      }
    >
  >(() => {
    const init: Record<
      string,
      { badges: BadgeId[]; willingness: number; ghosting: boolean; delivery: boolean; comment: string }
    > = {};
    for (const m of otherMembers) {
      init[m.user.userId] = {
        badges: ['teamwork_empathy'],
        willingness: 5,
        ghosting: false,
        delivery: false,
        comment: '',
      };
    }
    return init;
  });

  if (!team || !currentUser) return null;

  const getEntry = (uid: string) =>
    formState[uid] || {
      badges: [],
      willingness: 5,
      ghosting: false,
      delivery: false,
      comment: '',
    };

  const updateEntry = (
    uid: string,
    patch: Partial<{
      badges: BadgeId[];
      willingness: number;
      ghosting: boolean;
      delivery: boolean;
      comment: string;
    }>
  ) => {
    setFormState((prev) => ({
      ...prev,
      [uid]: { ...getEntry(uid), ...patch },
    }));
  };

  const toggleBadge = (uid: string, badgeId: BadgeId) => {
    const cur = getEntry(uid).badges;
    updateEntry(uid, {
      badges: cur.includes(badgeId) ? cur.filter((b) => b !== badgeId) : [...cur, badgeId],
    });
  };

  const handleSubmitAll = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = otherMembers.map((m) => {
      const entry = getEntry(m.user.userId);
      return {
        revieweeId: m.user.userId,
        positiveBadgeIds: entry.badges,
        willingnessToCollaborate: entry.willingness,
        ghostingReport: entry.ghosting,
        deliveryReport: entry.delivery,
        privateComment: entry.comment,
      };
    });

    const res = submitPeerReviews(team.teamId, payload);
    if (res.ok && res.data) {
      const dpBonus = res.data.pointsAwarded;
      pushToast(
        lang === 'zh-TW'
          ? `已完成期末互評！${dpBonus > 0 ? `獲得 +${dpBonus} DP，` : ''}並已生成你的數位專案護照。`
          : `Peer review complete! ${dpBonus > 0 ? `Earned +${dpBonus} DP and ` : ''}generated your Digital Project Passport.`,
        'success'
      );
      navigate(`/passport/${res.data.passportId}`);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <PageHeader backTo={`/teams/${team.teamId}/chat`} title={t('review.title')} />

      {/* Highlighted Peer Review Incentive Banner */}
      <Card className="space-y-3 bg-gradient-to-r from-[#FAE8E8]/65 to-white border-[#F08B8B]/60">
        <p className="text-[14px] text-[#1E1917] font-semibold leading-relaxed">{t('review.subtitle')}</p>
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white/90 border border-[#F08B8B]/40">
          <div className="w-8 h-8 rounded-full bg-[#FAE8E8] text-[#C05252] flex items-center justify-center shrink-0 mt-0.5">
            <Bell className="w-4 h-4" />
          </div>
          <p className="text-[13px] font-medium text-[#1E1917] leading-relaxed">
            {t('review.rewardNote')}
          </p>
        </div>
      </Card>

      {/* Pop-up Tip Modal when entering Peer Review */}
      <Modal
        open={tipModalOpen}
        onClose={() => setTipModalOpen(false)}
        title={lang === 'zh-TW' ? '完成期末互評專屬福利' : 'Peer Review Benefit'}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#FAE8E8] text-[#C05252] flex items-center justify-center">
            <Bell className="w-6 h-6" />
          </div>
          <p className="text-[14px] text-[#1E1917] leading-relaxed font-medium">
            {t('review.rewardNote')}
          </p>
          <PrimaryButton fullWidth type="button" onClick={() => setTipModalOpen(false)}>
            {lang === 'zh-TW' ? '我知道了，開始填寫互評' : 'Got It, Start Peer Review'}
          </PrimaryButton>
        </div>
      </Modal>

      {alreadyReviewed && existingPassport ? (
        <Card className="text-center py-8 space-y-4">
          <div className="w-14 h-14 rounded-full bg-[#EAF7EE] text-[#33994D] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <p className="text-[16px] font-bold text-[#1E1917]">{t('review.alreadyDone')}</p>
          <PrimaryButton type="button" onClick={() => navigate(`/passport/${existingPassport.passportId}`)}>
            <Award className="w-4 h-4" />
            {t('review.viewPassport')}
          </PrimaryButton>
        </Card>
      ) : (
        <form onSubmit={handleSubmitAll} className="space-y-5">
          {otherMembers.map((m) => {
            const entry = getEntry(m.user.userId);
            return (
              <Card key={m.user.userId} className="space-y-5">
                <div className="flex items-center gap-3 pb-3 border-b border-[#E8E2D8]">
                  <MascotAvatar type={m.profile.primaryDISC} size="sm" />
                  <div>
                    <h2 className="text-[17px] font-bold text-[#1E1917]">{m.user.fullName}</h2>
                    <p className="text-[12px] text-[#6E665E]">
                      {getDepartmentLabel(m.profile.department, lang)} ·{' '}
                      {getAcademicYearLabel(m.profile.academicYear, lang)}
                    </p>
                  </div>
                </div>

                {/* Public Positive Badges */}
                <div className="space-y-2.5">
                  <div>
                    <h3 className="text-[14px] font-bold text-[#1E1917] flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-[#C05252]" />
                      {t('review.publicBadgesTitle')}
                    </h3>
                    <p className="text-[12px] text-[#6E665E] mt-0.5">{t('review.publicBadgesHint')}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {POSITIVE_BADGES.map((b) => (
                      <SkillChip
                        key={b.id}
                        label={lang === 'zh-TW' ? b.zh : b.en}
                        selected={entry.badges.includes(b.id)}
                        onClick={() => toggleBadge(m.user.userId, b.id)}
                      />
                    ))}
                  </div>
                </div>

                {/* Clearly Separated Private Platform Feedback */}
                <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-4">
                  <div className="flex items-start gap-2">
                    <Lock className="w-4 h-4 text-[#6E665E] shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-[13px] font-bold text-[#1E1917]">{t('review.privateTitle')}</h3>
                      <p className="text-[11px] text-[#6E665E] mt-0.5 leading-relaxed">
                        {t('review.privateNotice')}
                      </p>
                    </div>
                  </div>

                  {/* Willingness 1-5 stars */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#1E1917]">{t('review.willingness')}</span>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => updateEntry(m.user.userId, { willingness: n })}
                          className="p-1 cursor-pointer"
                          aria-label={`${n} stars`}
                        >
                          <Star
                            className={`w-6 h-6 transition-colors ${
                              n <= entry.willingness
                                ? 'fill-[#F08B8B] text-[#C05252]'
                                : 'text-[#D5CBBF]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Ghosting & Delivery Yes/No */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#E8E2D8]">
                      <span className="text-[12px] font-semibold text-[#1E1917]">{t('review.ghosting')}</span>
                      <div className="flex gap-1.5">
                        {([false, true] as const).map((val) => (
                          <button
                            key={String(val)}
                            type="button"
                            onClick={() => updateEntry(m.user.userId, { ghosting: val })}
                            className={`px-3 py-1 rounded-lg text-[12px] font-bold cursor-pointer ${
                              entry.ghosting === val
                                ? val
                                  ? 'bg-[#FDF1F1] text-[#B93838] border border-[#F2C6C6]'
                                  : 'bg-[#EAF7EE] text-[#226B36] border border-[#BDE4C9]'
                                : 'bg-[#FAF7F2] text-[#6E665E]'
                            }`}
                          >
                            {val ? t('review.yes') : t('review.no')}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#E8E2D8]">
                      <span className="text-[12px] font-semibold text-[#1E1917]">{t('review.delivery')}</span>
                      <div className="flex gap-1.5">
                        {([false, true] as const).map((val) => (
                          <button
                            key={String(val)}
                            type="button"
                            onClick={() => updateEntry(m.user.userId, { delivery: val })}
                            className={`px-3 py-1 rounded-lg text-[12px] font-bold cursor-pointer ${
                              entry.delivery === val
                                ? val
                                  ? 'bg-[#FDF1F1] text-[#B93838] border border-[#F2C6C6]'
                                  : 'bg-[#EAF7EE] text-[#226B36] border border-[#BDE4C9]'
                                : 'bg-[#FAF7F2] text-[#6E665E]'
                            }`}
                          >
                            {val ? t('review.yes') : t('review.no')}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={entry.comment}
                    onChange={(e) => updateEntry(m.user.userId, { comment: e.target.value })}
                    placeholder={t('review.commentPlaceholder')}
                    className="w-full min-h-[42px] rounded-xl bg-white border border-[#E8E2D8] px-3.5 text-[13px]"
                  />
                </div>
              </Card>
            );
          })}

          <PrimaryButton fullWidth type="submit">
            <Award className="w-4 h-4" />
            {t('review.submitAll')}
          </PrimaryButton>
        </form>
      )}
    </div>
  );
};

/** Helper: Render high-resolution 1080×1350 PNG Digital Project Passport on Canvas */
function exportPassportPng(params: {
  passport: ProjectPassport;
  studentName: string;
  departmentLabel: string;
  discLabel: string;
  discColor: string;
  courseLine: string;
  teamName: string;
  skillLabels: string[];
  badgeLabels: string[];
  lang: Language;
}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Warm cream background
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, 1080, 1350);

  // Subtle decorative coral arcs
  ctx.fillStyle = '#FAE8E8';
  ctx.beginPath();
  ctx.arc(980, 120, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(80, 1250, 180, 0, Math.PI * 2);
  ctx.fill();

  // Main white card
  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(30,25,23,0.08)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  roundRect(70, 70, 940, 1210, 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  roundRect(70, 70, 940, 1210, 36);
  ctx.strokeStyle = '#E8E2D8';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Coral header strip
  roundRect(110, 115, 860, 165, 24);
  ctx.fillStyle = '#FAE8E8';
  ctx.fill();

  ctx.fillStyle = '#C05252';
  ctx.font = 'bold 26px Inter, "Noto Sans TC", sans-serif';
  ctx.fillText(
    params.lang === 'zh-TW' ? 'DISCover NCCU · 數位專案護照' : 'DISCover NCCU · DIGITAL PROJECT PASSPORT',
    145,
    170
  );

  ctx.fillStyle = '#1E1917';
  ctx.font = 'bold 46px Inter, "Noto Sans TC", sans-serif';
  ctx.fillText(params.studentName, 145, 238);

  // DISC pill
  ctx.fillStyle = params.discColor;
  roundRect(720, 165, 215, 58, 29);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px Inter, "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(params.discLabel, 827, 203);
  ctx.textAlign = 'left';

  // Metadata
  ctx.fillStyle = '#6E665E';
  ctx.font = '600 24px Inter, "Noto Sans TC", sans-serif';
  ctx.fillText(`${params.departmentLabel}  ·  ${params.courseLine}`, 115, 340);

  // Project Title
  ctx.fillStyle = '#1E1917';
  ctx.font = 'bold 40px Inter, "Noto Sans TC", sans-serif';
  const projectTitle =
    params.lang === 'zh-TW' ? params.passport.projectTitleZh : params.passport.projectTitleEn;
  ctx.fillText(projectTitle.slice(0, 36), 115, 415);

  ctx.fillStyle = '#C05252';
  ctx.font = 'bold 26px Inter, "Noto Sans TC", sans-serif';
  const roleText =
    params.lang === 'zh-TW' ? params.passport.roleSnapshotZh : params.passport.roleSnapshotEn;
  ctx.fillText(`${params.teamName}  |  ${roleText}`, 115, 465);

  // Divider
  ctx.strokeStyle = '#E8E2D8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(115, 505);
  ctx.lineTo(965, 505);
  ctx.stroke();

  // Milestones
  ctx.fillStyle = '#1E1917';
  ctx.font = 'bold 28px Inter, "Noto Sans TC", sans-serif';
  ctx.fillText(params.lang === 'zh-TW' ? '完成里程碑' : 'Completed Milestones', 115, 560);

  let y = 610;
  params.passport.milestones.slice(0, 4).forEach((ms) => {
    roundRect(115, y - 30, 850, 62, 16);
    ctx.fillStyle = '#FAF7F2';
    ctx.fill();
    ctx.fillStyle = '#33994D';
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.fillText('✓', 140, y + 10);
    ctx.fillStyle = '#1E1917';
    ctx.font = '600 24px Inter, "Noto Sans TC", sans-serif';
    ctx.fillText(params.lang === 'zh-TW' ? ms.titleZh : ms.titleEn, 180, y + 10);
    ctx.fillStyle = '#736B63';
    ctx.font = '500 20px Inter, "Noto Sans TC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(ms.completedAt, 940, y + 10);
    ctx.textAlign = 'left';
    y += 78;
  });

  // Skills section
  y += 22;
  ctx.fillStyle = '#1E1917';
  ctx.font = 'bold 28px Inter, "Noto Sans TC", sans-serif';
  ctx.fillText(params.lang === 'zh-TW' ? '實戰技能標籤' : 'Demonstrated Skills', 115, y);
  y += 45;
  let sx = 115;
  params.skillLabels.slice(0, 6).forEach((lbl) => {
    ctx.font = '600 22px Inter, "Noto Sans TC", sans-serif';
    const w = Math.min(280, ctx.measureText(lbl).width + 44);
    if (sx + w > 960) {
      sx = 115;
      y += 62;
    }
    roundRect(sx, y - 34, w, 48, 24);
    ctx.fillStyle = '#FAE8E8';
    ctx.fill();
    ctx.fillStyle = '#C05252';
    ctx.fillText(lbl, sx + 22, y - 2);
    sx += w + 16;
  });

  // Positive Badges section
  y += 88;
  ctx.fillStyle = '#1E1917';
  ctx.font = 'bold 28px Inter, "Noto Sans TC", sans-serif';
  ctx.fillText(params.lang === 'zh-TW' ? '同儕正向徽章' : 'Positive Peer Badges', 115, y);
  y += 45;
  let bx = 115;
  params.badgeLabels.slice(0, 4).forEach((lbl) => {
    ctx.font = 'bold 22px Inter, "Noto Sans TC", sans-serif';
    const w = Math.min(340, ctx.measureText(lbl).width + 48);
    if (bx + w > 960) {
      bx = 115;
      y += 62;
    }
    roundRect(bx, y - 34, w, 48, 24);
    ctx.fillStyle = '#EAF7EE';
    ctx.fill();
    ctx.fillStyle = '#226B36';
    ctx.fillText(`★ ${lbl}`, bx + 20, y - 2);
    bx += w + 16;
  });

  // Footer
  ctx.fillStyle = '#736B63';
  ctx.font = '500 20px Inter, "Noto Sans TC", sans-serif';
  ctx.fillText(
    `DISCover NCCU · ${params.passport.completionDate} · ID: ${params.passport.passportId}`,
    115,
    1235
  );

  const link = document.createElement('a');
  link.download = `DISCover_NCCU_Passport_${params.passport.passportId}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/** G2: Digital Project Passport (/passport/:passportId) */
export const ProjectPassportPage: React.FC = () => {
  const { passportId } = useParams<{ passportId: string }>();
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    togglePassportPublicShare,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const passport = passportId ? db.passports[passportId] : undefined;
  const ownerUser = passport ? db.users[passport.userId] : undefined;
  const ownerProfile = passport ? db.profiles[passport.userId] : undefined;
  const course = passport ? db.courses[passport.courseId] : undefined;
  const team = passport ? db.teams[passport.teamId] : undefined;

  if (!passport || !ownerUser || !ownerProfile) {
    return (
      <div className="space-y-4">
        <PageHeader backTo="/profile" title={t('passport.title')} />
        <EmptyState
          icon={<Award className="w-6 h-6" />}
          title={t('passport.title')}
          action={
            <PrimaryButton type="button" onClick={() => navigate('/courses')}>
              {t('passport.finishHome')}
            </PrimaryButton>
          }
        />
      </div>
    );
  }

  const isOwner = currentUser?.userId === passport.userId;
  const discMeta = ownerProfile.primaryDISC ? DISC_ARCHETYPES[ownerProfile.primaryDISC] : DISC_ARCHETYPES.C;
  const growthOpt = GROWTH_ROLE_OPTIONS.find((g) => g.id === passport.growthRoleSnapshot);
  const shareUrl = `${window.location.origin}/#/passport/${passport.passportId}?token=${passport.shareToken}`;

  const handleDownloadPng = () => {
    exportPassportPng({
      passport,
      studentName: ownerUser.fullName,
      departmentLabel: getDepartmentLabel(ownerProfile.department, lang),
      discLabel: `${discMeta.type}-${lang === 'zh-TW' ? discMeta.animalZh : discMeta.animalEn}`,
      discColor: discMeta.color,
      courseLine: course
        ? `${course.courseCode} ${lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn}`
        : passport.courseId,
      teamName: team?.teamName || passport.teamId,
      skillLabels: passport.skillSnapshotIds.map((id) => getSkillLabel(id, lang, ownerProfile.customSkills)),
      badgeLabels: passport.badgeSnapshot.map((b) => `${getBadgeLabel(b.badgeId, lang)} ×${b.count}`),
      lang,
    });
    pushToast(lang === 'zh-TW' ? '已下載 1080×1350 高解析度專案護照 PNG！' : 'High-resolution 1080×1350 PNG downloaded!', 'success');
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      pushToast(t('passport.linkCopied'), 'success');
    } catch {
      pushToast(shareUrl, 'info');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <PageHeader backTo="/profile" title={t('passport.title')} />

      {/* High-Craft Visual Digital Project Passport Card */}
      <div className="rounded-[24px] bg-white border-2 border-[#F08B8B]/45 shadow-modal overflow-hidden">
        {/* Top Coral-Cream Crest */}
        <div className="p-6 bg-gradient-to-br from-[#FAE8E8] via-[#FDF3EE] to-[#FAF7F2] border-b border-[#E8E2D8]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <MascotAvatar type={ownerProfile.primaryDISC} size="lg" />
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C05252]">
                  {t('passport.title')}
                </span>
                <h1 className="text-[24px] font-bold text-[#1E1917] leading-tight mt-0.5">
                  {ownerUser.fullName}
                </h1>
                <p className="text-[13px] text-[#6E665E] mt-0.5">
                  {getDepartmentLabel(ownerProfile.department, lang)} ·{' '}
                  {getAcademicYearLabel(ownerProfile.academicYear, lang)}
                </p>
              </div>
            </div>
            {ownerProfile.primaryDISC && <DISCBadge type={ownerProfile.primaryDISC} showFullTitle size="md" />}
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Course & Project Title */}
          <div>
            <p className="text-[12px] font-bold text-[#6E665E]">
              {course
                ? `${course.courseCode} · ${lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn} · ${
                    lang === 'zh-TW' ? course.professorNameZh : course.professorNameEn
                  }`
                : passport.courseId}
            </p>
            <h2 className="text-[21px] font-bold text-[#1E1917] mt-1">
              {lang === 'zh-TW' ? passport.projectTitleZh : passport.projectTitleEn}
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="px-3 py-1 rounded-full bg-[#FAE8E8] text-[#C05252] text-[12px] font-bold">
                {team?.teamName || passport.teamId} ·{' '}
                {lang === 'zh-TW' ? passport.roleSnapshotZh : passport.roleSnapshotEn}
              </span>
              {growthOpt && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F5EDFC] text-[#6B28C7] text-[12px] font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  {t('passport.growthRole')}: {lang === 'zh-TW' ? growthOpt.zh : growthOpt.en}
                </span>
              )}
            </div>
          </div>

          {/* Milestones with Record Source Labeling */}
          <div className="space-y-2.5">
            <h3 className="text-[14px] font-bold text-[#1E1917]">{t('passport.milestones')}</h3>
            <div className="space-y-2">
              {passport.milestones.map((ms) => (
                <div
                  key={ms.milestoneId}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8]"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#33994D] shrink-0" />
                    <span className="text-[13px] font-semibold text-[#1E1917]">
                      {lang === 'zh-TW' ? ms.titleZh : ms.titleEn}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8E2D8] font-semibold text-[#6E665E]">
                      {ms.recordSource === 'system_recorded'
                        ? t('passport.sourceSystem')
                        : t('passport.sourceSelf')}
                    </span>
                    <span className="text-[#736B63] tabular-nums">{ms.completedAt}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Skills */}
          <div className="space-y-2">
            <h3 className="text-[14px] font-bold text-[#1E1917]">{t('passport.skills')}</h3>
            <div className="flex flex-wrap gap-2">
              {passport.skillSnapshotIds.map((sid) => (
                <SkillChip key={sid} label={getSkillLabel(sid, lang, ownerProfile.customSkills)} selected />
              ))}
            </div>
          </div>

          {/* Positive Peer Badges */}
          <div className="space-y-2">
            <h3 className="text-[14px] font-bold text-[#1E1917]">{t('passport.badges')}</h3>
            <div className="flex flex-wrap gap-2">
              {passport.badgeSnapshot.map((b) => (
                <span
                  key={b.badgeId}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EAF7EE] border border-[#BDE4C9] text-[#226B36] text-[12px] font-bold"
                >
                  <Award className="w-3.5 h-3.5" />
                  {getBadgeLabel(b.badgeId, lang)} ×{b.count}
                </span>
              ))}
            </div>
          </div>

          {/* Portfolio Links */}
          {passport.portfolioLinks.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {passport.portfolioLinks.map((pl) => (
                <a
                  key={pl.id}
                  href={pl.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[12px] font-bold text-[#2E73BF] hover:border-[#2E73BF]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {pl.title}
                </a>
              ))}
            </div>
          )}

          {/* Brand Footer */}
          <div className="pt-4 border-t border-[#E8E2D8] flex items-center justify-between gap-2">
            <BrandLogo variant="nav" />
            <span className="text-[11px] text-[#736B63] tabular-nums">{passport.completionDate}</span>
          </div>
        </div>
      </div>

      {/* Export & Share Controls */}
      <Card className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <PrimaryButton fullWidth type="button" onClick={handleDownloadPng}>
            <Download className="w-4 h-4" />
            {t('passport.download')}
          </PrimaryButton>
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-[12px] bg-[#EAF2FB] hover:bg-[#DCE9F8] text-[#2E73BF] font-bold text-[14px] transition-colors"
          >
            <Share2 className="w-4 h-4" />
            {t('passport.shareLinkedIn')}
          </a>
        </div>

        {isOwner && (
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[14px] font-bold text-[#1E1917]">{t('passport.publicToggle')}</p>
              <p className="text-[12px] text-[#6E665E] mt-0.5">{t('passport.publicToggleDesc')}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                role="switch"
                aria-checked={passport.sharingVisibility === 'public_link'}
                onClick={() => togglePassportPublicShare(passport.passportId)}
                className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer ${
                  passport.sharingVisibility === 'public_link' ? 'bg-[#33994D]' : 'bg-[#D5CBBF]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    passport.sharingVisibility === 'public_link' ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
              {passport.sharingVisibility === 'public_link' && (
                <SecondaryButton
                  type="button"
                  className="!min-h-[38px] !py-1.5 !px-3 !text-[12px]"
                  onClick={handleCopyShareLink}
                >
                  <Copy className="w-3.5 h-3.5" />
                  {t('passport.copyLink')}
                </SecondaryButton>
              )}
            </div>
          </div>
        )}
      </Card>

      <div className="flex justify-end">
        <SecondaryButton type="button" onClick={() => navigate('/courses')}>
          {t('passport.finishHome')}
        </SecondaryButton>
      </div>
    </div>
  );
};
