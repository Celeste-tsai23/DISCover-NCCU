export type Language = 'zh-TW' | 'en-US';

export type DISCType = 'D' | 'I' | 'S' | 'C';

export type AcademicYear = 'freshman' | 'sophomore' | 'junior' | 'senior' | 'graduate' | 'other';

export type CommitmentLevel = 1 | 2 | 3 | 4; // 1: <3h, 2: 3-5h, 3: 6-8h, 4: >8h

export type CourseGoalCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type MeetingFormat = 'online' | 'in_person' | 'hybrid';

export type RecruitingStatus = 'DRAFT' | 'RECRUITING' | 'FULL' | 'CLOSED';
export type ProjectStatus = 'ACTIVE' | 'COMPLETED' | 'DISBANDED';

export type RequestType = 'INVITATION' | 'APPLICATION';
export type RequestStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'WITHDRAWN'
  | 'EXPIRED'
  | 'TEAM_FULL'
  | 'CLOSED';

export type BadgeId =
  | 'logical_architecture'
  | 'visual_pitch'
  | 'time_management_hero'
  | 'teamwork_empathy'
  | 'problem_solving';

export type RadarCategory = 'dev' | 'business' | 'design' | 'execution';

export interface SkillDefinition {
  id: string;
  category: 'hard' | 'soft';
  radarCategory: RadarCategory;
  nameZh: string;
  nameEn: string;
  isCustom?: boolean;
}

export interface LanguageCertification {
  id: string;
  label: string;
  score?: string;
  selfReported: true;
}

export interface PortfolioLink {
  id: string;
  title: string;
  url: string;
  platform: 'GitHub' | 'Behance' | 'Canva' | 'Notion' | 'Google Drive' | 'Website' | 'PDF' | 'Other';
  description: string;
  visibility: 'public_matching' | 'team_only' | 'private';
}

export interface CourseworkItem {
  id: string;
  courseName: string;
  achievement: string;
  grade?: string;
}

export interface DISCScores {
  D: number;
  I: number;
  S: number;
  C: number;
}

export interface DISCAssessment {
  assessmentId: string;
  userId: string;
  version: string;
  answers: Record<string, { optionId: string; trait: DISCType }>; // Q01-Q20
  rankings: Record<string, DISCType[]>; // Q21-Q24 ordered most -> least
  rawScores: DISCScores;
  normalizedScores: DISCScores; // integers summing to 100
  primaryType: DISCType;
  secondaryType: DISCType;
  isMixed: boolean;
  completedAt: string;
}

export interface AssessmentDraft {
  currentQuestionIndex: number;
  optionOrders: Record<string, string[]>; // shuffled option IDs for Q01-Q20
  answers: Record<string, { optionId: string; trait: DISCType }>;
  rankings: Record<string, DISCType[]>;
  rankingConfirmed: Record<string, boolean>;
}

export interface BadgeCount {
  badgeId: BadgeId;
  count: number;
}

