import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Handshake, ShieldCheck, Target } from 'lucide-react';
import { PublicProfile, Team, TeamRequest } from '../../types';
import {
  getCommitmentLabel,
  getGoalLabel,
  getSkillLabel,
  GROWTH_ROLE_OPTIONS,
  PROJECT_ROLE_OPTIONS,
} from '../../data/skills';
import { useI18n } from '../../i18n/I18nContext';
import { MascotAvatar } from '../MascotIllustration';
import { DISCBadge, Modal, PrimaryButton, SecondaryButton, SkillChip } from './Primitives';

/** D2: Leader Send Invitation Modal */
export const InvitationModal: React.FC<{
  open: boolean;
  onClose: () => void;
  candidate: PublicProfile;
  team: Team;
  confirmedCount: number;
  matchScore: number | null;
  onSubmit: (roles: string[], message: string) => void;
}> = ({ open, onClose, candidate, team, confirmedCount, matchScore, onSubmit }) => {
  const { lang, t } = useI18n();
  const [selectedRoles, setSelectedRoles] = useState<string[]>(
    team.openRoles.length > 0 ? [team.openRoles[0]] : ['data_analyst']
  );
  const [message, setMessage] = useState('');

  const toggleRole = (roleId: string) => {
    setSelectedRoles((prev) =>
      prev.includes(roleId) ? (prev.length > 1 ? prev.filter((r) => r !== roleId) : prev) : [...prev, roleId]
    );
  };

  return (
    <Modal open={open} onClose={onClose} title={t('candidate.inviteModalTitle')}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8]">
          <MascotAvatar type={candidate.primaryDISC} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-[14px] font-bold text-[#1E1917]">{candidate.anonymousId}</p>
            <p className="text-[12px] text-[#6E665E]">
              {t('candidate.targetTeam')}: <strong className="text-[#1E1917]">{team.teamName}</strong> (
              {t('common.membersCount', { current: confirmedCount, max: team.capacity })})
            </p>
          </div>
          {matchScore !== null && (
            <span className="px-2.5 py-1 rounded-full bg-[#FAE8E8] text-[#C05252] text-[12px] font-bold tabular-nums">
              {t('match.scoreLabel', { score: matchScore })}
            </span>
          )}
        </div>

        <div>
          <label className="block text-[13px] font-bold text-[#1E1917] mb-2">
            {t('candidate.proposedRoles')}
          </label>
          <div className="flex flex-wrap gap-2">
            {PROJECT_ROLE_OPTIONS.map((role) => (
              <SkillChip
                key={role.id}
                label={lang === 'zh-TW' ? role.zh : role.en}
                selected={selectedRoles.includes(role.id)}
                onClick={() => toggleRole(role.id)}
              />
            ))}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-1.5 text-[12px] text-[#6E665E]">
          <p className="flex items-center gap-2">
            <Target className="w-3.5 h-3.5 text-[#C05252]" />
            <span>{getGoalLabel(team.primaryGoal, lang, team.customGoal)}</span>
          </p>
          <p className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-[#C05252]" />
            <span>{getCommitmentLabel(team.weeklyCommitment, lang)}</span>
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#C05252]" />
            <span>{lang === 'zh-TW' ? team.meetingPreferencesZh : team.meetingPreferencesEn}</span>
          </p>
        </div>

        <div>
          <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
            {t('candidate.inviteMessage')}
          </label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t('candidate.inviteMessagePlaceholder')}
            className="w-full rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none px-3.5 py-2.5 text-[14px] text-[#1E1917]"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <SecondaryButton type="button" onClick={onClose} className="flex-1">
            {t('common.cancel')}
          </SecondaryButton>
          <PrimaryButton
            type="button"
            className="flex-[1.5]"
            onClick={() => onSubmit(selectedRoles, message)}
          >
            {t('candidate.confirmSendInvite')}
          </PrimaryButton>
        </div>
      </div>
    </Modal>
  );
};

/** D6: Student Apply to Team Modal */
export const ApplicationModal: React.FC<{
  open: boolean;
  onClose: () => void;
  applicant: PublicProfile;
  team: Team;
  onSubmit: (roles: string[], skills: string[], message: string) => void;
}> = ({ open, onClose, applicant, team, onSubmit }) => {
  const { lang, t } = useI18n();
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const mySkills = Array.from(new Set([...applicant.topSkillIds, ...applicant.hardSkillIds, ...applicant.softSkillIds])).slice(0, 8);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (open) {
      setSelectedRoles([]);
      setSelectedSkills([]);
      setMessage('');
      setFormError('');
    }
  }, [open, team.teamId]);

  const availableRoles =
    team.openRoles.length > 0
      ? PROJECT_ROLE_OPTIONS.filter((r) => team.openRoles.includes(r.id))
      : PROJECT_ROLE_OPTIONS.slice(0, 4);

  const handleConfirmSubmit = () => {
    if (selectedRoles.length === 0) {
      setFormError(
        lang === 'zh-TW'
          ? '請先選擇至少一個你想填補的角色'
          : 'Please select at least one role you want to fill.'
      );
      return;
    }
    if (mySkills.length > 0 && selectedSkills.length === 0) {
      setFormError(
        lang === 'zh-TW'
          ? '請先勾選至少一項你能貢獻的專長'
          : 'Please select at least one skill you can contribute.'
      );
      return;
    }
    setFormError('');
    onSubmit(selectedRoles, selectedSkills, message);
  };

  return (
    <Modal open={open} onClose={onClose} title={t('team.applyModalTitle')}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#FAE8E8]/60 border border-[#F08B8B]/40">
          <MascotAvatar type={applicant.primaryDISC} size="sm" />
          <div>
            <p className="text-[14px] font-bold text-[#1E1917]">{applicant.anonymousId}</p>
            <div className="mt-0.5 flex items-center gap-2">
              {applicant.primaryDISC && <DISCBadge type={applicant.primaryDISC} />}
              <span className="text-[12px] text-[#6E665E]">→ {team.teamName}</span>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[13px] font-bold text-[#1E1917] mb-2">
            {t('team.selectRoleToFill')}
          </label>
          <div className="flex flex-wrap gap-2">
            {availableRoles.map((role) => (
              <SkillChip
                key={role.id}
                label={lang === 'zh-TW' ? role.zh : role.en}
                selected={selectedRoles.includes(role.id)}
                onClick={() => {
                  setFormError('');
                  setSelectedRoles((prev) =>
                    prev.includes(role.id) ? prev.filter((r) => r !== role.id) : [...prev, role.id]
                  );
                }}
              />
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[13px] font-bold text-[#1E1917] mb-2">
            {t('team.contributingSkills')}
          </label>
          <div className="flex flex-wrap gap-2">
            {mySkills.map((sid) => (
              <SkillChip
                key={sid}
                label={getSkillLabel(sid, lang, applicant.customSkills)}
                selected={selectedSkills.includes(sid)}
                onClick={() => {
                  setFormError('');
                  setSelectedSkills((prev) =>
                    prev.includes(sid) ? prev.filter((s) => s !== sid) : [...prev, sid]
                  );
                }}
              />
            ))}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-1 text-[12px] text-[#6E665E]">
          <p className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-[#C05252]" />
            <span>{getCommitmentLabel(team.weeklyCommitment, lang)}</span>
          </p>
          <p className="flex items-center gap-2">
            <Target className="w-3.5 h-3.5 text-[#C05252]" />
            <span>{getGoalLabel(team.primaryGoal, lang, team.customGoal)}</span>
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#C05252]" />
            <span>{lang === 'zh-TW' ? team.meetingPreferencesZh : team.meetingPreferencesEn}</span>
          </p>
        </div>

        <div>
          <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
            {t('team.applyMessage')}
          </label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t('team.applyMessagePlaceholder')}
            className="w-full rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none px-3.5 py-2.5 text-[14px] text-[#1E1917]"
          />
        </div>

        {formError && (
          <p className="text-[13px] font-semibold text-[#C05252]">{formError}</p>
        )}

        <div className="flex items-center gap-3 pt-2">
          <SecondaryButton type="button" onClick={onClose} className="flex-1">
            {t('common.cancel')}
          </SecondaryButton>
          <PrimaryButton
            type="button"
            className="flex-[1.5]"
            onClick={handleConfirmSubmit}
          >
            {t('team.submitApply')}
          </PrimaryButton>
        </div>
      </div>
    </Modal>
  );
};

/** E2: Accept Match Confirmation Modal */
export const AcceptMatchModal: React.FC<{
  open: boolean;
  onClose: () => void;
  request: TeamRequest;
  team: Team;
  candidateProfile: PublicProfile;
  currentMembersCount: number;
  isLeaderAccepting: boolean;
  onConfirm: () => void;
}> = ({
  open,
  onClose,
  request,
  team,
  candidateProfile,
  currentMembersCount,
  isLeaderAccepting,
  onConfirm,
}) => {
  const { lang, t } = useI18n();
  const nextCount = Math.min(team.capacity, currentMembersCount + 1);
  const roleLabel =
    PROJECT_ROLE_OPTIONS.find((r) => r.id === request.proposedRoles[0])?.[lang === 'zh-TW' ? 'zh' : 'en'] ||
    request.proposedRoles[0] ||
    '—';

  return (
    <Modal open={open} onClose={onClose} maxWidthClass="max-w-md">
      <div className="text-center">
        <div className="w-14 h-14 rounded-full bg-[#FAE8E8] text-[#C05252] flex items-center justify-center mx-auto mb-3">
          <Handshake className="w-7 h-7" />
        </div>
        <h2 className="text-[20px] font-bold text-[#1E1917]">
          {isLeaderAccepting ? t('request.acceptModalLeaderTitle') : t('request.acceptModalTitle')}
        </h2>
        <p className="text-[13px] text-[#6E665E] mt-1">
          {team.teamName} · {candidateProfile.anonymousId}
        </p>
      </div>

      <div className="mt-5 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-2 text-[13px]">
        <div className="flex justify-between">
          <span className="text-[#6E665E]">{t('request.afterAcceptMembers', { count: nextCount, max: team.capacity })}</span>
          {request.matchScoreSnapshot !== null && (
            <span className="font-bold text-[#C05252] tabular-nums">
              {t('match.scoreLabel', { score: request.matchScoreSnapshot })}
            </span>
          )}
        </div>
        <p className="text-[#1E1917] font-medium">
          {t('passport.role')}: {roleLabel}
        </p>
        <p className="text-[#6E665E]">
          {getCommitmentLabel(team.weeklyCommitment, lang)} · {getGoalLabel(team.primaryGoal, lang, team.customGoal)}
        </p>
        <p className="text-[#6E665E]">
          {lang === 'zh-TW' ? team.meetingPreferencesZh : team.meetingPreferencesEn}
        </p>
      </div>

      <div className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-[#EAF7EE] text-[#226B36] text-[12px] leading-relaxed">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{t('request.consentNotice')}</span>
      </div>

      <div className="mt-6 space-y-2.5">
        <PrimaryButton fullWidth type="button" onClick={onConfirm}>
          {t('request.confirmEnter')}
        </PrimaryButton>
        <SecondaryButton fullWidth type="button" onClick={onClose}>
          {t('common.cancel')}
        </SecondaryButton>
      </div>
    </Modal>
  );
};

/** F3: Role Growth Modal (first visit to team chat) */
export const RoleGrowthModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSelect: (roleId?: string) => void;
}> = ({ open, onClose, onSelect }) => {
  const { lang, t } = useI18n();
  const [picked, setPicked] = useState<string>(GROWTH_ROLE_OPTIONS[0].id);

  return (
    <Modal open={open} onClose={onClose} title={t('roleGrowth.title')}>
      <p className="text-[13px] text-[#6E665E] leading-relaxed mb-4">{t('roleGrowth.desc')}</p>
      <div className="space-y-2.5 mb-6">
        {GROWTH_ROLE_OPTIONS.map((opt) => {
          const active = picked === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPicked(opt.id)}
              className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                active
                  ? 'bg-[#FAE8E8] border-[#F08B8B]'
                  : 'bg-[#FAF7F2] border-[#E8E2D8] hover:border-[#D5CBBF]'
              }`}
            >
              <p className={`text-[14px] font-bold ${active ? 'text-[#C05252]' : 'text-[#1E1917]'}`}>
                {lang === 'zh-TW' ? opt.zh : opt.en}
              </p>
              <p className="text-[12px] text-[#6E665E] mt-0.5">
                {lang === 'zh-TW' ? opt.descZh : opt.descEn}
              </p>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        <SecondaryButton
          type="button"
          className="flex-1"
          onClick={() => {
            onSelect(undefined);
            onClose();
          }}
        >
          {t('roleGrowth.skip')}
        </SecondaryButton>
        <PrimaryButton
          type="button"
          className="flex-[1.5]"
          onClick={() => {
            onSelect(picked);
            onClose();
          }}
        >
          {t('roleGrowth.confirm')}
        </PrimaryButton>
      </div>
    </Modal>
  );
};
