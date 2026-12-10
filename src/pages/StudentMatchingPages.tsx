import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { CourseGoalCode } from '../types';
import {
  COURSE_GOAL_OPTIONS,
  getCommitmentLabel,
  getGoalLabel,
  getSkillLabel,
  PROJECT_ROLE_OPTIONS,
  SKILL_MAP,
} from '../data/skills';
import { DISC_ARCHETYPES } from '../data/discQuestions';
import { calculateMatchScore } from '../services/matchingEngine';
import { useApp } from '../context/AppContext';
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
import { ApplicationModal } from '../components/ui/MatchModals';

/** D4: Recommended Teams (/courses/:courseId/teams) */
export const RecommendedTeamsPage: React.FC = () => {
  const { courseId = 'course_mis302' } = useParams();
  const navigate = useNavigate();
  const { db, currentUser, currentProfile, getUserEnrollment, getConfirmedMembers } = useApp();
  const { lang, t } = useI18n();

  const enrollment = getUserEnrollment(courseId);
  const [filter, setFilter] = useState<'all' | 'top_fit' | 'dev' | 'business' | 'design'>('all');
  const [goalFilter, setGoalFilter] = useState<'ALL' | CourseGoalCode>('ALL');

  const recruitingTeams = useMemo(() => {
    if (!currentProfile) return [];
    return Object.values(db.teams)
      .filter((tm) => {
        if (tm.courseId !== courseId || tm.projectStatus === 'DISBANDED') return false;
        const confirmed = getConfirmedMembers(tm.teamId);
        return tm.recruitingStatus === 'RECRUITING' && confirmed.length < tm.capacity;
      })
      .map((team) => {
        const members = getConfirmedMembers(team.teamId);
        const match = calculateMatchScore(
          currentProfile,
          enrollment,
          team,
          members.map((m) => m.profile),
          lang
        );
        return { team, members, match };
      })
      .sort((a, b) => (b.match.score ?? -1) - (a.match.score ?? -1));
  }, [db.teams, courseId, currentProfile, enrollment, getConfirmedMembers, lang]);

  const filtered = useMemo(() => {
    return recruitingTeams.filter(({ team, match }) => {
      if (goalFilter !== 'ALL' && team.primaryGoal !== goalFilter) return false;
      if (filter === 'top_fit') return (match.score ?? 0) >= 90;
      if (filter === 'dev' || filter === 'business' || filter === 'design') {
        return team.requiredSkills.some((rs) => SKILL_MAP[rs.skillId]?.radarCategory === filter);
      }
      return true;
    });
  }, [recruitingTeams, filter, goalFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${t('team.recommended')} (${filtered.length})`}
        backTo={`/courses/${courseId}/hub`}
      />

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            ['all', `${t('common.all')} (${recruitingTeams.length})`],
            ['top_fit', t('team.filterTopFit')],
            ['dev', t('team.filterTech')],
            ['business', t('team.filterData')],
            ['design', t('team.filterDesign')],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilter(val)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filter === val
                ? 'bg-[#DF7373] text-white'
                : 'bg-white border border-[#E8E2D8] text-[#6E665E]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div>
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
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Compass className="w-6 h-6" />}
          title={t('team.empty')}
          action={
            <PrimaryButton type="button" onClick={() => navigate(`/courses/${courseId}/teams/create`)}>
              {t('team.modeNew')}
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(({ team, members, match }) => {
            const openSlots = Math.max(0, team.capacity - members.length);
            const myPendingApp = db.requests.some(
              (r) =>
                r.teamId === team.teamId &&
                r.candidateUserId === currentUser?.userId &&
                r.status === 'PENDING'
            );
            const myDeclinedApp =
              !myPendingApp &&
              db.requests.some(
                (r) =>
                  r.teamId === team.teamId &&
                  r.candidateUserId === currentUser?.userId &&
                  r.status === 'DECLINED'
              );
            const hasAppliedStatus = myPendingApp || myDeclinedApp;

            return (
              <Card key={team.teamId} className="p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-[18px] font-bold text-[#1E1917]">{team.teamName}</h2>
                        {myDeclinedApp && (
                          <span className="px-2 py-0.5 rounded-full bg-[#F6EEE0] border border-[#E8E2D8] text-[#736B63] text-[11px] font-bold">
                            {t('team.previouslyApplied')}
                          </span>
                        )}
                        {myPendingApp && (
                          <span className="px-2 py-0.5 rounded-full bg-[#FCF0E5] border border-[#F2D3A8] text-[#B86A00] text-[11px] font-bold">
                            {t('team.applied')}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-[#6E665E] mt-0.5">
                        {lang === 'zh-TW' ? team.projectTopicZh : team.projectTopicEn}
                      </p>
                    </div>
                    <MatchScoreBadge result={match} />
                  </div>

                  {/* Members + Open Slots */}
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <div className="flex -space-x-2 mr-1">
                      {members.map((m) => (
                        <MascotAvatar
                          key={m.user.userId}
                          type={m.profile.primaryDISC}
                          size="xs"
                          className="ring-2 ring-white"
                        />
                      ))}
                    </div>
                    <span className="font-semibold text-[#1E1917] tabular-nums">
                      {t('common.membersCount', { current: members.length, max: team.capacity })}
                    </span>
                    <span className="text-[#736B63]">·</span>
                    <span className="font-semibold text-[#D95933] tabular-nums">
                      {t('common.slotsOpen', { count: openSlots })}
                    </span>
                  </div>

                  {/* Required Skills */}
                  <div className="flex flex-wrap gap-1.5">
                    {team.requiredSkills.slice(0, 3).map((rs) => {
                      const hasIt =
                        currentProfile?.hardSkillIds.includes(rs.skillId) ||
                        currentProfile?.softSkillIds.includes(rs.skillId);
                      return (
                        <SkillChip
                          key={rs.skillId}
                          label={getSkillLabel(rs.skillId, lang)}
                          selected={Boolean(hasIt)}
                        />
                      );
                    })}
                  </div>

                  {/* Commitment & Goal */}
                  <div className="text-[12px] text-[#6E665E] space-y-1">
                    <p className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#736B63]" />
                      <span>{getCommitmentLabel(team.weeklyCommitment, lang)}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-[#736B63]" />
                      <span>{getGoalLabel(team.primaryGoal, lang, team.customGoal)}</span>
                    </p>
                  </div>
                </div>

                {hasAppliedStatus ? (
                  <div className="flex items-center gap-2 pt-1">
                    <SecondaryButton
                      type="button"
                      onClick={() => navigate(`/teams/${team.teamId}`)}
                      className="flex-1 !min-h-[42px] !text-[13px]"
                    >
                      <span>{t('team.viewDetails')}</span>
                    </SecondaryButton>
                    <PrimaryButton
                      type="button"
                      disabled
                      className="flex-[1.2] !min-h-[42px] !text-[13px]"
                    >
                      {myPendingApp ? t('team.applied') : t('team.previouslyApplied')}
                    </PrimaryButton>
                  </div>
                ) : (
                  <PrimaryButton
                    fullWidth
                    type="button"
                    onClick={() => navigate(`/teams/${team.teamId}`)}
                  >
                    <span>{t('team.viewDetails')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </PrimaryButton>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

/** D5: Team Details Page (/teams/:teamId) */
export const TeamDetailsPage: React.FC = () => {
  const { teamId = '' } = useParams();
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    currentProfile,
    getUserEnrollment,
    getUserTeamInCourse,
    getConfirmedMembers,
    sendApplication,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const [applyOpen, setApplyOpen] = useState(false);

  const team = db.teams[teamId];
  if (!team) {
    return (
      <div className="space-y-4">
        <PageHeader backTo="/courses" />
        <EmptyState icon={<Users className="w-6 h-6" />} title={t('team.empty')} />
      </div>
    );
  }

  const course = db.courses[team.courseId];
  const members = getConfirmedMembers(team.teamId);
  const enrollment = getUserEnrollment(team.courseId);
  const myCurrentTeam = getUserTeamInCourse(team.courseId);
  const isMember = members.some((m) => m.user.userId === currentUser?.userId);
  const isFull = members.length >= team.capacity || team.recruitingStatus === 'FULL';

  const isPendingApplied = db.requests.some(
    (r) => r.teamId === team.teamId && r.candidateUserId === currentUser?.userId && r.status === 'PENDING'
  );
  const isDeclinedApplied =
    !isPendingApplied &&
    db.requests.some(
      (r) => r.teamId === team.teamId && r.candidateUserId === currentUser?.userId && r.status === 'DECLINED'
    );
  const alreadyApplied = isPendingApplied || isDeclinedApplied;

  const match = currentProfile
    ? calculateMatchScore(
        currentProfile,
        enrollment,
        team,
        members.map((m) => m.profile),
        lang
      )
    : null;

  const mySkillSet = new Set([
    ...(currentProfile?.hardSkillIds ?? []),
    ...(currentProfile?.softSkillIds ?? []),
  ]);

  return (
    <div className="space-y-5">
      <PageHeader title={t('team.detailsTitle')} backTo={`/courses/${team.courseId}/teams`} />

      {/* 1. Team Overview */}
      <Card className="p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[12px] font-bold text-[#2E73BF]">
              {course ? (lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn) : team.courseId}
            </p>
            <h1 className="text-[22px] font-bold text-[#1E1917] mt-0.5">{team.teamName}</h1>
            <p className="text-[14px] font-medium text-[#6E665E] mt-0.5">
              {lang === 'zh-TW' ? team.projectTopicZh : team.projectTopicEn}
            </p>
          </div>
          {match && <MatchScoreBadge result={match} />}
        </div>

        <p className="text-[14px] text-[#1E1917] leading-relaxed">
          {lang === 'zh-TW' ? team.descriptionZh : team.descriptionEn}
        </p>

        <div className="flex flex-wrap items-center gap-3 text-[13px] pt-1">
          <span className="font-semibold text-[#1E1917] tabular-nums">
            {t('common.membersCount', { current: members.length, max: team.capacity })}
          </span>
          <span className="text-[#736B63]">·</span>
          <span className="font-semibold text-[#D95933] tabular-nums">
            {isFull ? t('team.fullDisabled') : t('common.slotsOpen', { count: team.capacity - members.length })}
          </span>
        </div>
      </Card>

      {/* 2. Current Team Chemistry (Anonymous before joining!) */}
      <Card className="p-5 space-y-3">
        <h2 className="text-[15px] font-bold text-[#1E1917]">{t('team.chemistry')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {members.map((m, idx) => {
            const roleDef = PROJECT_ROLE_OPTIONS.find((r) => r.id === m.assignedRoles[0]);
            const roleName = roleDef ? (lang === 'zh-TW' ? roleDef.zh : roleDef.en) : t('common.member');
            const displayName = isMember
              ? m.user.fullName
              : `${lang === 'zh-TW' ? '組員' : 'Member'} ${String.fromCharCode(65 + idx)}`;
            return (
              <div
                key={m.user.userId}
                className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] flex items-center gap-3"
              >
                <MascotAvatar type={m.profile.primaryDISC} size="sm" />
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#1E1917] truncate">
                    {displayName} {m.isLeader ? `· ${t('common.leader')}` : ''}
                  </p>
                  <p className="text-[12px] text-[#6E665E] truncate">
                    {m.profile.primaryDISC
                      ? `${m.profile.primaryDISC}-${lang === 'zh-TW' ? DISC_ARCHETYPES[m.profile.primaryDISC].animalZh : DISC_ARCHETYPES[m.profile.primaryDISC].animalEn}`
                      : ''}{' '}
                    · {roleName}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 3. Skills Sought & Matched + Open Roles */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h2 className="text-[15px] font-bold text-[#1E1917]">{t('team.skillsSought')}</h2>
          <div className="flex flex-wrap gap-2">
            {team.requiredSkills.map((rs) => {
              const matched = mySkillSet.has(rs.skillId);
              return (
                <SkillChip
                  key={rs.skillId}
                  label={getSkillLabel(rs.skillId, lang)}
                  selected={matched}
                  badgeText={matched ? t('team.skillMatched') : rs.weight === 2 ? t('team.weightRequired') : t('team.weightBonus')}
                />
              );
            })}
          </div>
          {team.openRoles.length > 0 && (
            <div className="pt-2">
              <h3 className="text-[13px] font-bold text-[#1E1917] mb-2">{t('team.openRolesSection')}</h3>
              <div className="flex flex-wrap gap-2">
                {team.openRoles.map((roleId) => {
                  const r = PROJECT_ROLE_OPTIONS.find((x) => x.id === roleId);
                  return (
                    <span
                      key={roleId}
                      className="px-3 py-1 rounded-full bg-[#F6EEE0] text-[12px] font-semibold text-[#1E1917]"
                    >
                      {r ? (lang === 'zh-TW' ? r.zh : r.en) : roleId}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        {/* 4. Meeting Rhythm & Collaboration Norms */}
        <Card className="p-5 space-y-3">
          <h2 className="text-[15px] font-bold text-[#1E1917]">{t('team.meetingRhythm')}</h2>
          <div className="space-y-2 text-[13px] text-[#1E1917]">
            <p className="flex items-start gap-2">
              <Calendar className="w-4 h-4 text-[#C05252] shrink-0 mt-0.5" />
              <span>{lang === 'zh-TW' ? team.meetingPreferencesZh : team.meetingPreferencesEn}</span>
            </p>
            <p className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[#C05252] shrink-0 mt-0.5" />
              <span>{getCommitmentLabel(team.weeklyCommitment, lang)}</span>
            </p>
            <p className="flex items-start gap-2">
              <Target className="w-4 h-4 text-[#C05252] shrink-0 mt-0.5" />
              <span>{getGoalLabel(team.primaryGoal, lang, team.customGoal)}</span>
            </p>
            <p className="flex items-start gap-2 text-[#6E665E]">
              <ShieldCheck className="w-4 h-4 text-[#33994D] shrink-0 mt-0.5" />
              <span>{lang === 'zh-TW' ? team.collaborationNormsZh : team.collaborationNormsEn}</span>
            </p>
          </div>
        </Card>
      </div>

      {/* 5. Why This Team Matches You */}
      {match && match.explanations.length > 0 && (
        <Card className="p-5 space-y-2.5">
          <h2 className="text-[15px] font-bold text-[#1E1917] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C05252]" />
            <span>{t('team.whyMatch')}</span>
          </h2>
          <ul className="space-y-1.5 text-[13px] text-[#1E1917]">
            {match.explanations.map((ex, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#33994D] shrink-0 mt-0.5" />
                <span>{t(ex.key, ex.params)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Primary CTA */}
      {isMember ? (
        <div className="grid grid-cols-2 gap-3">
          <SecondaryButton type="button" onClick={() => navigate(`/teams/${team.teamId}/members`)}>
            {t('teams.viewRoster')}
          </SecondaryButton>
          <PrimaryButton type="button" onClick={() => navigate(`/teams/${team.teamId}/chat`)}>
            {t('teams.openChat')}
          </PrimaryButton>
        </div>
      ) : (
        <PrimaryButton
          fullWidth
          type="button"
          disabled={isFull || alreadyApplied || Boolean(myCurrentTeam)}
          onClick={() => setApplyOpen(true)}
        >
          {isFull
            ? t('team.fullDisabled')
            : isPendingApplied
            ? t('team.applied')
            : isDeclinedApplied
            ? t('team.previouslyApplied')
            : myCurrentTeam
            ? t('team.alreadyInTeamError')
            : t('team.apply')}
        </PrimaryButton>
      )}

      {currentProfile && (
        <ApplicationModal
          open={applyOpen}
          onClose={() => setApplyOpen(false)}
          applicant={currentProfile}
          team={team}
          onSubmit={(roles, skills, message) => {
            const res = sendApplication({
              courseId: team.courseId,
              teamId: team.teamId,
              proposedRoles: roles,
              contributedSkillIds: skills,
              message,
              matchScoreSnapshot: match?.score ?? null,
            });
            if (!res.ok || !res.data) {
              pushToast(t(res.errorKey || 'request.errorDuplicate'), 'error');
              return;
            }
            setApplyOpen(false);
            navigate(`/requests/${res.data.requestId}/application-sent`);
          }}
        />
      )}
    </div>
  );
};

/** D7: Application Sent Feedback (/requests/:requestId/application-sent) */
export const ApplicationSentPage: React.FC = () => {
  const { requestId } = useParams();
  const navigate = useNavigate();
  const { db } = useApp();
  const { t } = useI18n();

  const req = db.requests.find((r) => r.requestId === requestId);
  const team = req ? db.teams[req.teamId] : undefined;
  const courseId = req?.courseId || 'course_mis302';

  return (
    <div className="py-8 max-w-md mx-auto text-center space-y-6">
      <div className="w-20 h-20 rounded-full bg-[#EAF7EE] text-[#33994D] flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-10 h-10" />
      </div>

      <div>
        <h1 className="text-[24px] font-bold text-[#1E1917]">{t('team.applySentTitle')}</h1>
        <Card className="p-5 mt-4 space-y-3">
          <p className="text-[14px] text-[#1E1917] leading-relaxed">
            {t('team.applySentDesc', { teamName: team?.teamName || 'Team' })}
          </p>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EAF7EE] text-[#33994D] text-[12px] font-semibold">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('candidate.inviteSentExpiry')}</span>
          </span>
        </Card>
      </div>

      <div className="space-y-2.5">
        <PrimaryButton fullWidth type="button" onClick={() => navigate('/requests?tab=sent')}>
          {t('team.checkMyRequests')}
        </PrimaryButton>
        <SecondaryButton fullWidth type="button" onClick={() => navigate('/requests?tab=received')}>
          {t('team.checkReceivedInvites')}
        </SecondaryButton>
        <SecondaryButton fullWidth type="button" onClick={() => navigate(`/courses/${courseId}/hub`)}>
          {t('candidate.returnHub')}
        </SecondaryButton>
      </div>
    </div>
  );
};
