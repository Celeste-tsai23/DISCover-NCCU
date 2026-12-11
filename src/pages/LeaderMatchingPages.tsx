import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  Link as LinkIcon,
  Lock,
  Plus,
  Sparkles,
  Target,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CommitmentLevel,
  CourseGoalCode,
  DISCType,
  PendingRegisteredMember,
  RequiredSkillSpec,
} from '../types';
import {
  COMMITMENT_OPTIONS,
  COURSE_GOAL_OPTIONS,
  getAcademicYearLabel,
  getBadgeLabel,
  getCommitmentLabel,
  getDepartmentLabel,
  getGoalLabel,
  getSkillLabel,
  HARD_SKILLS,
  PROJECT_ROLE_OPTIONS,
} from '../data/skills';
import { DISC_ARCHETYPES } from '../data/discQuestions';
import { calculateMatchScore } from '../services/matchingEngine';
import { getUserMemberCode, useApp } from '../context/AppContext';
import { useI18n } from '../i18n/I18nContext';
import { MascotAvatar } from '../components/MascotIllustration';
import {
  Card,
  DISCBadge,
  EmptyState,
  MatchScoreBadge,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SkillChip,
} from '../components/ui/Primitives';
import { InvitationModal } from '../components/ui/MatchModals';

/** C2.5: Create New Team / Register Existing Team (/courses/:courseId/teams/create) */
export const CreateTeamPage: React.FC = () => {
  const { courseId = 'course_mis302' } = useParams();
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    createOrRegisterTeam,
    getUserTeamInCourse,
    getConfirmedMembers,
    findUserByMemberId,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const existingTeam = getUserTeamInCourse(courseId);
  const existingTeamMembersCount = existingTeam ? getConfirmedMembers(existingTeam.teamId).length : 0;
  const isExistingLeader = Boolean(existingTeam && currentUser && existingTeam.leaderId === currentUser.userId);
  const isExistingFull = Boolean(
    existingTeam && (existingTeamMembersCount >= existingTeam.capacity || existingTeam.recruitingStatus === 'FULL')
  );

  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [teamName, setTeamName] = useState('');
  const [projectTopic, setProjectTopic] = useState('');
  const [description, setDescription] = useState('');
  const [capacity, setCapacity] = useState(4);
  const [goal, setGoal] = useState<CourseGoalCode>('A');
  const [commitment, setCommitment] = useState<CommitmentLevel>(3);
  const [requiredSkills, setRequiredSkills] = useState<RequiredSkillSpec[]>([
    { skillId: 'stat_r_spss', weight: 2 },
    { skillId: 'python_coding', weight: 2 },
  ]);
  const [openRoles, setOpenRoles] = useState<string[]>(['data_analyst', 'backend_arch']);
  const [meetingPref, setMeetingPref] = useState('');
  const [norms, setNorms] = useState('');
  const [memberIdInput, setMemberIdInput] = useState('');
  const [memberIdError, setMemberIdError] = useState('');
  const [knownMemberIds, setKnownMemberIds] = useState<string[]>([]);

  const toggleReqSkill = (skillId: string) => {
    setRequiredSkills((prev) => {
      const found = prev.find((s) => s.skillId === skillId);
      if (!found) return [...prev, { skillId, weight: 2 }];
      if (found.weight === 2) return prev.map((s) => (s.skillId === skillId ? { ...s, weight: 1 } : s));
      return prev.filter((s) => s.skillId !== skillId);
    });
  };

  const handleAddKnownMember = () => {
    const query = memberIdInput.trim();
    setMemberIdError('');
    if (!query) return;

    if (knownMemberIds.length >= capacity - 1) {
      setMemberIdError(t('team.memberIdCapacityError', { max: capacity - 1 }));
      return;
    }

    const foundUser = findUserByMemberId(query);
    if (!foundUser) {
      setMemberIdError(t('team.memberIdNotFound'));
      return;
    }
    if (foundUser.userId === currentUser?.userId) {
      setMemberIdError(t('team.memberIdSelfError'));
      return;
    }
    if (knownMemberIds.includes(foundUser.userId)) {
      setMemberIdError(t('team.memberIdDuplicateError'));
      return;
    }
    const alreadyTeamed = db.memberships.some(
      (m) => m.courseId === courseId && m.userId === foundUser.userId && m.membershipStatus === 'CONFIRMED'
    );
    if (alreadyTeamed) {
      setMemberIdError(t('team.memberIdAlreadyTeamedError'));
      return;
    }

    setKnownMemberIds((prev) => [...prev, foundUser.userId]);
    setMemberIdInput('');
  };

  const handleCapacityChange = (nextCap: number) => {
    setCapacity(nextCap);
    setKnownMemberIds((prev) => prev.slice(0, Math.max(0, nextCap - 1)));
    setMemberIdError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) {
      pushToast(t('assessment.incompleteError'), 'error');
      return;
    }

    const resolvedPending: PendingRegisteredMember[] =
      mode === 'existing'
        ? knownMemberIds.map((uid, idx) => {
            const u = db.users[uid];
            const p = db.profiles[uid];
            return {
              id: `pm_${Date.now()}_${idx}`,
              label: u ? getUserMemberCode(u) : uid,
              candidateId: uid,
              discType: p?.primaryDISC || 'C',
              role: openRoles[0] || 'data_analyst',
              status: 'PENDING_CONFIRMATION',
            };
          })
        : [];

    const res = createOrRegisterTeam({
      courseId,
      mode,
      teamName,
      projectTopic: projectTopic || teamName,
      description: description || projectTopic || teamName,
      capacity,
      weeklyCommitment: commitment,
      primaryGoal: goal,
      requiredSkills,
      openRoles,
      meetingPreferences: meetingPref || (lang === 'zh-TW' ? '每週固定討論' : 'Weekly team sync'),
      collaborationNorms: norms || (lang === 'zh-TW' ? '準時交付與透明溝通' : 'Punctual milestones & open communication'),
      pendingRegisteredMembers: resolvedPending,
      knownMemberUserIds: mode === 'existing' ? knownMemberIds : [],
    });

    if (!res.ok) {
      pushToast(t(res.errorKey || 'team.alreadyInTeamError'), 'error');
      return;
    }
    if (mode === 'existing' && knownMemberIds.length > 0) {
      pushToast(t('team.reservedInviteSentToast', { count: knownMemberIds.length }), 'success');
    } else {
      pushToast(t('common.saved'), 'success');
    }
    navigate(`/courses/${courseId}/candidates`);
  };

  if (existingTeam) {
    return (
      <div className="space-y-5">
        <PageHeader title={t('team.createTitle')} backTo={`/courses/${courseId}/hub`} />
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title={t('team.alreadyInTeamError')}
          description={existingTeam.teamName}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <SecondaryButton type="button" onClick={() => navigate(`/teams/${existingTeam.teamId}/members`)}>
                {t('teams.viewRoster')}
              </SecondaryButton>
              {isExistingLeader && !isExistingFull && (
                <PrimaryButton type="button" onClick={() => navigate(`/courses/${courseId}/candidates`)}>
                  {t('candidate.open')}
                </PrimaryButton>
              )}
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader title={t('team.createTitle')} backTo={`/courses/${courseId}/hub`} />

      {/* Dual Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-white border border-[#E8E2D8]">
        <button
          type="button"
          onClick={() => setMode('new')}
          className={`min-h-[42px] rounded-xl text-[13px] font-bold transition-colors cursor-pointer ${
            mode === 'new' ? 'bg-[#DF7373] text-white' : 'text-[#6E665E] hover:text-[#1E1917]'
          }`}
        >
          {t('team.modeNew')}
        </button>
        <button
          type="button"
          onClick={() => setMode('existing')}
          className={`min-h-[42px] rounded-xl text-[13px] font-bold transition-colors cursor-pointer ${
            mode === 'existing' ? 'bg-[#DF7373] text-white' : 'text-[#6E665E] hover:text-[#1E1917]'
          }`}
        >
          {t('team.modeExisting')}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Card className="p-5 space-y-4">
          <div>
            <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">{t('team.nameLabel')}</label>
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder={t('team.namePlaceholder')}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[15px]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">{t('team.topicLabel')}</label>
            <input
              type="text"
              value={projectTopic}
              onChange={(e) => setProjectTopic(e.target.value)}
              placeholder={t('team.topicPlaceholder')}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[15px]"
            />
          </div>
          <div>
            <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">{t('team.descLabel')}</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('team.descPlaceholder')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">{t('team.targetSize')}</label>
              <select
                value={capacity}
                onChange={(e) => handleCapacityChange(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
              >
                {[3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">{t('team.commitmentLabel')}</label>
              <select
                value={commitment}
                onChange={(e) => setCommitment(Number(e.target.value) as CommitmentLevel)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
              >
                {COMMITMENT_OPTIONS.map((c) => (
                  <option key={c.level} value={c.level}>
                    {lang === 'zh-TW' ? c.shortZh : c.shortEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">{t('team.goalLabel')}</label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value as CourseGoalCode)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
              >
                {COURSE_GOAL_OPTIONS.filter((g) => g.code !== 'F').map((g) => (
                  <option key={g.code} value={g.code}>
                    {lang === 'zh-TW' ? g.zh : g.en}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {/* Mode B: Register Existing Members by Member ID (48h Reserved Seats) */}
        {mode === 'existing' && (
          <Card className="p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#1E1917] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#C05252]" />
                <span>{t('team.existingMembersTitle')}</span>
              </h2>
              <span className="text-[12px] font-bold text-[#C05252] tabular-nums">
                {knownMemberIds.length} / {Math.max(0, capacity - 1)}
              </span>
            </div>
            <p className="text-[12px] text-[#6E665E] leading-relaxed">{t('team.existingMembersHint')}</p>

            {/* Member ID input row */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={memberIdInput}
                onChange={(e) => {
                  setMemberIdInput(e.target.value);
                  setMemberIdError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddKnownMember();
                  }
                }}
                placeholder={t('team.memberIdInputPlaceholder')}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[14px]"
              />
              <SecondaryButton
                type="button"
                onClick={() => handleAddKnownMember()}
                disabled={knownMemberIds.length >= capacity - 1}
                className="!min-h-[44px] !px-4 !text-[13px] shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{t('team.addExistingMember')}</span>
              </SecondaryButton>
            </div>

            {memberIdError && (
              <p className="text-[12px] font-semibold text-[#B93838] bg-[#FDF1F1] px-3 py-2 rounded-xl">
                {memberIdError}
              </p>
            )}

            {/* Added known teammates list (ID-only to preserve anonymity before acceptance) */}
            {knownMemberIds.length > 0 && (
              <div className="space-y-2">
                {knownMemberIds.map((uid) => {
                  const u = db.users[uid];
                  if (!u) return null;
                  const code = getUserMemberCode(u);
                  return (
                    <div
                      key={uid}
                      className="px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] font-semibold text-[#6E665E]">
                          {lang === 'zh-TW' ? '組員 ID' : 'Member ID'}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-[#FAE8E8] text-[#C05252] text-[13px] font-extrabold tabular-nums">
                          {code}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FCF0E5] text-[#B7561F] text-[11px] font-semibold">
                          {t('team.pendingConfirmBadge')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setKnownMemberIds((prev) => prev.filter((id) => id !== uid))}
                          className="p-1.5 text-[#736B63] hover:text-[#B93838] cursor-pointer"
                          aria-label={t('common.delete')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Live seat breakdown */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center">
              <div className="p-2.5 rounded-xl bg-[#FAF7F2]">
                <p className="text-[11px] text-[#6E665E]">{t('team.targetSize')}</p>
                <p className="text-[18px] font-bold tabular-nums">{capacity}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF7F2]">
                <p className="text-[11px] text-[#6E665E]">{t('team.currentSize')}</p>
                <p className="text-[18px] font-bold tabular-nums">1</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FCF0E5]">
                <p className="text-[11px] text-[#B7561F]">{t('team.reservedCountLabel')}</p>
                <p className="text-[18px] font-bold text-[#B7561F] tabular-nums">{knownMemberIds.length}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAE8E8]">
                <p className="text-[11px] text-[#C05252]">{t('team.openSlots')}</p>
                <p className="text-[18px] font-bold text-[#C05252] tabular-nums">
                  {Math.max(0, capacity - 1 - knownMemberIds.length)}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Skills & Open Roles */}
        <Card className="p-5 space-y-4">
          <div>
            <h2 className="text-[14px] font-bold text-[#1E1917] mb-2">{t('team.requiredSkillsLabel')}</h2>
            <div className="flex flex-wrap gap-2">
              {HARD_SKILLS.slice(0, 14).map((s) => {
                const spec = requiredSkills.find((r) => r.skillId === s.id);
                return (
                  <SkillChip
                    key={s.id}
                    label={lang === 'zh-TW' ? s.nameZh : s.nameEn}
                    selected={Boolean(spec)}
                    badgeText={spec ? (spec.weight === 2 ? t('team.weightRequired') : t('team.weightBonus')) : undefined}
                    onClick={() => toggleReqSkill(s.id)}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="text-[14px] font-bold text-[#1E1917] mb-2">{t('team.openRolesLabel')}</h2>
            <div className="flex flex-wrap gap-2">
              {PROJECT_ROLE_OPTIONS.map((r) => (
                <SkillChip
                  key={r.id}
                  label={lang === 'zh-TW' ? r.zh : r.en}
                  selected={openRoles.includes(r.id)}
                  onClick={() =>
                    setOpenRoles((prev) =>
                      prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id]
                    )
                  }
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">{t('team.meetingPrefLabel')}</label>
              <input
                type="text"
                value={meetingPref}
                onChange={(e) => setMeetingPref(e.target.value)}
                placeholder={t('team.meetingPrefPlaceholder')}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">{t('team.normsLabel')}</label>
              <input
                type="text"
                value={norms}
                onChange={(e) => setNorms(e.target.value)}
                placeholder={t('team.normsPlaceholder')}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
              />
            </div>
          </div>
        </Card>

        <PrimaryButton fullWidth type="submit">
          <span>{t('team.saveAndFind')}</span>
          <ArrowRight className="w-4 h-4" />
        </PrimaryButton>
      </form>
    </div>
  );
};

/** C3: Open to Invitations Candidate List (/courses/:courseId/candidates) */
export const CandidatesListPage: React.FC = () => {
  const { courseId = 'course_mis302' } = useParams();
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    getUserTeamInCourse,
    getConfirmedMembers,
    getTeamSeatStatus,
    sendInvitation,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const myTeam = getUserTeamInCourse(courseId);
  const myTeamMembers = myTeam ? getConfirmedMembers(myTeam.teamId) : [];
  const seatStatus = myTeam ? getTeamSeatStatus(myTeam.teamId) : null;
  const isLeader = Boolean(myTeam && currentUser && myTeam.leaderId === currentUser.userId);
  const isTeamFull = Boolean(seatStatus?.isFull);
  const canSearchAndInvite = Boolean(myTeam && isLeader && !isTeamFull);

  const [discFilter, setDiscFilter] = useState<'ALL' | DISCType>('ALL');
  const [goalFilter, setGoalFilter] = useState<'ALL' | CourseGoalCode>('ALL');
  const [sortBy, setSortBy] = useState<'match' | 'skill' | 'goal'>('match');
  const [inviteTargetId, setInviteTargetId] = useState<string | null>(null);

  const openCandidates = useMemo(() => {
    const blocked = new Set(currentUser?.blockedUserIds ?? []);
    return db.enrollments
      .filter(
        (e) =>
          e.courseId === courseId &&
          !e.currentTeamId &&
          e.openToInvitations &&
          e.userId !== currentUser?.userId &&
          !blocked.has(e.userId)
      )
      .map((enrollment) => {
        const profile = db.profiles[enrollment.userId];
        const match = myTeam
          ? calculateMatchScore(
              profile,
              enrollment,
              myTeam,
              myTeamMembers.map((m) => m.profile),
              lang
            )
          : null;
        return { enrollment, profile, match };
      })
      .filter((x) => Boolean(x.profile));
  }, [db.enrollments, db.profiles, courseId, currentUser, myTeam, myTeamMembers, lang]);

  const counts = useMemo(() => {
    const c = { ALL: openCandidates.length, C: 0, D: 0, I: 0, S: 0 };
    openCandidates.forEach(({ profile }) => {
      if (profile.primaryDISC) c[profile.primaryDISC] += 1;
    });
    return c;
  }, [openCandidates]);

  const getInviteStatus = (candidateUserId: string): 'PENDING' | 'DECLINED' | 'ACCEPTED' | null => {
    if (!myTeam) return null;
    if (
      db.requests.some(
        (r) =>
          r.teamId === myTeam.teamId &&
          r.candidateUserId === candidateUserId &&
          r.status === 'PENDING'
      )
    ) {
      return 'PENDING';
    }
    if (
      db.requests.some(
        (r) =>
          r.teamId === myTeam.teamId &&
          r.candidateUserId === candidateUserId &&
          r.status === 'ACCEPTED'
      )
    ) {
      return 'ACCEPTED';
    }
    if (
      db.requests.some(
        (r) =>
          r.teamId === myTeam.teamId &&
          r.candidateUserId === candidateUserId &&
          r.status === 'DECLINED'
      )
    ) {
      return 'DECLINED';
    }
    return null;
  };

  const filtered = useMemo(() => {
    return openCandidates
      .filter((item) => {
        if (discFilter !== 'ALL' && item.profile.primaryDISC !== discFilter) return false;
        if (goalFilter !== 'ALL' && item.enrollment.primaryGoal !== goalFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const aInvited = getInviteStatus(a.profile.userId) !== null ? 1 : 0;
        const bInvited = getInviteStatus(b.profile.userId) !== null ? 1 : 0;
        if (aInvited !== bInvited) return aInvited - bInvited;

        if (!a.match || !b.match) return a.profile.anonymousId.localeCompare(b.profile.anonymousId);
        if (sortBy === 'skill') return (b.match.breakdown.skills ?? -1) - (a.match.breakdown.skills ?? -1);
        if (sortBy === 'goal') return (b.match.breakdown.goal ?? -1) - (a.match.breakdown.goal ?? -1);
        return (b.match.score ?? -1) - (a.match.score ?? -1);
      });
  }, [openCandidates, discFilter, goalFilter, sortBy, myTeam, db.requests]);

  const inviteTarget = inviteTargetId
    ? openCandidates.find((c) => c.profile.userId === inviteTargetId)
    : undefined;

  const handleSendInvite = (roles: string[], message: string) => {
    if (!myTeam || !inviteTarget) return;
    const res = sendInvitation({
      courseId,
      teamId: myTeam.teamId,
      candidateUserId: inviteTarget.profile.userId,
      proposedRoles: roles,
      message,
      matchScoreSnapshot: inviteTarget.match?.score ?? null,
    });
    if (!res.ok || !res.data) {
      pushToast(t(res.errorKey || 'request.errorDuplicate'), 'error');
      return;
    }
    setInviteTargetId(null);
    navigate(`/requests/${res.data.requestId}/invitation-sent`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${t('candidate.open')} (${counts.ALL})`}
        backTo={`/courses/${courseId}/hub`}
      />

      {!myTeam && (
        <Card className="p-4 bg-[#FCF0E5] border-[#D95933]/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#B7561F] shrink-0 mt-0.5" />
            <p className="text-[13px] font-medium text-[#9A4224]">{t('candidate.needTeamFirst')}</p>
          </div>
          <PrimaryButton
            type="button"
            onClick={() => navigate(`/courses/${courseId}/teams/create`)}
            className="!min-h-[38px] !py-1.5 !text-[12px]"
          >
            {t('course.cardFindBtn')}
          </PrimaryButton>
        </Card>
      )}

      {myTeam && !isLeader && (
        <Card className="p-4 bg-[#FAF7F2] border-[#E8E2D8] flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[#736B63] shrink-0 mt-0.5" />
          <p className="text-[13px] font-medium text-[#5B524B]">{t('candidate.leaderOnlyLock')}</p>
        </Card>
      )}

      {myTeam && isLeader && isTeamFull && (
        <Card className="p-4 bg-[#FCF0E5] border-[#D95933]/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#B7561F] shrink-0 mt-0.5" />
            <p className="text-[13px] font-medium text-[#9A4224]">
              {t('candidate.teamFullLock', {
                current: myTeamMembers.length,
                max: myTeam.capacity,
              })}
            </p>
          </div>
          <SecondaryButton
            type="button"
            onClick={() => navigate(`/teams/${myTeam.teamId}/members`)}
            className="!min-h-[36px] !py-1 !text-[12px]"
          >
            {t('teams.viewRoster')}
          </SecondaryButton>
        </Card>
      )}

      {canSearchAndInvite && seatStatus && seatStatus.activeReservedCount > 0 && (
        <Card className="p-4 bg-[#FFF5E6] border-[#F5D7A8] flex items-start gap-2.5">
          <Clock className="w-4 h-4 text-[#B86A00] shrink-0 mt-0.5" />
          <p className="text-[12px] font-medium text-[#8A530B] leading-relaxed">
            {t('team.reservedBanner', {
              reserved: seatStatus.activeReservedCount,
              open: seatStatus.openSlotsForNewMembers,
            })}
          </p>
        </Card>
      )}

      {/* DISC Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ['ALL', `${t('common.all')} (${counts.ALL})`],
            ['C', `${lang === 'zh-TW' ? '貓頭鷹' : 'Owl'} (${counts.C})`],
            ['D', `${lang === 'zh-TW' ? '老虎' : 'Tiger'} (${counts.D})`],
            ['I', `${lang === 'zh-TW' ? '孔雀' : 'Peacock'} (${counts.I})`],
            ['S', `${lang === 'zh-TW' ? '無尾熊' : 'Koala'} (${counts.S})`],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setDiscFilter(val)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              discFilter === val
                ? 'bg-[#DF7373] text-white'
                : 'bg-white border border-[#E8E2D8] text-[#6E665E]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Secondary Filter & Sort Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <select
          value={goalFilter}
          onChange={(e) => setGoalFilter(e.target.value as 'ALL' | CourseGoalCode)}
          className="min-h-[38px] px-3 rounded-xl bg-white border border-[#E8E2D8] text-[13px] font-medium"
        >
          <option value="ALL">{t('team.goalLabel')}: {t('common.all')}</option>
          {COURSE_GOAL_OPTIONS.filter((g) => g.code !== 'F').map((g) => (
            <option key={g.code} value={g.code}>
              {lang === 'zh-TW' ? g.zh : g.en}
            </option>
          ))}
        </select>

        {myTeam && (
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'match' | 'skill' | 'goal')}
            className="min-h-[38px] px-3 rounded-xl bg-white border border-[#E8E2D8] text-[13px] font-medium"
          >
            <option value="match">{t('candidate.sortMatch')}</option>
            <option value="skill">{t('candidate.sortSkill')}</option>
            <option value="goal">{t('candidate.sortGoal')}</option>
          </select>
        )}
      </div>

      {/* Candidate Cards */}
      {filtered.length === 0 ? (
        <EmptyState icon={<Users className="w-6 h-6" />} title={t('candidate.empty')} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(({ profile, enrollment, match }) => {
            const inviteStatus = getInviteStatus(profile.userId);
            const invited = inviteStatus !== null;
            const skillsToShow = (profile.topSkillIds.length > 0 ? profile.topSkillIds : profile.hardSkillIds).slice(0, 3);
            return (
              <Card key={profile.userId} className="p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      onClick={() => {
                        if (canSearchAndInvite) {
                          navigate(`/courses/${courseId}/candidates/${profile.userId}`);
                        }
                      }}
                      className={`flex items-center gap-3 ${
                        canSearchAndInvite ? 'cursor-pointer' : 'cursor-not-allowed opacity-75'
                      }`}
                    >
                      <MascotAvatar type={profile.primaryDISC} size="md" />
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3
                            className={`text-[16px] font-bold text-[#1E1917] ${
                              canSearchAndInvite ? 'hover:text-[#C05252]' : ''
                            }`}
                          >
                            {profile.anonymousId}
                          </h3>
                          {(inviteStatus === 'DECLINED' || inviteStatus === 'ACCEPTED') && (
                            <span className="px-2 py-0.5 rounded-full bg-[#F6EEE0] border border-[#E8E2D8] text-[#736B63] text-[10px] font-bold">
                              {t('candidate.previouslyInvited')}
                            </span>
                          )}
                        </div>
                        <p className="text-[12px] text-[#6E665E]">
                          {getDepartmentLabel(profile.department, lang)} ·{' '}
                          {getAcademicYearLabel(profile.academicYear, lang)}
                        </p>
                      </div>
                    </div>
                    {match && <MatchScoreBadge result={match} />}
                  </div>

                  {profile.primaryDISC && <DISCBadge type={profile.primaryDISC} showFullTitle />}

                  <div className="flex flex-wrap gap-1.5">
                    {skillsToShow.map((sid) => (
                      <SkillChip key={sid} label={getSkillLabel(sid, lang, profile.customSkills)} />
                    ))}
                  </div>

                  <div className="text-[12px] text-[#6E665E] space-y-1">
                    {enrollment.weeklyCommitment && (
                      <p className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#736B63]" />
                        <span>{getCommitmentLabel(enrollment.weeklyCommitment, lang)}</span>
                      </p>
                    )}
                    {enrollment.primaryGoal && (
                      <p className="flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-[#736B63]" />
                        <span>{getGoalLabel(enrollment.primaryGoal, lang, enrollment.customGoal)}</span>
                      </p>
                    )}
                  </div>

                  {match && match.explanations.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-[#FAF7F2] text-[12px] text-[#6E665E] space-y-0.5">
                      {match.explanations.slice(0, 2).map((ex, i) => (
                        <p key={i}>• {t(ex.key, ex.params)}</p>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <SecondaryButton
                    type="button"
                    disabled={!canSearchAndInvite}
                    onClick={() => {
                      if (canSearchAndInvite) {
                        navigate(`/courses/${courseId}/candidates/${profile.userId}`);
                      }
                    }}
                    className="flex-1 !min-h-[42px] !text-[13px]"
                  >
                    {!canSearchAndInvite && <Lock className="w-3.5 h-3.5" />}
                    <span>{t('candidate.viewProfile')}</span>
                  </SecondaryButton>
                  <PrimaryButton
                    type="button"
                    disabled={!canSearchAndInvite || invited}
                    onClick={() => {
                      if (canSearchAndInvite) {
                        setInviteTargetId(profile.userId);
                      }
                    }}
                    className="flex-[1.3] !min-h-[42px] !text-[13px]"
                  >
                    {inviteStatus === 'PENDING'
                      ? t('candidate.invited')
                      : inviteStatus === 'DECLINED' || inviteStatus === 'ACCEPTED'
                      ? t('candidate.previouslyInvited')
                      : isTeamFull
                      ? t('team.fullDisabled')
                      : t('candidate.invite')}
                  </PrimaryButton>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {inviteTarget && myTeam && (
        <InvitationModal
          open={Boolean(inviteTarget)}
          onClose={() => setInviteTargetId(null)}
          candidate={inviteTarget.profile}
          team={myTeam}
          confirmedCount={myTeamMembers.length}
          matchScore={inviteTarget.match?.score ?? null}
          onSubmit={handleSendInvite}
        />
      )}
    </div>
  );
};

/** D1: Candidate Profile Page (/courses/:courseId/candidates/:candidateId) */
export const CandidateProfilePage: React.FC = () => {
  const { courseId = 'course_mis302', candidateId = '' } = useParams();
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    getUserTeamInCourse,
    getConfirmedMembers,
    getTeamSeatStatus,
    sendInvitation,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const [inviteOpen, setInviteOpen] = useState(false);

  const profile = db.profiles[candidateId];
  const enrollment = db.enrollments.find((e) => e.courseId === courseId && e.userId === candidateId);
  const myTeam = getUserTeamInCourse(courseId);
  const myTeamMembers = myTeam ? getConfirmedMembers(myTeam.teamId) : [];
  const seatStatus = myTeam ? getTeamSeatStatus(myTeam.teamId) : null;
  const isLeader = Boolean(myTeam && currentUser && myTeam.leaderId === currentUser.userId);
  const isTeamFull = Boolean(seatStatus?.isFull);
  const canSearchAndInvite = Boolean(myTeam && isLeader && !isTeamFull);

  if (!canSearchAndInvite) {
    const lockMsg = !myTeam
      ? t('candidate.needTeamFirst')
      : !isLeader
      ? t('candidate.leaderOnlyLock')
      : t('candidate.teamFullLock', {
          current: myTeamMembers.length,
          max: myTeam.capacity,
        });
    return (
      <div className="space-y-4">
        <PageHeader title={t('candidate.profileTitle')} backTo={`/courses/${courseId}/hub`} />
        <EmptyState
          icon={<Lock className="w-6 h-6" />}
          title={t('candidate.profileTitle')}
          description={lockMsg}
          action={
            myTeam ? (
              <SecondaryButton type="button" onClick={() => navigate(`/teams/${myTeam.teamId}/members`)}>
                {t('teams.viewRoster')}
              </SecondaryButton>
            ) : (
              <PrimaryButton type="button" onClick={() => navigate(`/courses/${courseId}/teams/create`)}>
                {t('course.cardFindBtn')}
              </PrimaryButton>
            )
          }
        />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="space-y-4">
        <PageHeader backTo={`/courses/${courseId}/candidates`} />
        <EmptyState icon={<Users className="w-6 h-6" />} title={t('candidate.empty')} />
      </div>
    );
  }

  const match = myTeam
    ? calculateMatchScore(
        profile,
        enrollment,
        myTeam,
        myTeamMembers.map((m) => m.profile),
        lang
      )
    : null;

  const inviteStatus: 'PENDING' | 'DECLINED' | null = myTeam
    ? db.requests.some(
        (r) => r.teamId === myTeam.teamId && r.candidateUserId === candidateId && r.status === 'PENDING'
      )
      ? 'PENDING'
      : db.requests.some(
          (r) => r.teamId === myTeam.teamId && r.candidateUserId === candidateId && r.status === 'DECLINED'
        )
      ? 'DECLINED'
      : null
    : null;
  const alreadyInvited = inviteStatus !== null;

  const discMeta = profile.primaryDISC ? DISC_ARCHETYPES[profile.primaryDISC] : null;

  return (
    <div className="space-y-5">
      <PageHeader title={t('candidate.profileTitle')} backTo={`/courses/${courseId}/candidates`} />

      {/* Header Card */}
      <Card className="p-5 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <MascotAvatar type={profile.primaryDISC} size="lg" />
            <div>
              <h2 className="text-[20px] font-bold text-[#1E1917]">{profile.anonymousId}</h2>
              <p className="text-[13px] text-[#6E665E]">
                {getDepartmentLabel(profile.department, lang)} ·{' '}
                {getAcademicYearLabel(profile.academicYear, lang)} ·{' '}
                {profile.completedProjectCount > 0
                  ? t('common.projectsCompleted', { count: profile.completedProjectCount })
                  : t('common.new')}
              </p>
            </div>
          </div>
          {match && <MatchScoreBadge result={match} />}
        </div>

        {profile.primaryDISC && discMeta && (
          <div className="pt-1">
            <DISCBadge type={profile.primaryDISC} showFullTitle size="md" />
            <p className="text-[13px] text-[#6E665E] mt-2 leading-relaxed">
              {lang === 'zh-TW' ? discMeta.strengthZh : discMeta.strengthEn}
            </p>
          </div>
        )}
      </Card>

      {/* Explain This Match */}
      <Card className="p-5 space-y-3">
        <h3 className="text-[15px] font-bold text-[#1E1917] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#C05252]" />
          <span>{t('candidate.explainMatch')}</span>
        </h3>
        {match ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  ['skills', match.breakdown.skills],
                  ['commitment', match.breakdown.commitment],
                  ['goal', match.breakdown.goal],
                  ['disc', match.breakdown.disc],
                ] as const
              ).map(([k, val]) => (
                <div key={k} className="p-2.5 rounded-xl bg-[#FAF7F2] text-center">
                  <p className="text-[11px] text-[#6E665E]">{t(`match.breakdown.${k}`)}</p>
                  <p className="text-[16px] font-bold text-[#1E1917] tabular-nums">
                    {val !== null ? `${val}%` : '—'}
                  </p>
                </div>
              ))}
            </div>
            <ul className="space-y-1.5 text-[13px] text-[#1E1917]">
              {match.explanations.map((ex, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#33994D] shrink-0 mt-0.5" />
                  <span>{t(ex.key, ex.params)}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-[13px] text-[#6E665E]">{t('candidate.noTeamForScore')}</p>
        )}
      </Card>

      {/* Skills, Commitment, Portfolio, Badges */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h3 className="text-[15px] font-bold text-[#1E1917]">{t('skills.hard')}</h3>
          <div className="flex flex-wrap gap-2">
            {profile.hardSkillIds.map((sid) => (
              <SkillChip key={sid} label={getSkillLabel(sid, lang, profile.customSkills)} selected />
            ))}
          </div>
          <h3 className="text-[15px] font-bold text-[#1E1917] pt-2">{t('skills.soft')}</h3>
          <div className="flex flex-wrap gap-2">
            {profile.softSkillIds.map((sid) => (
              <SkillChip key={sid} label={getSkillLabel(sid, lang, profile.customSkills)} />
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="text-[15px] font-bold text-[#1E1917]">{t('course.preferences')}</h3>
          {enrollment?.weeklyCommitment && (
            <p className="text-[13px] text-[#1E1917] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#C05252]" />
              <span>{getCommitmentLabel(enrollment.weeklyCommitment, lang)}</span>
            </p>
          )}
          {enrollment?.primaryGoal && (
            <p className="text-[13px] text-[#1E1917] flex items-center gap-2">
              <Target className="w-4 h-4 text-[#C05252]" />
              <span>{getGoalLabel(enrollment.primaryGoal, lang, enrollment.customGoal)}</span>
            </p>
          )}

          {profile.positiveBadges.length > 0 && (
            <div className="pt-2">
              <h4 className="text-[13px] font-bold text-[#1E1917] mb-2">{t('profile.badgesSection')}</h4>
              <div className="flex flex-wrap gap-2">
                {profile.positiveBadges.map((b) => (
                  <span
                    key={b.badgeId}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FCF0E5] text-[#A83E1E] text-[12px] font-semibold"
                  >
                    <Award className="w-3.5 h-3.5" />
                    {getBadgeLabel(b.badgeId, lang)} ×{b.count}
                  </span>
                ))}
              </div>
            </div>
          )}

          {profile.portfolioLinks.filter((p) => p.visibility === 'public_matching').length > 0 && (
            <div className="pt-2 space-y-1.5">
              <h4 className="text-[13px] font-bold text-[#1E1917]">{t('skills.portfolio')}</h4>
              {profile.portfolioLinks
                .filter((p) => p.visibility === 'public_matching')
                .map((p) => (
                  <a
                    key={p.id}
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-[13px] font-semibold text-[#C05252] hover:underline"
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    <span>{p.title}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
            </div>
          )}
        </Card>
      </div>

      <PrimaryButton
        fullWidth
        type="button"
        disabled={!canSearchAndInvite || alreadyInvited}
        onClick={() => setInviteOpen(true)}
      >
        {inviteStatus === 'PENDING'
          ? t('candidate.invited')
          : inviteStatus === 'DECLINED'
          ? t('candidate.previouslyInvited')
          : isTeamFull
          ? t('team.fullDisabled')
          : t('candidate.invite')}
      </PrimaryButton>

      {myTeam && (
        <InvitationModal
          open={inviteOpen}
          onClose={() => setInviteOpen(false)}
          candidate={profile}
          team={myTeam}
          confirmedCount={myTeamMembers.length}
          matchScore={match?.score ?? null}
          onSubmit={(roles, msg) => {
            const res = sendInvitation({
              courseId,
              teamId: myTeam.teamId,
              candidateUserId: profile.userId,
              proposedRoles: roles,
              message: msg,
              matchScoreSnapshot: match?.score ?? null,
            });
            if (!res.ok || !res.data) {
              pushToast(t(res.errorKey || 'request.errorDuplicate'), 'error');
              return;
            }
            setInviteOpen(false);
            navigate(`/requests/${res.data.requestId}/invitation-sent`);
          }}
        />
      )}
    </div>
  );
};

/** D3: Invitation Sent Feedback (/requests/:requestId/invitation-sent) */
export const InvitationSentPage: React.FC = () => {
  const { requestId } = useParams();
  const navigate = useNavigate();
  const { db } = useApp();
  const { t } = useI18n();

  const req = db.requests.find((r) => r.requestId === requestId);
  const candidate = req ? db.profiles[req.candidateUserId] : undefined;
  const courseId = req?.courseId || 'course_mis302';

  return (
    <div className="py-8 max-w-md mx-auto text-center space-y-6">
      <div className="w-20 h-20 rounded-full bg-[#EAF7EE] text-[#33994D] flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-10 h-10" />
      </div>

      <div>
        <h1 className="text-[24px] font-bold text-[#1E1917]">{t('candidate.inviteSentTitle')}</h1>
        <Card className="p-5 mt-4 space-y-3">
          <p className="text-[14px] text-[#1E1917] leading-relaxed">
            {t('candidate.inviteSentDesc', { candidate: candidate?.anonymousId || 'Candidate' })}
          </p>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCF0E5] text-[#B7561F] text-[12px] font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('candidate.inviteSentExpiry')}</span>
          </span>
        </Card>
      </div>

      <div className="space-y-2.5">
        <PrimaryButton fullWidth type="button" onClick={() => navigate('/requests')}>
          {t('candidate.checkRequests')}
        </PrimaryButton>
        <SecondaryButton
          fullWidth
          type="button"
          onClick={() => navigate(`/courses/${courseId}/candidates`)}
        >
          {t('candidate.backCandidates')}
        </SecondaryButton>
      </div>
    </div>
  );
};
