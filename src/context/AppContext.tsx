import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AcademicYear,
  AssessmentDraft,
  BadgeId,
  BattleParticipant,
  ChatMessage,
  CommitmentLevel,
  Coupon,
  CourseEnrollment,
  CourseGoalCode,
  CourseworkItem,
  DecisionBattle,
  DecisionPoll,
  DemoDatabase,
  DISCType,
  DPTransaction,
  LanguageCertification,
  MeetingFormat,
  PendingRegisteredMember,
  PortfolioLink,
  PublicProfile,
  RequiredSkillSpec,
  SkillDefinition,
  Team,
  TeamRequest,
  TeamTreasury,
  UserAccount,
} from '../types';
import { createInitialSeedDatabase, DEMO_STORAGE_KEY } from '../data/seedData';
import {
  assignRandomBattleAnimals,
  calculateDynamicFactionCaps,
  DP_PER_TWD,
  FINAL_PEER_REVIEW_REWARD_DP,
  INITIAL_WELCOME_DP,
  isSensitiveDecisionTopic,
  MIDTERM_PULSE_REWARD_DP,
  MIN_TOPUP_TWD,
  PERSONAL_BATTLE_POINT_CAP,
  PERSONAL_DP_PERKS,
  SECOND_MATCHING_FEE_DP,
  shouldSuggestAnonymousPoll,
  TEAM_TREASURY_PERKS,
} from '../services/battleEngine';
import {
  calculateDISCScores,
  calculateQuickDISCScores,
  createShuffledOptionOrders,
} from '../services/discScoring';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { useI18n } from '../i18n/I18nContext';
import { auth, googleProvider } from '../services/firebase';
import {
  acceptTeamRequestInCloud,
  createTeamInCloud,
  createTeamRequestInCloud,
  isCloudAuthActive,
  loadCloudUserBundle,
  saveDISCAssessmentToCloud,
  savePeerReviewToCloud,
  savePulseResponseToCloud,
  saveTeamMessageToCloud,
  subscribeToCloudAccount,
  subscribeToCloudRequests,
  subscribeToCloudTeams,
  subscribeToCoursePublicProfiles,
  subscribeToTeamMessages,
  updateTeamLinksInCloud,
  updateTeamRequestStatusInCloud,
  upsertCouponToCloud,
  upsertCourseEnrollmentToCloud,
  upsertPassportToCloud,
  upsertPublicProfile,
  upsertUserPrivateAccount,
} from '../services/firestoreSync';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ActionResult<T = undefined> {
  ok: boolean;
  errorKey?: string;
  data?: T;
}

interface AppContextValue {
  db: DemoDatabase;
  currentUser: UserAccount | null;
  currentProfile: PublicProfile | null;
  selectedCourseId: string;
  setSelectedCourseId: (courseId: string) => void;
  toasts: ToastItem[];
  pushToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;

  // Derived helpers
  unreadRequestsCount: number;
  getCourseStats: (courseId: string) => {
    totalStudents: number;
    fullTeams: number;
    recruitingTeams: number;
    openStudents: number;
    formedPercent: number;
  };
  getConfirmedMembers: (teamId: string) => Array<{
    user: UserAccount;
    profile: PublicProfile;
    isLeader: boolean;
    assignedRoles: string[];
    growthRole?: string;
    roleGrowthPrompted?: boolean;
  }>;
  getUserEnrollment: (courseId: string, userId?: string) => CourseEnrollment | undefined;
  getUserTeamInCourse: (courseId: string, userId?: string) => Team | undefined;

  // Auth A & Cloud Sync
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  cloudSyncing: boolean;
  signInWithGoogle: () => Promise<ActionResult<UserAccount>>;
  loginWithEmail: (email: string) => ActionResult<UserAccount>;
  registerAccount: (input: {
    fullName: string;
    studentId: string;
    department: string;
    academicYear: AcademicYear;
    email: string;
  }) => ActionResult<UserAccount>;
  verifyCurrentUserEmailDemo: () => void;
  logout: () => void;

  // Profiling B
  quickDemoMode: boolean;
  setQuickDemoMode: (active: boolean) => void;
  getOrInitAssessmentDraft: () => AssessmentDraft;
  updateAssessmentDraft: (updater: (draft: AssessmentDraft) => AssessmentDraft) => void;
  completeDISCAssessment: (options?: { quickMode?: boolean }) => ActionResult;
  saveSkillsAndPortfolio: (input: {
    hardSkillIds: string[];
    softSkillIds: string[];
    topSkillIds: string[];
    customSkills: SkillDefinition[];
    languageCertificates: LanguageCertification[];
    portfolioLinks: PortfolioLink[];
    coursework: CourseworkItem[];
  }) => void;

  // Course C
  saveCoursePreferences: (
    courseId: string,
    prefs: {
      weeklyCommitment: CommitmentLevel;
      primaryGoal: CourseGoalCode;
      customGoal?: string;
      customGoalClosest?: Exclude<CourseGoalCode, 'F'>;
      preferredMeetingTimes: string[];
      preferredMeetingType?: MeetingFormat;
      skillsToLearn?: string;
    }
  ) => void;
  toggleOpenToInvitations: (courseId: string) => void;

  // Team Creation C2.5
  createOrRegisterTeam: (input: {
    courseId: string;
    mode: 'new' | 'existing';
    teamName: string;
    projectTopic: string;
    description: string;
    capacity: number;
    weeklyCommitment: CommitmentLevel;
    primaryGoal: CourseGoalCode;
    customGoal?: string;
    requiredSkills: RequiredSkillSpec[];
    openRoles: string[];
    meetingPreferences: string;
    collaborationNorms: string;
    pendingRegisteredMembers: PendingRegisteredMember[];
  }) => ActionResult<Team>;

  // Requests D & E
  sendInvitation: (input: {
    courseId: string;
    teamId: string;
    candidateUserId: string;
    proposedRoles: string[];
    message: string;
    matchScoreSnapshot: number | null;
  }) => ActionResult<TeamRequest>;
  sendApplication: (input: {
    courseId: string;
    teamId: string;
    proposedRoles: string[];
    contributedSkillIds: string[];
    message: string;
    matchScoreSnapshot: number | null;
  }) => ActionResult<TeamRequest>;
  acceptRequest: (requestId: string) => ActionResult<{ teamId: string; isFull: boolean; directConvId: string }>;
  declineRequest: (requestId: string) => ActionResult;
  withdrawRequest: (requestId: string) => ActionResult;
  markRequestsRead: () => void;

  // Collaboration F
  leaveTeam: (teamId: string) => ActionResult;
  sendChatMessage: (conversationId: string, text: string, attachment?: { name: string; sizeLabel: string }) => void;
  updateTeamShortcuts: (teamId: string, teamsLink?: string, driveLink?: string) => void;
  setGrowthRole: (teamId: string, growthRole?: string) => void;
  createMeetingPoll: (
    teamId: string,
    title: string,
    meetingType: MeetingFormat,
    dates?: string[],
    hours?: number[]
  ) => string | undefined;
  togglePollSlot: (teamId: string, pollId: string, slotId: string) => void;
  confirmPollSlot: (teamId: string, pollId: string, slotId: string, label: string) => void;
  submitPulseCheck: (
    teamId: string,
    payload: {
      progressResponse: 'on_track' | 'slightly_delayed' | 'seriously_delayed';
      communicationResponse: 'very_smooth' | 'still_adjusting' | 'difficulties';
      optionalSuggestion?: string;
    }
  ) => ActionResult<{ pointsAwarded: number }>;
  redeemCoupon: (couponId: string) => ActionResult;

  // Post-Project G
  submitPeerReviews: (
    teamId: string,
    reviews: Array<{
      revieweeId: string;
      positiveBadgeIds: BadgeId[];
      willingnessToCollaborate: number;
      ghostingReport: boolean;
      deliveryReport: boolean;
      privateComment?: string;
    }>
  ) => ActionResult<{ passportId: string; pointsAwarded: number }>;
  togglePassportPublicShare: (passportId: string) => void;

  // Battle Mode, Anonymous Polls & Team Treasury
  setTeamAiChatConsent: (teamId: string, enabled: boolean) => void;
  dismissAiPollSuggestion: (conversationId: string, messageId: string) => void;
  createDecisionPoll: (
    teamId: string,
    input: {
      topic: string;
      options: string[];
      deadlineMinutes: number;
      isRunoff?: boolean;
      parentPollId?: string;
    }
  ) => ActionResult<DecisionPoll>;
  castDecisionVote: (pollId: string, optionId: string) => ActionResult;
  simulateTeammateVotes: (pollId: string) => void;
  closeDecisionPoll: (pollId: string) => ActionResult<DecisionPoll>;
  raisePollObjection: (pollId: string) => ActionResult;
  startRunoffPoll: (parentPollId: string) => ActionResult<DecisionPoll>;
  createDecisionBattle: (
    teamId: string,
    options: { pollId?: string; isDemoMode: boolean }
  ) => ActionResult<DecisionBattle>;
  consentToBattle: (battleId: string) => void;
  simulateOtherBattleConsents: (battleId: string) => void;
  abortDecisionBattle: (battleId: string, mode: 'DECLINED' | 'FAULT_ABORT', refundUserDP?: number) => void;
  spendBattleDeployDP: (battleId: string, amountDP: number) => boolean;
  completeDecisionBattle: (
    battleId: string,
    payload: {
      winnerFaction: 'A' | 'B' | 'DRAW_POLL_WINNER' | 'DRAW_RETURN_DISCUSSION';
      finalBaseHpA: number;
      finalBaseHpB: number;
      spentByUserId: Record<string, number>;
      alreadyDeductedByUserId?: Record<string, number>;
      factionASpent: number;
      factionBSpent: number;
    }
  ) => void;
  getTeamTreasury: (teamId: string) => TeamTreasury;
  redeemTeamTreasuryPerk: (teamId: string, perkId: string) => ActionResult;

  // Personal DP Wallet, Top-Up, Personal Perks & 2nd Matching Fee
  topUpDP: (amountTwd: number, methodLabel: string) => ActionResult<{ addedDP: number; newBalance: number }>;
  redeemPersonalPerk: (perkId: string) => ActionResult<Coupon>;
  getCourseMatchingFee: (courseId: string) => {
    feeDP: number;
    alreadyUnlocked: boolean;
    usedCount: number;
  };
  unlockCourseMatching: (courseId: string) => ActionResult<{ chargedDP: number }>;
  getMyDPTransactions: () => DPTransaction[];

  // Demo Switcher & Safety Controls
  switchDemoPersona: (
    preset: 'student' | 'leader_datasphere' | 'leader_fintech' | 'new_user' | 'completed_team' | 'midterm' | 'final_review'
  ) => string; // returns target route
  resetDemoDatabase: () => void;
  blockUser: (targetUserId: string) => void;
  reportUser: (targetId: string, reason: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialDb(): DemoDatabase {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDatabase;
      if (parsed && parsed.version === 4 && parsed.users && parsed.courses) {
        if (parsed.courses.course_mis301?.professorNameZh === '郁玉如 教授') {
          parsed.courses.course_mis301.professorNameZh = '杜雨儒 教授';
        }
        if (parsed.teams) {
          for (const tm of Object.values(parsed.teams)) {
            if (tm.teamsLink === 'https://teams.microsoft.com/l/meetup-join/demo-datasphere') {
              tm.teamsLink = 'https://meet.google.com/ncc-data-sph';
            }
          }
        }
        return {
          ...parsed,
          decisionPolls: parsed.decisionPolls || {},
          decisionBattles: parsed.decisionBattles || {},
          teamTreasuries: parsed.teamTreasuries || {},
          aiChatConsentByTeam: parsed.aiChatConsentByTeam || {},
          dpTransactions: parsed.dpTransactions || {},
          unlockedMatchingCourseIds: parsed.unlockedMatchingCourseIds || {},
        };
      }
    }
  } catch {
    // fallback to seed
  }
  return createInitialSeedDatabase();
}