export interface UserAccount {
  userId: string;
  email: string;
  emailVerified: boolean;
  fullName: string;
  studentId: string;
  department: string;
  academicYear: AcademicYear;
  anonymousId: string;
  preferredLanguage: Language;
  profileCompleted: boolean;
  accountStatus: 'active' | 'suspended';
  points: number;
  blockedUserIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PublicProfile {
  userId: string;
  anonymousId: string;
  department: string;
  academicYear: AcademicYear;
  primaryDISC: DISCType | null;
  secondaryDISC: DISCType | null;
  isMixedDISC?: boolean;
  discNormalized?: DISCScores;
  hardSkillIds: string[];
  softSkillIds: string[];
  topSkillIds: string[];
  customSkills: SkillDefinition[];
  languageCertificates: LanguageCertification[];
  portfolioLinks: PortfolioLink[];
  coursework: CourseworkItem[];
  positiveBadges: BadgeCount[];
  completedProjectCount: number;
}

export interface Course {
  courseId: string;
  courseCode: string;
  courseNameZh: string;
  courseNameEn: string;
  professorNameZh: string;
  professorNameEn: string;
  semester: '115-1' | '114-2' | 'archive';
  credits: number;
  minTeamSize: number;
  maxTeamSize: number;
  teamingDeadline: string; // ISO
  peerReviewOpen: boolean;
  midtermPulseOpen: boolean;
  status: 'active' | 'upcoming' | 'archived';
  totalEnrolledCount?: number; // for non-MIS302 demo courses
}

export interface CourseEnrollment {
  enrollmentId: string;
  courseId: string;
  userId: string;
  enrollmentVerified: boolean;
  weeklyCommitment?: CommitmentLevel;
  primaryGoal?: CourseGoalCode;
  customGoal?: string;
  customGoalClosest?: Exclude<CourseGoalCode, 'F'>;
  preferredMeetingTimes: string[];
  preferredMeetingType?: MeetingFormat;
  skillsToLearn?: string;
  openToInvitations: boolean;
  preferencesCompleted: boolean;
  currentTeamId: string | null;
}

export interface RequiredSkillSpec {
  skillId: string;
  weight: 1 | 2; // 2 = required, 1 = bonus
}

export interface PendingRegisteredMember {
  id: string;
  label: string;
  candidateId?: string;
  discType: DISCType;
  role: string;
  status: 'PENDING_CONFIRMATION';
}

export interface Team {
  teamId: string;
  courseId: string;
  teamName: string;
  projectTopicZh: string;
  projectTopicEn: string;
  descriptionZh: string;
  descriptionEn: string;
  leaderId: string;
  capacity: number;
  weeklyCommitment: CommitmentLevel;
  primaryGoal: CourseGoalCode;
  customGoal?: string;
  requiredSkills: RequiredSkillSpec[];
  openRoles: string[];
  meetingPreferencesZh: string;
  meetingPreferencesEn: string;
  collaborationNormsZh: string;
  collaborationNormsEn: string;
  recruitingStatus: RecruitingStatus;
  projectStatus: ProjectStatus;
  pendingRegisteredMembers: PendingRegisteredMember[];
  teamsLink?: string;
  driveLink?: string;
  nextMeetingText?: string;
  createdAt: string;
}

export interface TeamMembership {
  membershipId: string;
  teamId: string;
  courseId: string;
  userId: string;
  membershipStatus: 'CONFIRMED' | 'LEFT';
  isLeader: boolean;
  assignedRoles: string[];
  growthRole?: string;
  roleGrowthPrompted?: boolean;
  joinedAt: string;
  leftAt?: string;
}

export interface TeamRequest {
  requestId: string;
  requestType: RequestType;
  courseId: string;
  teamId: string;
  senderId: string;
  recipientId: string;
  candidateUserId: string; // the student joining
  proposedRoles: string[];
  contributedSkillIds: string[];
  message: string;
  matchScoreSnapshot: number | null;
  status: RequestStatus;
  isReadByRecipient: boolean;
  isReadBySender: boolean;
  createdAt: string;
  expiresAt: string;
  respondedAt?: string;
  /** True when sent to a pre-selected known teammate while registering an existing team (48h reserved seat) */
  isReservedPreMember?: boolean;
}

export interface Conversation {
  conversationId: string;
  conversationType: 'team' | 'direct';
  teamId: string;
  participantIds: string[];
  createdAt: string;
}

export interface ChatMessage {
  messageId: string;
  conversationId: string;
  senderId: string; // 'system' for system notifications
  messageType:
    | 'text'
    | 'system'
    | 'attachment'
    | 'poll_card'
    | 'pulse_card'
    | 'review_card'
    | 'ai_poll_suggestion'
    | 'decision_poll_card'
    | 'battle_invite_card'
    | 'battle_resolution_card';
  textContent?: string;
  attachment?: {
    name: string;
    sizeLabel: string;
    url?: string;
  };
  systemKey?: string;
  systemParams?: Record<string, string>;
  pollId?: string;
  battleId?: string;
  aiSuggestionDismissed?: boolean;
  createdAt: string;
}

export interface MeetingPoll {
  pollId: string;
  teamId: string;
  creatorId: string;
  meetingTitle: string;
  dates: string[]; // e.g. ['2026-10-12', ...]
  hours: number[]; // e.g. [14, 15, 16, 17, 18, 19, 20, 21]
  durationHours: number;
  deadline: string;
  meetingType: MeetingFormat;
  availabilities: Record<string, string[]>; // userId -> slotIds ("2026-10-12_18")
  selectedSlotId?: string;
  selectedMeetingLabel?: string;
  status: 'OPEN' | 'CONFIRMED';
  createdAt: string;
}

export interface PulseCheckResponse {
  responseId: string;
  campaignId: string;
  progressResponse: 'on_track' | 'slightly_delayed' | 'seriously_delayed';
  communicationResponse: 'very_smooth' | 'still_adjusting' | 'difficulties';
  optionalSuggestion?: string;
  submittedAt: string;
}

export interface PulseCheckCampaign {
  campaignId: string;
  teamId: string;
  aggregationThreshold: number; // minimum 3
  submittedUserIds: string[]; // stored separated from anonymous responses
  responses: PulseCheckResponse[]; // contains no userId
  status: 'OPEN' | 'CLOSED';
}

export interface PeerReview {
  reviewId: string;
  teamId: string;
  courseId: string;
  reviewerId: string;
  revieweeId: string;
  positiveBadgeIds: BadgeId[];
  submittedAt: string;
}

export interface PrivatePeerFeedback {
  feedbackId: string;
  teamId: string;
  reviewerId: string;
  revieweeId: string;
  willingnessToCollaborate: number; // 1-5
  ghostingReport: boolean;
  deliveryReport: boolean;
  privateComment?: string;
  moderationStatus: 'PENDING_REVIEW' | 'NONE';
  submittedAt: string;
}

export interface ProjectMilestone {
  milestoneId: string;
  titleZh: string;
  titleEn: string;
  completedAt: string;
  recordSource: 'system_recorded' | 'self_reported';
}

export interface ProjectPassport {
  passportId: string;
  userId: string;
  projectId: string;
  teamId: string;
  courseId: string;
  projectTitleZh: string;
  projectTitleEn: string;
  roleSnapshotZh: string;
  roleSnapshotEn: string;
  growthRoleSnapshot?: string;
  skillSnapshotIds: string[];
  badgeSnapshot: BadgeCount[];
  milestones: ProjectMilestone[];
  portfolioLinks: PortfolioLink[];
  completionDate: string;
  sharingVisibility: 'private' | 'public_link';
  shareToken: string;
  createdAt: string;
}

export interface EnterpriseConsent {
  consentId: string;
  userId: string;
  passportId: string;
  permittedDataFields: string[];
  consentStatus: 'ACTIVE' | 'REVOKED';
  consentedAt: string;
  expiresAt: string;
  revokedAt?: string;
  resumeFileName?: string;
  resumeSizeLabel?: string;
}

export interface Coupon {
  couponId: string;
  merchantNameZh: string;
  merchantNameEn: string;
  titleZh: string;
  titleEn: string;
  discountLabelZh: string;
  discountLabelEn: string;
  rulesZh: string;
  rulesEn: string;
  expirationAt: string;
  redemptionCode: string;
  status: 'AVAILABLE' | 'REDEEMED';
  isDemo: true;
  pointsCost?: number;
}

export interface MatchExplanationItem {
  key: string;
  params?: Record<string, string>;
}

export interface MatchResult {
  score: number | null; // null if insufficientData
  insufficientData: boolean;
  breakdown: {
    skills: number | null;
    commitment: number | null;
    goal: number | null;
    disc: number | null;
  };
  explanations: MatchExplanationItem[];
}

export interface DecisionPollOption {
  optionId: string;
  label: string;
}

export interface DecisionPoll {
  pollId: string;
  teamId: string;
  creatorId: string;
  topic: string;
  options: DecisionPollOption[];
  deadline: string; // ISO timestamp
  status: 'OPEN' | 'CLOSED' | 'RESOLVED';
  votesByUser: Record<string, string>; // userId -> optionId (strictly private, never displayed per user)
  isRunoff?: boolean;
  parentPollId?: string;
  isSensitiveTopic: boolean;
  deadlockReason?: 'TIE' | 'CLOSE_MARGIN' | 'OBJECTION' | null;
  winningOptionId?: string;
  battleTriggeredId?: string; // enforces max 1 official battle per topic
  objectionUserIds: string[];
  createdAt: string;
  closedAt?: string;
}

export interface BattleParticipant {
  userId: string;
  anonymousAlias: string; // temporary battle code name (e.g. Player #A1)
  faction: 'A' | 'B';
  assignedAnimal: DISCType;
  personalBudgetCap: number; // max 50, capped by user's actual points
  spentPoints: number;
  consented: boolean;
  isBot?: boolean;
}

export interface BattleFactionSummary {
  optionId: string;
  label: string;
  voteCount: number;
  teamCap: number;
  rawCap: number;
  spentPoints: number;
}

export interface DecisionBattle {
  battleId: string;
  teamId: string;
  pollId: string;
  topic: string;
  isDemoMode: boolean; // Demo battle NEVER deducts real user points or changes official decisions
  factionA: BattleFactionSummary;
  factionB: BattleFactionSummary;
  participants: BattleParticipant[];
  status: 'INVITED' | 'ACTIVE' | 'FINISHED' | 'ABORTED';
  severeImbalance?: boolean;
  imbalanceReasonKey?: string;
  winnerFaction?: 'A' | 'B' | 'DRAW_POLL_WINNER' | 'DRAW_RETURN_DISCUSSION';
  winningOptionLabel?: string;
  finalBaseHpA?: number;
  finalBaseHpB?: number;
  totalPointsSpent: number;
  treasuryAdded: number;
  createdBy: string;
  createdAt: string;
  finishedAt?: string;
}

export interface TreasuryTransaction {
  txId: string;
  teamId: string;
  type: 'BATTLE_CONTRIBUTION' | 'PERK_REDEMPTION' | 'REFUND';
  amount: number; // positive for income, negative for redemption
  descriptionZh: string;
  descriptionEn: string;
  battleId?: string;
  createdAt: string;
}

export interface TeamTreasury {
  teamId: string;
  balance: number;
  totalBattleContributions: number;
  transactions: TreasuryTransaction[];
  redeemedPerkIds: string[];
}

export interface DPTransaction {
  txId: string;
  userId: string;
  type:
    | 'WELCOME_BONUS'
    | 'MIDTERM_PULSE'
    | 'FINAL_PEER_REVIEW'
    | 'TOP_UP'
    | 'BATTLE_SPEND'
    | 'BATTLE_REFUND'
    | 'PERSONAL_PERK'
    | 'SECOND_MATCHING_FEE';
  amount: number; // positive for income, negative for spend
  descriptionZh: string;
  descriptionEn: string;
  createdAt: string;
}

export interface DemoDatabase {
  version: number;
  currentUserId: string | null;
  users: Record<string, UserAccount>;
  profiles: Record<string, PublicProfile>;
  assessments: Record<string, DISCAssessment>;
  assessmentDrafts: Record<string, AssessmentDraft>;
  courses: Record<string, Course>;
  enrollments: CourseEnrollment[];
  teams: Record<string, Team>;
  memberships: TeamMembership[];
  requests: TeamRequest[];
  conversations: Record<string, Conversation>;
  messages: Record<string, ChatMessage[]>;
  polls: Record<string, MeetingPoll[]>;
  pulseCampaigns: Record<string, PulseCheckCampaign>;
  peerReviews: PeerReview[];
  privatePeerFeedbacks: PrivatePeerFeedback[];
  rewardClaimedKeys: string[]; // `${userId}_${courseId}_${teamId}`
  passports: Record<string, ProjectPassport>;
  enterpriseConsents: Record<string, EnterpriseConsent>;
  enterpriseSavedPassportIds: string[];
  enterpriseInterestsSent: string[];
  coupons: Record<string, Coupon[]>; // per userId
  reports: Array<{ id: string; reporterId: string; targetId: string; reason: string; createdAt: string }>;
  // Battle Mode, Anonymous Decision Polls, Team Shared DP & Personal DP Economy
  decisionPolls: Record<string, DecisionPoll>;
  decisionBattles: Record<string, DecisionBattle>;
  teamTreasuries: Record<string, TeamTreasury>;
  aiChatConsentByTeam: Record<string, boolean>;
  dpTransactions: Record<string, DPTransaction[]>;
  unlockedMatchingCourseIds: Record<string, string[]>;
}
