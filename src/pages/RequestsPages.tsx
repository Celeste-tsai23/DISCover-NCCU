import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Clock,
  Inbox,
  Send,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { TeamRequest } from '../types';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n/I18nContext';
import { PROJECT_ROLE_OPTIONS, getCommitmentLabel, getGoalLabel, getSkillLabel } from '../data/skills';
import { calculateMatchScore } from '../services/matchingEngine';
import { MascotAvatar } from '../components/MascotIllustration';
import { AcceptMatchModal } from '../components/ui/MatchModals';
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

function getRemainingHours(expiresAt: string): number {
  const diff = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60)));
}

function getStatusBadge(status: TeamRequest['status'], t: (k: string) => string) {
  switch (status) {
    case 'PENDING':
      return { label: t('request.pending'), cls: 'bg-[#FFF5E6] text-[#B86A00] border border-[#F5D7A8]' };
    case 'ACCEPTED':
      return { label: t('request.accepted'), cls: 'bg-[#EAF7EE] text-[#226B36] border border-[#BDE4C9]' };
    case 'DECLINED':
      return { label: t('request.declined'), cls: 'bg-[#FDF1F1] text-[#B93838] border border-[#F2C6C6]' };
    case 'WITHDRAWN':
      return { label: t('request.withdrawn'), cls: 'bg-[#F6EEE0] text-[#736B63] border border-[#E8E2D8]' };
    case 'EXPIRED':
      return { label: t('request.expired'), cls: 'bg-[#F6EEE0] text-[#736B63] border border-[#E8E2D8]' };
    case 'TEAM_FULL':
      return { label: t('request.full'), cls: 'bg-[#F6EEE0] text-[#736B63] border border-[#E8E2D8]' };
    default:
      return { label: t('request.closed'), cls: 'bg-[#F6EEE0] text-[#736B63] border border-[#E8E2D8]' };
  }
}