function generateAnonymousId(existingIds: Set<string>): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (let i = 0; i < 100; i++) {
    const letter = letters[Math.floor(Math.random() * letters.length)];
    const num = String(Math.floor(10 + Math.random() * 89));
    const candidate = `Candidate #${letter}${num}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `Candidate #N${Date.now().toString().slice(-3)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lang, setLang, t } = useI18n();
  const [db, setDb] = useState<DemoDatabase>(() => loadInitialDb());
  const [selectedCourseId, setSelectedCourseId] = useState<string>('course_mis302');
  const [quickDemoMode, setQuickDemoMode] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [cloudSyncing, setCloudSyncing] = useState<boolean>(false);
  const [cloudMemberTeamIds, setCloudMemberTeamIds] = useState<string[]>([]);

  const dbRef = useRef<DemoDatabase>(db);
  dbRef.current = db;
  const tRef = useRef(t);
  tRef.current = t;
  const autoReplyTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    const timers = autoReplyTimersRef.current;
    return () => {
      timers.forEach((timerId) => clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  // Persist DB to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota errors
    }
  }, [db]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) setCloudMemberTeamIds([]);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Hydrate & subscribe to Firestore ONLY when auth is ready and user is authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;
    const uid = firebaseUser.uid;
    let active = true;

    void (async () => {
      try {
        setCloudSyncing(true);
        const bundle = await loadCloudUserBundle(uid);
        if (!active || !bundle.account) return;
        setDb((prev) => {
          const nextUsers = { ...prev.users, [uid]: bundle.account! };
          const nextProfiles = bundle.profile
            ? { ...prev.profiles, [uid]: { ...(prev.profiles[uid] || bundle.profile), ...bundle.profile } }
            : prev.profiles;
          const nextAssessments = bundle.assessment
            ? { ...prev.assessments, [uid]: bundle.assessment }
            : prev.assessments;
          const existingEnrKeys = new Set(bundle.enrollments.map((e) => `${e.courseId}_${e.userId}`));
          const mergedEnrollments = [
            ...prev.enrollments.filter((e) => !existingEnrKeys.has(`${e.courseId}_${e.userId}`)),
            ...bundle.enrollments,
          ];
          const nextCoupons =
            bundle.coupons.length > 0 ? { ...prev.coupons, [uid]: bundle.coupons } : prev.coupons;
          const nextTeams = { ...prev.teams };
          bundle.teams.forEach(({ team: t }) => {
            nextTeams[t.teamId] = { ...(nextTeams[t.teamId] || t), ...t };
          });
          return {
            ...prev,
            users: nextUsers,
            profiles: nextProfiles,
            assessments: nextAssessments,
            enrollments: mergedEnrollments,
            coupons: nextCoupons,
            teams: nextTeams,
          };
        });
      } catch (err) {
        console.error('Failed to hydrate cloud bundle:', err);
      } finally {
        if (active) setCloudSyncing(false);
      }
    })();

    const unsubAccount = subscribeToCloudAccount(uid, (patch) => {
      setDb((prev) => {
        const existing = prev.users[uid];
        if (!existing) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [uid]: { ...existing, ...patch },
          },
        };
      });
    });

    // Real-time multi-user listener: other students enrolled in the active course
    const unsubCourseProfiles = subscribeToCoursePublicProfiles(selectedCourseId, (students) => {
      setDb((prev) => {
        const nextUsers = { ...prev.users };
        const nextProfiles = { ...prev.profiles };
        const nextEnrollments = [...prev.enrollments];

        students.forEach(({ userId, profile, enrollment }) => {
          // Never overwrite the current user's full private account info
          if (!nextUsers[userId]) {
            const now = new Date().toISOString();
            nextUsers[userId] = {
              userId,
              email: '',
              emailVerified: true,
              fullName: profile.anonymousId,
              studentId: '',
              department: profile.department,
              academicYear: profile.academicYear,
              anonymousId: profile.anonymousId,
              preferredLanguage: 'zh-TW',
              profileCompleted: true,
              accountStatus: 'active',
              points: 0,
              blockedUserIds: [],
              createdAt: now,
              updatedAt: now,
            };
          } else if (userId !== uid) {
            nextUsers[userId] = {
              ...nextUsers[userId],
              department: profile.department,
              academicYear: profile.academicYear,
              anonymousId: profile.anonymousId,
            };
          }

          nextProfiles[userId] = {
            ...(nextProfiles[userId] || profile),
            ...profile,
            customSkills: nextProfiles[userId]?.customSkills || [],
            languageCertificates: nextProfiles[userId]?.languageCertificates || [],
            portfolioLinks: nextProfiles[userId]?.portfolioLinks || [],
            coursework: nextProfiles[userId]?.coursework || [],
            positiveBadges: nextProfiles[userId]?.positiveBadges || [],
          };

          const existingIdx = nextEnrollments.findIndex(
            (e) => e.courseId === enrollment.courseId && e.userId === userId
          );
          if (existingIdx >= 0) {
            const existingEnr = nextEnrollments[existingIdx];
            nextEnrollments[existingIdx] = {
              ...existingEnr,
              weeklyCommitment: enrollment.weeklyCommitment ?? existingEnr.weeklyCommitment,
              primaryGoal: enrollment.primaryGoal ?? existingEnr.primaryGoal,
              preferredMeetingType: enrollment.preferredMeetingType ?? existingEnr.preferredMeetingType,
              openToInvitations: existingEnr.currentTeamId ? false : enrollment.openToInvitations,
            };
          } else {
            nextEnrollments.push(enrollment);
          }
        });

        return {
          ...prev,
          users: nextUsers,
          profiles: nextProfiles,
          enrollments: nextEnrollments,
        };
      });
    });

    // Real-time multi-user listener: recruiting teams & teams the user belongs to
    const unsubTeams = subscribeToCloudTeams(uid, (records) => {
      const myCloudTeams = records.filter((r) => r.memberIds.includes(uid)).map((r) => r.team.teamId);
      setCloudMemberTeamIds(myCloudTeams);

      setDb((prev) => {
        const nextTeams = { ...prev.teams };
        const nextUsers = { ...prev.users };
        const nextMemberships = [...prev.memberships];
        const nextEnrollments = [...prev.enrollments];
        const nextConversations = { ...prev.conversations };

        records.forEach(({ team, memberIds, memberNames }) => {
          nextTeams[team.teamId] = {
            ...(nextTeams[team.teamId] || team),
            ...team,
            requiredSkills: nextTeams[team.teamId]?.requiredSkills || team.requiredSkills,
            openRoles: nextTeams[team.teamId]?.openRoles || team.openRoles,
          };

          // Sync confirmed memberships & reveal real teammate names from Master-Gated members subcollection
          memberIds.forEach((mUid) => {
            const realName = memberNames[mUid];
            if (realName && mUid !== uid) {
              if (nextUsers[mUid]) {
                nextUsers[mUid] = { ...nextUsers[mUid], fullName: realName };
              } else {
                const now = new Date().toISOString();
                nextUsers[mUid] = {
                  userId: mUid,
                  email: '',
                  emailVerified: true,
                  fullName: realName,
                  studentId: '',
                  department: 'MIS',
                  academicYear: 'junior',
                  anonymousId: `Candidate #${mUid.slice(0, 4).toUpperCase()}`,
                  preferredLanguage: 'zh-TW',
                  profileCompleted: true,
                  accountStatus: 'active',
                  points: 0,
                  blockedUserIds: [],
                  createdAt: now,
                  updatedAt: now,
                };
              }
            }

            const hasMem = nextMemberships.some(
              (m) => m.teamId === team.teamId && m.userId === mUid && m.membershipStatus === 'CONFIRMED'
            );
            if (!hasMem) {
              nextMemberships.push({
                membershipId: `mem_${team.teamId}_${mUid}`,
                teamId: team.teamId,
                courseId: team.courseId,
                userId: mUid,
                membershipStatus: 'CONFIRMED',
                isLeader: mUid === team.leaderId,
                assignedRoles: mUid === team.leaderId ? ['scrum_pm'] : ['data_analyst'],
                joinedAt: team.createdAt,
              });
            }

            // Update enrollment to reflect active team membership
            const enrIdx = nextEnrollments.findIndex(
              (e) => e.courseId === team.courseId && e.userId === mUid
            );
            if (enrIdx >= 0) {
              nextEnrollments[enrIdx] = {
                ...nextEnrollments[enrIdx],
                currentTeamId: team.teamId,
                openToInvitations: false,
              };
            }
          });

          // Ensure team conversation exists with up-to-date participants
          const convId = `conv_${team.teamId}`;
          const existingConv = nextConversations[convId];
          nextConversations[convId] = {
            conversationId: convId,
            conversationType: 'team',
            teamId: team.teamId,
            participantIds: Array.from(new Set([...(existingConv?.participantIds || []), ...memberIds])),
            createdAt: existingConv?.createdAt || team.createdAt,
          };
        });

        return {
          ...prev,
          teams: nextTeams,
          users: nextUsers,
          memberships: nextMemberships,
          enrollments: nextEnrollments,
          conversations: nextConversations,
        };
      });
    });

    // Real-time multi-user listener: bilateral invitations & applications
    const unsubRequests = subscribeToCloudRequests(uid, (cloudRequests) => {
      setDb((prev) => {
        const cloudIds = new Set(cloudRequests.map((r) => r.requestId));
        const localOnly = prev.requests.filter((r) => !cloudIds.has(r.requestId));
        const mergedCloud = cloudRequests.map((cr) => {
          const prevReq = prev.requests.find((r) => r.requestId === cr.requestId);
          if (!prevReq) return cr;
          const keepLocalAutoReply =
            cr.status === 'PENDING' && (prevReq.status === 'ACCEPTED' || prevReq.status === 'DECLINED');
          return {
            ...prevReq,
            status: keepLocalAutoReply ? prevReq.status : cr.status,
            respondedAt: keepLocalAutoReply
              ? prevReq.respondedAt
              : cr.respondedAt ?? prevReq.respondedAt,
          };
        });
        return {
          ...prev,
          requests: [...mergedCloud, ...localOnly],
        };
      });
    });

    return () => {
      active = false;
      unsubAccount();
      unsubCourseProfiles();
      unsubTeams();
      unsubRequests();
    };
  }, [authReady, firebaseUser, selectedCourseId]);

  // Real-time multi-user listener: shared team chat messages for all cloud teams the user belongs to
  const cloudTeamsKey = cloudMemberTeamIds.slice().sort().join(',');
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified || cloudMemberTeamIds.length === 0) return;
    const uid = firebaseUser.uid;
    const unsubs = cloudMemberTeamIds.map((teamId) =>
      subscribeToTeamMessages(uid, teamId, (cloudMsgs) => {
        const convId = `conv_${teamId}`;
        setDb((prev) => {
          const existing = prev.messages[convId] || [];
          const cloudIds = new Set(cloudMsgs.map((m) => m.messageId));
          const systemOrLocal = existing.filter((m) => m.senderId === 'system' || !cloudIds.has(m.messageId));
          const combined = [...systemOrLocal, ...cloudMsgs].sort((a, b) =>
            a.createdAt.localeCompare(b.createdAt)
          );
          return {
            ...prev,
            messages: {
              ...prev.messages,
              [convId]: combined,
            },
          };
        });
      })
    );
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, cloudTeamsKey]);

  // Sync user.preferredLanguage when language changes
  useEffect(() => {
    if (!db.currentUserId) return;
    const u = db.users[db.currentUserId];
    if (u && u.preferredLanguage !== lang) {
      setDb((prev) => ({
        ...prev,
        users: {
          ...prev.users,
          [u.userId]: { ...prev.users[u.userId], preferredLanguage: lang, updatedAt: new Date().toISOString() },
        },
      }));
    }
  }, [lang, db.currentUserId]);

  const pushToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const currentUser = db.currentUserId ? db.users[db.currentUserId] ?? null : null;
  const currentProfile = db.currentUserId ? db.profiles[db.currentUserId] ?? null : null;

  const getConfirmedMembers = useCallback(
    (teamId: string) => {
      const activeMems = db.memberships.filter(
        (m) => m.teamId === teamId && m.membershipStatus === 'CONFIRMED'
      );
      return activeMems
        .map((m) => {
          const user = db.users[m.userId];
          const profile = db.profiles[m.userId];
          if (!user || !profile) return null;
          return {
            user,
            profile,
            isLeader: m.isLeader,
            assignedRoles: m.assignedRoles,
            growthRole: m.growthRole,
            roleGrowthPrompted: m.roleGrowthPrompted,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
    },
    [db.memberships, db.users, db.profiles]
  );

  const getCourseStats = useCallback(
    (courseId: string) => {
      const course = db.courses[courseId];
      const courseEnrollments = db.enrollments.filter((e) => e.courseId === courseId);
      const courseTeams = Object.values(db.teams).filter(
        (t) => t.courseId === courseId && t.projectStatus !== 'DISBANDED'
      );

      if (courseEnrollments.length === 0 && course?.totalEnrolledCount) {
        return {
          totalStudents: course.totalEnrolledCount,
          fullTeams: 6,
          recruitingTeams: 4,
          openStudents: 12,
          formedPercent: 78,
        };
      }

      const totalStudents = courseEnrollments.length;
      const fullTeams = courseTeams.filter((t) => {
        const count = db.memberships.filter((m) => m.teamId === t.teamId && m.membershipStatus === 'CONFIRMED').length;
        return count >= t.capacity || t.recruitingStatus === 'FULL';
      }).length;
      const recruitingTeams = courseTeams.filter((t) => {
        const count = db.memberships.filter((m) => m.teamId === t.teamId && m.membershipStatus === 'CONFIRMED').length;
        return count < t.capacity && t.recruitingStatus === 'RECRUITING';
      }).length;
      const openStudents = courseEnrollments.filter((e) => !e.currentTeamId && e.openToInvitations).length;
      const teamedStudents = courseEnrollments.filter((e) => Boolean(e.currentTeamId)).length;
      const formedPercent = totalStudents > 0 ? Math.round((teamedStudents / totalStudents) * 100) : 0;

      return { totalStudents, fullTeams, recruitingTeams, openStudents, formedPercent };
    },
    [db.courses, db.enrollments, db.teams, db.memberships]
  );

  const getUserEnrollment = useCallback(
    (courseId: string, userId?: string) => {
      const uid = userId ?? db.currentUserId;
      if (!uid) return undefined;
      return db.enrollments.find((e) => e.courseId === courseId && e.userId === uid);
    },
    [db.enrollments, db.currentUserId]
  );

  const getUserTeamInCourse = useCallback(
    (courseId: string, userId?: string) => {
      const uid = userId ?? db.currentUserId;
      if (!uid) return undefined;
      const mem = db.memberships.find(
        (m) => m.courseId === courseId && m.userId === uid && m.membershipStatus === 'CONFIRMED'
      );
      return mem ? db.teams[mem.teamId] : undefined;
    },
    [db.memberships, db.teams, db.currentUserId]
  );

  const unreadRequestsCount = useMemo(() => {
    if (!db.currentUserId) return 0;
    return db.requests.filter(
      (r) =>
        (r.recipientId === db.currentUserId && !r.isReadByRecipient && r.status === 'PENDING') ||
        (r.senderId === db.currentUserId && !r.isReadBySender && r.status !== 'PENDING')
    ).length;
  }, [db.requests, db.currentUserId]);

  // =========================================================================
  // AUTH ACTIONS
  // =========================================================================
  const signInWithGoogle = useCallback(async (): Promise<ActionResult<UserAccount>> => {
    try {
      setCloudSyncing(true);
      const cred = await signInWithPopup(auth, googleProvider);
      const fbUser = cred.user;
      const uid = fbUser.uid;

      const bundle = await loadCloudUserBundle(uid);
      const now = new Date().toISOString();

      if (bundle.account) {
        const loadedUser = bundle.account;
        setDb((prev) => {
          const nextProfiles = bundle.profile
            ? { ...prev.profiles, [uid]: { ...(prev.profiles[uid] || bundle.profile), ...bundle.profile } }
            : prev.profiles;
          const nextAssessments = bundle.assessment
            ? { ...prev.assessments, [uid]: bundle.assessment }
            : prev.assessments;
          const existingEnrKeys = new Set(bundle.enrollments.map((e) => `${e.courseId}_${e.userId}`));
          const mergedEnrollments = [
            ...prev.enrollments.filter((e) => !existingEnrKeys.has(`${e.courseId}_${e.userId}`)),
            ...bundle.enrollments,
          ];
          const nextCoupons =
            bundle.coupons.length > 0
              ? { ...prev.coupons, [uid]: bundle.coupons }
              : {
                  ...prev.coupons,
                  [uid]: (prev.coupons['u_mary'] || []).map((c) => ({
                    ...c,
                    couponId: `cpn_aptcafe_${uid.slice(0, 8)}`,
                    status: 'AVAILABLE' as const,
                  })),
                };
          const nextTeams = { ...prev.teams };
          bundle.teams.forEach(({ team: t }) => {
            nextTeams[t.teamId] = { ...(nextTeams[t.teamId] || t), ...t };
          });
          return {
            ...prev,
            currentUserId: uid,
            users: { ...prev.users, [uid]: loadedUser },
            profiles: nextProfiles,
            assessments: nextAssessments,
            enrollments: mergedEnrollments,
            coupons: nextCoupons,
            teams: nextTeams,
          };
        });
        return { ok: true, data: loadedUser };
      }

      // First-time Google user: bootstrap account, profile, default MIS302 enrollment & Apt. Cafe voucher in Cloud Firestore
      const existingAnon = new Set(Object.values(db.users).map((u) => u.anonymousId));
      const anonymousId = generateAnonymousId(existingAnon);
      const newUser: UserAccount = {
        userId: uid,
        email: fbUser.email || `${uid.slice(0, 8)}@nccu.edu.tw`,
        emailVerified: true,
        fullName: fbUser.displayName || 'NCCU Student',
        studentId: '',
        department: 'MIS',
        academicYear: 'junior',
        anonymousId,
        preferredLanguage: lang,
        profileCompleted: false,
        accountStatus: 'active',
        points: INITIAL_WELCOME_DP,
        blockedUserIds: [],
        createdAt: now,
        updatedAt: now,
      };
      const newProfile: PublicProfile = {
        userId: uid,
        anonymousId,
        department: 'MIS',
        academicYear: 'junior',
        primaryDISC: null,
        secondaryDISC: null,
        hardSkillIds: [],
        softSkillIds: [],
        topSkillIds: [],
        customSkills: [],
        languageCertificates: [],
        portfolioLinks: [],
        coursework: [],
        positiveBadges: [],
        completedProjectCount: 0,
      };
      const defaultEnrollment: CourseEnrollment = {
        enrollmentId: `enr_course_mis302_${uid}`,
        courseId: 'course_mis302',
        userId: uid,
        enrollmentVerified: true,
        preferredMeetingTimes: [],
        openToInvitations: true,
        preferencesCompleted: false,
        currentTeamId: null,
      };
      const defaultCoupon = {
        couponId: `cpn_aptcafe_${uid.slice(0, 8)}`,
        merchantNameZh: '小公寓咖啡',
        merchantNameEn: 'Apt. Cafe',
        titleZh: '第一次實體開會飲品 9 折券',
        titleEn: '10% Off Drinks for Your First In-Person Team Meeting',
        discountLabelZh: '9 折優惠',
        discountLabelEn: '10% OFF',
        rulesZh: '限 2 人以上同組組員同行出示，每組限用一次。',
        rulesEn: 'Valid for 2+ teammates meeting together in person. One use per team.',
        expirationAt: '2026-12-31',
        redemptionCode: 'NCCU-APTCAFE-8821',
        status: 'AVAILABLE' as const,
        isDemo: true as const,
      };

      await Promise.all([
        upsertUserPrivateAccount(uid, newUser, true),
        upsertPublicProfile(uid, newProfile, true),
        upsertCourseEnrollmentToCloud(uid, defaultEnrollment),
        upsertCouponToCloud(uid, defaultCoupon),
      ]);

      setDb((prev) => ({
        ...prev,
        currentUserId: uid,
        users: { ...prev.users, [uid]: newUser },
        profiles: { ...prev.profiles, [uid]: newProfile },
        dpTransactions: {
          ...(prev.dpTransactions || {}),
          [uid]: [
            {
              txId: `dp_welcome_${Date.now()}`,
              userId: uid,
              type: 'WELCOME_BONUS',
              amount: INITIAL_WELCOME_DP,
              descriptionZh: '首次註冊登入贈送 100 DP（僅限首次）',
              descriptionEn: 'One-time 100 DP welcome bonus on first sign-up',
              createdAt: now,
            },
          ],
        },
        enrollments: [
          ...prev.enrollments.filter((e) => !(e.courseId === 'course_mis302' && e.userId === uid)),
          defaultEnrollment,
        ],
        coupons: {
          ...prev.coupons,
          [uid]: [defaultCoupon],
        },
      }));

      return { ok: true, data: newUser };
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked') {
        return { ok: false, errorKey: 'auth.googlePopupBlocked' };
      }
      if (code === 'auth/unauthorized-domain') {
        return { ok: false, errorKey: 'auth.googleUnauthorizedDomain' };
      }
      return { ok: false, errorKey: 'auth.googleSignInError' };
    } finally {
      setCloudSyncing(false);
    }
  }, [db.users, lang]);

  const loginWithEmail = useCallback((email: string): ActionResult<UserAccount> => {
    const clean = email.trim().toLowerCase();
    if (!clean.endsWith('@nccu.edu.tw')) {
      return { ok: false, errorKey: 'auth.emailInvalid' };
    }
    const existing = Object.values(db.users).find((u) => u.email.toLowerCase() === clean);
    if (existing) {
      setDb((prev) => ({ ...prev, currentUserId: existing.userId }));
      return { ok: true, data: existing };
    }
    // Demo fallback: default to Mary if email is the placeholder 111306000@nccu.edu.tw
    if (clean === '111306000@nccu.edu.tw') {
      const mary = db.users['u_mary'];
      setDb((prev) => ({ ...prev, currentUserId: 'u_mary' }));
      return { ok: true, data: mary };
    }
    // Otherwise create a fresh verified-pending account or log them in as new user
    const userId = `u_${Date.now()}`;
    const existingAnon = new Set(Object.values(db.users).map((u) => u.anonymousId));
    const anonymousId = generateAnonymousId(existingAnon);
    const now = new Date().toISOString();
    const newUser: UserAccount = {
      userId,
      email: clean,
      emailVerified: false,
      fullName: clean.split('@')[0],
      studentId: clean.split('@')[0],
      department: 'MIS',
      academicYear: 'junior',
      anonymousId,
      preferredLanguage: lang,
      profileCompleted: false,
      accountStatus: 'active',
      points: INITIAL_WELCOME_DP,
      blockedUserIds: [],
      createdAt: now,
      updatedAt: now,
    };
    const newProfile: PublicProfile = {
      userId,
      anonymousId,
      department: 'MIS',
      academicYear: 'junior',
      primaryDISC: null,
      secondaryDISC: null,
      hardSkillIds: [],
      softSkillIds: [],
      topSkillIds: [],
      customSkills: [],
      languageCertificates: [],
      portfolioLinks: [],
      coursework: [],
      positiveBadges: [],
      completedProjectCount: 0,
    };
    setDb((prev) => ({
      ...prev,
      currentUserId: userId,
      users: { ...prev.users, [userId]: newUser },
      profiles: { ...prev.profiles, [userId]: newProfile },
      dpTransactions: {
        ...(prev.dpTransactions || {}),
        [userId]: [
          {
            txId: `dp_welcome_${Date.now()}`,
            userId,
            type: 'WELCOME_BONUS',
            amount: INITIAL_WELCOME_DP,
            descriptionZh: '首次註冊登入贈送 100 DP（僅限首次）',
            descriptionEn: 'One-time 100 DP welcome bonus on first sign-up',
            createdAt: now,
          },
        ],
      },
      enrollments: [
        ...prev.enrollments,
        {
          enrollmentId: `enr_mis302_${userId}`,
          courseId: 'course_mis302',
          userId,
          enrollmentVerified: true,
          preferredMeetingTimes: [],
          openToInvitations: true,
          preferencesCompleted: false,
          currentTeamId: null,
        },
      ],
    }));
    return { ok: true, data: newUser };
  }, [db.users, lang]);

  const registerAccount = useCallback(
    (input: {
      fullName: string;
      studentId: string;
      department: string;
      academicYear: AcademicYear;
      email: string;
    }): ActionResult<UserAccount> => {
      const clean = input.email.trim().toLowerCase();
      if (!clean.endsWith('@nccu.edu.tw')) {
        return { ok: false, errorKey: 'auth.emailInvalid' };
      }
      const userId = `u_${Date.now()}`;
      const existingAnon = new Set(Object.values(db.users).map((u) => u.anonymousId));
      const anonymousId = generateAnonymousId(existingAnon);
      const now = new Date().toISOString();
      const newUser: UserAccount = {
        userId,
        email: clean,
        emailVerified: false,
        fullName: input.fullName.trim(),
        studentId: input.studentId.trim(),
        department: input.department,
        academicYear: input.academicYear,
        anonymousId,
        preferredLanguage: lang,
        profileCompleted: false,
        accountStatus: 'active',
        points: INITIAL_WELCOME_DP,
        blockedUserIds: [],
        createdAt: now,
        updatedAt: now,
      };
      const newProfile: PublicProfile = {
        userId,
        anonymousId,
        department: input.department,
        academicYear: input.academicYear,
        primaryDISC: null,
        secondaryDISC: null,
        hardSkillIds: [],
        softSkillIds: [],
        topSkillIds: [],
        customSkills: [],
        languageCertificates: [],
        portfolioLinks: [],
        coursework: [],
        positiveBadges: [],
        completedProjectCount: 0,
      };

      setDb((prev) => ({
        ...prev,
        currentUserId: userId,
        users: { ...prev.users, [userId]: newUser },
        profiles: { ...prev.profiles, [userId]: newProfile },
        dpTransactions: {
          ...(prev.dpTransactions || {}),
          [userId]: [
            {
              txId: `dp_welcome_${Date.now()}`,
              userId,
              type: 'WELCOME_BONUS',
              amount: INITIAL_WELCOME_DP,
              descriptionZh: '首次註冊登入贈送 100 DP（僅限首次）',
              descriptionEn: 'One-time 100 DP welcome bonus on first sign-up',
              createdAt: now,
            },
          ],
        },
        enrollments: [
          ...prev.enrollments,
          {
            enrollmentId: `enr_mis302_${userId}`,
            courseId: 'course_mis302',
            userId,
            enrollmentVerified: true,
            preferredMeetingTimes: [],
            openToInvitations: true,
            preferencesCompleted: false,
            currentTeamId: null,
          },
        ],
        coupons: {
          ...prev.coupons,
          [userId]: (prev.coupons['u_mary'] || []).map((c) => ({ ...c, couponId: `${c.couponId}_${userId}`, status: 'AVAILABLE' })),
        },
      }));
      return { ok: true, data: newUser };
    },
    [db.users, lang]
  );

  const verifyCurrentUserEmailDemo = useCallback(() => {
    setDb((prev) => {
      if (!prev.currentUserId) return prev;
      const u = prev.users[prev.currentUserId];
      if (!u) return prev;
      return {
        ...prev,
        users: {
          ...prev.users,
          [u.userId]: { ...u, emailVerified: true, updatedAt: new Date().toISOString() },
        },
      };
    });
  }, []);

  const logout = useCallback(() => {
    if (auth.currentUser) {
      void signOut(auth);
    }
    setDb((prev) => ({ ...prev, currentUserId: null }));
  }, []);

  // =========================================================================
  // PROFILING ACTIONS (MODULE B)
  // =========================================================================
  const getOrInitAssessmentDraft = useCallback((): AssessmentDraft => {
    const uid = db.currentUserId || 'anon';
    const existing = db.assessmentDrafts[uid];
    if (existing && existing.optionOrders && Object.keys(existing.optionOrders).length === 20) {
      return existing;
    }
    const fresh: AssessmentDraft = {
      currentQuestionIndex: 0,
      optionOrders: createShuffledOptionOrders(),
      answers: {},
      rankings: {
        Q21: ['D', 'I', 'S', 'C'],
        Q22: ['I', 'S', 'C', 'D'],
        Q23: ['S', 'C', 'D', 'I'],
        Q24: ['C', 'D', 'I', 'S'],
      },
      rankingConfirmed: {},
    };
    setDb((prev) => ({
      ...prev,
      assessmentDrafts: { ...prev.assessmentDrafts, [uid]: fresh },
    }));
    return fresh;
  }, [db.currentUserId, db.assessmentDrafts]);

  const updateAssessmentDraft = useCallback((updater: (draft: AssessmentDraft) => AssessmentDraft) => {
    setDb((prev) => {
      const uid = prev.currentUserId || 'anon';
      const current = prev.assessmentDrafts[uid] ?? {
        currentQuestionIndex: 0,
        optionOrders: createShuffledOptionOrders(),
        answers: {},
        rankings: {
          Q21: ['D', 'I', 'S', 'C'],
          Q22: ['I', 'S', 'C', 'D'],
          Q23: ['S', 'C', 'D', 'I'],
          Q24: ['C', 'D', 'I', 'S'],
        },
        rankingConfirmed: {},
      };
      return {
        ...prev,
        assessmentDrafts: {
          ...prev.assessmentDrafts,
          [uid]: updater(current),
        },
      };
    });
  }, []);

  const completeDISCAssessment = useCallback(
    (options?: { quickMode?: boolean }): ActionResult => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const draft = db.assessmentDrafts[uid];
      if (!draft) return { ok: false };
      const assessment = options?.quickMode
        ? calculateQuickDISCScores(uid, draft.answers)
        : calculateDISCScores(uid, draft.answers, draft.rankings);

    setDb((prev) => {
      const nextDrafts = { ...prev.assessmentDrafts };
      delete nextDrafts[uid];
      const existingProfile = prev.profiles[uid];
      return {
        ...prev,
        assessments: { ...prev.assessments, [uid]: assessment },
        assessmentDrafts: nextDrafts,
        profiles: {
          ...prev.profiles,
          [uid]: {
            ...existingProfile,
            primaryDISC: assessment.primaryType,
            secondaryDISC: assessment.secondaryType,
            isMixedDISC: assessment.isMixed,
            discNormalized: assessment.normalizedScores,
          },
        },
      };
    });
      if (isCloudAuthActive(uid)) {
        const existingProfile = db.profiles[uid];
        void saveDISCAssessmentToCloud(uid, assessment);
        if (existingProfile) {
          void upsertPublicProfile(
            uid,
            {
              ...existingProfile,
              primaryDISC: assessment.primaryType,
              secondaryDISC: assessment.secondaryType,
              isMixedDISC: assessment.isMixed,
              discNormalized: assessment.normalizedScores,
            },
            true
          );
        }
      }
      return { ok: true };
    },
    [db.currentUserId, db.assessmentDrafts, db.profiles]
  );

  const saveSkillsAndPortfolio = useCallback(
    (input: {
      hardSkillIds: string[];
      softSkillIds: string[];
      topSkillIds: string[];
      customSkills: SkillDefinition[];
      languageCertificates: LanguageCertification[];
      portfolioLinks: PortfolioLink[];
      coursework: CourseworkItem[];
    }) => {
      setDb((prev) => {
        const uid = prev.currentUserId;
        if (!uid) return prev;
        const updatedUser = {
          ...prev.users[uid],
          profileCompleted: true,
          updatedAt: new Date().toISOString(),
        };
        const updatedProfile = {
          ...prev.profiles[uid],
          hardSkillIds: input.hardSkillIds,
          softSkillIds: input.softSkillIds,
          topSkillIds: input.topSkillIds.slice(0, 4),
          customSkills: input.customSkills,
          languageCertificates: input.languageCertificates,
          portfolioLinks: input.portfolioLinks,
          coursework: input.coursework,
        };
        if (isCloudAuthActive(uid)) {
          void upsertUserPrivateAccount(uid, updatedUser, true);
          void upsertPublicProfile(uid, updatedProfile, true);
        }
        return {
          ...prev,
          users: {
            ...prev.users,
            [uid]: updatedUser,
          },
          profiles: {
            ...prev.profiles,
            [uid]: updatedProfile,
          },
        };
      });
    },
    []
  );

  // =========================================================================
  // COURSE ACTIONS (MODULE C)
  // =========================================================================
  const saveCoursePreferences = useCallback(
    (
      courseId: string,
      prefs: {
        weeklyCommitment: CommitmentLevel;
        primaryGoal: CourseGoalCode;
        customGoal?: string;
        customGoalClosest?: Exclude<CourseGoalCode, 'F'>;
        preferredMeetingTimes: string[];
        preferredMeetingType?: MeetingFormat;
        skillsToLearn?: string;
      }
    ) => {
      setDb((prev) => {
        const uid = prev.currentUserId;
        if (!uid) return prev;
        const exists = prev.enrollments.some((e) => e.courseId === courseId && e.userId === uid);
        const enrollments = exists
          ? prev.enrollments.map((e) =>
              e.courseId === courseId && e.userId === uid
                ? { ...e, ...prefs, preferencesCompleted: true }
                : e
            )
          : [
              ...prev.enrollments,
              {
                enrollmentId: `enr_${courseId}_${uid}`,
                courseId,
                userId: uid,
                enrollmentVerified: true,
                ...prefs,
                openToInvitations: true,
                preferencesCompleted: true,
                currentTeamId: null,
              },
            ];
        const updatedEnrollment = enrollments.find((e) => e.courseId === courseId && e.userId === uid);
        if (updatedEnrollment && isCloudAuthActive(uid)) {
          void upsertCourseEnrollmentToCloud(uid, updatedEnrollment);
          if (prev.profiles[uid]) {
            void upsertPublicProfile(uid, prev.profiles[uid], updatedEnrollment.openToInvitations, {
              activeCourseId: courseId,
              weeklyCommitment: updatedEnrollment.weeklyCommitment,
              primaryGoal: updatedEnrollment.primaryGoal,
              preferredMeetingType: updatedEnrollment.preferredMeetingType,
            });
          }
        }
        return { ...prev, enrollments };
      });
    },
    []
  );

  const toggleOpenToInvitations = useCallback((courseId: string) => {
    setDb((prev) => {
      const uid = prev.currentUserId;
      if (!uid) return prev;
      const nextEnrollments = prev.enrollments.map((e) => {
        if (e.courseId === courseId && e.userId === uid) {
          if (e.currentTeamId) return { ...e, openToInvitations: false };
          return { ...e, openToInvitations: !e.openToInvitations };
        }
        return e;
      });
      const updated = nextEnrollments.find((e) => e.courseId === courseId && e.userId === uid);
      if (updated && isCloudAuthActive(uid)) {
        void upsertCourseEnrollmentToCloud(uid, updated);
        if (prev.profiles[uid]) {
          void upsertPublicProfile(uid, prev.profiles[uid], updated.openToInvitations);
        }
      }
      return {
        ...prev,
        enrollments: nextEnrollments,
      };
    });
  }, []);

  // =========================================================================
  // CREATE / REGISTER TEAM (C2.5)
  // =========================================================================
  const createOrRegisterTeam = useCallback(
    (input: {
      courseId: string;
      mode: 'new' | 'existing';
      teamName: string;
      projectTopic: string;
      description: string;
      capacity: number;
      weeklyCommitment: CommitmentLevel;
      primaryGoal: CourseGoalCode;
      customGoal?: string;
      requiredSkills: RequiredSkillSpec[];
      openRoles: string[];
      meetingPreferences: string;
      collaborationNorms: string;
      pendingRegisteredMembers: PendingRegisteredMember[];
    }): ActionResult<Team> => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const existingMem = db.memberships.find(
        (m) => m.courseId === input.courseId && m.userId === uid && m.membershipStatus === 'CONFIRMED'
      );
      if (existingMem) {
        return { ok: false, errorKey: 'team.alreadyInTeamError' };
      }

      const teamId = `team_${Date.now()}`;
      const now = new Date().toISOString();
      const newTeam: Team = {
        teamId,
        courseId: input.courseId,
        teamName: input.teamName.trim(),
        projectTopicZh: input.projectTopic.trim(),
        projectTopicEn: input.projectTopic.trim(),
        descriptionZh: input.description.trim(),
        descriptionEn: input.description.trim(),
        leaderId: uid,
        capacity: input.capacity,
        weeklyCommitment: input.weeklyCommitment,
        primaryGoal: input.primaryGoal,
        customGoal: input.customGoal,
        requiredSkills: input.requiredSkills,
        openRoles: input.openRoles,
        meetingPreferencesZh: input.meetingPreferences.trim(),
        meetingPreferencesEn: input.meetingPreferences.trim(),
        collaborationNormsZh: input.collaborationNorms.trim(),
        collaborationNormsEn: input.collaborationNorms.trim(),
        recruitingStatus: 'RECRUITING',
        projectStatus: 'ACTIVE',
        pendingRegisteredMembers: input.mode === 'existing' ? input.pendingRegisteredMembers : [],
        createdAt: now,
      };

      const convId = `conv_${teamId}`;
      setDb((prev) => ({
        ...prev,
        teams: { ...prev.teams, [teamId]: newTeam },
        memberships: [
          ...prev.memberships,
          {
            membershipId: `mem_${teamId}_${uid}`,
            teamId,
            courseId: input.courseId,
            userId: uid,
            membershipStatus: 'CONFIRMED',
            isLeader: true,
            assignedRoles: ['scrum_pm'],
            joinedAt: now,
          },
        ],
        enrollments: prev.enrollments.map((e) =>
          e.courseId === input.courseId && e.userId === uid
            ? { ...e, currentTeamId: teamId, openToInvitations: false }
            : e
        ),
        conversations: {
          ...prev.conversations,
          [convId]: {
            conversationId: convId,
            conversationType: 'team',
            teamId,
            participantIds: [uid],
            createdAt: now,
          },
        },
        messages: {
          ...prev.messages,
          [convId]: [
            {
              messageId: `msg_${Date.now()}`,
              conversationId: convId,
              senderId: 'system',
              messageType: 'system',
              systemKey: 'chat.system.teamCreated',
              systemParams: { teamName: newTeam.teamName },
              createdAt: now,
            },
          ],
        },
      }));

      if (isCloudAuthActive(uid)) {
        const leaderName = db.users[uid]?.fullName || 'Team Leader';
        void createTeamInCloud(uid, newTeam, leaderName);
        const enr = db.enrollments.find((e) => e.courseId === input.courseId && e.userId === uid);
        if (enr) {
          void upsertCourseEnrollmentToCloud(uid, { ...enr, currentTeamId: teamId, openToInvitations: false });
        }
        if (db.profiles[uid]) {
          void upsertPublicProfile(uid, db.profiles[uid], false, { activeCourseId: input.courseId });
        }
      }

      return { ok: true, data: newTeam };
    },
    [db.currentUserId, db.memberships, db.users, db.enrollments, db.profiles]
  );

  // =========================================================================
  // REQUESTS & ATOMIC MATCH ACCEPTANCE (MODULES D & E)
  // =========================================================================
  const scheduleRequestAutoReply = useCallback(
    (requestId: string) => {
      const existingTimer = autoReplyTimersRef.current.get(requestId);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      const timerId = setTimeout(() => {
        autoReplyTimersRef.current.delete(requestId);
        const latest = dbRef.current;
        const req = latest.requests.find((r) => r.requestId === requestId);
        if (!req || req.status !== 'PENDING') return;

        const team = latest.teams[req.teamId];
        if (!team) return;

        const confirmedCount = latest.memberships.filter(
          (m) => m.teamId === team.teamId && m.membershipStatus === 'CONFIRMED'
        ).length;
        const teamIsFull = confirmedCount >= team.capacity || team.recruitingStatus === 'FULL';
        const studentAlreadyJoined = latest.memberships.some(
          (m) =>
            m.courseId === req.courseId &&
            m.userId === req.candidateUserId &&
            m.membershipStatus === 'CONFIRMED'
        );

        const acceptProbability =
          req.matchScoreSnapshot !== null && req.matchScoreSnapshot >= 85 ? 0.65 : 0.55;
        const shouldAccept = !teamIsFull && !studentAlreadyJoined && Math.random() < acceptProbability;
        const nowMs = Date.now();
        const nowIso = new Date(nowMs).toISOString();

        if (shouldAccept) {
          const candidateUser = latest.users[req.candidateUserId];
          const candidateProfile = latest.profiles[req.candidateUserId];
          const candidateDisplayName =
            candidateUser?.fullName || candidateProfile?.anonymousId || 'Teammate';
          const teamConvId = `conv_${team.teamId}`;
          const directConvId = `conv_direct_${team.teamId}_${req.candidateUserId}`;

          setDb((prev) => {
            const currentReq = prev.requests.find((r) => r.requestId === requestId);
            if (!currentReq || currentReq.status !== 'PENDING') return prev;
            const currentTeam = prev.teams[currentReq.teamId];
            if (!currentTeam) return prev;

            const prevConfirmed = prev.memberships.filter(
              (m) => m.teamId === currentTeam.teamId && m.membershipStatus === 'CONFIRMED'
            ).length;
            const alreadyIn = prev.memberships.some(
              (m) =>
                m.courseId === currentReq.courseId &&
                m.userId === currentReq.candidateUserId &&
                m.membershipStatus === 'CONFIRMED'
            );
            if (prevConfirmed >= currentTeam.capacity || currentTeam.recruitingStatus === 'FULL' || alreadyIn) {
              return {
                ...prev,
                requests: prev.requests.map((r) =>
                  r.requestId === requestId
                    ? { ...r, status: 'DECLINED' as const, isReadByRecipient: true, isReadBySender: false, respondedAt: nowIso }
                    : r
                ),
              };
            }

            const willBeFull = prevConfirmed + 1 >= currentTeam.capacity;

            const nextTeams = {
              ...prev.teams,
              [currentTeam.teamId]: {
                ...currentTeam,
                recruitingStatus: willBeFull ? ('FULL' as const) : currentTeam.recruitingStatus,
              },
            };

            const nextMemberships = [
              ...prev.memberships,
              {
                membershipId: `mem_${currentTeam.teamId}_${currentReq.candidateUserId}_${nowMs}`,
                teamId: currentTeam.teamId,
                courseId: currentReq.courseId,
                userId: currentReq.candidateUserId,
                membershipStatus: 'CONFIRMED' as const,
                isLeader: false,
                assignedRoles:
                  currentReq.proposedRoles.length > 0 ? currentReq.proposedRoles : ['data_analyst'],
                roleGrowthPrompted: false,
                joinedAt: nowIso,
              },
            ];

            const nextEnrollments = prev.enrollments.map((e) =>
              e.courseId === currentReq.courseId && e.userId === currentReq.candidateUserId
                ? { ...e, currentTeamId: currentTeam.teamId, openToInvitations: false }
                : e
            );

            const nextRequests = prev.requests.map((r) => {
              if (r.requestId === requestId) {
                return {
                  ...r,
                  status: 'ACCEPTED' as const,
                  isReadByRecipient: true,
                  isReadBySender: false,
                  respondedAt: nowIso,
                };
              }
              if (
                r.status === 'PENDING' &&
                r.courseId === currentReq.courseId &&
                r.candidateUserId === currentReq.candidateUserId
              ) {
                return { ...r, status: 'CLOSED' as const, respondedAt: nowIso };
              }
              if (willBeFull && r.status === 'PENDING' && r.teamId === currentTeam.teamId) {
                return { ...r, status: 'TEAM_FULL' as const, respondedAt: nowIso };
              }
              return r;
            });

            const existingTeamConv = prev.conversations[teamConvId] ?? {
              conversationId: teamConvId,
              conversationType: 'team' as const,
              teamId: currentTeam.teamId,
              participantIds: [currentTeam.leaderId],
              createdAt: nowIso,
            };
            const updatedParticipants = Array.from(
              new Set([...existingTeamConv.participantIds, currentReq.candidateUserId])
            );

            const joinMsg: ChatMessage = {
              messageId: `msg_join_${nowMs}`,
              conversationId: teamConvId,
              senderId: 'system',
              messageType: 'system',
              systemKey: 'chat.system.memberJoined',
              systemParams: { name: candidateDisplayName },
              createdAt: nowIso,
            };

            const directConv = prev.conversations[directConvId] ?? {
              conversationId: directConvId,
              conversationType: 'direct' as const,
              teamId: currentTeam.teamId,
              participantIds: [currentTeam.leaderId, currentReq.candidateUserId],
              createdAt: nowIso,
            };

            const directMsgs = prev.messages[directConvId] ?? [
              {
                messageId: `msg_d_init_${nowMs}`,
                conversationId: directConvId,
                senderId: 'system',
                messageType: 'system',
                systemKey: 'chat.system.memberJoined',
                systemParams: { name: candidateDisplayName },
                createdAt: nowIso,
              },
            ];

            return {
              ...prev,
              teams: nextTeams,
              memberships: nextMemberships,
              enrollments: nextEnrollments,
              requests: nextRequests,
              conversations: {
                ...prev.conversations,
                [teamConvId]: { ...existingTeamConv, participantIds: updatedParticipants },
                [directConvId]: directConv,
              },
              messages: {
                ...prev.messages,
                [teamConvId]: [...(prev.messages[teamConvId] || []), joinMsg],
                [directConvId]: directMsgs,
              },
            };
          });

          if (req.requestType === 'APPLICATION') {
            pushToast(
              tRef.current('request.autoReplyApplicationAccepted', { teamName: team.teamName }),
              'success'
            );
          } else {
            pushToast(
              tRef.current('request.autoReplyInvitationAccepted', {
                name: candidateDisplayName,
                teamName: team.teamName,
              }),
              'success'
            );
          }
        } else {
          setDb((prev) => ({
            ...prev,
            requests: prev.requests.map((r) =>
              r.requestId === requestId && r.status === 'PENDING'
                ? {
                    ...r,
                    status: 'DECLINED' as const,
                    isReadByRecipient: true,
                    isReadBySender: false,
                    respondedAt: nowIso,
                  }
                : r
            ),
          }));

          if (req.requestType === 'APPLICATION') {
            pushToast(
              tRef.current('request.autoReplyApplicationDeclined', { teamName: team.teamName }),
              'info'
            );
          } else {
            const candidateAnon =
              latest.profiles[req.candidateUserId]?.anonymousId ||
              latest.users[req.candidateUserId]?.anonymousId ||
              'Candidate';
            pushToast(
              tRef.current('request.autoReplyInvitationDeclined', { name: candidateAnon }),
              'info'
            );
          }
        }
      }, 10000);

      autoReplyTimersRef.current.set(requestId, timerId);
    },
    [pushToast]
  );

  const sendInvitation = useCallback(
    (input: {
      courseId: string;
      teamId: string;
      candidateUserId: string;
      proposedRoles: string[];
      message: string;
      matchScoreSnapshot: number | null;
    }): ActionResult<TeamRequest> => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const team = db.teams[input.teamId];
      if (!team) return { ok: false };

      // Prevent duplicate pending or previously declined invitation
      const dup = db.requests.find(
        (r) =>
          r.teamId === input.teamId &&
          r.candidateUserId === input.candidateUserId &&
          (r.status === 'PENDING' || r.status === 'DECLINED')
      );
      if (dup) return { ok: false, errorKey: 'request.errorDuplicate' };

      const course = db.courses[input.courseId];
      const now = Date.now();
      const plus48h = now + 48 * 3600 * 1000;
      const deadlineMs = course ? new Date(course.teamingDeadline).getTime() : plus48h;
      const expiresAt = new Date(Math.min(plus48h, deadlineMs)).toISOString();

      const req: TeamRequest = {
        requestId: `req_${now}_${Math.random().toString(36).slice(2, 6)}`,
        requestType: 'INVITATION',
        courseId: input.courseId,
        teamId: input.teamId,
        senderId: uid,
        recipientId: input.candidateUserId,
        candidateUserId: input.candidateUserId,
        proposedRoles: input.proposedRoles,
        contributedSkillIds: [],
        message: input.message.trim(),
        matchScoreSnapshot: input.matchScoreSnapshot,
        status: 'PENDING',
        isReadByRecipient: false,
        isReadBySender: true,
        createdAt: new Date(now).toISOString(),
        expiresAt,
      };

      setDb((prev) => ({ ...prev, requests: [req, ...prev.requests] }));
      if (isCloudAuthActive(uid)) {
        void createTeamRequestInCloud(uid, req);
      }
      scheduleRequestAutoReply(req.requestId);
      return { ok: true, data: req };
    },
    [db.currentUserId, db.teams, db.requests, db.courses, scheduleRequestAutoReply]
  );

  const sendApplication = useCallback(
    (input: {
      courseId: string;
      teamId: string;
      proposedRoles: string[];
      contributedSkillIds: string[];
      message: string;
      matchScoreSnapshot: number | null;
    }): ActionResult<TeamRequest> => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const team = db.teams[input.teamId];
      if (!team) return { ok: false };

      const confirmedCount = db.memberships.filter(
        (m) => m.teamId === team.teamId && m.membershipStatus === 'CONFIRMED'
      ).length;
      if (confirmedCount >= team.capacity || team.recruitingStatus === 'FULL') {
        return { ok: false, errorKey: 'request.errorTeamFull' };
      }

      const alreadyInTeam = db.memberships.some(
        (m) => m.courseId === input.courseId && m.userId === uid && m.membershipStatus === 'CONFIRMED'
      );
      if (alreadyInTeam) {
        return { ok: false, errorKey: 'team.alreadyInTeamError' };
      }

      const dup = db.requests.find(
        (r) =>
          r.teamId === input.teamId &&
          r.candidateUserId === uid &&
          (r.status === 'PENDING' || r.status === 'DECLINED')
      );
      if (dup) return { ok: false, errorKey: 'request.errorDuplicate' };

      const course = db.courses[input.courseId];
      const now = Date.now();
      const plus48h = now + 48 * 3600 * 1000;
      const deadlineMs = course ? new Date(course.teamingDeadline).getTime() : plus48h;
      const expiresAt = new Date(Math.min(plus48h, deadlineMs)).toISOString();

      const req: TeamRequest = {
        requestId: `req_${now}_${Math.random().toString(36).slice(2, 6)}`,
        requestType: 'APPLICATION',
        courseId: input.courseId,
        teamId: input.teamId,
        senderId: uid,
        recipientId: team.leaderId,
        candidateUserId: uid,
        proposedRoles: input.proposedRoles,
        contributedSkillIds: input.contributedSkillIds,
        message: input.message.trim(),
        matchScoreSnapshot: input.matchScoreSnapshot,
        status: 'PENDING',
        isReadByRecipient: false,
        isReadBySender: true,
        createdAt: new Date(now).toISOString(),
        expiresAt,
      };

      setDb((prev) => ({ ...prev, requests: [req, ...prev.requests] }));
      if (isCloudAuthActive(uid)) {
        void createTeamRequestInCloud(uid, req);
      }
      scheduleRequestAutoReply(req.requestId);
      return { ok: true, data: req };
    },
    [db.currentUserId, db.teams, db.memberships, db.requests, db.courses, scheduleRequestAutoReply]
  );

  const acceptRequest = useCallback(
    (requestId: string): ActionResult<{ teamId: string; isFull: boolean; directConvId: string }> => {
      const req = db.requests.find((r) => r.requestId === requestId);
      if (!req || req.status !== 'PENDING') {
        return { ok: false, errorKey: 'request.errorExpired' };
      }
      const nowMs = Date.now();
      if (new Date(req.expiresAt).getTime() < nowMs) {
        setDb((prev) => ({
          ...prev,
          requests: prev.requests.map((r) => (r.requestId === requestId ? { ...r, status: 'EXPIRED' } : r)),
        }));
        return { ok: false, errorKey: 'request.errorExpired' };
      }

      const team = db.teams[req.teamId];
      if (!team) return { ok: false };

      const confirmedCount = db.memberships.filter(
        (m) => m.teamId === team.teamId && m.membershipStatus === 'CONFIRMED'
      ).length;
      if (confirmedCount >= team.capacity || team.recruitingStatus === 'FULL') {
        setDb((prev) => ({
          ...prev,
          requests: prev.requests.map((r) => (r.requestId === requestId ? { ...r, status: 'TEAM_FULL' } : r)),
        }));
        return { ok: false, errorKey: 'request.errorTeamFull' };
      }

      const studentAlreadyJoined = db.memberships.some(
        (m) =>
          m.courseId === req.courseId &&
          m.userId === req.candidateUserId &&
          m.membershipStatus === 'CONFIRMED'
      );
      if (studentAlreadyJoined) {
        setDb((prev) => ({
          ...prev,
          requests: prev.requests.map((r) => (r.requestId === requestId ? { ...r, status: 'CLOSED' } : r)),
        }));
        return { ok: false, errorKey: 'request.errorAlreadyJoined' };
      }

      const nowIso = new Date(nowMs).toISOString();
      const willBeFull = confirmedCount + 1 >= team.capacity;
      const candidateUser = db.users[req.candidateUserId];
      const teamConvId = `conv_${team.teamId}`;
      const directConvId = `conv_direct_${team.teamId}_${req.candidateUserId}`;

      setDb((prev) => {
        const nextTeams = {
          ...prev.teams,
          [team.teamId]: {
            ...prev.teams[team.teamId],
            recruitingStatus: willBeFull ? ('FULL' as const) : prev.teams[team.teamId].recruitingStatus,
          },
        };

        const nextMemberships = [
          ...prev.memberships,
          {
            membershipId: `mem_${team.teamId}_${req.candidateUserId}_${nowMs}`,
            teamId: team.teamId,
            courseId: req.courseId,
            userId: req.candidateUserId,
            membershipStatus: 'CONFIRMED' as const,
            isLeader: false,
            assignedRoles: req.proposedRoles.length > 0 ? req.proposedRoles : ['data_analyst'],
            roleGrowthPrompted: false,
            joinedAt: nowIso,
          },
        ];

        const nextEnrollments = prev.enrollments.map((e) =>
          e.courseId === req.courseId && e.userId === req.candidateUserId
            ? { ...e, currentTeamId: team.teamId, openToInvitations: false }
            : e
        );

        const nextRequests = prev.requests.map((r) => {
          if (r.requestId === requestId) {
            return {
              ...r,
              status: 'ACCEPTED' as const,
              isReadByRecipient: true,
              isReadBySender: false,
              respondedAt: nowIso,
            };
          }
          // Close other conflicting pending requests for same student in same course
          if (r.status === 'PENDING' && r.courseId === req.courseId && r.candidateUserId === req.candidateUserId) {
            return { ...r, status: 'CLOSED' as const, respondedAt: nowIso };
          }
          // If team became full, close remaining pending requests for this team
          if (willBeFull && r.status === 'PENDING' && r.teamId === team.teamId) {
            return { ...r, status: 'TEAM_FULL' as const, respondedAt: nowIso };
          }
          return r;
        });

        const existingTeamConv = prev.conversations[teamConvId] ?? {
          conversationId: teamConvId,
          conversationType: 'team' as const,
          teamId: team.teamId,
          participantIds: [team.leaderId],
          createdAt: nowIso,
        };
        const updatedParticipants = Array.from(
          new Set([...existingTeamConv.participantIds, req.candidateUserId])
        );

        const joinMsg: ChatMessage = {
          messageId: `msg_join_${nowMs}`,
          conversationId: teamConvId,
          senderId: 'system',
          messageType: 'system',
          systemKey: 'chat.system.memberJoined',
          systemParams: { name: candidateUser?.fullName || candidateUser?.anonymousId || 'Teammate' },
          createdAt: nowIso,
        };

        const directConv = prev.conversations[directConvId] ?? {
          conversationId: directConvId,
          conversationType: 'direct' as const,
          teamId: team.teamId,
          participantIds: [team.leaderId, req.candidateUserId],
          createdAt: nowIso,
        };

        const directMsgs = prev.messages[directConvId] ?? [
          {
            messageId: `msg_d_init_${nowMs}`,
            conversationId: directConvId,
            senderId: 'system',
            messageType: 'system' as const,
            systemKey: 'chat.system.memberJoined',
            systemParams: { name: candidateUser?.fullName || 'Teammate' },
            createdAt: nowIso,
          },
        ];

        return {
          ...prev,
          teams: nextTeams,
          memberships: nextMemberships,
          enrollments: nextEnrollments,
          requests: nextRequests,
          conversations: {
            ...prev.conversations,
            [teamConvId]: { ...existingTeamConv, participantIds: updatedParticipants },
            [directConvId]: directConv,
          },
          messages: {
            ...prev.messages,
            [teamConvId]: [...(prev.messages[teamConvId] || []), joinMsg],
            [directConvId]: directMsgs,
          },
        };
      });

      const activeUid = db.currentUserId;
      if (activeUid && isCloudAuthActive(activeUid)) {
        const joiningName =
          req.requestType === 'INVITATION'
            ? db.users[activeUid]?.fullName || db.users[activeUid]?.anonymousId || 'Member'
            : candidateUser?.fullName || candidateUser?.anonymousId || 'Member';
        void acceptTeamRequestInCloud(activeUid, req, joiningName);
        if (req.requestType === 'INVITATION') {
          const myEnr = db.enrollments.find((e) => e.courseId === req.courseId && e.userId === activeUid);
          if (myEnr) {
            void upsertCourseEnrollmentToCloud(activeUid, {
              ...myEnr,
              currentTeamId: team.teamId,
              openToInvitations: false,
            });
          }
          if (db.profiles[activeUid]) {
            void upsertPublicProfile(activeUid, db.profiles[activeUid], false, {
              activeCourseId: req.courseId,
            });
          }
        }
      }

      return { ok: true, data: { teamId: team.teamId, isFull: willBeFull, directConvId } };
    },
    [db.currentUserId, db.requests, db.teams, db.memberships, db.users, db.enrollments, db.profiles]
  );

  const declineRequest = useCallback((requestId: string): ActionResult => {
    const nowIso = new Date().toISOString();
    setDb((prev) => {
      if (prev.currentUserId && isCloudAuthActive(prev.currentUserId)) {
        void updateTeamRequestStatusInCloud(prev.currentUserId, requestId, 'DECLINED');
      }
      return {
        ...prev,
        requests: prev.requests.map((r) =>
          r.requestId === requestId && r.status === 'PENDING'
            ? { ...r, status: 'DECLINED', isReadByRecipient: true, isReadBySender: false, respondedAt: nowIso }
            : r
        ),
      };
    });
    return { ok: true };
  }, []);

  const withdrawRequest = useCallback((requestId: string): ActionResult => {
    const pendingTimer = autoReplyTimersRef.current.get(requestId);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      autoReplyTimersRef.current.delete(requestId);
    }
    const nowIso = new Date().toISOString();
    setDb((prev) => {
      if (prev.currentUserId && isCloudAuthActive(prev.currentUserId)) {
        void updateTeamRequestStatusInCloud(prev.currentUserId, requestId, 'WITHDRAWN');
      }
      return {
        ...prev,
        requests: prev.requests.map((r) =>
          r.requestId === requestId && r.status === 'PENDING'
            ? { ...r, status: 'WITHDRAWN', respondedAt: nowIso }
            : r
        ),
      };
    });
    return { ok: true };
  }, []);

  const markRequestsRead = useCallback(() => {
    setDb((prev) => {
      if (!prev.currentUserId) return prev;
      const uid = prev.currentUserId;
      let changed = false;
      const next = prev.requests.map((r) => {
        if (r.recipientId === uid && !r.isReadByRecipient) {
          changed = true;
          return { ...r, isReadByRecipient: true };
        }
        if (r.senderId === uid && !r.isReadBySender) {
          changed = true;
          return { ...r, isReadBySender: true };
        }
        return r;
      });
      return changed ? { ...prev, requests: next } : prev;
    });
  }, []);

  // =========================================================================
  // COLLABORATION ACTIONS (MODULE F)
  // =========================================================================
  const leaveTeam = useCallback((teamId: string): ActionResult => {
    const uid = db.currentUserId;
    if (!uid) return { ok: false };
    const team = db.teams[teamId];
    if (!team) return { ok: false };
    const nowIso = new Date().toISOString();

    setDb((prev) => {
      const remainingMembers = prev.memberships.filter(
        (m) => m.teamId === teamId && m.membershipStatus === 'CONFIRMED' && m.userId !== uid
      );
      const nextLeaderId =
        team.leaderId === uid && remainingMembers.length > 0
          ? remainingMembers[0].userId
          : team.leaderId;

      const nextMemberships = prev.memberships.map((m) => {
        if (m.teamId === teamId && m.userId === uid && m.membershipStatus === 'CONFIRMED') {
          return { ...m, membershipStatus: 'LEFT' as const, isLeader: false, leftAt: nowIso };
        }
        if (m.teamId === teamId && m.userId === nextLeaderId && m.membershipStatus === 'CONFIRMED') {
          return { ...m, isLeader: true };
        }
        return m;
      });

      const nextTeams = {
        ...prev.teams,
        [teamId]: {
          ...prev.teams[teamId],
          leaderId: nextLeaderId,
          recruitingStatus: remainingMembers.length === 0 ? ('CLOSED' as const) : ('RECRUITING' as const),
          projectStatus: remainingMembers.length === 0 ? ('DISBANDED' as const) : prev.teams[teamId].projectStatus,
        },
      };

      const nextEnrollments = prev.enrollments.map((e) =>
        e.courseId === team.courseId && e.userId === uid
          ? { ...e, currentTeamId: null, openToInvitations: true }
          : e
      );

      return { ...prev, memberships: nextMemberships, teams: nextTeams, enrollments: nextEnrollments };
    });
    return { ok: true };
  }, [db.currentUserId, db.teams]);

  const sendChatMessage = useCallback(
    (conversationId: string, text: string, attachment?: { name: string; sizeLabel: string }) => {
      const uid = db.currentUserId;
      if (!uid) return;
      const msg: ChatMessage = {
        messageId: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        conversationId,
        senderId: uid,
        messageType: attachment ? 'attachment' : 'text',
        textContent: text.trim(),
        attachment,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => {
        const existingMsgs = prev.messages[conversationId] || [];
        const updatedMsgs = [...existingMsgs, msg];
        const conv = prev.conversations[conversationId];
        if (
          conv &&
          conv.conversationType === 'team' &&
          !attachment &&
          prev.aiChatConsentByTeam?.[conv.teamId]
        ) {
          const hasRecentSuggestion = existingMsgs
            .slice(-6)
            .some((m) => m.messageType === 'ai_poll_suggestion' && !m.aiSuggestionDismissed);
          const hasOpenPoll = Object.values(prev.decisionPolls || {}).some(
            (p) => p.teamId === conv.teamId && p.status === 'OPEN'
          );
          const recentTexts = updatedMsgs
            .filter((m) => m.messageType === 'text' && m.textContent)
            .map((m) => m.textContent || '');
          if (!hasRecentSuggestion && !hasOpenPoll && shouldSuggestAnonymousPoll(recentTexts)) {
            updatedMsgs.push({
              messageId: `msg_ai_suggest_${Date.now()}`,
              conversationId,
              senderId: 'system',
              messageType: 'ai_poll_suggestion',
              createdAt: new Date(Date.now() + 50).toISOString(),
            });
          }
        }
        return {
          ...prev,
          messages: {
            ...prev.messages,
            [conversationId]: updatedMsgs,
          },
        };
      });
      if (isCloudAuthActive(uid)) {
        const conv = db.conversations[conversationId];
        if (conv && conv.conversationType === 'team') {
          const senderName = db.users[uid]?.fullName || 'Member';
          void saveTeamMessageToCloud(
            uid,
            conv.teamId,
            msg.messageId,
            senderName,
            msg.textContent || attachment?.name || '...',
            conv.participantIds,
            attachment?.name
          );
        }
      }
    },
    [db.currentUserId, db.conversations, db.users]
  );

  const updateTeamShortcuts = useCallback((teamId: string, teamsLink?: string, driveLink?: string) => {
    setDb((prev) => {
      if (prev.currentUserId && isCloudAuthActive(prev.currentUserId)) {
        void updateTeamLinksInCloud(prev.currentUserId, teamId, teamsLink, driveLink);
      }
      return {
        ...prev,
        teams: {
          ...prev.teams,
          [teamId]: {
            ...prev.teams[teamId],
            teamsLink: teamsLink?.trim() || undefined,
            driveLink: driveLink?.trim() || undefined,
          },
        },
      };
    });
  }, []);

  const setGrowthRole = useCallback(
    (teamId: string, growthRole?: string) => {
      const uid = db.currentUserId;
      if (!uid) return;
      const user = db.users[uid];
      const convId = `conv_${teamId}`;
      setDb((prev) => {
        const nextMemberships = prev.memberships.map((m) =>
          m.teamId === teamId && m.userId === uid && m.membershipStatus === 'CONFIRMED'
            ? { ...m, growthRole: growthRole ?? m.growthRole, roleGrowthPrompted: true }
            : m
        );
        const nextMessages = { ...prev.messages };
        if (growthRole && user) {
          nextMessages[convId] = [
            ...(nextMessages[convId] || []),
            {
              messageId: `msg_role_${Date.now()}`,
              conversationId: convId,
              senderId: 'system',
              messageType: 'system',
              systemKey: 'chat.system.roleChosen',
              systemParams: { name: user.fullName, role: growthRole },
              createdAt: new Date().toISOString(),
            },
          ];
        }
        return { ...prev, memberships: nextMemberships, messages: nextMessages };
      });
    },
    [db.currentUserId, db.users]
  );

  const createMeetingPoll = useCallback(
    (
      teamId: string,
      title: string,
      meetingType: MeetingFormat,
      customDates?: string[],
      customHours?: number[]
    ): string | undefined => {
      const uid = db.currentUserId;
      if (!uid) return undefined;
      const pollId = `poll_${Date.now()}`;

      const fallbackDates = Array.from({ length: 5 }, (_, idx) => {
        const d = new Date();
        d.setDate(d.getDate() + idx);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      });

      const normalizedDates =
        customDates && customDates.length > 0
          ? Array.from(new Set(customDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))))
              .sort()
              .slice(0, 14)
          : fallbackDates;

      const normalizedHours =
        customHours && customHours.length > 0
          ? Array.from(new Set(customHours.filter((h) => Number.isInteger(h) && h >= 0 && h <= 23))).sort(
              (a, b) => a - b
            )
          : [14, 15, 16, 17, 18, 19, 20, 21];

      const newPoll = {
        pollId,
        teamId,
        creatorId: uid,
        meetingTitle: title.trim(),
        dates: normalizedDates.length > 0 ? normalizedDates : fallbackDates,
        hours: normalizedHours.length > 0 ? normalizedHours : [14, 15, 16, 17, 18, 19, 20, 21],
        durationHours: 1,
        deadline: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
        meetingType,
        availabilities: { [uid]: [] },
        status: 'OPEN' as const,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        polls: {
          ...prev.polls,
          [teamId]: [newPoll, ...(prev.polls[teamId] || [])],
        },
      }));
      return pollId;
    },
    [db.currentUserId]
  );

  const togglePollSlot = useCallback(
    (teamId: string, pollId: string, slotId: string) => {
      const uid = db.currentUserId;
      if (!uid) return;
      setDb((prev) => {
        const list = prev.polls[teamId] || [];
        return {
          ...prev,
          polls: {
            ...prev.polls,
            [teamId]: list.map((p) => {
              if (p.pollId !== pollId) return p;
              const mine = p.availabilities[uid] || [];
              const nextMine = mine.includes(slotId)
                ? mine.filter((s) => s !== slotId)
                : [...mine, slotId];
              return {
                ...p,
                availabilities: { ...p.availabilities, [uid]: nextMine },
              };
            }),
          },
        };
      });
    },
    [db.currentUserId]
  );

  const confirmPollSlot = useCallback((teamId: string, pollId: string, slotId: string, label: string) => {
    const convId = `conv_${teamId}`;
    const nowIso = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      polls: {
        ...prev.polls,
        [teamId]: (prev.polls[teamId] || []).map((p) =>
          p.pollId === pollId
            ? { ...p, status: 'CONFIRMED' as const, selectedSlotId: slotId, selectedMeetingLabel: label }
            : p
        ),
      },
      teams: {
        ...prev.teams,
        [teamId]: { ...prev.teams[teamId], nextMeetingText: label },
      },
      messages: {
        ...prev.messages,
        [convId]: [
          ...(prev.messages[convId] || []),
          {
            messageId: `msg_meet_${Date.now()}`,
            conversationId: convId,
            senderId: 'system',
            messageType: 'system',
            systemKey: 'chat.system.meetingConfirmed',
            systemParams: { time: label },
            createdAt: nowIso,
          },
        ],
      },
    }));
  }, []);

  const submitPulseCheck = useCallback(
    (
      teamId: string,
      payload: {
        progressResponse: 'on_track' | 'slightly_delayed' | 'seriously_delayed';
        communicationResponse: 'very_smooth' | 'still_adjusting' | 'difficulties';
        optionalSuggestion?: string;
      }
    ): ActionResult<{ pointsAwarded: number }> => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const pulseRewardKey = `pulse_${uid}_${teamId}`;
      const alreadyRewarded = db.rewardClaimedKeys.includes(pulseRewardKey);
      const alreadySubmitted = Boolean(db.pulseCampaigns[teamId]?.submittedUserIds.includes(uid));
      const pointsAwarded = alreadyRewarded || alreadySubmitted ? 0 : MIDTERM_PULSE_REWARD_DP;
      const nowIso = new Date().toISOString();

      setDb((prev) => {
        const existing = prev.pulseCampaigns[teamId] ?? {
          campaignId: `pulse_${teamId}`,
          teamId,
          aggregationThreshold: 3,
          submittedUserIds: [],
          responses: [],
          status: 'OPEN' as const,
        };
        if (existing.submittedUserIds.includes(uid)) return prev;
        const response = {
          responseId: `pr_${Date.now()}`,
          campaignId: existing.campaignId,
          progressResponse: payload.progressResponse,
          communicationResponse: payload.communicationResponse,
          optionalSuggestion: payload.optionalSuggestion?.trim() || undefined,
          submittedAt: nowIso,
        };
        if (isCloudAuthActive(uid)) {
          const progressScore = payload.progressResponse === 'on_track' ? 5 : payload.progressResponse === 'slightly_delayed' ? 3 : 1;
          const commScore = payload.communicationResponse === 'very_smooth' ? 5 : payload.communicationResponse === 'still_adjusting' ? 3 : 1;
          void savePulseResponseToCloud(
            uid,
            teamId,
            response.responseId,
            commScore,
            progressScore,
            progressScore,
            response.optionalSuggestion
          );
        }
        const teamName = prev.teams[teamId]?.teamName || teamId;
        const prevTxs = prev.dpTransactions?.[uid] || [];
        return {
          ...prev,
          rewardClaimedKeys:
            pointsAwarded > 0 && !prev.rewardClaimedKeys.includes(pulseRewardKey)
              ? [...prev.rewardClaimedKeys, pulseRewardKey]
              : prev.rewardClaimedKeys,
          users:
            pointsAwarded > 0 && prev.users[uid]
              ? {
                  ...prev.users,
                  [uid]: {
                    ...prev.users[uid],
                    points: prev.users[uid].points + pointsAwarded,
                    updatedAt: nowIso,
                  },
                }
              : prev.users,
          dpTransactions:
            pointsAwarded > 0
              ? {
                  ...(prev.dpTransactions || {}),
                  [uid]: [
                    {
                      txId: `dp_pulse_${Date.now()}`,
                      userId: uid,
                      type: 'MIDTERM_PULSE',
                      amount: pointsAwarded,
                      descriptionZh: `完成「${teamName}」期中匿名互評獎勵`,
                      descriptionEn: `Midterm anonymous pulse check reward (${teamName})`,
                      createdAt: nowIso,
                    },
                    ...prevTxs,
                  ],
                }
              : prev.dpTransactions,
          pulseCampaigns: {
            ...prev.pulseCampaigns,
            [teamId]: {
              ...existing,
              submittedUserIds: [...existing.submittedUserIds, uid],
              responses: [...existing.responses, response],
            },
          },
        };
      });
      return { ok: true, data: { pointsAwarded } };
    },
    [db.currentUserId, db.rewardClaimedKeys, db.pulseCampaigns]
  );

  const redeemCoupon = useCallback(
    (couponId: string): ActionResult => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const list = db.coupons[uid] || [];
      const target = list.find((c) => c.couponId === couponId);
      if (!target || target.status === 'REDEEMED') return { ok: false };
      const user = db.users[uid];
      if (target.pointsCost && user.points < target.pointsCost) {
        return { ok: false };
      }
      setDb((prev) => ({
        ...prev,
        users: {
          ...prev.users,
          [uid]: {
            ...prev.users[uid],
            points: prev.users[uid].points - (target.pointsCost || 0),
          },
        },
        coupons: {
          ...prev.coupons,
          [uid]: (prev.coupons[uid] || []).map((c) =>
            c.couponId === couponId ? { ...c, status: 'REDEEMED' as const } : c
          ),
        },
      }));
      if (isCloudAuthActive(uid)) {
        void upsertCouponToCloud(uid, { ...target, status: 'REDEEMED' });
      }
      return { ok: true };
    },
    [db.currentUserId, db.coupons, db.users]
  );

  // =========================================================================
  // POST-PROJECT & ENTERPRISE (MODULE G)
  // =========================================================================
  const submitPeerReviews = useCallback(
    (
      teamId: string,
      reviews: Array<{
        revieweeId: string;
        positiveBadgeIds: BadgeId[];
        willingnessToCollaborate: number;
        ghostingReport: boolean;
        deliveryReport: boolean;
        privateComment?: string;
      }>
    ): ActionResult<{ passportId: string; pointsAwarded: number }> => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const team = db.teams[teamId];
      if (!team) return { ok: false };

      const rewardKey = `${uid}_${team.courseId}_${teamId}`;
      const alreadyRewarded = db.rewardClaimedKeys.includes(rewardKey);
      const pointsAwarded = alreadyRewarded ? 0 : FINAL_PEER_REVIEW_REWARD_DP;
      const nowIso = new Date().toISOString();
      const passportId = `pass_${uid}_${teamId}`;

      setDb((prev) => {
        const nextProfiles = { ...prev.profiles };
        const nextPeerReviews = [...prev.peerReviews];
        const nextPrivateFeedbacks = [...prev.privatePeerFeedbacks];

        for (const r of reviews) {
          // Enforce: one badge per badgeId per reviewer-reviewee-team
          const alreadyReviewed = prev.peerReviews.some(
            (pr) => pr.teamId === teamId && pr.reviewerId === uid && pr.revieweeId === r.revieweeId
          );
          if (!alreadyReviewed) {
            const uniqueBadges = Array.from(new Set(r.positiveBadgeIds));
            nextPeerReviews.push({
              reviewId: `rev_${Date.now()}_${r.revieweeId}`,
              teamId,
              courseId: team.courseId,
              reviewerId: uid,
              revieweeId: r.revieweeId,
              positiveBadgeIds: uniqueBadges,
              submittedAt: nowIso,
            });
            nextPrivateFeedbacks.push({
              feedbackId: `priv_${Date.now()}_${r.revieweeId}`,
              teamId,
              reviewerId: uid,
              revieweeId: r.revieweeId,
              willingnessToCollaborate: r.willingnessToCollaborate,
              ghostingReport: r.ghostingReport,
              deliveryReport: r.deliveryReport,
              privateComment: r.privateComment?.trim() || undefined,
              moderationStatus: r.ghostingReport || r.deliveryReport ? 'PENDING_REVIEW' : 'NONE',
              submittedAt: nowIso,
            });

            // Sync positive badges to reviewee's public profile
            const targetProfile = nextProfiles[r.revieweeId];
            if (targetProfile && uniqueBadges.length > 0) {
              const badgeMap = new Map(targetProfile.positiveBadges.map((b) => [b.badgeId, b.count]));
              uniqueBadges.forEach((bid) => badgeMap.set(bid, (badgeMap.get(bid) || 0) + 1));
              nextProfiles[r.revieweeId] = {
                ...targetProfile,
                positiveBadges: Array.from(badgeMap.entries()).map(([badgeId, count]) => ({ badgeId, count })),
              };
            }
          }
        }

        const myProfile = nextProfiles[uid];
        const myMembership = prev.memberships.find(
          (m) => m.teamId === teamId && m.userId === uid && m.membershipStatus === 'CONFIRMED'
        );

        const existingPassport = prev.passports[passportId];
        const newPassport = existingPassport ?? {
          passportId,
          userId: uid,
          projectId: `proj_${teamId}`,
          teamId,
          courseId: team.courseId,
          projectTitleZh: team.projectTopicZh,
          projectTitleEn: team.projectTopicEn,
          roleSnapshotZh: myMembership?.isLeader ? '專案組長與核心開發' : '商業分析與資料架構師',
          roleSnapshotEn: myMembership?.isLeader ? 'Team Leader & Core Contributor' : 'Business Analyst & Data Architect',
          growthRoleSnapshot: myMembership?.growthRole,
          skillSnapshotIds: myProfile.topSkillIds.length > 0 ? myProfile.topSkillIds : myProfile.hardSkillIds.slice(0, 4),
          badgeSnapshot: myProfile.positiveBadges,
          milestones: [
            {
              milestoneId: `ms_${teamId}_1`,
              titleZh: '期中個案分析與系統規格定義',
              titleEn: 'Midterm Case Analysis & System Specification',
              completedAt: '2026-11-12',
              recordSource: 'system_recorded' as const,
            },
            {
              milestoneId: `ms_${teamId}_2`,
              titleZh: '期末系統原型實作與成果發表',
              titleEn: 'Final System Prototype & Demo Presentation',
              completedAt: '2026-12-28',
              recordSource: 'system_recorded' as const,
            },
          ],
          portfolioLinks: myProfile.portfolioLinks,
          completionDate: nowIso.slice(0, 10),
          sharingVisibility: 'private' as const,
          shareToken: `nccu-pass-${uid.slice(-4)}-${teamId.slice(-4)}`,
          createdAt: nowIso,
        };

        if (!existingPassport) {
          nextProfiles[uid] = {
            ...myProfile,
            completedProjectCount: myProfile.completedProjectCount + 1,
          };
        }

        if (isCloudAuthActive(uid)) {
          reviews.forEach((r) => {
            void savePeerReviewToCloud(
              uid,
              teamId,
              `rev_${teamId}_${r.revieweeId}`,
              r.revieweeId,
              r.willingnessToCollaborate,
              r.positiveBadgeIds,
              r.ghostingReport,
              r.deliveryReport,
              r.privateComment
            );
          });
          void upsertPassportToCloud(uid, newPassport, false);
        }

        return {
          ...prev,
          profiles: nextProfiles,
          peerReviews: nextPeerReviews,
          privatePeerFeedbacks: nextPrivateFeedbacks,
          rewardClaimedKeys: alreadyRewarded ? prev.rewardClaimedKeys : [...prev.rewardClaimedKeys, rewardKey],
          users: {
            ...prev.users,
            [uid]: { ...prev.users[uid], points: prev.users[uid].points + pointsAwarded, updatedAt: nowIso },
          },
          dpTransactions:
            pointsAwarded > 0
              ? {
                  ...(prev.dpTransactions || {}),
                  [uid]: [
                    {
                      txId: `dp_review_${Date.now()}`,
                      userId: uid,
                      type: 'FINAL_PEER_REVIEW',
                      amount: pointsAwarded,
                      descriptionZh: `完成「${team.teamName}」期末匿名互評獎勵`,
                      descriptionEn: `Final anonymous peer review reward (${team.teamName})`,
                      createdAt: nowIso,
                    },
                    ...(prev.dpTransactions?.[uid] || []),
                  ],
                }
              : prev.dpTransactions,
          passports: {
            ...prev.passports,
            [passportId]: newPassport,
          },
        };
      });

      return { ok: true, data: { passportId, pointsAwarded } };
    },
    [db.currentUserId, db.teams, db.rewardClaimedKeys]
  );

  const togglePassportPublicShare = useCallback((passportId: string) => {
    setDb((prev) => {
      const p = prev.passports[passportId];
      if (!p) return prev;
      const updated = {
        ...p,
        sharingVisibility: (p.sharingVisibility === 'public_link' ? 'private' : 'public_link') as 'private' | 'public_link',
      };
      if (prev.currentUserId && isCloudAuthActive(prev.currentUserId)) {
        void upsertPassportToCloud(prev.currentUserId, updated, false);
      }
      return {
        ...prev,
        passports: {
          ...prev.passports,
          [passportId]: updated,
        },
      };
    });
  }, []);

  // =========================================================================
  // DEMO VIEW SWITCHER & SAFETY CONTROLS
  // =========================================================================
  const switchDemoPersona = useCallback(
    (
      preset:
        | 'student'
        | 'leader_datasphere'
        | 'leader_fintech'
        | 'new_user'
        | 'completed_team'
        | 'midterm'
        | 'final_review'
    ): string => {
      if (preset === 'student') {
        setDb((prev) => ({ ...prev, currentUserId: 'u_mary' }));
        return '/courses/course_mis302/hub';
      }
      if (preset === 'leader_datasphere') {
        setDb((prev) => ({ ...prev, currentUserId: 'u_jason' }));
        return '/courses/course_mis302/hub';
      }
      if (preset === 'leader_fintech') {
        setDb((prev) => ({ ...prev, currentUserId: 'u_sophie' }));
        return '/courses/course_mis302/candidates';
      }
      if (preset === 'new_user') {
        setDb((prev) => ({ ...prev, currentUserId: null }));
        return '/login';
      }

      // Ensure Mary is in DataSphere AI (4/4 full) for Completed / Midterm / Final Review stages
      setDb((prev) => {
        const alreadyIn = prev.memberships.some(
          (m) => m.teamId === 'team_datasphere' && m.userId === 'u_mary' && m.membershipStatus === 'CONFIRMED'
        );
        const nowIso = new Date().toISOString();
        const nextMemberships = alreadyIn
          ? prev.memberships
          : [
              ...prev.memberships,
              {
                membershipId: `mem_ds_mary_demo`,
                teamId: 'team_datasphere',
                courseId: 'course_mis302',
                userId: 'u_mary',
                membershipStatus: 'CONFIRMED' as const,
                isLeader: false,
                assignedRoles: ['data_analyst'],
                roleGrowthPrompted: preset !== 'completed_team',
                growthRole: preset !== 'completed_team' ? 'biz_analysis' : undefined,
                joinedAt: nowIso,
              },
            ];
        const nextEnrollments = prev.enrollments.map((e) =>
          e.courseId === 'course_mis302' && e.userId === 'u_mary'
            ? { ...e, currentTeamId: 'team_datasphere', openToInvitations: false }
            : e
        );
        const nextTeams = {
          ...prev.teams,
          team_datasphere: {
            ...prev.teams.team_datasphere,
            recruitingStatus: 'FULL' as const,
          },
        };
        const nextCourses = {
          ...prev.courses,
          course_mis302: {
            ...prev.courses.course_mis302,
            midtermPulseOpen: true,
            peerReviewOpen: preset === 'final_review' ? true : prev.courses.course_mis302.peerReviewOpen,
          },
        };
        const teamConv = prev.conversations['conv_team_datasphere'];
        const nextConvs = teamConv
          ? {
              ...prev.conversations,
              conv_team_datasphere: {
                ...teamConv,
                participantIds: Array.from(new Set([...teamConv.participantIds, 'u_mary'])),
              },
            }
          : prev.conversations;

        return {
          ...prev,
          currentUserId: 'u_mary',
          memberships: nextMemberships,
          enrollments: nextEnrollments,
          teams: nextTeams,
          courses: nextCourses,
          conversations: nextConvs,
        };
      });

      if (preset === 'completed_team') return '/teams/team_datasphere/chat';
      if (preset === 'midterm') return '/teams/team_datasphere/pulse-check';
      return '/teams/team_datasphere/peer-review';
    },
    []
  );

  const resetDemoDatabase = useCallback(() => {
    const fresh = createInitialSeedDatabase();
    setDb(fresh);
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const blockUser = useCallback((targetUserId: string) => {
    setDb((prev) => {
      const uid = prev.currentUserId;
      if (!uid) return prev;
      const u = prev.users[uid];
      return {
        ...prev,
        users: {
          ...prev.users,
          [uid]: {
            ...u,
            blockedUserIds: Array.from(new Set([...u.blockedUserIds, targetUserId])),
          },
        },
      };
    });
  }, []);

  const reportUser = useCallback((targetId: string, reason: string) => {
    setDb((prev) => ({
      ...prev,
      reports: [
        ...prev.reports,
        {
          id: `rep_${Date.now()}`,
          reporterId: prev.currentUserId || 'anon',
          targetId,
          reason,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  }, []);

  // =========================================================================
  // BATTLE MODE, ANONYMOUS POLLS & TEAM TREASURY
  // =========================================================================
  const setTeamAiChatConsent = useCallback((teamId: string, enabled: boolean) => {
    setDb((prev) => ({
      ...prev,
      aiChatConsentByTeam: {
        ...(prev.aiChatConsentByTeam || {}),
        [teamId]: enabled,
      },
    }));
  }, []);

  const dismissAiPollSuggestion = useCallback((conversationId: string, messageId: string) => {
    setDb((prev) => ({
      ...prev,
      messages: {
        ...prev.messages,
        [conversationId]: (prev.messages[conversationId] || []).map((m) =>
          m.messageId === messageId ? { ...m, aiSuggestionDismissed: true } : m
        ),
      },
    }));
  }, []);

  const createDecisionPoll = useCallback(
    (
      teamId: string,
      input: {
        topic: string;
        options: string[];
        deadlineMinutes: number;
        isRunoff?: boolean;
        parentPollId?: string;
      }
    ): ActionResult<DecisionPoll> => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const topic = input.topic.trim();
      const cleanedOptions = Array.from(
        new Set(input.options.map((o) => o.trim()).filter((o) => o.length > 0))
      ).slice(0, 5);
      if (!topic || cleanedOptions.length < 2) {
        return { ok: false, errorKey: 'poll.errorMinOptions' };
      }

      const now = Date.now();
      const pollId = `dpoll_${now}_${Math.random().toString(36).slice(2, 5)}`;
      const poll: DecisionPoll = {
        pollId,
        teamId,
        creatorId: uid,
        topic,
        options: cleanedOptions.map((label, idx) => ({
          optionId: `opt_${idx + 1}_${now.toString(36)}`,
          label,
        })),
        deadline: new Date(now + Math.max(1, input.deadlineMinutes) * 60 * 1000).toISOString(),
        status: 'OPEN',
        votesByUser: {},
        isRunoff: Boolean(input.isRunoff),
        parentPollId: input.parentPollId,
        isSensitiveTopic: isSensitiveDecisionTopic(topic),
        deadlockReason: null,
        objectionUserIds: [],
        createdAt: new Date(now).toISOString(),
      };

      const convId = `conv_${teamId}`;
      const pollCardMsg: ChatMessage = {
        messageId: `msg_dpoll_${now}`,
        conversationId: convId,
        senderId: 'system',
        messageType: 'decision_poll_card',
        pollId,
        createdAt: new Date(now).toISOString(),
      };

      setDb((prev) => ({
        ...prev,
        decisionPolls: {
          ...(prev.decisionPolls || {}),
          [pollId]: poll,
        },
        messages: {
          ...prev.messages,
          [convId]: [...(prev.messages[convId] || []), pollCardMsg],
        },
      }));

      return { ok: true, data: poll };
    },
    [db.currentUserId]
  );

  const castDecisionVote = useCallback(
    (pollId: string, optionId: string): ActionResult => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const poll = db.decisionPolls?.[pollId];
      if (!poll || poll.status !== 'OPEN') return { ok: false };
      if (!poll.options.some((o) => o.optionId === optionId)) return { ok: false };

      setDb((prev) => {
        const target = prev.decisionPolls?.[pollId];
        if (!target || target.status !== 'OPEN') return prev;
        return {
          ...prev,
          decisionPolls: {
            ...prev.decisionPolls,
            [pollId]: {
              ...target,
              votesByUser: {
                ...target.votesByUser,
                [uid]: optionId,
              },
            },
          },
        };
      });
      return { ok: true };
    },
    [db.currentUserId, db.decisionPolls]
  );

  const simulateTeammateVotes = useCallback((pollId: string) => {
    setDb((prev) => {
      const poll = prev.decisionPolls?.[pollId];
      if (!poll || poll.status !== 'OPEN') return prev;
      const confirmedIds = prev.memberships
        .filter((m) => m.teamId === poll.teamId && m.membershipStatus === 'CONFIRMED')
        .map((m) => m.userId);
      const nextVotes = { ...poll.votesByUser };
      const unvoted = confirmedIds.filter((id) => !nextVotes[id]);
      if (unvoted.length === 0) return prev;

      // Distribute remaining votes evenly across options to create realistic close/tie discussion scenarios
      unvoted.forEach((memberUid, idx) => {
        const option = poll.options[(idx + 1) % poll.options.length];
        nextVotes[memberUid] = option.optionId;
      });

      return {
        ...prev,
        decisionPolls: {
          ...prev.decisionPolls,
          [pollId]: {
            ...poll,
            votesByUser: nextVotes,
          },
        },
      };
    });
  }, []);

  const closeDecisionPoll = useCallback((pollId: string): ActionResult<DecisionPoll> => {
    let closedPoll: DecisionPoll | undefined;
    setDb((prev) => {
      const poll = prev.decisionPolls?.[pollId];
      if (!poll || poll.status !== 'OPEN') return prev;

      const tally: Record<string, number> = {};
      poll.options.forEach((o) => {
        tally[o.optionId] = 0;
      });
      Object.values(poll.votesByUser).forEach((optId) => {
        if (tally[optId] !== undefined) tally[optId] += 1;
      });

      const sorted = [...poll.options].sort((a, b) => tally[b.optionId] - tally[a.optionId]);
      const top1 = sorted[0];
      const top2 = sorted[1];
      const v1 = top1 ? tally[top1.optionId] : 0;
      const v2 = top2 ? tally[top2.optionId] : 0;
      const totalVotes = Object.values(tally).reduce((s, n) => s + n, 0);

      let deadlockReason: DecisionPoll['deadlockReason'] = null;
      let status: DecisionPoll['status'] = 'RESOLVED';
      let winningOptionId: string | undefined = top1?.optionId;

      if (totalVotes === 0 || v1 === v2) {
        deadlockReason = 'TIE';
        status = 'CLOSED';
        winningOptionId = undefined;
      } else if (v1 - v2 === 1) {
        deadlockReason = 'CLOSE_MARGIN';
        status = 'CLOSED';
        winningOptionId = top1.optionId;
      } else {
        deadlockReason = null;
        status = 'RESOLVED';
        winningOptionId = top1.optionId;
      }

      closedPoll = {
        ...poll,
        status,
        deadlockReason,
        winningOptionId,
        closedAt: new Date().toISOString(),
      };

      return {
        ...prev,
        decisionPolls: {
          ...prev.decisionPolls,
          [pollId]: closedPoll,
        },
      };
    });

    return closedPoll ? { ok: true, data: closedPoll } : { ok: false };
  }, []);

  const raisePollObjection = useCallback(
    (pollId: string): ActionResult => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      setDb((prev) => {
        const poll = prev.decisionPolls?.[pollId];
        if (!poll || poll.status === 'OPEN') return prev;
        const nextObjections = Array.from(new Set([...(poll.objectionUserIds || []), uid]));
        return {
          ...prev,
          decisionPolls: {
            ...prev.decisionPolls,
            [pollId]: {
              ...poll,
              status: 'CLOSED',
              deadlockReason: poll.deadlockReason || 'OBJECTION',
              objectionUserIds: nextObjections,
            },
          },
        };
      });
      return { ok: true };
    },
    [db.currentUserId]
  );

  const startRunoffPoll = useCallback(
    (parentPollId: string): ActionResult<DecisionPoll> => {
      const parent = db.decisionPolls?.[parentPollId];
      if (!parent || parent.options.length <= 2) return { ok: false };
      const tally: Record<string, number> = {};
      parent.options.forEach((o) => {
        tally[o.optionId] = 0;
      });
      Object.values(parent.votesByUser).forEach((optId) => {
        if (tally[optId] !== undefined) tally[optId] += 1;
      });
      const topTwo = [...parent.options]
        .sort((a, b) => tally[b.optionId] - tally[a.optionId])
        .slice(0, 2);

      return createDecisionPoll(parent.teamId, {
        topic: parent.topic,
        options: topTwo.map((o) => o.label),
        deadlineMinutes: 30,
        isRunoff: true,
        parentPollId: parent.pollId,
      });
    },
    [db.decisionPolls, createDecisionPoll]
  );

  const createDecisionBattle = useCallback(
    (
      teamId: string,
      options: { pollId?: string; isDemoMode: boolean }
    ): ActionResult<DecisionBattle> => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };

      const now = Date.now();
      const battleId = `battle_${now}_${Math.random().toString(36).slice(2, 5)}`;
      const poll = options.pollId ? db.decisionPolls?.[options.pollId] : undefined;

      if (!options.isDemoMode) {
        if (!poll) return { ok: false, errorKey: 'poll.needPollFirst' };
        if (poll.isSensitiveTopic) return { ok: false, errorKey: 'poll.sensitiveNoBattle' };
        if (poll.battleTriggeredId) return { ok: false, errorKey: 'poll.alreadyBattled' };
      }

      let topic = poll?.topic || (lang === 'zh-TW' ? '期末簡報呈現風格（Demo 練習題）' : 'Final Pitch Presentation Style (Demo)');
      let optA = poll?.options[0] || { optionId: 'demo_opt_a', label: lang === 'zh-TW' ? '方案 A：數據分析與圖表導向' : 'Proposal A: Data & Metrics Focus' };
      let optB = poll?.options[1] || { optionId: 'demo_opt_b', label: lang === 'zh-TW' ? '方案 B：情境故事與互動示範' : 'Proposal B: Story & Live Prototype' };

      const rawParticipants: Array<Omit<BattleParticipant, 'assignedAnimal'>> = [];
      let votesA = 0;
      let votesB = 0;

      if (poll && !options.isDemoMode) {
        // Sort options by vote count and take the top 2 opposing proposals
        const tally: Record<string, number> = {};
        poll.options.forEach((o) => {
          tally[o.optionId] = 0;
        });
        Object.values(poll.votesByUser).forEach((optId) => {
          if (tally[optId] !== undefined) tally[optId] += 1;
        });
        const sortedOpts = [...poll.options].sort((a, b) => tally[b.optionId] - tally[a.optionId]);
        optA = sortedOpts[0];
        optB = sortedOpts[1];
        votesA = tally[optA.optionId] || 0;
        votesB = tally[optB.optionId] || 0;

        let idxA = 1;
        let idxB = 1;
        Object.entries(poll.votesByUser).forEach(([voterUid, chosenOptId]) => {
          const userPts = Math.max(0, db.users[voterUid]?.points ?? 0);
          if (chosenOptId === optA.optionId) {
            rawParticipants.push({
              userId: voterUid,
              anonymousAlias: `Player #A${idxA++}`,
              faction: 'A',
              personalBudgetCap: Math.min(PERSONAL_BATTLE_POINT_CAP, userPts),
              spentPoints: 0,
              consented: voterUid === uid,
              isBot: false,
            });
          } else if (chosenOptId === optB.optionId) {
            rawParticipants.push({
              userId: voterUid,
              anonymousAlias: `Player #B${idxB++}`,
              faction: 'B',
              personalBudgetCap: Math.min(PERSONAL_BATTLE_POINT_CAP, userPts),
              spentPoints: 0,
              consented: voterUid === uid,
              isBot: false,
            });
          }
        });
      } else {
        // Demo Practice Battle: 2v3 realistic showcase using clearly labeled Demo Bots (NEVER affects real points or decisions!)
        votesA = 2;
        votesB = 3;
        rawParticipants.push(
          {
            userId: uid,
            anonymousAlias: 'Player #A1',
            faction: 'A',
            personalBudgetCap: PERSONAL_BATTLE_POINT_CAP,
            spentPoints: 0,
            consented: true,
            isBot: false,
          },
          {
            userId: 'bot_a2',
            anonymousAlias: 'Player #A2',
            faction: 'A',
            personalBudgetCap: PERSONAL_BATTLE_POINT_CAP,
            spentPoints: 0,
            consented: true,
            isBot: true,
          },
          {
            userId: 'bot_b1',
            anonymousAlias: 'Player #B1',
            faction: 'B',
            personalBudgetCap: PERSONAL_BATTLE_POINT_CAP,
            spentPoints: 0,
            consented: true,
            isBot: true,
          },
          {
            userId: 'bot_b2',
            anonymousAlias: 'Player #B2',
            faction: 'B',
            personalBudgetCap: PERSONAL_BATTLE_POINT_CAP,
            spentPoints: 0,
            consented: true,
            isBot: true,
          },
          {
            userId: 'bot_b3',
            anonymousAlias: 'Player #B3',
            faction: 'B',
            personalBudgetCap: PERSONAL_BATTLE_POINT_CAP,
            spentPoints: 0,
            consented: true,
            isBot: true,
          }
        );
      }

      const assignedParticipants = assignRandomBattleAnimals(rawParticipants);
      const balance = calculateDynamicFactionCaps(assignedParticipants, votesA, votesB);

      const battle: DecisionBattle = {
        battleId,
        teamId,
        pollId: poll?.pollId || `demo_poll_${now}`,
        topic,
        isDemoMode: options.isDemoMode,
        factionA: {
          optionId: optA.optionId,
          label: optA.label,
          voteCount: votesA,
          teamCap: balance.factionACap,
          rawCap: balance.rawACap,
          spentPoints: 0,
        },
        factionB: {
          optionId: optB.optionId,
          label: optB.label,
          voteCount: votesB,
          teamCap: balance.factionBCap,
          rawCap: balance.rawBCap,
          spentPoints: 0,
        },
        participants: assignedParticipants,
        status: options.isDemoMode ? 'ACTIVE' : 'INVITED',
        severeImbalance: balance.severeImbalance,
        imbalanceReasonKey: balance.imbalanceReasonKey,
        totalPointsSpent: 0,
        treasuryAdded: 0,
        createdBy: uid,
        createdAt: new Date(now).toISOString(),
      };

      const convId = `conv_${teamId}`;
      setDb((prev) => ({
        ...prev,
        decisionBattles: {
          ...(prev.decisionBattles || {}),
          [battleId]: battle,
        },
        messages: options.isDemoMode
          ? prev.messages
          : {
              ...prev.messages,
              [convId]: [
                ...(prev.messages[convId] || []),
                {
                  messageId: `msg_binv_${now}`,
                  conversationId: convId,
                  senderId: 'system',
                  messageType: 'battle_invite_card',
                  battleId,
                  createdAt: new Date(now).toISOString(),
                },
              ],
            },
      }));

      return { ok: true, data: battle };
    },
    [db.currentUserId, db.decisionPolls, db.users, lang]
  );

  const consentToBattle = useCallback(
    (battleId: string) => {
      const uid = db.currentUserId;
      if (!uid) return;
      setDb((prev) => {
        const battle = prev.decisionBattles?.[battleId];
        if (!battle || battle.status !== 'INVITED') return prev;
        const nextParticipants = battle.participants.map((p) =>
          p.userId === uid ? { ...p, consented: true } : p
        );
        const allAgreed = nextParticipants.every((p) => p.consented);
        return {
          ...prev,
          decisionBattles: {
            ...prev.decisionBattles,
            [battleId]: {
              ...battle,
              participants: nextParticipants,
              status: allAgreed && !battle.severeImbalance ? 'ACTIVE' : 'INVITED',
            },
          },
        };
      });
    },
    [db.currentUserId]
  );

  const simulateOtherBattleConsents = useCallback((battleId: string) => {
    setDb((prev) => {
      const battle = prev.decisionBattles?.[battleId];
      if (!battle || battle.status !== 'INVITED') return prev;
      const nextParticipants = battle.participants.map((p) => ({ ...p, consented: true }));
      return {
        ...prev,
        decisionBattles: {
          ...prev.decisionBattles,
          [battleId]: {
            ...battle,
            participants: nextParticipants,
            status: battle.severeImbalance ? 'INVITED' : 'ACTIVE',
          },
        },
      };
    });
  }, []);

  const spendBattleDeployDP = useCallback(
    (battleId: string, amount: number): boolean => {
      const uid = db.currentUserId;
      if (!uid || amount <= 0) return false;
      const battle = db.decisionBattles?.[battleId];
      if (!battle) return false;
      if (battle.isDemoMode) return true;
      const user = db.users[uid];
      if (!user || user.points < amount) return false;

      const nowIso = new Date().toISOString();
      setDb((prev) => {
        const curUser = prev.users[uid];
        if (!curUser || curUser.points < amount) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [uid]: {
              ...curUser,
              points: Math.max(0, curUser.points - amount),
              updatedAt: nowIso,
            },
          },
        };
      });
      return true;
    },
    [db.currentUserId, db.decisionBattles, db.users]
  );

  const abortDecisionBattle = useCallback(
    (battleId: string, mode: 'DECLINED' | 'FAULT_ABORT', refundUserDP = 0) => {
      setDb((prev) => {
        const battle = prev.decisionBattles?.[battleId];
        if (!battle) return prev;
        const nowIso = new Date().toISOString();
        const nextTreasuries = { ...(prev.teamTreasuries || {}) };
        const nextUsers = { ...prev.users };
        const nextDpTx = { ...(prev.dpTransactions || {}) };

        if (mode === 'FAULT_ABORT' && !battle.isDemoMode) {
          const uid = prev.currentUserId;
          if (uid && refundUserDP > 0 && nextUsers[uid]) {
            nextUsers[uid] = {
              ...nextUsers[uid],
              points: nextUsers[uid].points + refundUserDP,
              updatedAt: nowIso,
            };
            nextDpTx[uid] = [
              {
                txId: `dp_refund_${Date.now()}`,
                userId: uid,
                type: 'BATTLE_REFUND',
                amount: refundUserDP,
                descriptionZh: `戰鬥「${battle.topic}」異常中止退回 ${refundUserDP} DP`,
                descriptionEn: `Refunded ${refundUserDP} DP from aborted battle "${battle.topic}"`,
                createdAt: nowIso,
              },
              ...(nextDpTx[uid] || []),
            ];
          }
          const existingTreasury = nextTreasuries[battle.teamId] || {
            teamId: battle.teamId,
            balance: 0,
            totalBattleContributions: 0,
            transactions: [],
            redeemedPerkIds: [],
          };
          nextTreasuries[battle.teamId] = {
            ...existingTreasury,
            transactions: [
              {
                txId: `tx_refund_${Date.now()}`,
                teamId: battle.teamId,
                type: 'REFUND',
                amount: 0,
                descriptionZh: `戰鬥「${battle.topic}」因系統異常安全中止，已全額退回所有個人 DP（未產生正式決議）`,
                descriptionEn: `Battle "${battle.topic}" safely aborted due to fault; all DP refunded in full (no official decision).`,
                battleId,
                createdAt: nowIso,
              },
              ...existingTreasury.transactions,
            ],
          };
        }

        return {
          ...prev,
          users: nextUsers,
          dpTransactions: nextDpTx,
          decisionBattles: {
            ...prev.decisionBattles,
            [battleId]: {
              ...battle,
              status: 'ABORTED',
              totalPointsSpent: 0,
              treasuryAdded: 0,
              finishedAt: nowIso,
            },
          },
          teamTreasuries: nextTreasuries,
        };
      });
    },
    []
  );

  const completeDecisionBattle = useCallback(
    (
      battleId: string,
      payload: {
        winnerFaction: 'A' | 'B' | 'DRAW_POLL_WINNER' | 'DRAW_RETURN_DISCUSSION';
        finalBaseHpA: number;
        finalBaseHpB: number;
        spentByUserId: Record<string, number>;
        alreadyDeductedByUserId?: Record<string, number>;
        factionASpent: number;
        factionBSpent: number;
      }
    ) => {
      setDb((prev) => {
        const battle = prev.decisionBattles?.[battleId];
        if (!battle || battle.status === 'FINISHED' || battle.status === 'ABORTED') return prev;

        const nowIso = new Date().toISOString();
        const totalPointsSpent = Math.max(0, payload.factionASpent + payload.factionBSpent);

        let winningOptionLabel: string | undefined;
        let winningOptionId: string | undefined;
        if (payload.winnerFaction === 'A') {
          winningOptionLabel = battle.factionA.label;
          winningOptionId = battle.factionA.optionId;
        } else if (payload.winnerFaction === 'B') {
          winningOptionLabel = battle.factionB.label;
          winningOptionId = battle.factionB.optionId;
        } else if (payload.winnerFaction === 'DRAW_POLL_WINNER') {
          if (battle.factionA.voteCount >= battle.factionB.voteCount) {
            winningOptionLabel = battle.factionA.label;
            winningOptionId = battle.factionA.optionId;
          } else {
            winningOptionLabel = battle.factionB.label;
            winningOptionId = battle.factionB.optionId;
          }
        }

        const updatedParticipants = battle.participants.map((p) => ({
          ...p,
          spentPoints: payload.spentByUserId[p.userId] || 0,
        }));

        const finishedBattle: DecisionBattle = {
          ...battle,
          status: 'FINISHED',
          winnerFaction: payload.winnerFaction,
          winningOptionLabel,
          finalBaseHpA: payload.finalBaseHpA,
          finalBaseHpB: payload.finalBaseHpB,
          factionA: { ...battle.factionA, spentPoints: payload.factionASpent },
          factionB: { ...battle.factionB, spentPoints: payload.factionBSpent },
          participants: updatedParticipants,
          totalPointsSpent,
          treasuryAdded: battle.isDemoMode ? 0 : totalPointsSpent,
          finishedAt: nowIso,
        };

        // Demo battle NEVER affects real user DP, official poll resolution, or Team Shared DP
        if (battle.isDemoMode) {
          return {
            ...prev,
            decisionBattles: {
              ...prev.decisionBattles,
              [battleId]: finishedBattle,
            },
          };
        }

        // Deduct only remaining un-deducted DP (human player DP is deducted live on deploy) & log ledger
        const nextUsers = { ...prev.users };
        const nextDpTx = { ...(prev.dpTransactions || {}) };
        updatedParticipants.forEach((p) => {
          if (!p.isBot && nextUsers[p.userId] && p.spentPoints > 0) {
            const alreadyDeducted = payload.alreadyDeductedByUserId?.[p.userId] || 0;
            const remainingToDeduct = Math.max(0, p.spentPoints - alreadyDeducted);
            if (remainingToDeduct > 0) {
              nextUsers[p.userId] = {
                ...nextUsers[p.userId],
                points: Math.max(0, nextUsers[p.userId].points - remainingToDeduct),
                updatedAt: nowIso,
              };
            }
            nextDpTx[p.userId] = [
              {
                txId: `dp_battle_${Date.now()}_${p.userId}`,
                userId: p.userId,
                type: 'BATTLE_SPEND',
                amount: -p.spentPoints,
                descriptionZh: `決策戰鬥「${battle.topic}」派兵消耗 ${p.spentPoints} DP（100% 轉入小組公點數）`,
                descriptionEn: `Spent ${p.spentPoints} DP deploying units in "${battle.topic}" (100% to Team Shared DP)`,
                createdAt: nowIso,
              },
              ...(nextDpTx[p.userId] || []),
            ];
          }
        });

        // 100% of consumed DP flows into Team Shared DP (0% platform cut)
        const existingTreasury = prev.teamTreasuries?.[battle.teamId] || {
          teamId: battle.teamId,
          balance: 0,
          totalBattleContributions: 0,
          transactions: [],
          redeemedPerkIds: [],
        };
        const nextTreasury: TeamTreasury = {
          ...existingTreasury,
          balance: existingTreasury.balance + totalPointsSpent,
          totalBattleContributions: existingTreasury.totalBattleContributions + totalPointsSpent,
          transactions:
            totalPointsSpent > 0
              ? [
                  {
                    txId: `tx_battle_${Date.now()}`,
                    teamId: battle.teamId,
                    type: 'BATTLE_CONTRIBUTION',
                    amount: totalPointsSpent,
                    descriptionZh: `決策戰鬥「${battle.topic}」消耗點數 100% 轉入小組公點數（A 陣營 ${payload.factionASpent} DP + B 陣營 ${payload.factionBSpent} DP）`,
                    descriptionEn: `100% of battle DP from "${battle.topic}" (Faction A ${payload.factionASpent} DP + Faction B ${payload.factionBSpent} DP)`,
                    battleId,
                    createdAt: nowIso,
                  },
                  ...existingTreasury.transactions,
                ]
              : existingTreasury.transactions,
        };

        // Mark original poll resolved (one official battle per topic)
        const nextPolls = { ...(prev.decisionPolls || {}) };
        if (nextPolls[battle.pollId]) {
          nextPolls[battle.pollId] = {
            ...nextPolls[battle.pollId],
            battleTriggeredId: battleId,
            status:
              payload.winnerFaction === 'DRAW_RETURN_DISCUSSION'
                ? 'CLOSED'
                : 'RESOLVED',
            winningOptionId: winningOptionId ?? nextPolls[battle.pollId].winningOptionId,
          };
        }

        // Automatically post Official Decision Resolution Card in Team Chat
        const convId = `conv_${battle.teamId}`;
        const resolutionMsg: ChatMessage = {
          messageId: `msg_bres_${Date.now()}`,
          conversationId: convId,
          senderId: 'system',
          messageType: 'battle_resolution_card',
          battleId,
          createdAt: nowIso,
        };

        return {
          ...prev,
          users: nextUsers,
          dpTransactions: nextDpTx,
          decisionPolls: nextPolls,
          decisionBattles: {
            ...prev.decisionBattles,
            [battleId]: finishedBattle,
          },
          teamTreasuries: {
            ...(prev.teamTreasuries || {}),
            [battle.teamId]: nextTreasury,
          },
          messages: {
            ...prev.messages,
            [convId]: [...(prev.messages[convId] || []), resolutionMsg],
          },
        };
      });
    },
    []
  );

  const getTeamTreasury = useCallback(
    (teamId: string): TeamTreasury => {
      return (
        db.teamTreasuries?.[teamId] || {
          teamId,
          balance: 0,
          totalBattleContributions: 0,
          transactions: [],
          redeemedPerkIds: [],
        }
      );
    },
    [db.teamTreasuries]
  );

  const redeemTeamTreasuryPerk = useCallback(
    (teamId: string, perkId: string): ActionResult => {
      const perk = TEAM_TREASURY_PERKS.find((p) => p.perkId === perkId);
      if (!perk) return { ok: false };
      const treasury = db.teamTreasuries?.[teamId] || {
        teamId,
        balance: 0,
        totalBattleContributions: 0,
        transactions: [],
        redeemedPerkIds: [],
      };
      if (treasury.balance < perk.cost) {
        return { ok: false, errorKey: 'treasury.insufficientBalance' };
      }

      const nowIso = new Date().toISOString();
      const newCoupon: Coupon = {
        couponId: `cpn_treasury_${perk.perkId}_${Date.now()}`,
        merchantNameZh: perk.merchantZh,
        merchantNameEn: perk.merchantEn,
        titleZh: perk.titleZh,
        titleEn: perk.titleEn,
        discountLabelZh: perk.discountZh,
        discountLabelEn: perk.discountEn,
        rulesZh: perk.descZh,
        rulesEn: perk.descEn,
        expirationAt: '2026-12-31',
        redemptionCode: `${perk.codePrefix}-${String(Date.now()).slice(-4)}`,
        status: 'AVAILABLE',
        isDemo: true,
        pointsCost: 0,
      };

      setDb((prev) => {
        const curTreasury = prev.teamTreasuries?.[teamId] || treasury;
        if (curTreasury.balance < perk.cost) return prev;

        // Add redeemed team voucher to every confirmed team member's vouchers
        const memberUids = Array.from(
          new Set(
            prev.memberships
              .filter((m) => m.teamId === teamId && m.membershipStatus === 'CONFIRMED')
              .map((m) => m.userId)
          )
        );
        const nextCoupons = { ...prev.coupons };
        memberUids.forEach((mUid) => {
          nextCoupons[mUid] = [newCoupon, ...(nextCoupons[mUid] || [])];
        });

        return {
          ...prev,
          coupons: nextCoupons,
          teamTreasuries: {
            ...(prev.teamTreasuries || {}),
            [teamId]: {
              ...curTreasury,
              balance: curTreasury.balance - perk.cost,
              redeemedPerkIds: [...curTreasury.redeemedPerkIds, perk.perkId],
              transactions: [
                {
                  txId: `tx_perk_${Date.now()}`,
                  teamId,
                  type: 'PERK_REDEMPTION',
                  amount: -perk.cost,
                  descriptionZh: `以小組公點數兌換使用券：${perk.titleZh}`,
                  descriptionEn: `Redeemed team voucher with Shared DP: ${perk.titleEn}`,
                  createdAt: nowIso,
                },
                ...curTreasury.transactions,
              ],
            },
          },
        };
      });

      return { ok: true };
    },
    [db.teamTreasuries]
  );

  // --- DP Economy: Top-Up, Personal Vouchers, 2nd+ Team Matching Fee, Ledger ---
  const topUpDP = useCallback(
    (amountTwd: number, paymentMethodLabel: string): ActionResult<{ addedDP: number; newBalance: number }> => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const cleanTwd = Math.floor(Number(amountTwd));
      if (!Number.isFinite(cleanTwd) || cleanTwd < MIN_TOPUP_TWD) {
        return { ok: false, errorKey: 'dp.topUpMinError' };
      }
      const addedDP = cleanTwd * DP_PER_TWD;
      const curUser = db.users[uid];
      if (!curUser) return { ok: false };
      const newBalance = curUser.points + addedDP;
      const nowIso = new Date().toISOString();

      setDb((prev) => {
        const u = prev.users[uid];
        if (!u) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [uid]: { ...u, points: u.points + addedDP, updatedAt: nowIso },
          },
          dpTransactions: {
            ...(prev.dpTransactions || {}),
            [uid]: [
              {
                txId: `dp_topup_${Date.now()}`,
                userId: uid,
                type: 'TOP_UP',
                amount: addedDP,
                amountTwd: cleanTwd,
                descriptionZh: `儲值 NT$${cleanTwd}（${paymentMethodLabel}）獲得 ${addedDP} DP`,
                descriptionEn: `Topped up NT$${cleanTwd} (${paymentMethodLabel}) for ${addedDP} DP`,
                createdAt: nowIso,
              },
              ...(prev.dpTransactions?.[uid] || []),
            ],
          },
        };
      });

      if (firebaseUser && uid === firebaseUser.uid) {
        void upsertUserPrivateAccount(uid, { ...curUser, points: newBalance, updatedAt: nowIso }, false);
      }

      return { ok: true, data: { addedDP, newBalance } };
    },
    [db.currentUserId, db.users, firebaseUser]
  );

  const redeemPersonalPerk = useCallback(
    (perkId: string): ActionResult<Coupon> => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const user = db.users[uid];
      if (!user) return { ok: false };
      const perk = PERSONAL_DP_PERKS.find((p) => p.perkId === perkId);
      if (!perk) return { ok: false };
      if (user.points < perk.cost) {
        return { ok: false, errorKey: 'dp.insufficientDP' };
      }

      const nowIso = new Date().toISOString();
      const newCoupon: Coupon = {
        couponId: `cpn_personal_${perk.perkId}_${Date.now()}`,
        merchantNameZh: perk.merchantZh,
        merchantNameEn: perk.merchantEn,
        titleZh: perk.titleZh,
        titleEn: perk.titleEn,
        discountLabelZh: perk.discountZh,
        discountLabelEn: perk.discountEn,
        rulesZh: perk.descZh,
        rulesEn: perk.descEn,
        expirationAt: '2026-12-31',
        redemptionCode: `${perk.codePrefix}-${String(Date.now()).slice(-4)}`,
        status: 'AVAILABLE',
        isDemo: true,
        pointsCost: 0,
      };
      const newBalance = user.points - perk.cost;

      setDb((prev) => {
        const u = prev.users[uid];
        if (!u || u.points < perk.cost) return prev;
        return {
          ...prev,
          users: {
            ...prev.users,
            [uid]: { ...u, points: u.points - perk.cost, updatedAt: nowIso },
          },
          coupons: {
            ...prev.coupons,
            [uid]: [newCoupon, ...(prev.coupons[uid] || [])],
          },
          dpTransactions: {
            ...(prev.dpTransactions || {}),
            [uid]: [
              {
                txId: `dp_perk_${Date.now()}`,
                userId: uid,
                type: 'PERSONAL_PERK',
                amount: -perk.cost,
                descriptionZh: `個人兌換平台使用券：${perk.titleZh}`,
                descriptionEn: `Redeemed personal voucher: ${perk.titleEn}`,
                createdAt: nowIso,
              },
              ...(prev.dpTransactions?.[uid] || []),
            ],
          },
        };
      });

      if (firebaseUser && uid === firebaseUser.uid) {
        void upsertUserPrivateAccount(uid, { ...user, points: newBalance, updatedAt: nowIso }, false);
        void upsertCouponToCloud(uid, newCoupon);
      }

      return { ok: true, data: newCoupon };
    },
    [db.currentUserId, db.users, firebaseUser]
  );

  const getCourseMatchingFee = useCallback(
    (courseId: string): { feeDP: number; alreadyUnlocked: boolean; usedCount: number } => {
      const uid = db.currentUserId;
      if (!uid) return { feeDP: 0, alreadyUnlocked: true, usedCount: 0 };

      const unlockedSet = new Set<string>(db.unlockedMatchingCourseIds?.[uid] || []);
      // Any course where user already completed matching preferences or joined a team counts as already unlocked
      db.enrollments
        .filter((e) => e.userId === uid && (e.preferencesCompleted || Boolean(e.currentTeamId)))
        .forEach((e) => unlockedSet.add(e.courseId));

      if (unlockedSet.has(courseId)) {
        return { feeDP: 0, alreadyUnlocked: true, usedCount: unlockedSet.size };
      }

      // First team matching is free (0 DP); 2nd+ team matching requires 50 DP
      const feeDP = unlockedSet.size >= 1 ? SECOND_MATCHING_FEE_DP : 0;
      return { feeDP, alreadyUnlocked: false, usedCount: unlockedSet.size };
    },
    [db.currentUserId, db.enrollments, db.unlockedMatchingCourseIds]
  );

  const unlockCourseMatching = useCallback(
    (courseId: string): ActionResult<{ chargedDP: number }> => {
      const uid = db.currentUserId;
      if (!uid) return { ok: false };
      const user = db.users[uid];
      if (!user) return { ok: false };

      const { feeDP, alreadyUnlocked } = getCourseMatchingFee(courseId);
      if (alreadyUnlocked) {
        return { ok: true, data: { chargedDP: 0 } };
      }
      if (feeDP > 0 && user.points < feeDP) {
        return { ok: false, errorKey: 'dp.matchingInsufficientDP' };
      }

      const course = db.courses[courseId];
      const courseNameZh = course?.courseNameZh || courseId;
      const courseNameEn = course?.courseNameEn || courseId;
      const nowIso = new Date().toISOString();
      const newBalance = user.points - feeDP;

      setDb((prev) => {
        const u = prev.users[uid];
        if (!u) return prev;
        if (feeDP > 0 && u.points < feeDP) return prev;
        const prevUnlocked = prev.unlockedMatchingCourseIds?.[uid] || [];
        const nextUnlocked = prevUnlocked.includes(courseId) ? prevUnlocked : [...prevUnlocked, courseId];
        return {
          ...prev,
          users:
            feeDP > 0
              ? { ...prev.users, [uid]: { ...u, points: u.points - feeDP, updatedAt: nowIso } }
              : prev.users,
          unlockedMatchingCourseIds: {
            ...(prev.unlockedMatchingCourseIds || {}),
            [uid]: nextUnlocked,
          },
          dpTransactions:
            feeDP > 0
              ? {
                  ...(prev.dpTransactions || {}),
                  [uid]: [
                    {
                      txId: `dp_match_${Date.now()}`,
                      userId: uid,
                      type: 'SECOND_MATCHING_FEE',
                      amount: -feeDP,
                      descriptionZh: `第二次以上課程分組解鎖（${courseNameZh}）消耗 ${feeDP} DP`,
                      descriptionEn: `Unlocked 2nd+ course team matching (${courseNameEn}) for ${feeDP} DP`,
                      createdAt: nowIso,
                    },
                    ...(prev.dpTransactions?.[uid] || []),
                  ],
                }
              : prev.dpTransactions || {},
        };
      });

      if (feeDP > 0 && firebaseUser && uid === firebaseUser.uid) {
        void upsertUserPrivateAccount(uid, { ...user, points: newBalance, updatedAt: nowIso }, false);
      }

      return { ok: true, data: { chargedDP: feeDP } };
    },
    [db.courses, db.currentUserId, db.users, firebaseUser, getCourseMatchingFee]
  );

  const getMyDPTransactions = useCallback((): DPTransaction[] => {
    const uid = db.currentUserId;
    if (!uid) return [];
    return db.dpTransactions?.[uid] || [];
  }, [db.currentUserId, db.dpTransactions]);

  // Sync preferredLanguage on user switch
  useEffect(() => {
    if (currentUser?.preferredLanguage && currentUser.preferredLanguage !== lang) {
      // Keep user's explicit current UI language rather than overriding when switching personas
      setLang(lang);
    }
  }, [currentUser?.userId]);

  const value: AppContextValue = {
    db,
    currentUser,
    currentProfile,
    selectedCourseId,
    setSelectedCourseId,
    toasts,
    pushToast,
    dismissToast,
    unreadRequestsCount,
    getCourseStats,
    getConfirmedMembers,
    getUserEnrollment,
    getUserTeamInCourse,
    firebaseUser,
    authReady,
    cloudSyncing,
    signInWithGoogle,
    loginWithEmail,
    registerAccount,
    verifyCurrentUserEmailDemo,
    logout,
    quickDemoMode,
    setQuickDemoMode,
    getOrInitAssessmentDraft,
    updateAssessmentDraft,
    completeDISCAssessment,
    saveSkillsAndPortfolio,
    saveCoursePreferences,
    toggleOpenToInvitations,
    createOrRegisterTeam,
    sendInvitation,
    sendApplication,
    acceptRequest,
    declineRequest,
    withdrawRequest,
    markRequestsRead,
    leaveTeam,
    sendChatMessage,
    updateTeamShortcuts,
    setGrowthRole,
    createMeetingPoll,
    togglePollSlot,
    confirmPollSlot,
    submitPulseCheck,
    redeemCoupon,
    submitPeerReviews,
    togglePassportPublicShare,
    setTeamAiChatConsent,
    dismissAiPollSuggestion,
    createDecisionPoll,
    castDecisionVote,
    simulateTeammateVotes,
    closeDecisionPoll,
    raisePollObjection,
    startRunoffPoll,
    createDecisionBattle,
    consentToBattle,
    simulateOtherBattleConsents,
    spendBattleDeployDP,
    abortDecisionBattle,
    completeDecisionBattle,
    getTeamTreasury,
    redeemTeamTreasuryPerk,
    topUpDP,
    redeemPersonalPerk,
    getCourseMatchingFee,
    unlockCourseMatching,
    getMyDPTransactions,
    switchDemoPersona,
    resetDemoDatabase,
    blockUser,
    reportUser,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
