import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ExternalLink,
  Link as LinkIcon,
  Lock,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { CourseworkItem, LanguageCertification, PortfolioLink, SkillDefinition } from '../types';
import {
  getAcademicYearLabel,
  getBadgeLabel,
  getDepartmentLabel,
  getSkillLabel,
  HARD_SKILLS,
  LANGUAGE_CERT_PRESETS,
  SOFT_SKILLS,
} from '../data/skills';
import { DISC_ARCHETYPES } from '../data/discQuestions';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n/I18nContext';
import { MascotAvatar } from '../components/MascotIllustration';
import {
  Card,
  DISCBadge,
  LanguageSwitcher,
  Modal,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SkillChip,
} from '../components/ui/Primitives';

/** B5: Skills & Capabilities Inventory (/profile/skills) */
export const SkillsInventoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentProfile, quickDemoMode, setQuickDemoMode, saveSkillsAndPortfolio, pushToast } = useApp();
  const { lang, t } = useI18n();

  useEffect(() => {
    if (quickDemoMode) {
      setQuickDemoMode(false);
    }
  }, [quickDemoMode, setQuickDemoMode]);

  const [search, setSearch] = useState('');
  const [hardIds, setHardIds] = useState<string[]>(currentProfile?.hardSkillIds ?? []);
  const [softIds, setSoftIds] = useState<string[]>(currentProfile?.softSkillIds ?? []);
  const [customSkills, setCustomSkills] = useState<SkillDefinition[]>(currentProfile?.customSkills ?? []);
  const [topIds, setTopIds] = useState<string[]>(currentProfile?.topSkillIds ?? []);
  const [customName, setCustomName] = useState('');
  const [customCat, setCustomCat] = useState<'hard' | 'soft'>('hard');

  const [certs, setCerts] = useState<LanguageCertification[]>(currentProfile?.languageCertificates ?? []);
  const [customCert, setCustomCert] = useState('');

  const [portfolios, setPortfolios] = useState<PortfolioLink[]>(currentProfile?.portfolioLinks ?? []);
  const [portModalOpen, setPortModalOpen] = useState(false);
  const [portTitle, setPortTitle] = useState('');
  const [portUrl, setPortUrl] = useState('');
  const [portPlatform, setPortPlatform] = useState<PortfolioLink['platform']>('GitHub');
  const [portDesc, setPortDesc] = useState('');
  const [portVis, setPortVis] = useState<PortfolioLink['visibility']>('public_matching');
  const [portPrivacyAck, setPortPrivacyAck] = useState(false);
  const [portError, setPortError] = useState('');

  const [coursework, setCoursework] = useState<CourseworkItem[]>(currentProfile?.coursework ?? []);
  const [cwInput, setCwInput] = useState('');

  const allSelectedIds = [...hardIds, ...softIds];

  const toggleSkill = (id: string, cat: 'hard' | 'soft') => {
    if (cat === 'hard') {
      setHardIds((prev) => {
        const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
        if (!next.includes(id)) setTopIds((tops) => tops.filter((tId) => tId !== id));
        return next;
      });
    } else {
      setSoftIds((prev) => {
        const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
        if (!next.includes(id)) setTopIds((tops) => tops.filter((tId) => tId !== id));
        return next;
      });
    }
  };

  const toggleTop4 = (id: string) => {
    setTopIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleAddCustomSkill = () => {
    const label = customName.trim();
    if (!label) return;
    const id = `custom_${Date.now()}`;
    const def: SkillDefinition = {
      id,
      category: customCat,
      radarCategory: customCat === 'hard' ? 'business' : 'execution',
      nameZh: label,
      nameEn: label,
      isCustom: true,
    };
    setCustomSkills((prev) => [...prev, def]);
    if (customCat === 'hard') setHardIds((prev) => [...prev, id]);
    else setSoftIds((prev) => [...prev, id]);
    setCustomName('');
  };

  const togglePresetCert = (label: string) => {
    const exists = certs.find((c) => c.label === label);
    if (exists) setCerts((prev) => prev.filter((c) => c.label !== label));
    else setCerts((prev) => [...prev, { id: `cert_${Date.now()}_${label}`, label, selfReported: true }]);
  };

  const handleAddCustomCert = () => {
    if (!customCert.trim()) return;
    setCerts((prev) => [...prev, { id: `cert_${Date.now()}`, label: customCert.trim(), selfReported: true }]);
    setCustomCert('');
  };

  const handleAddPortfolio = () => {
    setPortError('');
    if (!portTitle.trim()) {
      setPortError(t('assessment.incompleteError'));
      return;
    }
    try {
      const parsed = new URL(portUrl.trim());
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setPortError(t('skills.urlInvalid'));
        return;
      }
    } catch {
      setPortError(t('skills.urlInvalid'));
      return;
    }
    if (!portPrivacyAck) {
      setPortError(t('skills.portfolioPrivacyConfirm'));
      return;
    }

    setPortfolios((prev) => [
      ...prev,
      {
        id: `port_${Date.now()}`,
        title: portTitle.trim(),
        url: portUrl.trim(),
        platform: portPlatform,
        description: portDesc.trim(),
        visibility: portVis,
      },
    ]);
    setPortTitle('');
    setPortUrl('');
    setPortDesc('');
    setPortPrivacyAck(false);
    setPortModalOpen(false);
  };

  const handleAddCoursework = () => {
    if (!cwInput.trim()) return;
    setCoursework((prev) => [
      ...prev,
      { id: `cw_${Date.now()}`, courseName: cwInput.trim(), achievement: cwInput.trim() },
    ]);
    setCwInput('');
  };

  const handleSave = () => {
    if (allSelectedIds.length === 0) {
      pushToast(t('skills.minOneSkill'), 'error');
      return;
    }
    const finalTop = topIds.length > 0 ? topIds : allSelectedIds.slice(0, 4);
    saveSkillsAndPortfolio({
      hardSkillIds: hardIds,
      softSkillIds: softIds,
      topSkillIds: finalTop,
      customSkills,
      languageCertificates: certs,
      portfolioLinks: portfolios,
      coursework,
    });
    pushToast(t('common.saved'), 'success');
    navigate('/profile/complete');
  };

  const q = search.trim().toLowerCase();
  const hardList = [...HARD_SKILLS, ...customSkills.filter((s) => s.category === 'hard')].filter(
    (s) => !q || s.nameZh.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q)
  );
  const softList = [...SOFT_SKILLS, ...customSkills.filter((s) => s.category === 'soft')].filter(
    (s) => !q || s.nameZh.toLowerCase().includes(q) || s.nameEn.toLowerCase().includes(q)
  );

  return (
    <div className="py-2 space-y-5">
      <PageHeader backTo="/assessment/results" rightSlot={<LanguageSwitcher compact />} />

      <div>
        <h1 className="text-[24px] font-bold text-[#1E1917]">{t('skills.title')}</h1>
        <p className="text-[14px] text-[#6E665E] mt-1 leading-relaxed">{t('skills.subtitle')}</p>
      </div>

      {/* Search & Count */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#736B63] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('skills.searchPlaceholder')}
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[14px]"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[#C05252] tabular-nums">
            {t('skills.selectedCount', { count: allSelectedIds.length })}
          </span>
          {allSelectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setHardIds([]);
                setSoftIds([]);
                setTopIds([]);
              }}
              className="text-[12px] font-semibold text-[#736B63] hover:text-[#B93838] cursor-pointer"
            >
              {t('skills.clearAll')}
            </button>
          )}
        </div>
      </div>

      {/* Hard Skills Card */}
      <Card className="p-5">
        <h2 className="text-[16px] font-bold text-[#1E1917] mb-3">{t('skills.hard')}</h2>
        <div className="flex flex-wrap gap-2">
          {hardList.map((s) => (
            <SkillChip
              key={s.id}
              label={lang === 'zh-TW' ? s.nameZh : s.nameEn}
              selected={hardIds.includes(s.id)}
              onClick={() => toggleSkill(s.id, 'hard')}
            />
          ))}
        </div>
      </Card>

      {/* Soft Skills Card */}
      <Card className="p-5">
        <h2 className="text-[16px] font-bold text-[#1E1917] mb-3">{t('skills.soft')}</h2>
        <div className="flex flex-wrap gap-2">
          {softList.map((s) => (
            <SkillChip
              key={s.id}
              label={lang === 'zh-TW' ? s.nameZh : s.nameEn}
              selected={softIds.includes(s.id)}
              onClick={() => toggleSkill(s.id, 'soft')}
            />
          ))}
        </div>
      </Card>

      {/* Custom Skill Adder */}
      <Card className="p-5">
        <h2 className="text-[15px] font-bold text-[#1E1917] mb-3">{t('skills.customAddTitle')}</h2>
        <div className="flex flex-wrap gap-2">
          <select
            value={customCat}
            onChange={(e) => setCustomCat(e.target.value as 'hard' | 'soft')}
            className="min-h-[44px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[13px] font-semibold"
          >
            <option value="hard">{t('skills.hard')}</option>
            <option value="soft">{t('skills.soft')}</option>
          </select>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder={t('skills.customPlaceholder')}
            className="flex-1 min-w-[180px] min-h-[44px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px] focus:outline-none focus:border-[#F08B8B]"
          />
          <SecondaryButton type="button" onClick={handleAddCustomSkill} className="!min-h-[44px]">
            <Plus className="w-4 h-4" />
            <span>{t('common.add')}</span>
          </SecondaryButton>
        </div>
      </Card>

      {/* Top 4 Core Highlights Selector */}
      {allSelectedIds.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h2 className="text-[15px] font-bold text-[#1E1917]">{t('skills.top4Title')}</h2>
            <span className="text-[12px] font-bold text-[#C05252] tabular-nums">{topIds.length}/4</span>
          </div>
          <p className="text-[12px] text-[#6E665E] mb-3">{t('skills.top4Desc')}</p>
          <div className="flex flex-wrap gap-2">
            {allSelectedIds.map((sid) => {
              const starred = topIds.includes(sid);
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => toggleTop4(sid)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[13px] transition-colors cursor-pointer ${
                    starred
                      ? 'bg-[#FCF0E5] border-[#D95933] text-[#A83E1E] font-semibold'
                      : 'bg-[#FAF7F2] border-[#E8E2D8] text-[#6E665E]'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${starred ? 'fill-[#D95933] text-[#D95933]' : ''}`} />
                  <span>{getSkillLabel(sid, lang, customSkills)}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* Language Certifications */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#1E1917]">{t('skills.langTitle')}</h2>
          <span className="text-[11px] font-medium text-[#736B63]">{t('common.selfReported')}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_CERT_PRESETS.map((preset) => (
            <SkillChip
              key={preset}
              label={preset}
              selected={certs.some((c) => c.label === preset)}
              onClick={() => togglePresetCert(preset)}
            />
          ))}
          {certs
            .filter((c) => !LANGUAGE_CERT_PRESETS.includes(c.label))
            .map((c) => (
              <SkillChip
                key={c.id}
                label={c.label}
                selected
                onClick={() => setCerts((prev) => prev.filter((x) => x.id !== c.id))}
              />
            ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={customCert}
            onChange={(e) => setCustomCert(e.target.value)}
            placeholder={t('skills.langCustomPlaceholder')}
            className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
          />
          <SecondaryButton type="button" onClick={handleAddCustomCert} className="!min-h-[42px]">
            <Plus className="w-4 h-4" />
          </SecondaryButton>
        </div>
        <p className="text-[12px] text-[#736B63]">{t('skills.langNote')}</p>
      </Card>

      {/* Portfolio & Evidence */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[15px] font-bold text-[#1E1917]">{t('skills.portfolio')}</h2>
          <SecondaryButton type="button" onClick={() => setPortModalOpen(true)} className="!min-h-[38px] !py-1.5 !text-[12px]">
            <Plus className="w-4 h-4" />
            <span>{t('skills.addPortfolio')}</span>
          </SecondaryButton>
        </div>
        {portfolios.length > 0 && (
          <div className="space-y-2">
            {portfolios.map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-bold text-[#1E1917] truncate">{p.title}</p>
                  <p className="text-[12px] text-[#6E665E] truncate mt-0.5">
                    {p.platform} · {p.url}
                  </p>
                  {p.description && <p className="text-[12px] text-[#736B63] mt-1">{p.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => setPortfolios((prev) => prev.filter((x) => x.id !== p.id))}
                  aria-label={t('common.delete')}
                  className="p-2 text-[#736B63] hover:text-[#B93838] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Optional Coursework */}
      <Card className="p-5 space-y-3">
        <h2 className="text-[15px] font-bold text-[#1E1917]">{t('skills.courseworkTitle')}</h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={cwInput}
            onChange={(e) => setCwInput(e.target.value)}
            placeholder={t('skills.courseworkPlaceholder')}
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
          />
          <SecondaryButton type="button" onClick={handleAddCoursework} className="!min-h-[44px]">
            <Plus className="w-4 h-4" />
          </SecondaryButton>
        </div>
        {coursework.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {coursework.map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF7F2] border border-[#E8E2D8] text-[12px] text-[#1E1917]"
              >
                <span>{c.courseName}</span>
                <button
                  type="button"
                  onClick={() => setCoursework((prev) => prev.filter((x) => x.id !== c.id))}
                  className="text-[#736B63] hover:text-[#B93838] cursor-pointer"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </Card>

      <PrimaryButton fullWidth type="button" onClick={handleSave}>
        <span>{t('skills.saveProfile')}</span>
        <ArrowRight className="w-4 h-4" />
      </PrimaryButton>

      {/* Portfolio Modal */}
      <Modal open={portModalOpen} onClose={() => setPortModalOpen(false)} title={t('skills.addPortfolio')}>
        <div className="space-y-3.5">
          <div>
            <label className="block text-[13px] font-bold text-[#1E1917] mb-1">
              {t('skills.portfolioTitleLabel')}
            </label>
            <input
              type="text"
              value={portTitle}
              onChange={(e) => setPortTitle(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-bold text-[#1E1917] mb-1">
              {t('skills.portfolioUrlLabel')}
            </label>
            <input
              type="url"
              value={portUrl}
              onChange={(e) => setPortUrl(e.target.value)}
              placeholder="https://github.com/username/project"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1">
                {t('skills.portfolioPlatformLabel')}
              </label>
              <select
                value={portPlatform}
                onChange={(e) => setPortPlatform(e.target.value as PortfolioLink['platform'])}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
              >
                {(['GitHub', 'Behance', 'Canva', 'Notion', 'Google Drive', 'Website', 'PDF', 'Other'] as const).map(
                  (p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1">
                {t('skills.portfolioVisLabel')}
              </label>
              <select
                value={portVis}
                onChange={(e) => setPortVis(e.target.value as PortfolioLink['visibility'])}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
              >
                <option value="public_matching">{t('skills.visPublic')}</option>
                <option value="team_only">{t('skills.visTeam')}</option>
                <option value="private">{t('skills.visPrivate')}</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[13px] font-bold text-[#1E1917] mb-1">
              {t('skills.portfolioDescLabel')}
            </label>
            <textarea
              rows={2}
              value={portDesc}
              onChange={(e) => setPortDesc(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
            />
          </div>
          <div className="p-3 rounded-xl bg-[#FCF0E5] text-[#9A4224] text-[12px] leading-relaxed">
            {t('skills.portfolioPrivacyWarn')}
          </div>
          <label className="flex items-start gap-2.5 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              checked={portPrivacyAck}
              onChange={(e) => setPortPrivacyAck(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#DF7373]"
            />
            <span>{t('skills.portfolioPrivacyConfirm')}</span>
          </label>
          {portError && <p className="text-[13px] text-[#B93838] font-medium">{portError}</p>}
          <div className="flex gap-3 pt-1">
            <SecondaryButton type="button" onClick={() => setPortModalOpen(false)} className="flex-1">
              {t('common.cancel')}
            </SecondaryButton>
            <PrimaryButton type="button" onClick={handleAddPortfolio} className="flex-1">
              {t('common.add')}
            </PrimaryButton>
          </div>
        </div>
      </Modal>
    </div>
  );
};

/** B6: Profile Complete Anonymous Card (/profile/complete) */
export const ProfileCompletePage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, currentProfile } = useApp();
  const { lang, t } = useI18n();

  if (!currentUser || !currentProfile) return null;

  const discMeta = currentProfile.primaryDISC ? DISC_ARCHETYPES[currentProfile.primaryDISC] : null;
  const topSkills =
    currentProfile.topSkillIds.length > 0
      ? currentProfile.topSkillIds
      : [...currentProfile.hardSkillIds, ...currentProfile.softSkillIds].slice(0, 4);

  return (
    <div className="py-4 space-y-5">
      <div className="flex justify-end">
        <LanguageSwitcher compact />
      </div>

      <div>
        <h1 className="text-[26px] font-bold text-[#1E1917]">{t('complete.title')}</h1>
        <p className="text-[14px] text-[#6E665E] mt-1">{t('complete.subtitle')}</p>
      </div>

      {/* Anonymous Digital Card */}
      <Card className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <MascotAvatar type={currentProfile.primaryDISC} size="lg" />
            <div>
              <h2 className="text-[19px] font-bold text-[#1E1917]">{currentProfile.anonymousId}</h2>
              <p className="text-[13px] text-[#6E665E] mt-0.5">
                {getDepartmentLabel(currentProfile.department, lang)} ·{' '}
                {getAcademicYearLabel(currentProfile.academicYear, lang)}
              </p>
            </div>
          </div>
          {currentUser.emailVerified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EAF7EE] text-[#33994D] text-[12px] font-semibold shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{t('complete.verifiedEmail')}</span>
            </span>
          )}
        </div>

        {currentProfile.primaryDISC && discMeta && (
          <div className="pt-2">
            <DISCBadge type={currentProfile.primaryDISC} showFullTitle size="md" />
            <p className="text-[13px] text-[#6E665E] mt-2 leading-relaxed">
              {lang === 'zh-TW' ? discMeta.strengthZh : discMeta.strengthEn}
            </p>
          </div>
        )}

        <div>
          <p className="text-[13px] font-bold text-[#1E1917] mb-2">{t('complete.topSkills')}</p>
          <div className="flex flex-wrap gap-2">
            {topSkills.map((sid) => (
              <SkillChip key={sid} label={getSkillLabel(sid, lang, currentProfile.customSkills)} />
            ))}
          </div>
        </div>

        {currentProfile.portfolioLinks.filter((p) => p.visibility === 'public_matching').length > 0 && (
          <div className="space-y-1.5">
            {currentProfile.portfolioLinks
              .filter((p) => p.visibility === 'public_matching')
              .map((p) => (
                <a
                  key={p.id}
                  href={p.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#C05252] hover:underline mr-4"
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  <span>{p.title}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#6E665E]">
          <span>
            {currentProfile.completedProjectCount > 0
              ? t('common.projectsCompleted', { count: currentProfile.completedProjectCount })
              : t('common.new')}
          </span>
          {currentProfile.positiveBadges.map((b) => (
            <span
              key={b.badgeId}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FCF0E5] text-[#A83E1E] font-semibold"
            >
              <Award className="w-3 h-3" />
              {getBadgeLabel(b.badgeId, lang)} ×{b.count}
            </span>
          ))}
        </div>

        <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] flex items-start gap-2.5 text-[12px] text-[#6E665E] leading-relaxed">
          <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#736B63]" />
          <span>{t('complete.privacyBanner')}</span>
        </div>
      </Card>

      <div className="space-y-3">
        <PrimaryButton fullWidth type="button" onClick={() => navigate('/courses')}>
          <span>{t('complete.exploreCourses')}</span>
          <ArrowRight className="w-4 h-4" />
        </PrimaryButton>
        <SecondaryButton fullWidth type="button" onClick={() => navigate('/profile/skills')}>
          {t('complete.editProfile')}
        </SecondaryButton>
      </div>
    </div>
  );
};
