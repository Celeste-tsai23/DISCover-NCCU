import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Clock,
  Coins,
  Compass,
  Info,
  Lock,
  PlusCircle,
  Search,
  Settings2,
  Shield,
  Users,
} from 'lucide-react';
import { CommitmentLevel, CourseGoalCode, MeetingFormat } from '../types';
import {
  COMMITMENT_OPTIONS,
  COURSE_GOAL_OPTIONS,
  getAcademicYearLabel,
  getCommitmentLabel,
  getDepartmentLabel,
  getGoalLabel,
  MEETING_TIME_SLOTS,
} from '../data/skills';
import { calculateMatchScore } from '../services/matchingEngine';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n/I18nContext';
import { MascotAvatar } from '../components/MascotIllustration';
import { TopUpDPModal } from '../components/wallet/TopUpDPModal';
import {
  Card,
  LanguageSwitcher,
  MatchScoreBadge,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  SkillChip,
} from '../components/ui/Primitives';

/** C1: Course Search & Home Hub (/courses) */
export const CoursesHomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    currentProfile,
    setSelectedCourseId,
    getCourseStats,
    getUserEnrollment,
    getUserTeamInCourse,
    unreadRequestsCount,
  } = useApp();
  const { lang, t } = useI18n();

  const [query, setQuery] = useState('');
  const [semester, setSemester] = useState<'115-1' | '114-2' | 'archive'>('115-1');

  const courses = Object.values(db.courses).filter((c) => {
    if (c.semester !== semester) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.courseCode.toLowerCase().includes(q) ||
      c.courseNameZh.toLowerCase().includes(q) ||
      c.courseNameEn.toLowerCase().includes(q) ||
      c.professorNameZh.toLowerCase().includes(q) ||
      c.professorNameEn.toLowerCase().includes(q)
    );
  });

  const enrolledCourses = courses.filter((c) => Boolean(getUserEnrollment(c.courseId)));
  const otherCourses = courses.filter((c) => !getUserEnrollment(c.courseId));

  const enterCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    const enrollment = getUserEnrollment(courseId);
    if (enrollment && !enrollment.preferencesCompleted) {
      navigate(`/courses/${courseId}/preferences`);
    } else {
      navigate(`/courses/${courseId}/hub`);
    }
  };

  const daysUntil = (iso: string) => {
    const diff = Math.ceil((new Date(iso).getTime() - Date.now()) / (1000 * 3600 * 24));
    return Math.max(0, diff);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold text-[#1E1917]">{t('course.homeTitle')}</h1>
          {currentUser && currentProfile && (
            <p className="text-[14px] text-[#6E665E] mt-0.5">
              {t('course.welcome', { name: currentUser.fullName })} ·{' '}
              {getDepartmentLabel(currentProfile.department, lang)}{' '}
              {getAcademicYearLabel(currentProfile.academicYear, lang)}
            </p>
          )}
        </div>
        <div className="lg:hidden">
          <LanguageSwitcher compact />
        </div>
      </div>

      {/* Pending Request Quick Banner */}
      {unreadRequestsCount > 0 && (
        <button
          type="button"
          onClick={() => navigate('/requests')}
          className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#FAE8E8] border border-[#F08B8B]/50 text-[#C05252] text-[14px] font-semibold cursor-pointer hover:bg-[#F7DFDF] transition-colors"
        >
          <span className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 shrink-0" />
            <span>{t('course.quickPending', { count: unreadRequestsCount })}</span>
          </span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      )}

      {/* Search & Semester Tabs */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#736B63] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('course.search')}
            className="w-full min-h-[48px] pl-11 pr-4 rounded-2xl bg-white border border-[#E8E2D8] shadow-card focus:border-[#F08B8B] focus:outline-none text-[15px]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(['115-1', '114-2', 'archive'] as const).map((sem) => (
            <button
              key={sem}
              type="button"
              onClick={() => setSemester(sem)}
              className={`min-h-[38px] px-4 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                semester === sem
                  ? 'bg-[#DF7373] text-white shadow-primary-btn'
                  : 'bg-white border border-[#E8E2D8] text-[#6E665E] hover:text-[#1E1917]'
              }`}
            >
              {t(`course.semester.${sem}`)}
            </button>
          ))}
        </div>
      </div>

      {/* My Enrolled Courses */}
      {enrolledCourses.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[17px] font-bold text-[#1E1917]">
            {t('course.myEnrolled')} ({enrolledCourses.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {enrolledCourses.map((course) => {
              const stats = getCourseStats(course.courseId);
              const myTeam = getUserTeamInCourse(course.courseId);
              const days = daysUntil(course.teamingDeadline);
              return (
                <Card key={course.courseId} className="p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[12px] mb-1.5">
                      <span className="font-bold text-[#2E73BF] tabular-nums">
                        {course.courseCode} · {t('common.credits', { count: course.credits })}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FCF0E5] text-[#B7561F] font-semibold tabular-nums">
                        {course.status === 'archived'
                          ? t('course.statusArchived')
                          : days > 0
                          ? t('course.daysLeft', { days })
                          : t('course.deadlinePassed')}
                      </span>
                    </div>

                    <h3 className="text-[18px] font-bold text-[#1E1917]">
                      {lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn}
                    </h3>
                    <p className="text-[13px] text-[#6E665E] mt-1">
                      {lang === 'zh-TW' ? course.professorNameZh : course.professorNameEn} ·{' '}
                      {t('common.studentsCount', { count: stats.totalStudents })} ·{' '}
                      {t('course.teamSizeRange', { min: course.minTeamSize, max: course.maxTeamSize })}
                    </p>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[12px] mb-1.5">
                        <span className="font-semibold text-[#1E1917] tabular-nums">
                          {t('course.teamingProgress', { percent: stats.formedPercent })}
                        </span>
                        <span className="font-semibold text-[#C05252] tabular-nums">
                          {t('course.lookingCount', { count: stats.openStudents })}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#F6EEE0] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#F08B8B]"
                          style={{ width: `${stats.formedPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {myTeam && (
                      <div className="px-3 py-2 rounded-xl bg-[#EAF7EE] text-[#226B36] text-[12px] font-semibold flex items-center justify-between">
                        <span>{myTeam.teamName}</span>
                        <button
                          type="button"
                          onClick={() => navigate(`/teams/${myTeam.teamId}/chat`)}
                          className="underline cursor-pointer"
                        >
                          {t('teams.openChat')} →
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => enterCourse(course.courseId)}
                      className="w-full min-h-[44px] rounded-xl bg-[#FAE8E8] hover:bg-[#F6D7D7] text-[#C05252] font-bold text-[14px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>{t('course.enterHub')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Active Teaming Across Campus */}
      <section className="space-y-3">
        <h2 className="text-[17px] font-bold text-[#1E1917]">{t('course.activeCampus')}</h2>
        {otherCourses.length === 0 ? (
          <Card className="p-6 text-center text-[13px] text-[#6E665E]">{t('candidate.empty')}</Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {otherCourses.map((course) => {
              const stats = getCourseStats(course.courseId);
              return (
                <Card key={course.courseId} className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-semibold text-[#6E665E] tabular-nums">
                      {course.courseCode} · {t('common.credits', { count: course.credits })}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-semibold ${
                        course.status === 'active'
                          ? 'bg-[#EAF7EE] text-[#33994D]'
                          : 'bg-[#F6EEE0] text-[#6E665E]'
                      }`}
                    >
                      {course.status === 'active'
                        ? t('course.statusActive')
                        : course.status === 'upcoming'
                        ? t('course.statusUpcoming')
                        : t('course.statusArchived')}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-[16px] font-bold text-[#1E1917]">
                      {lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn}
                    </h3>
                    <p className="text-[13px] text-[#6E665E] mt-0.5">
                      {lang === 'zh-TW' ? course.professorNameZh : course.professorNameEn} ·{' '}
                      {t('common.studentsCount', { count: stats.totalStudents })} ·{' '}
                      {t('course.teamSizeRange', { min: course.minTeamSize, max: course.maxTeamSize })}
                    </p>
                  </div>
                  <p className="text-[12px] text-[#736B63] flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('course.notEnrolledHint')}</span>
                  </p>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

/** C1.5: Course Teaming Preferences (/courses/:courseId/preferences) */
export const CoursePreferencesPage: React.FC = () => {
  const { courseId = 'course_mis302' } = useParams();
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    getUserEnrollment,
    saveCoursePreferences,
    getCourseMatchingFee,
    unlockCourseMatching,
    pushToast,
  } = useApp();
  const { lang, t } = useI18n();

  const course = db.courses[courseId] || db.courses['course_mis302'];
  const existing = getUserEnrollment(course.courseId);
  const feeInfo = getCourseMatchingFee(course.courseId);
  const myBalance = currentUser?.points ?? 0;

  const hasSavedPrefs = Boolean(existing?.preferencesCompleted);

  const [commitment, setCommitment] = useState<CommitmentLevel | null>(
    hasSavedPrefs ? existing?.weeklyCommitment ?? null : null
  );
  const [goal, setGoal] = useState<CourseGoalCode | null>(
    hasSavedPrefs ? existing?.primaryGoal ?? null : null
  );
  const [customGoal, setCustomGoal] = useState(hasSavedPrefs ? existing?.customGoal ?? '' : '');
  const [meetingTimes, setMeetingTimes] = useState<string[]>(
    hasSavedPrefs ? existing?.preferredMeetingTimes ?? [] : []
  );
  const [meetingType, setMeetingType] = useState<MeetingFormat | null>(
    hasSavedPrefs ? existing?.preferredMeetingType ?? null : null
  );
  const [skillsToLearn, setSkillsToLearn] = useState(hasSavedPrefs ? existing?.skillsToLearn ?? '' : '');
  const [topUpOpen, setTopUpOpen] = useState(false);

  const toggleTime = (id: string) => {
    setMeetingTimes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSave = () => {
    if (!commitment || !goal) {
      pushToast(
        lang === 'zh-TW'
          ? '請先選擇「每週預計投入時間」與「修課主要目標」'
          : 'Please select your weekly commitment and primary course goal first.',
        'error'
      );
      return;
    }

    if (!feeInfo.alreadyUnlocked && feeInfo.feeDP > 0) {
      if (myBalance < feeInfo.feeDP) {
        pushToast(t('dp.matchingInsufficientDP', { balance: myBalance }), 'error');
        setTopUpOpen(true);
        return;
      }
      const unlockRes = unlockCourseMatching(course.courseId);
      if (!unlockRes.ok) {
        pushToast(t('dp.matchingInsufficientDP', { balance: myBalance }), 'error');
        setTopUpOpen(true);
        return;
      }
      if (unlockRes.data && unlockRes.data.chargedDP > 0) {
        pushToast(t('dp.matchingUnlockedSuccess'), 'success');
      }
    } else if (!feeInfo.alreadyUnlocked) {
      unlockCourseMatching(course.courseId);
    }

    saveCoursePreferences(course.courseId, {
      weeklyCommitment: commitment,
      primaryGoal: goal,
      customGoal: goal === 'F' ? customGoal : undefined,
      preferredMeetingTimes: meetingTimes,
      preferredMeetingType: meetingType ?? undefined,
      skillsToLearn: skillsToLearn.trim() || undefined,
    });
    pushToast(t('common.saved'), 'success');
    navigate(`/courses/${course.courseId}/hub`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t('course.preferences')} backTo="/courses" />

      <div className="p-4 rounded-2xl bg-white border border-[#E8E2D8] shadow-card space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-[12px] font-bold text-[#2E73BF]">{course.courseCode}</p>
          {feeInfo.alreadyUnlocked ? (
            <span className="px-2.5 py-0.5 rounded-full bg-[#EAF7EE] text-[#226B36] text-[11px] font-bold">
              {t('dp.matchingUnlockedBadge')}
            </span>
          ) : feeInfo.feeDP === 0 ? (
            <span className="px-2.5 py-0.5 rounded-full bg-[#EAF7EE] text-[#226B36] text-[11px] font-bold">
              {t('dp.matchingFirstFree')}
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full bg-[#FBF2DF] text-[#9A5B0C] text-[11px] font-bold tabular-nums">
              50 DP
            </span>
          )}
        </div>
        <h2 className="text-[17px] font-bold text-[#1E1917]">
          {lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn}
        </h2>
        <p className="text-[13px] text-[#6E665E] leading-relaxed">{t('course.preferencesDesc')}</p>

        {!feeInfo.alreadyUnlocked && feeInfo.feeDP > 0 && (
          <div className="p-3.5 rounded-xl bg-[#FBF2DF] border border-[#F2DCAD] space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-[13px] font-bold text-[#8A530B] flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-[#C87A14] shrink-0" />
                  <span>{t('dp.matchingFeeTitle')}</span>
                </p>
                <p className="text-[12px] text-[#6E542B] leading-relaxed">
                  {t('dp.matchingFeeDesc')}
                </p>
              </div>
              <span className="text-[12px] font-extrabold text-[#1E1917] bg-white px-2.5 py-1 rounded-lg border border-[#E8E2D8] tabular-nums shrink-0">
                {myBalance} DP
              </span>
            </div>
            {myBalance < feeInfo.feeDP && (
              <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                <p className="text-[12px] font-semibold text-[#C05252]">
                  {t('dp.matchingInsufficientDP', { balance: myBalance })}
                </p>
                <button
                  type="button"
                  onClick={() => setTopUpOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#DF7373] text-white text-[12px] font-bold cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>{t('dp.topUpBtn')}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Q1: Weekly Commitment */}
      <Card className="p-5 space-y-3">
        <h3 className="text-[15px] font-bold text-[#1E1917]">{t('course.prefQ1')}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {COMMITMENT_OPTIONS.map((opt) => {
            const active = commitment === opt.level;
            return (
              <button
                key={opt.level}
                type="button"
                onClick={() => setCommitment(opt.level)}
                className={`p-3.5 rounded-xl border text-left text-[14px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#FAE8E8] border-[#F08B8B] text-[#C05252]'
                    : 'bg-[#FAF7F2] border-[#E8E2D8] text-[#1E1917] hover:border-[#D5CBBF]'
                }`}
              >
                {lang === 'zh-TW' ? opt.zh : opt.en}
              </button>
            );
          })}
        </div>
        <p className="text-[12px] text-[#736B63]">{t('course.prefNeutralNote')}</p>
      </Card>

      {/* Q2: Primary Goal */}
      <Card className="p-5 space-y-3">
        <h3 className="text-[15px] font-bold text-[#1E1917]">{t('course.prefQ2')}</h3>
        <div className="space-y-2">
          {COURSE_GOAL_OPTIONS.map((opt) => {
            const active = goal === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => setGoal(opt.code)}
                className={`w-full p-3.5 rounded-xl border text-left text-[14px] font-semibold transition-all cursor-pointer flex items-center gap-3 ${
                  active
                    ? 'bg-[#FAE8E8] border-[#F08B8B] text-[#C05252]'
                    : 'bg-[#FAF7F2] border-[#E8E2D8] text-[#1E1917] hover:border-[#D5CBBF]'
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-white text-[12px] font-bold flex items-center justify-center shrink-0">
                  {opt.code}
                </span>
                <span>{lang === 'zh-TW' ? opt.zh : opt.en}</span>
              </button>
            );
          })}
        </div>

        {goal === 'F' && (
          <div className="pt-2">
            <input
              type="text"
              value={customGoal}
              onChange={(e) => setCustomGoal(e.target.value)}
              placeholder={t('course.prefCustomGoalPlaceholder')}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
            />
          </div>
        )}
      </Card>

      {/* Optional Preferences */}
      <Card className="p-5 space-y-4">
        <div>
          <h3 className="text-[14px] font-bold text-[#1E1917] mb-2">{t('course.prefMeetingTime')}</h3>
          <div className="flex flex-wrap gap-2">
            {MEETING_TIME_SLOTS.map((slot) => (
              <SkillChip
                key={slot.id}
                label={lang === 'zh-TW' ? slot.zh : slot.en}
                selected={meetingTimes.includes(slot.id)}
                onClick={() => toggleTime(slot.id)}
              />
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-[14px] font-bold text-[#1E1917] mb-2">{t('course.prefMeetingType')}</h3>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['online', t('course.meetingOnline')],
                ['in_person', t('course.meetingInPerson')],
                ['hybrid', t('course.meetingHybrid')],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setMeetingType((prev) => (prev === val ? null : val))}
                className={`min-h-[42px] px-3 py-2 rounded-xl border text-[13px] font-semibold cursor-pointer transition-colors ${
                  meetingType === val
                    ? 'bg-[#FAE8E8] border-[#F08B8B] text-[#C05252]'
                    : 'bg-[#FAF7F2] border-[#E8E2D8] text-[#6E665E]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[14px] font-bold text-[#1E1917] mb-1.5">
            {t('course.prefLearnSkills')}
          </label>
          <input
            type="text"
            value={skillsToLearn}
            onChange={(e) => setSkillsToLearn(e.target.value)}
            placeholder={t('course.prefLearnPlaceholder')}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[14px]"
          />
        </div>
      </Card>

      <PrimaryButton fullWidth type="button" onClick={handleSave}>
        <span>
          {!feeInfo.alreadyUnlocked && feeInfo.feeDP > 0
            ? t('dp.matchingPayAndContinue')
            : t('course.prefConfirm')}
        </span>
        <ArrowRight className="w-4 h-4" />
      </PrimaryButton>

      <TopUpDPModal open={topUpOpen} onClose={() => setTopUpOpen(false)} />
    </div>
  );
};

/** C2: Course Teaming Hub (/courses/:courseId/hub) */
export const CourseHubPage: React.FC = () => {
  const { courseId = 'course_mis302' } = useParams();
  const navigate = useNavigate();
  const {
    db,
    currentUser,
    currentProfile,
    getCourseStats,
    getUserEnrollment,
    getUserTeamInCourse,
    getConfirmedMembers,
    toggleOpenToInvitations,
    getCourseMatchingFee,
    unlockCourseMatching,
    pushToast,
    unreadRequestsCount,
  } = useApp();
  const { lang, t } = useI18n();
  const [topUpOpen, setTopUpOpen] = useState(false);

  const course = db.courses[courseId] || db.courses['course_mis302'];
  const stats = getCourseStats(course.courseId);
  const enrollment = getUserEnrollment(course.courseId);
  const myTeam = getUserTeamInCourse(course.courseId);
  const feeInfo = getCourseMatchingFee(course.courseId);
  const needsSecondMatchingPay = !feeInfo.alreadyUnlocked && feeInfo.feeDP > 0;
  const myBalance = currentUser?.points ?? 0;

  const ensureCourseUnlockedThen = (targetPath: string) => {
    if (!needsSecondMatchingPay) {
      navigate(targetPath);
      return;
    }
    if (myBalance < feeInfo.feeDP) {
      pushToast(t('dp.matchingInsufficientDP', { balance: myBalance }), 'error');
      setTopUpOpen(true);
      return;
    }
    const res = unlockCourseMatching(course.courseId);
    if (!res.ok) {
      pushToast(t('dp.matchingInsufficientDP', { balance: myBalance }), 'error');
      setTopUpOpen(true);
      return;
    }
    pushToast(t('dp.matchingUnlockedSuccess'), 'success');
    navigate(targetPath);
  };

  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(course.teamingDeadline).getTime() - Date.now()) / (1000 * 3600 * 24))
  );

  // Top 2 recommended recruiting teams for current user
  const topTeams = useMemo(() => {
    if (!currentProfile) return [];
    return Object.values(db.teams)
      .filter((tm) => tm.courseId === course.courseId && tm.recruitingStatus === 'RECRUITING')
      .map((tm) => {
        const members = getConfirmedMembers(tm.teamId);
        const match = calculateMatchScore(
          currentProfile,
          enrollment,
          tm,
          members.map((m) => m.profile),
          lang
        );
        return { team: tm, members, match };
      })
      .sort((a, b) => (b.match.score ?? -1) - (a.match.score ?? -1))
      .slice(0, 2);
  }, [db.teams, course.courseId, currentProfile, enrollment, getConfirmedMembers, lang]);

  return (
    <div className="space-y-5">
      <PageHeader
        backTo="/courses"
        backLabel={t('course.switchCourse')}
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(`/courses/${course.courseId}/preferences`)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-full bg-white border border-[#E8E2D8] text-[12px] font-semibold text-[#1E1917] cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5 text-[#C05252]" />
              <span>{t('course.editPreferences')}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/requests')}
              aria-label={t('nav.requests')}
              className="relative w-10 h-10 rounded-full bg-white border border-[#E8E2D8] flex items-center justify-center text-[#1E1917] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadRequestsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DF7373] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadRequestsCount}
                </span>
              )}
            </button>
          </div>
        }
      />

      {/* Course Hero Card */}
      <Card className="p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[12px] font-bold text-[#2E73BF]">{course.courseCode}</p>
            <h1 className="text-[22px] font-bold text-[#1E1917]">
              {lang === 'zh-TW' ? course.courseNameZh : course.courseNameEn}
            </h1>
            <p className="text-[13px] text-[#6E665E] mt-0.5">
              {lang === 'zh-TW' ? course.professorNameZh : course.professorNameEn} · {course.semester} ·{' '}
              {t('common.studentsCount', { count: stats.totalStudents })}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCF0E5] text-[#B7561F] text-[12px] font-bold tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('course.daysLeft', { days: daysLeft })}</span>
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-[#F6EEE0] overflow-hidden">
          <div className="h-full rounded-full bg-[#F08B8B]" style={{ width: `${stats.formedPercent}%` }} />
        </div>
      </Card>

      {/* Dynamic 4-Metric Stat Bar (strictly calculated from 60 seed records) */}
      <Card className="p-4">
        <div className="grid grid-cols-4 divide-x divide-[#E8E2D8] text-center">
          <div className="px-2">
            <p className="text-[22px] font-bold text-[#1E1917] tabular-nums">{stats.totalStudents}</p>
            <p className="text-[11px] font-medium text-[#6E665E] mt-0.5">{t('course.statTotal')}</p>
          </div>
          <div className="px-2">
            <p className="text-[22px] font-bold text-[#33994D] tabular-nums">{stats.fullTeams}</p>
            <p className="text-[11px] font-medium text-[#6E665E] mt-0.5">{t('course.statFull')}</p>
          </div>
          <div className="px-2">
            <p className="text-[22px] font-bold text-[#D95933] tabular-nums">{stats.recruitingTeams}</p>
            <p className="text-[11px] font-medium text-[#6E665E] mt-0.5">{t('course.statRecruiting')}</p>
          </div>
          <div className="px-2">
            <p className="text-[22px] font-bold text-[#C05252] tabular-nums">{stats.openStudents}</p>
            <p className="text-[11px] font-medium text-[#6E665E] mt-0.5">{t('course.statOpen')}</p>
          </div>
        </div>
      </Card>

      {/* My Current Team (if already joined) */}
      {myTeam && (
        <Card className="p-5 bg-[#FFFDF9] border-[#F08B8B]/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[12px] font-bold text-[#C05252]">{t('course.myCurrentTeam')}</p>
              <h2 className="text-[18px] font-bold text-[#1E1917] mt-0.5">{myTeam.teamName}</h2>
              <p className="text-[13px] text-[#6E665E]">
                {t('common.membersCount', {
                  current: getConfirmedMembers(myTeam.teamId).length,
                  max: myTeam.capacity,
                })}{' '}
                · {getGoalLabel(myTeam.primaryGoal, lang, myTeam.customGoal)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <SecondaryButton
                type="button"
                onClick={() => navigate(`/teams/${myTeam.teamId}/members`)}
                className="!min-h-[40px] !py-1.5 !text-[13px]"
              >
                {t('teams.viewRoster')}
              </SecondaryButton>
              <PrimaryButton
                type="button"
                onClick={() => navigate(`/teams/${myTeam.teamId}/chat`)}
                className="!min-h-[40px] !py-1.5 !text-[13px]"
              >
                {t('teams.openChat')}
              </PrimaryButton>
            </div>
          </div>
        </Card>
      )}

      {/* 2nd+ Course Team Matching 50 DP Notice */}
      {needsSecondMatchingPay && (
        <Card className="p-4 bg-[#FBF2DF] border-[#F2DCAD] space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[14px] font-bold text-[#8A530B] flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#C87A14] shrink-0" />
                <span>{t('dp.matchingFeeTitle')}</span>
              </p>
              <p className="text-[12px] text-[#6E542B] leading-relaxed">
                {t('dp.matchingFeeDesc')}
              </p>
            </div>
            <span className="text-[12px] font-extrabold text-[#1E1917] bg-white px-2.5 py-1 rounded-lg border border-[#E8E2D8] tabular-nums shrink-0">
              {myBalance} DP
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {myBalance >= feeInfo.feeDP ? (
              <PrimaryButton
                type="button"
                className="!min-h-[40px] !py-1.5 !px-4 !text-[13px]"
                onClick={() => {
                  const res = unlockCourseMatching(course.courseId);
                  if (res.ok) pushToast(t('dp.matchingUnlockedSuccess'), 'success');
                }}
              >
                <Coins className="w-4 h-4" />
                <span>{t('dp.matchingPayAndContinue')}</span>
              </PrimaryButton>
            ) : (
              <PrimaryButton
                type="button"
                className="!min-h-[40px] !py-1.5 !px-4 !text-[13px]"
                onClick={() => setTopUpOpen(true)}
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t('dp.topUpBtn')}</span>
              </PrimaryButton>
            )}
          </div>
        </Card>
      )}

      {/* Dual Primary Track Cards (Find Teammates vs Join Existing Team) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card A: Find Teammates (Leader Track) */}
        {(() => {
          const myTeamMembersCount = myTeam ? getConfirmedMembers(myTeam.teamId).length : 0;
          const isMyTeamLeader = Boolean(myTeam && currentUser && myTeam.leaderId === currentUser.userId);
          const isMyTeamFull = Boolean(
            myTeam && (myTeamMembersCount >= myTeam.capacity || myTeam.recruitingStatus === 'FULL')
          );

          return (
            <Card className="p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h2 className="text-[18px] font-bold text-[#1E1917] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#C05252]" />
                    <span>{t('course.cardFindTitle')}</span>
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FAE8E8] text-[#C05252] text-[12px] font-bold tabular-nums">
                    {stats.openStudents}
                  </span>
                </div>
                <p className="text-[13px] text-[#6E665E] leading-relaxed">{t('course.cardFindDesc')}</p>
                <p className="text-[11px] font-semibold text-[#9A4224] mt-2">
                  • {t('candidate.leaderOnlyShort')}
                </p>
              </div>
              <div className="space-y-2">
                {myTeam ? (
                  !isMyTeamLeader ? (
                    <div className="space-y-2">
                      <div className="px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-[12px] text-[#6E665E] flex items-start gap-2">
                        <Lock className="w-4 h-4 text-[#736B63] shrink-0 mt-0.5" />
                        <span>{t('candidate.leaderOnlyLock')}</span>
                      </div>
                      <PrimaryButton fullWidth type="button" disabled>
                        <Lock className="w-4 h-4" />
                        <span>{t('course.cardFindBrowseBtn', { count: stats.openStudents })}</span>
                      </PrimaryButton>
                    </div>
                  ) : isMyTeamFull ? (
                    <div className="space-y-2">
                      <div className="px-3.5 py-2.5 rounded-xl bg-[#FCF0E5] border border-[#D95933]/30 text-[12px] text-[#9A4224] flex items-start gap-2">
                        <Lock className="w-4 h-4 text-[#B7561F] shrink-0 mt-0.5" />
                        <span>
                          {t('candidate.teamFullLock', {
                            current: myTeamMembersCount,
                            max: myTeam.capacity,
                          })}
                        </span>
                      </div>
                      <PrimaryButton fullWidth type="button" disabled>
                        <Lock className="w-4 h-4" />
                        <span>{t('team.fullDisabled')}</span>
                      </PrimaryButton>
                    </div>
                  ) : (
                    <PrimaryButton
                      fullWidth
                      type="button"
                      onClick={() => ensureCourseUnlockedThen(`/courses/${course.courseId}/candidates`)}
                    >
                      <span>{t('course.cardFindBrowseBtn', { count: stats.openStudents })}</span>
                      <ArrowRight className="w-4 h-4" />
                    </PrimaryButton>
                  )
                ) : (
                  <PrimaryButton
                    fullWidth
                    type="button"
                    onClick={() => ensureCourseUnlockedThen(`/courses/${course.courseId}/teams/create`)}
                  >
                    <span>{t('course.cardFindBtn')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </PrimaryButton>
                )}
              </div>
            </Card>
          );
        })()}

        {/* Card B: Join Existing Team (Student Track) */}
        <Card className="p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-[18px] font-bold text-[#1E1917] flex items-center gap-2">
                <Compass className="w-5 h-5 text-[#2E73BF]" />
                <span>{t('course.cardJoinTitle')}</span>
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#EBF5FA] text-[#2E73BF] text-[12px] font-bold tabular-nums">
                {stats.recruitingTeams}
              </span>
            </div>
            <p className="text-[13px] text-[#6E665E] leading-relaxed">{t('course.cardJoinDesc')}</p>
          </div>
          <button
            type="button"
            onClick={() => ensureCourseUnlockedThen(`/courses/${course.courseId}/teams`)}
            className="w-full min-h-[48px] px-5 py-3 rounded-[12px] bg-[#2E73BF] hover:bg-[#2562A6] text-white font-semibold text-[14px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>{t('course.cardJoinBtn', { count: stats.recruitingTeams })}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </Card>
      </div>

      {/* Open to Invitations Toggle */}
      {enrollment && (
        <Card className="p-4 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-[#33994D] shrink-0 mt-0.5" />
            <div>
              <p className="text-[14px] font-bold text-[#1E1917]">{t('course.openToInvitesLabel')}</p>
              <p className="text-[12px] text-[#6E665E] mt-0.5">
                {enrollment.currentTeamId ? t('course.openToInvitesLocked') : t('course.openToInvitesDesc')}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enrollment.openToInvitations}
            disabled={Boolean(enrollment.currentTeamId)}
            onClick={() => toggleOpenToInvitations(course.courseId)}
            className={`w-12 h-7 rounded-full transition-colors relative shrink-0 cursor-pointer disabled:opacity-45 ${
              enrollment.openToInvitations ? 'bg-[#33994D]' : 'bg-[#D6CFC5]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow transition-transform absolute top-1 ${
                enrollment.openToInvitations ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </Card>
      )}

      {/* Top Recommended Teams Preview */}
      {!myTeam && topTeams.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#1E1917]">{t('course.topMatches')}</h2>
            <button
              type="button"
              onClick={() => navigate(`/courses/${course.courseId}/teams`)}
              className="text-[13px] font-semibold text-[#C05252] hover:underline cursor-pointer"
            >
              {t('common.all')} →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topTeams.map(({ team, members, match }) => (
              <Card
                key={team.teamId}
                onClick={() => navigate(`/teams/${team.teamId}`)}
                className="p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[16px] font-bold text-[#1E1917]">{team.teamName}</h3>
                    <p className="text-[12px] text-[#6E665E]">
                      {t('common.membersCount', { current: members.length, max: team.capacity })} ·{' '}
                      {getCommitmentLabel(team.weeklyCommitment, lang, true)}
                    </p>
                  </div>
                  <MatchScoreBadge result={match} />
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex -space-x-2">
                    {members.map((m) => (
                      <MascotAvatar key={m.user.userId} type={m.profile.primaryDISC} size="xs" className="ring-2 ring-white" />
                    ))}
                  </div>
                  <span className="text-[12px] font-semibold text-[#C05252]">{t('team.viewDetails')} →</span>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
      <TopUpDPModal open={topUpOpen} onClose={() => setTopUpOpen(false)} />
    </div>
  );
};