/** E1: Notification & Requests Hub (/requests) */
export const RequestsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    db,
    currentUser,
    getConfirmedMembers,
    acceptRequest,
    declineRequest,
    withdrawRequest,
    markRequestsRead,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const initialTab = searchParams.get('tab') === 'sent' ? 'sent' : 'received';
  const [tab, setTab] = useState<'received' | 'sent'>(initialTab);
  const [acceptModalReq, setAcceptModalReq] = useState<TeamRequest | null>(null);

  useEffect(() => {
    markRequestsRead();
  }, [markRequestsRead]);

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param === 'sent' || param === 'received') {
      setTab(param);
    }
  }, [searchParams]);

  const receivedRequests = useMemo(() => {
    if (!currentUser) return [];
    return db.requests
      .filter((r) => r.recipientId === currentUser.userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [db.requests, currentUser]);

  const sentRequests = useMemo(() => {
    if (!currentUser) return [];
    return db.requests
      .filter((r) => r.senderId === currentUser.userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [db.requests, currentUser]);

  if (!currentUser) return null;

  const list = tab === 'received' ? receivedRequests : sentRequests;

  const handleTabChange = (next: 'received' | 'sent') => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const handleConfirmAccept = () => {
    if (!acceptModalReq) return;
    const res = acceptRequest(acceptModalReq.requestId);
    setAcceptModalReq(null);
    if (!res.ok || !res.data) {
      pushToast(t(res.errorKey || 'request.errorExpired'), 'error');
      return;
    }
    pushToast(t('teams.successJoinedTitle'), 'success');
    navigate(`/teams/${res.data.teamId}/success`);
  };

  const handleDecline = (req: TeamRequest) => {
    declineRequest(req.requestId);
    navigate(`/requests/${req.requestId}/declined`);
  };

  const handleWithdraw = (req: TeamRequest) => {
    withdrawRequest(req.requestId);
    pushToast(t('request.withdrawn'), 'info');
  };

  const acceptTeam = acceptModalReq ? db.teams[acceptModalReq.teamId] : null;
  const acceptCandidateProfile = acceptModalReq ? db.profiles[acceptModalReq.candidateUserId] : null;
  const acceptMembersCount = acceptTeam ? getConfirmedMembers(acceptTeam.teamId).length : 0;

  return (
    <div className="space-y-5">
      <PageHeader title={t('request.title')} />

      {/* Segmented Tabs */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#F6EEE0] border border-[#E8E2D8]">
        <button
          type="button"
          onClick={() => handleTabChange('received')}
          className={`flex items-center justify-center gap-2 min-h-[44px] rounded-xl text-[14px] font-bold transition-all cursor-pointer ${
            tab === 'received'
              ? 'bg-white text-[#C05252] shadow-sm'
              : 'text-[#6E665E] hover:text-[#1E1917]'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span>{t('request.received')}</span>
          {receivedRequests.filter((r) => r.status === 'PENDING').length > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#DF7373] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
              {receivedRequests.filter((r) => r.status === 'PENDING').length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => handleTabChange('sent')}
          className={`flex items-center justify-center gap-2 min-h-[44px] rounded-xl text-[14px] font-bold transition-all cursor-pointer ${
            tab === 'sent'
              ? 'bg-white text-[#C05252] shadow-sm'
              : 'text-[#6E665E] hover:text-[#1E1917]'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>{t('request.sent')}</span>
          {sentRequests.filter((r) => r.status === 'PENDING').length > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#E8E2D8] text-[#1E1917] text-[11px] font-bold flex items-center justify-center tabular-nums">
              {sentRequests.filter((r) => r.status === 'PENDING').length}
            </span>
          )}
        </button>
      </div>

      {/* Request Cards */}
      {list.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title={t('request.empty')}
          action={
            <PrimaryButton type="button" onClick={() => navigate('/courses')}>
              {t('teams.goExplore')}
            </PrimaryButton>
          }
        />
      ) : (
        <div className="space-y-4">
          {list.map((req) => {
            const team = db.teams[req.teamId];
            const course = db.courses[req.courseId];
            const candidateProfile = db.profiles[req.candidateUserId];
            const candidateUser = db.users[req.candidateUserId];
            const leaderProfile = team ? db.profiles[team.leaderId] : undefined;
            const statusMeta = getStatusBadge(req.status, t);
            const confirmedMembers = team ? getConfirmedMembers(team.teamId) : [];
            const isIncoming = req.recipientId === currentUser.userId;
            const isRevealed = req.status === 'ACCEPTED';
            const remainingHours = getRemainingHours(req.expiresAt);

            const roleLabels = req.proposedRoles.map(
              (rid) =>
                PROJECT_ROLE_OPTIONS.find((r) => r.id === rid)?.[lang === 'zh-TW' ? 'zh' : 'en'] || rid
            );

            // Show candidate info when viewing an APPLICATION as leader (or sent invite as leader),
            // and show team info when viewing an INVITATION as student (or sent application as student).
            const isLeaderPerspective = team?.leaderId === currentUser.userId;

            return (
              <Card key={req.requestId} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <MascotAvatar
                      type={
                        isLeaderPerspective
                          ? candidateProfile?.primaryDISC ?? null
                          : leaderProfile?.primaryDISC ?? null
                      }
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E8E2D8] text-[#6E665E]">
                          {req.requestType === 'INVITATION'
                            ? t('request.typeInvitation')
                            : t('request.typeApplication')}
                        </span>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${statusMeta.cls}`}>
                          {statusMeta.label}
                        </span>
                        {req.isReservedPreMember && (
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FCF0E5] text-[#B7561F] border border-[#F2C9A0]">
                            {t('request.reservedPreMemberBadge')}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[17px] font-bold text-[#1E1917] mt-1.5">
                        {isLeaderPerspective
                          ? isRevealed && candidateUser
                            ? `${candidateUser.fullName} (${candidateProfile?.anonymousId})`
                            : candidateProfile?.anonymousId || req.candidateUserId
                          : team?.teamName || req.teamId}
                      </h3>
                      <p className="text-[12px] text-[#6E665E] mt-0.5">
                        {course
                          ? `${course.courseCode} · ${lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn}`
                          : req.courseId}
                        {team && !isLeaderPerspective && (
                          <> · {t('common.membersCount', { current: confirmedMembers.length, max: team.capacity })}</>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    {req.matchScoreSnapshot !== null && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FAE8E8] text-[#C05252] text-[12px] font-bold tabular-nums">
                        <Sparkles className="w-3.5 h-3.5" />
                        {t('match.scoreLabel', { score: req.matchScoreSnapshot })}
                      </span>
                    )}
                    {req.status === 'PENDING' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B86A00] tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {t('request.expiresIn', { hours: remainingHours })}
                      </span>
                    )}
                  </div>
                </div>

                {/* Role & Message */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] space-y-2">
                  {roleLabels.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] font-semibold text-[#6E665E]">
                        {t('candidate.proposedRoles')}:
                      </span>
                      {roleLabels.map((rl) => (
                        <span
                          key={rl}
                          className="px-2.5 py-0.5 rounded-full bg-white border border-[#E8E2D8] text-[12px] font-semibold text-[#1E1917]"
                        >
                          {rl}
                        </span>
                      ))}
                    </div>
                  )}
                  {req.contributedSkillIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {req.contributedSkillIds.map((sid) => (
                        <SkillChip
                          key={sid}
                          label={getSkillLabel(sid, lang, candidateProfile?.customSkills)}
                          selected
                        />
                      ))}
                    </div>
                  )}
                  {req.message && (
                    <p className="text-[13px] text-[#1E1917] leading-relaxed">“{req.message}”</p>
                  )}
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {isIncoming && req.status === 'PENDING' && (
                    <>
                      <PrimaryButton
                        type="button"
                        onClick={() => setAcceptModalReq(req)}
                        className="flex-1 min-w-[130px]"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {t('request.accept')}
                      </PrimaryButton>
                      <SecondaryButton
                        type="button"
                        onClick={() => handleDecline(req)}
                        className="flex-1 min-w-[110px]"
                      >
                        <XCircle className="w-4 h-4 text-[#6E665E]" />
                        {t('request.decline')}
                      </SecondaryButton>
                    </>
                  )}

                  {!isIncoming && req.status === 'PENDING' && (
                    <SecondaryButton type="button" onClick={() => handleWithdraw(req)}>
                      {t('request.withdraw')}
                    </SecondaryButton>
                  )}

                  {/* View Profile / View Team Details */}
                  {req.status !== 'ACCEPTED' && team && (
                    <SecondaryButton
                      type="button"
                      onClick={() =>
                        navigate(
                          isLeaderPerspective
                            ? `/courses/${req.courseId}/candidates/${req.candidateUserId}`
                            : `/courses/${req.courseId}/teams/${req.teamId}`
                        )
                      }
                    >
                      {t('common.viewDetails')}
                    </SecondaryButton>
                  )}

                  {/* Accepted quick actions */}
                  {req.status === 'ACCEPTED' && team && (
                    <PrimaryButton
                      type="button"
                      onClick={() => navigate(`/teams/${team.teamId}/chat`)}
                    >
                      <Users className="w-4 h-4" />
                      {t('teams.openChat')}
                    </PrimaryButton>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* E2: Accept Match Confirmation Modal */}
      {acceptModalReq && acceptTeam && acceptCandidateProfile && (
        <AcceptMatchModal
          open={Boolean(acceptModalReq)}
          onClose={() => setAcceptModalReq(null)}
          request={acceptModalReq}
          team={acceptTeam}
          candidateProfile={acceptCandidateProfile}
          currentMembersCount={acceptMembersCount}
          isLeaderAccepting={acceptTeam.leaderId === currentUser.userId}
          onConfirm={handleConfirmAccept}
        />
      )}
    </div>
  );
};

/** E3: Request Declined — Smart Alternative Recommendations (/requests/:requestId/declined) */
export const RequestDeclinedPage: React.FC = () => {
  const { requestId } = useParams<{ requestId: string }>();
  const navigate = useNavigate();
  const { db, currentUser, currentProfile, getConfirmedMembers, getUserEnrollment, getUserTeamInCourse } =
    useApp();
  const { lang, t } = useI18n();

  const req = db.requests.find((r) => r.requestId === requestId);
  const courseId = req?.courseId || 'course_mis302';
  const myTeam = getUserTeamInCourse(courseId);
  const isLeaderView = Boolean(myTeam && currentUser && myTeam.leaderId === currentUser.userId);
  const myEnrollment = getUserEnrollment(courseId);

  // Recommend alternative teams (for students) or alternative open candidates (for leaders)
  const alternativeTeams = useMemo(() => {
    if (!currentProfile || isLeaderView) return [];
    return Object.values(db.teams)
      .filter((tm) => {
        if (tm.courseId !== courseId || tm.teamId === req?.teamId) return false;
        const count = getConfirmedMembers(tm.teamId).length;
        return count < tm.capacity && tm.recruitingStatus === 'RECRUITING';
      })
      .map((tm) => {
        const members = getConfirmedMembers(tm.teamId);
        const match = calculateMatchScore(
          currentProfile,
          myEnrollment,
          tm,
          members.map((m) => m.profile),
          lang
        );
        return { team: tm, memberCount: members.length, match };
      })
      .sort((a, b) => (b.match.score ?? -1) - (a.match.score ?? -1))
      .slice(0, 3);
  }, [db.teams, courseId, req?.teamId, currentProfile, isLeaderView, getConfirmedMembers, myEnrollment, lang]);

  const alternativeCandidates = useMemo(() => {
    if (!isLeaderView || !myTeam) return [];
    const teamMembers = getConfirmedMembers(myTeam.teamId);
    return db.enrollments
      .filter(
        (e) =>
          e.courseId === courseId &&
          !e.currentTeamId &&
          e.openToInvitations &&
          e.userId !== req?.candidateUserId
      )
      .map((e) => {
        const profile = db.profiles[e.userId];
        if (!profile) return null;
        const match = calculateMatchScore(
          profile,
          e,
          myTeam,
          teamMembers.map((m) => m.profile),
          lang
        );
        return { profile, enrollment: e, match };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => (b.match.score ?? -1) - (a.match.score ?? -1))
      .slice(0, 3);
  }, [db.enrollments, db.profiles, courseId, req?.candidateUserId, isLeaderView, myTeam, getConfirmedMembers, lang]);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <PageHeader backTo="/requests" />

      <Card className="text-center py-8 px-6">
        <div className="w-14 h-14 rounded-full bg-[#F6EEE0] text-[#736B63] flex items-center justify-center mx-auto mb-4">
          <Sparkles className="w-7 h-7 text-[#DF7373]" />
        </div>
        <h1 className="text-[22px] font-bold text-[#1E1917]">{t('request.declinedTitle')}</h1>
        <p className="text-[14px] text-[#6E665E] mt-2 max-w-md mx-auto leading-relaxed">
          {t('request.declinedBody')}
        </p>
      </Card>

      <div className="space-y-3">
        <h2 className="text-[16px] font-bold text-[#1E1917]">{t('request.alternativesTitle')}</h2>

        {!isLeaderView &&
          alternativeTeams.map(({ team, memberCount, match }) => (
            <Card
              key={team.teamId}
              onClick={() => navigate(`/courses/${courseId}/teams/${team.teamId}`)}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[16px] font-bold text-[#1E1917]">{team.teamName}</h3>
                  <MatchScoreBadge result={match} />
                </div>
                <p className="text-[13px] text-[#6E665E] mt-1 line-clamp-1">
                  {lang === 'zh-TW' ? team.projectTopicZh : team.projectTopicEn}
                </p>
                <p className="text-[12px] text-[#736B63] mt-1">
                  {t('common.membersCount', { current: memberCount, max: team.capacity })} ·{' '}
                  {getCommitmentLabel(team.weeklyCommitment, lang, true)} ·{' '}
                  {getGoalLabel(team.primaryGoal, lang, team.customGoal)}
                </p>
              </div>
              <SecondaryButton type="button" className="shrink-0">
                {t('team.viewDetails')}
              </SecondaryButton>
            </Card>
          ))}

        {isLeaderView &&
          alternativeCandidates.map(({ profile, match }) => (
            <Card
              key={profile.userId}
              onClick={() => navigate(`/courses/${courseId}/candidates/${profile.userId}`)}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <MascotAvatar type={profile.primaryDISC} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-[15px] font-bold text-[#1E1917]">{profile.anonymousId}</h3>
                    {profile.primaryDISC && <DISCBadge type={profile.primaryDISC} />}
                    <MatchScoreBadge result={match} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {profile.topSkillIds.slice(0, 3).map((sid) => (
                      <SkillChip key={sid} label={getSkillLabel(sid, lang, profile.customSkills)} />
                    ))}
                  </div>
                </div>
              </div>
              <SecondaryButton type="button" className="shrink-0">
                {t('candidate.viewProfile')}
              </SecondaryButton>
            </Card>
          ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <PrimaryButton
          fullWidth
          type="button"
          onClick={() =>
            navigate(
              isLeaderView ? `/courses/${courseId}/candidates` : `/courses/${courseId}/teams`
            )
          }
        >
          {isLeaderView ? t('request.exploreMoreCandidates') : t('request.exploreMoreTeams')}
        </PrimaryButton>
        <SecondaryButton fullWidth type="button" onClick={() => navigate('/requests')}>
          {t('request.title')}
        </SecondaryButton>
      </div>
    </div>
  );
};
