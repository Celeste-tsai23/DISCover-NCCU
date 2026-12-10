import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AcademicYear,
  BadgeId,
  ChatMessage,
  CommitmentLevel,
  Coupon,
  CourseEnrollment,
  CourseGoalCode,
  DISCAssessment,
  DISCType,
  MeetingFormat,
  ProjectPassport,
  PublicProfile,
  Team,
  TeamRequest,
  UserAccount,
} from '../types';
import { auth, firestoreDb, handleFirestoreError, OperationType } from './firebase';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const ALLOWED_COURSE_IDS = ['course_mis302', 'course_fin201', 'course_ba305', 'course_cs210'] as const;

function sanitizeId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (cleaned.length > 0 && VALID_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now()}`;
}

function clampString(val: string | undefined | null, maxLen: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampStringList(arr: string[] | undefined, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => clampString(String(item), maxItemLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

function toRuleCourseId(courseId?: string): string {
  if (courseId && (ALLOWED_COURSE_IDS as readonly string[]).includes(courseId)) {
    return courseId;
  }
  return 'course_mis302';
}

function toRuleAcademicYear(year: AcademicYear): 'freshman' | 'sophomore' | 'junior' | 'senior' | 'grad' {
  if (year === 'freshman' || year === 'sophomore' || year === 'junior' || year === 'senior') {
    return year;
  }
  return 'grad';
}

function fromRuleAcademicYear(val: unknown): AcademicYear {
  if (val === 'freshman' || val === 'sophomore' || val === 'junior' || val === 'senior') {
    return val;
  }
  if (val === 'grad' || val === 'graduate') return 'graduate';
  return 'junior';
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

export function isCloudAuthActive(targetUid?: string | null): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (targetUid && user.uid !== targetUid) return false;
  return true;
}

export async function upsertUserPrivateAccount(
  uid: string,
  user: UserAccount,
  reMatchAlertsEnabled = true
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const path = `users/${uid}/private/account`;
  const ref = doc(firestoreDb, 'users', uid, 'private', 'account');

  try {
    const snap = await getDoc(ref);
    const baseFields = {
      fullName: clampString(user.fullName, 100, 'NCCU Student'),
      email: clampString(user.email, 160, auth.currentUser?.email || 'student@nccu.edu.tw'),
      studentId: clampString(user.studentId, 32, ''),
      department: clampString(user.department, 64, 'MIS'),
      academicYear: toRuleAcademicYear(user.academicYear),
      preferredLanguage: user.preferredLanguage === 'en-US' ? 'en-US' : 'zh-TW',
      profileCompleted: Boolean(user.profileCompleted),
      reMatchAlertsEnabled: Boolean(reMatchAlertsEnabled),
      updatedAt: serverTimestamp(),
    };

    if (snap.exists()) {
      await updateDoc(ref, baseFields);
    } else {
      await setDoc(ref, {
        userId: uid,
        ...baseFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertPublicProfile(
  uid: string,
  profile: PublicProfile,
  openToInvitations: boolean,
  coursePrefs?: {
    activeCourseId?: string;
    weeklyCommitment?: number;
    primaryGoal?: CourseGoalCode;
    preferredMeetingType?: MeetingFormat;
  }
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const path = `publicProfiles/${uid}`;
  const ref = doc(firestoreDb, 'publicProfiles', uid);

  try {
    const snap = await getDoc(ref);
    const existing = snap.exists() ? snap.data() : null;
    const mutableFields: Record<string, unknown> = {
      department: clampString(profile.department, 64, 'MIS'),
      academicYear: toRuleAcademicYear(profile.academicYear),
      primaryDISC: profile.primaryDISC ?? 'NONE',
      secondaryDISC: profile.secondaryDISC ?? 'NONE',
      hardSkillIds: clampStringList(profile.hardSkillIds, 20, 64),
      softSkillIds: clampStringList(profile.softSkillIds, 20, 64),
      topSkillIds: clampStringList(profile.topSkillIds, 5, 64),
      completedProjectsCount: Math.max(0, Math.min(50, Number(profile.completedProjectCount || 0))),
      openToInvitations: Boolean(openToInvitations),
      activeCourseId: toRuleCourseId(coursePrefs?.activeCourseId || (existing?.activeCourseId as string | undefined)),
      weeklyCommitment: Math.max(
        1,
        Math.min(5, Number(coursePrefs?.weeklyCommitment ?? existing?.weeklyCommitment ?? 3))
      ),
      primaryGoal: (['A', 'B', 'C', 'D', 'E', 'F'].includes(
        String(coursePrefs?.primaryGoal ?? existing?.primaryGoal ?? 'A')
      )
        ? (coursePrefs?.primaryGoal ?? existing?.primaryGoal ?? 'A')
        : 'A') as CourseGoalCode,
      preferredMeetingType: (['online', 'in_person', 'hybrid'].includes(
        String(coursePrefs?.preferredMeetingType ?? existing?.preferredMeetingType ?? 'hybrid')
      )
        ? (coursePrefs?.preferredMeetingType ?? existing?.preferredMeetingType ?? 'hybrid')
        : 'hybrid') as MeetingFormat,
      updatedAt: serverTimestamp(),
    };

    if (snap.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        userId: uid,
        anonymousId: clampString(profile.anonymousId, 40, 'Candidate #N01'),
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveDISCAssessmentToCloud(
  uid: string,
  assessment: DISCAssessment
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const assessmentId = sanitizeId(assessment.assessmentId, 'assess');
  const path = `users/${uid}/assessments/${assessmentId}`;
  const ref = doc(firestoreDb, 'users', uid, 'assessments', assessmentId);

  try {
    await setDoc(ref, {
      assessmentId,
      userId: uid,
      version: clampString(assessment.version, 20, 'v2.0'),
      primaryType: assessment.primaryType,
      secondaryType: assessment.secondaryType,
      isMixed: Boolean(assessment.isMixed),
      normD: Math.max(0, Math.min(100, Math.round(assessment.normalizedScores.D))),
      normI: Math.max(0, Math.min(100, Math.round(assessment.normalizedScores.I))),
      normS: Math.max(0, Math.min(100, Math.round(assessment.normalizedScores.S))),
      normC: Math.max(0, Math.min(100, Math.round(assessment.normalizedScores.C))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upsertCourseEnrollmentToCloud(
  uid: string,
  enrollment: CourseEnrollment
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const courseId = sanitizeId(enrollment.courseId, 'course').slice(0, 64);
  const path = `users/${uid}/enrollments/${courseId}`;
  const ref = doc(firestoreDb, 'users', uid, 'enrollments', courseId);

  try {
    const snap = await getDoc(ref);
    const mutableFields = {
      weeklyCommitment: Math.max(1, Math.min(5, Number(enrollment.weeklyCommitment || 3))),
      primaryGoal: (['A', 'B', 'C', 'D', 'E', 'F'].includes(enrollment.primaryGoal || 'A')
        ? enrollment.primaryGoal || 'A'
        : 'A') as CourseGoalCode,
      preferredMeetingType: (['online', 'in_person', 'hybrid'].includes(
        enrollment.preferredMeetingType || 'hybrid'
      )
        ? enrollment.preferredMeetingType || 'hybrid'
        : 'hybrid') as MeetingFormat,
      openToInvitations: Boolean(enrollment.openToInvitations),
      currentTeamId: clampString(enrollment.currentTeamId || '', 128),
      updatedAt: serverTimestamp(),
    };

    if (snap.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        userId: uid,
        courseId,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertCouponToCloud(uid: string, coupon: Coupon): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const couponId = sanitizeId(coupon.couponId, 'cpn');
  const path = `users/${uid}/coupons/${couponId}`;
  const ref = doc(firestoreDb, 'users', uid, 'coupons', couponId);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      if (snap.data()?.status === 'AVAILABLE' && coupon.status === 'REDEEMED') {
        await updateDoc(ref, {
          status: 'REDEEMED',
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      await setDoc(ref, {
        couponId,
        userId: uid,
        merchantNameZh: clampString(coupon.merchantNameZh, 80, '小公寓咖啡'),
        merchantNameEn: clampString(coupon.merchantNameEn, 80, 'Apt. Cafe'),
        titleZh: clampString(coupon.titleZh, 120, '第一次實體開會飲品 9 折券'),
        titleEn: clampString(coupon.titleEn, 120, '10% Off Drinks for Your First Team Meeting'),
        redemptionCode: clampString(coupon.redemptionCode, 40, 'NCCU-APTCAFE-8821'),
        status: 'AVAILABLE',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createTeamInCloud(
  uid: string,
  team: Team,
  leaderDisplayName: string
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const teamId = sanitizeId(team.teamId, 'team');
  const courseId = sanitizeId(team.courseId, 'course').slice(0, 64);
  const path = `teams/${teamId}`;

  try {
    const batch = writeBatch(firestoreDb);
    batch.set(doc(firestoreDb, 'teams', teamId), {
      teamId,
      courseId,
      teamName: clampString(team.teamName, 80, 'NCCU Team'),
      projectTopicZh: clampString(team.projectTopicZh, 160, ''),
      projectTopicEn: clampString(team.projectTopicEn, 160, ''),
      descriptionZh: clampString(team.descriptionZh, 600, ''),
      descriptionEn: clampString(team.descriptionEn, 600, ''),
      leaderId: uid,
      capacity: Math.max(2, Math.min(8, Number(team.capacity || 4))),
      weeklyCommitment: Math.max(1, Math.min(5, Number(team.weeklyCommitment || 3))),
      primaryGoal: (['A', 'B', 'C', 'D', 'E', 'F'].includes(team.primaryGoal)
        ? team.primaryGoal
        : 'A') as CourseGoalCode,
      recruitingStatus: team.recruitingStatus === 'FULL' ? 'FULL' : 'RECRUITING',
      projectStatus: 'ACTIVE',
      memberIds: [uid],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(firestoreDb, 'teams', teamId, 'members', uid), {
      teamId,
      userId: uid,
      displayName: clampString(leaderDisplayName, 100, 'Team Leader'),
      isLeader: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createTeamRequestInCloud(uid: string, req: TeamRequest): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const cleanTeamId = sanitizeId(req.teamId, 'team');
  const cleanReqId = sanitizeId(req.requestId, 'req');
  const cleanRecipientId = sanitizeId(req.recipientId, 'user');
  if (cleanRecipientId === uid) return;

  const path = `teamRequests/${cleanReqId}`;
  try {
    // Only write to Firestore if target team exists in Firestore (skip seed-only local teams)
    const teamSnap = await getDoc(doc(firestoreDb, 'teams', cleanTeamId));
    if (!teamSnap.exists()) return;
    const teamData = teamSnap.data();
    if (req.requestType === 'INVITATION' && teamData.leaderId !== uid) return;
    if (req.requestType === 'APPLICATION' && teamData.leaderId !== cleanRecipientId) return;

    await setDoc(doc(firestoreDb, 'teamRequests', cleanReqId), {
      requestId: cleanReqId,
      courseId: sanitizeId(req.courseId, 'course').slice(0, 64),
      teamId: cleanTeamId,
      type: req.requestType,
      senderId: uid,
      recipientId: cleanRecipientId,
      status: 'PENDING',
      message: clampString(req.message, 500, ''),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptTeamRequestInCloud(
  uid: string,
  req: TeamRequest,
  joiningMemberDisplayName: string
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const cleanReqId = sanitizeId(req.requestId, 'req');
  const cleanTeamId = sanitizeId(req.teamId, 'team');
  const path = `teamRequests/${cleanReqId}`;

  try {
    const reqRef = doc(firestoreDb, 'teamRequests', cleanReqId);
    const reqSnap = await getDoc(reqRef);
    if (!reqSnap.exists() || reqSnap.data()?.status !== 'PENDING') return;

    const teamRef = doc(firestoreDb, 'teams', cleanTeamId);
    const teamSnap = await getDoc(teamRef);
    if (!teamSnap.exists()) return;
    const teamData = teamSnap.data();
    const currentMemberIds: string[] = Array.isArray(teamData.memberIds) ? teamData.memberIds : [teamData.leaderId];
    const capacity = Number(teamData.capacity || 4);
    const joiningUid = req.requestType === 'INVITATION' ? uid : sanitizeId(req.senderId, 'user');

    if (currentMemberIds.includes(joiningUid)) return;
    const nextMemberIds = [...currentMemberIds, joiningUid].slice(0, 10);
    const nextStatus = nextMemberIds.length >= capacity ? 'FULL' : 'RECRUITING';

    const batch = writeBatch(firestoreDb);
    batch.update(reqRef, {
      status: 'ACCEPTED',
      updatedAt: serverTimestamp(),
    });

    const memberPayload: Record<string, unknown> = {
      teamId: cleanTeamId,
      userId: joiningUid,
      displayName: clampString(joiningMemberDisplayName, 100, 'Member'),
      isLeader: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (req.requestType === 'INVITATION') {
      memberPayload.acceptedRequestId = cleanReqId;
    }

    batch.set(doc(firestoreDb, 'teams', cleanTeamId, 'members', joiningUid), memberPayload);
    batch.update(teamRef, {
      memberIds: nextMemberIds,
      recruitingStatus: nextStatus,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTeamRequestStatusInCloud(
  uid: string,
  requestId: string,
  status: 'DECLINED' | 'WITHDRAWN'
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const cleanReqId = sanitizeId(requestId, 'req');
  const path = `teamRequests/${cleanReqId}`;
  try {
    const reqRef = doc(firestoreDb, 'teamRequests', cleanReqId);
    const snap = await getDoc(reqRef);
    if (!snap.exists() || snap.data()?.status !== 'PENDING') return;
    await updateDoc(reqRef, {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTeamLinksInCloud(
  uid: string,
  teamId: string,
  teamsLink?: string,
  driveLink?: string
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const cleanTeamId = sanitizeId(teamId, 'team');
  const path = `teams/${cleanTeamId}`;
  const ref = doc(firestoreDb, 'teams', cleanTeamId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists() || snap.data()?.leaderId !== uid) return;
    await updateDoc(ref, {
      teamsLink: clampString(teamsLink || '', 300),
      driveLink: clampString(driveLink || '', 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveTeamMessageToCloud(
  uid: string,
  teamId: string,
  messageId: string,
  senderName: string,
  text: string,
  memberIds: string[],
  attachmentName?: string
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const cleanTeamId = sanitizeId(teamId, 'team');
  const cleanMsgId = sanitizeId(messageId, 'msg');
  const path = `teams/${cleanTeamId}/messages/${cleanMsgId}`;

  try {
    const memberSnap = await getDoc(doc(firestoreDb, 'teams', cleanTeamId, 'members', uid));
    if (!memberSnap.exists()) return;
    const teamSnap = await getDoc(doc(firestoreDb, 'teams', cleanTeamId));
    const cloudTeamMembers: string[] =
      teamSnap.exists() && Array.isArray(teamSnap.data()?.memberIds)
        ? teamSnap.data().memberIds
        : memberIds;
    const safeMembers = Array.from(new Set([uid, ...clampStringList(cloudTeamMembers, 9, 128)])).slice(0, 10);
    const payload: Record<string, unknown> = {
      messageId: cleanMsgId,
      teamId: cleanTeamId,
      senderId: uid,
      senderName: clampString(senderName, 100, 'Member'),
      text: clampString(text, 2000, '...'),
      memberIds: safeMembers,
      createdAt: serverTimestamp(),
    };
    if (attachmentName) {
      payload.attachmentName = clampString(attachmentName, 160);
    }
    await setDoc(doc(firestoreDb, 'teams', cleanTeamId, 'messages', cleanMsgId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function savePeerReviewToCloud(
  uid: string,
  teamId: string,
  reviewId: string,
  revieweeId: string,
  willingnessToCollaborate: number,
  positiveBadgeIds: BadgeId[],
  ghostingReport: boolean,
  deliveryReport: boolean,
  privateComment?: string
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const cleanTeamId = sanitizeId(teamId, 'team');
  const cleanReviewId = sanitizeId(reviewId, 'rev');
  const cleanRevieweeId = sanitizeId(revieweeId, 'user');
  if (cleanRevieweeId === uid) return;

  const path = `teams/${cleanTeamId}/peerReviews/${cleanReviewId}`;
  try {
    const memberSnap = await getDoc(doc(firestoreDb, 'teams', cleanTeamId, 'members', uid));
    if (!memberSnap.exists()) return;
    const payload: Record<string, unknown> = {
      reviewId: cleanReviewId,
      teamId: cleanTeamId,
      reviewerId: uid,
      revieweeId: cleanRevieweeId,
      willingnessToCollaborate: Math.max(1, Math.min(5, Math.round(willingnessToCollaborate))),
      positiveBadgeIds: clampStringList(positiveBadgeIds, 5, 64),
      ghostingReport: Boolean(ghostingReport),
      deliveryReport: Boolean(deliveryReport),
      reMatchEligible: willingnessToCollaborate >= 4 && !ghostingReport,
      createdAt: serverTimestamp(),
    };
    if (privateComment) {
      payload.privateComment = clampString(privateComment, 500);
    }
    await setDoc(doc(firestoreDb, 'teams', cleanTeamId, 'peerReviews', cleanReviewId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function savePulseResponseToCloud(
  uid: string,
  teamId: string,
  responseId: string,
  communication: number,
  workload: number,
  timeline: number,
  comment?: string
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const cleanTeamId = sanitizeId(teamId, 'team');
  const cleanRespId = sanitizeId(responseId, 'pulse');
  const path = `teams/${cleanTeamId}/pulseResponses/${cleanRespId}`;
  try {
    const memberSnap = await getDoc(doc(firestoreDb, 'teams', cleanTeamId, 'members', uid));
    if (!memberSnap.exists()) return;
    const payload: Record<string, unknown> = {
      responseId: cleanRespId,
      teamId: cleanTeamId,
      respondentId: uid,
      communication: Math.max(1, Math.min(5, Math.round(communication))),
      workload: Math.max(1, Math.min(5, Math.round(workload))),
      timeline: Math.max(1, Math.min(5, Math.round(timeline))),
      createdAt: serverTimestamp(),
    };
    if (comment) {
      payload.comment = clampString(comment, 500);
    }
    await setDoc(doc(firestoreDb, 'teams', cleanTeamId, 'pulseResponses', cleanRespId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upsertPassportToCloud(
  uid: string,
  passport: ProjectPassport,
  enterpriseOptIn: boolean
): Promise<void> {
  if (!isCloudAuthActive(uid)) return;
  const passportId = sanitizeId(passport.passportId, 'pass');
  const path = `passports/${passportId}`;
  const ref = doc(firestoreDb, 'passports', passportId);

  try {
    const snap = await getDoc(ref);
    const mutableFields = {
      projectTitle: clampString(passport.projectTitleZh || passport.projectTitleEn, 160, 'NCCU Project'),
      roleTitle: clampString(passport.roleSnapshotZh || passport.roleSnapshotEn, 100, 'Contributor'),
      summary: clampString(passport.projectTitleEn || passport.projectTitleZh, 1000, ''),
      skillLabels: clampStringList(passport.skillSnapshotIds, 15, 64),
      badgeIds: clampStringList(
        passport.badgeSnapshot.map((b) => b.badgeId),
        10,
        64
      ),
      isPublic: passport.sharingVisibility === 'public_link',
      enterpriseOptIn: Boolean(enterpriseOptIn),
      updatedAt: serverTimestamp(),
    };

    if (snap.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        passportId,
        ownerId: uid,
        courseId: sanitizeId(passport.courseId, 'course').slice(0, 64),
        teamId: sanitizeId(passport.teamId, 'team'),
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface LoadedCloudBundle {
  account: UserAccount | null;
  profile: PublicProfile | null;
  assessment: DISCAssessment | null;
  enrollments: CourseEnrollment[];
  coupons: Coupon[];
  teams: Array<{ team: Team; memberIds: string[] }>;
}

function mapTeamDoc(d: Record<string, unknown>): { team: Team; memberIds: string[] } {
  const rawCommitment = Number(d.weeklyCommitment || 3);
  const commitment = Math.max(1, Math.min(4, rawCommitment)) as CommitmentLevel;
  const leaderId = String(d.leaderId || '');
  const memberIds = Array.isArray(d.memberIds)
    ? (d.memberIds as unknown[]).map((x) => String(x)).filter(Boolean)
    : leaderId
    ? [leaderId]
    : [];
  return {
    memberIds,
    team: {
      teamId: String(d.teamId),
      courseId: String(d.courseId),
      teamName: String(d.teamName),
      projectTopicZh: String(d.projectTopicZh || ''),
      projectTopicEn: String(d.projectTopicEn || ''),
      descriptionZh: String(d.descriptionZh || ''),
      descriptionEn: String(d.descriptionEn || ''),
      leaderId,
      capacity: Number(d.capacity || 4),
      weeklyCommitment: commitment,
      primaryGoal: (d.primaryGoal as CourseGoalCode) || 'A',
      requiredSkills: [],
      openRoles: [],
      meetingPreferencesZh: '每週固定開會',
      meetingPreferencesEn: 'Weekly team meeting',
      collaborationNormsZh: '互相尊重、準時完成任務',
      collaborationNormsEn: 'Respectful collaboration and punctual milestones',
      recruitingStatus: d.recruitingStatus === 'FULL' ? 'FULL' : 'RECRUITING',
      projectStatus: d.projectStatus === 'COMPLETED' ? 'COMPLETED' : 'ACTIVE',
      teamsLink: d.teamsLink ? String(d.teamsLink) : undefined,
      driveLink: d.driveLink ? String(d.driveLink) : undefined,
      pendingRegisteredMembers: [],
      createdAt: timestampToIso(d.createdAt),
    },
  };
}

export async function loadCloudUserBundle(uid: string): Promise<LoadedCloudBundle> {
  const result: LoadedCloudBundle = {
    account: null,
    profile: null,
    assessment: null,
    enrollments: [],
    coupons: [],
    teams: [],
  };

  if (!isCloudAuthActive(uid)) return result;

  // 1. Private Account
  const accountPath = `users/${uid}/private/account`;
  try {
    const accSnap = await getDoc(doc(firestoreDb, 'users', uid, 'private', 'account'));
    if (accSnap.exists()) {
      const d = accSnap.data();
      result.account = {
        userId: uid,
        email: String(d.email || auth.currentUser?.email || ''),
        emailVerified: true,
        fullName: String(d.fullName || auth.currentUser?.displayName || 'NCCU Student'),
        studentId: String(d.studentId || ''),
        department: String(d.department || 'MIS'),
        academicYear: fromRuleAcademicYear(d.academicYear),
        anonymousId: `Candidate #${uid.slice(0, 4).toUpperCase()}`,
        preferredLanguage: d.preferredLanguage === 'en-US' ? 'en-US' : 'zh-TW',
        profileCompleted: Boolean(d.profileCompleted),
        accountStatus: 'active',
        points: 0,
        blockedUserIds: [],
        createdAt: timestampToIso(d.createdAt),
        updatedAt: timestampToIso(d.updatedAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, accountPath);
  }

  // 2. Public Profile
  const profilePath = `publicProfiles/${uid}`;
  try {
    const profSnap = await getDoc(doc(firestoreDb, 'publicProfiles', uid));
    if (profSnap.exists()) {
      const d = profSnap.data();
      const primaryDISC = d.primaryDISC && d.primaryDISC !== 'NONE' ? (d.primaryDISC as DISCType) : null;
      const secondaryDISC =
        d.secondaryDISC && d.secondaryDISC !== 'NONE' ? (d.secondaryDISC as DISCType) : null;
      result.profile = {
        userId: uid,
        anonymousId: String(d.anonymousId || `Candidate #${uid.slice(0, 4).toUpperCase()}`),
        department: String(d.department || 'MIS'),
        academicYear: fromRuleAcademicYear(d.academicYear),
        primaryDISC,
        secondaryDISC,
        hardSkillIds: Array.isArray(d.hardSkillIds) ? d.hardSkillIds : [],
        softSkillIds: Array.isArray(d.softSkillIds) ? d.softSkillIds : [],
        topSkillIds: Array.isArray(d.topSkillIds) ? d.topSkillIds : [],
        customSkills: [],
        languageCertificates: [],
        portfolioLinks: [],
        coursework: [],
        positiveBadges: [],
        completedProjectCount: Number(d.completedProjectsCount || 0),
      };
      if (result.account) {
        result.account.anonymousId = result.profile.anonymousId;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  // 3. Assessments
  const assessPath = `users/${uid}/assessments`;
  try {
    const assessSnap = await getDocs(
      query(collection(firestoreDb, 'users', uid, 'assessments'), where('userId', '==', uid))
    );
    if (!assessSnap.empty) {
      const firstDoc = assessSnap.docs[assessSnap.docs.length - 1].data();
      result.assessment = {
        assessmentId: String(firstDoc.assessmentId),
        userId: uid,
        version: String(firstDoc.version || 'v2.0'),
        answers: {},
        rankings: {},
        rawScores: {
          D: Number(firstDoc.normD || 25),
          I: Number(firstDoc.normI || 25),
          S: Number(firstDoc.normS || 25),
          C: Number(firstDoc.normC || 25),
        },
        normalizedScores: {
          D: Number(firstDoc.normD || 25),
          I: Number(firstDoc.normI || 25),
          S: Number(firstDoc.normS || 25),
          C: Number(firstDoc.normC || 25),
        },
        primaryType: (firstDoc.primaryType as DISCType) || 'C',
        secondaryType: (firstDoc.secondaryType as DISCType) || 'S',
        isMixed: Boolean(firstDoc.isMixed),
        completedAt: timestampToIso(firstDoc.createdAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, assessPath);
  }

  // 4. Course Enrollments
  const enrollPath = `users/${uid}/enrollments`;
  try {
    const enrollSnap = await getDocs(
      query(collection(firestoreDb, 'users', uid, 'enrollments'), where('userId', '==', uid))
    );
    result.enrollments = enrollSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      const rawCommitment = Number(d.weeklyCommitment || 3);
      const commitment = Math.max(1, Math.min(4, rawCommitment)) as CommitmentLevel;
      return {
        enrollmentId: `enr_${uid}_${d.courseId}`,
        userId: uid,
        courseId: String(d.courseId),
        enrollmentVerified: true,
        weeklyCommitment: commitment,
        primaryGoal: (d.primaryGoal as CourseGoalCode) || 'A',
        preferredMeetingTimes: ['Wed 19:00', 'Thu 19:00'],
        preferredMeetingType: (d.preferredMeetingType as MeetingFormat) || 'hybrid',
        openToInvitations: Boolean(d.openToInvitations),
        preferencesCompleted: true,
        currentTeamId: d.currentTeamId ? String(d.currentTeamId) : null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, enrollPath);
  }

  // 5. Coupons
  const couponsPath = `users/${uid}/coupons`;
  try {
    const couponSnap = await getDocs(
      query(collection(firestoreDb, 'users', uid, 'coupons'), where('userId', '==', uid))
    );
    result.coupons = couponSnap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        couponId: String(d.couponId),
        merchantNameZh: String(d.merchantNameZh || '小公寓咖啡'),
        merchantNameEn: String(d.merchantNameEn || 'Apt. Cafe'),
        titleZh: String(d.titleZh || '第一次實體開會飲品 9 折券'),
        titleEn: String(d.titleEn || '10% Off Drinks for Your First In-Person Team Meeting'),
        discountLabelZh: '9 折優惠',
        discountLabelEn: '10% OFF',
        rulesZh: '限 2 人以上同組組員同行出示，每組限用一次。',
        rulesEn: 'Valid for 2+ teammates meeting together in person. One use per team.',
        expirationAt: '2026-12-31',
        redemptionCode: String(d.redemptionCode || 'NCCU-APTCAFE-8821'),
        status: d.status === 'REDEEMED' ? 'REDEEMED' : 'AVAILABLE',
        isDemo: true,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, couponsPath);
  }

  // 6. Teams user belongs to
  const teamsPath = 'teams';
  try {
    const teamsSnap = await getDocs(
      query(collection(firestoreDb, 'teams'), where('memberIds', 'array-contains', uid))
    );
    result.teams = teamsSnap.docs.map((docSnap) => mapTeamDoc(docSnap.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, teamsPath);
  }

  return result;
}

export function subscribeToCloudAccount(
  uid: string,
  onAccountChange: (patch: Partial<UserAccount>) => void
): Unsubscribe {
  const path = `users/${uid}/private/account`;
  return onSnapshot(
    doc(firestoreDb, 'users', uid, 'private', 'account'),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      onAccountChange({
        fullName: String(d.fullName || ''),
        email: String(d.email || ''),
        studentId: String(d.studentId || ''),
        department: String(d.department || 'MIS'),
        academicYear: fromRuleAcademicYear(d.academicYear),
        preferredLanguage: d.preferredLanguage === 'en-US' ? 'en-US' : 'zh-TW',
        profileCompleted: Boolean(d.profileCompleted),
        updatedAt: timestampToIso(d.updatedAt),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

// =========================================================================
// REAL-TIME MULTI-USER SUBSCRIPTIONS
// =========================================================================

export interface CloudDiscoveredStudent {
  userId: string;
  profile: PublicProfile;
  enrollment: CourseEnrollment;
}

export function subscribeToCoursePublicProfiles(
  courseId: string,
  onUpdate: (students: CloudDiscoveredStudent[]) => void
): Unsubscribe {
  const safeCourseId = toRuleCourseId(courseId);
  const path = `publicProfiles`;
  const q = query(collection(firestoreDb, 'publicProfiles'), where('activeCourseId', '==', safeCourseId));

  return onSnapshot(
    q,
    (snap) => {
      const students: CloudDiscoveredStudent[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        const uid = String(d.userId || docSnap.id);
        const primaryDISC = d.primaryDISC && d.primaryDISC !== 'NONE' ? (d.primaryDISC as DISCType) : null;
        const secondaryDISC =
          d.secondaryDISC && d.secondaryDISC !== 'NONE' ? (d.secondaryDISC as DISCType) : null;
        const rawCommitment = Number(d.weeklyCommitment || 3);
        const commitment = Math.max(1, Math.min(4, rawCommitment)) as CommitmentLevel;
        const profile: PublicProfile = {
          userId: uid,
          anonymousId: String(d.anonymousId || `Candidate #${uid.slice(0, 4).toUpperCase()}`),
          department: String(d.department || 'MIS'),
          academicYear: fromRuleAcademicYear(d.academicYear),
          primaryDISC,
          secondaryDISC,
          hardSkillIds: Array.isArray(d.hardSkillIds) ? d.hardSkillIds : [],
          softSkillIds: Array.isArray(d.softSkillIds) ? d.softSkillIds : [],
          topSkillIds: Array.isArray(d.topSkillIds) ? d.topSkillIds : [],
          customSkills: [],
          languageCertificates: [],
          portfolioLinks: [],
          coursework: [],
          positiveBadges: [],
          completedProjectCount: Number(d.completedProjectsCount || 0),
        };
        const enrollment: CourseEnrollment = {
          enrollmentId: `enr_cloud_${safeCourseId}_${uid}`,
          courseId: safeCourseId,
          userId: uid,
          enrollmentVerified: true,
          weeklyCommitment: commitment,
          primaryGoal: (d.primaryGoal as CourseGoalCode) || 'A',
          preferredMeetingTimes: ['Wed 19:00', 'Thu 19:00'],
          preferredMeetingType: (d.preferredMeetingType as MeetingFormat) || 'hybrid',
          openToInvitations: Boolean(d.openToInvitations),
          preferencesCompleted: true,
          currentTeamId: null,
        };
        return { userId: uid, profile, enrollment };
      });
      onUpdate(students);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export interface CloudTeamRecord {
  team: Team;
  memberIds: string[];
  memberNames: Record<string, string>;
}

export function subscribeToCloudTeams(
  uid: string,
  onUpdate: (records: CloudTeamRecord[]) => void
): Unsubscribe {
  const path = 'teams';
  const recruitingMap = new Map<string, { team: Team; memberIds: string[] }>();
  const myTeamsMap = new Map<string, { team: Team; memberIds: string[] }>();
  const memberNamesCache = new Map<string, Record<string, string>>();

  const emitMerged = async () => {
    const combined = new Map<string, { team: Team; memberIds: string[] }>();
    recruitingMap.forEach((v, k) => combined.set(k, v));
    myTeamsMap.forEach((v, k) => combined.set(k, v));

    const results: CloudTeamRecord[] = [];
    for (const [teamId, entry] of combined.entries()) {
      let names = memberNamesCache.get(teamId) || {};
      if (entry.memberIds.includes(uid)) {
        const fetched: Record<string, string> = { ...names };
        await Promise.all(
          entry.memberIds.map(async (mUid) => {
            if (fetched[mUid]) return;
            try {
              const mSnap = await getDoc(doc(firestoreDb, 'teams', teamId, 'members', mUid));
              if (mSnap.exists()) {
                fetched[mUid] = String(mSnap.data()?.displayName || '');
              }
            } catch {
              // ignore individual missing doc
            }
          })
        );
        names = fetched;
        memberNamesCache.set(teamId, names);
      }
      results.push({ ...entry, memberNames: names });
    }
    onUpdate(results);
  };

  const unsubRecruiting = onSnapshot(
    query(collection(firestoreDb, 'teams'), where('recruitingStatus', '==', 'RECRUITING')),
    (snap) => {
      recruitingMap.clear();
      snap.docs.forEach((docSnap) => {
        const mapped = mapTeamDoc(docSnap.data());
        recruitingMap.set(mapped.team.teamId, mapped);
      });
      void emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );

  const unsubMine = onSnapshot(
    query(collection(firestoreDb, 'teams'), where('memberIds', 'array-contains', uid)),
    (snap) => {
      myTeamsMap.clear();
      snap.docs.forEach((docSnap) => {
        const mapped = mapTeamDoc(docSnap.data());
        myTeamsMap.set(mapped.team.teamId, mapped);
      });
      void emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );

  return () => {
    unsubRecruiting();
    unsubMine();
  };
}

export function subscribeToCloudRequests(
  uid: string,
  onUpdate: (requests: TeamRequest[]) => void
): Unsubscribe {
  const path = 'teamRequests';
  const incomingMap = new Map<string, TeamRequest>();
  const outgoingMap = new Map<string, TeamRequest>();

  const mapReqDoc = (d: Record<string, unknown>): TeamRequest => {
    const type = d.type === 'APPLICATION' ? 'APPLICATION' : 'INVITATION';
    const senderId = String(d.senderId || '');
    const recipientId = String(d.recipientId || '');
    const createdAt = timestampToIso(d.createdAt);
    const expiresAt = new Date(new Date(createdAt).getTime() + 48 * 3600 * 1000).toISOString();
    return {
      requestId: String(d.requestId),
      requestType: type,
      courseId: String(d.courseId || 'course_mis302'),
      teamId: String(d.teamId || ''),
      senderId,
      recipientId,
      candidateUserId: type === 'INVITATION' ? recipientId : senderId,
      proposedRoles: [],
      contributedSkillIds: [],
      message: String(d.message || ''),
      matchScoreSnapshot: null,
      status: (d.status as TeamRequest['status']) || 'PENDING',
      isReadByRecipient: false,
      isReadBySender: true,
      createdAt,
      expiresAt,
      respondedAt: d.status !== 'PENDING' ? timestampToIso(d.updatedAt) : undefined,
    };
  };

  const emitMerged = () => {
    const merged = new Map<string, TeamRequest>();
    incomingMap.forEach((v, k) => merged.set(k, v));
    outgoingMap.forEach((v, k) => merged.set(k, v));
    const list = Array.from(merged.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    onUpdate(list);
  };

  const unsubIncoming = onSnapshot(
    query(collection(firestoreDb, 'teamRequests'), where('recipientId', '==', uid)),
    (snap) => {
      incomingMap.clear();
      snap.docs.forEach((docSnap) => {
        const req = mapReqDoc(docSnap.data());
        incomingMap.set(req.requestId, req);
      });
      emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );

  const unsubOutgoing = onSnapshot(
    query(collection(firestoreDb, 'teamRequests'), where('senderId', '==', uid)),
    (snap) => {
      outgoingMap.clear();
      snap.docs.forEach((docSnap) => {
        const req = mapReqDoc(docSnap.data());
        outgoingMap.set(req.requestId, req);
      });
      emitMerged();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );

  return () => {
    unsubIncoming();
    unsubOutgoing();
  };
}

export function subscribeToTeamMessages(
  uid: string,
  teamId: string,
  onUpdate: (messages: ChatMessage[]) => void
): Unsubscribe {
  const cleanTeamId = sanitizeId(teamId, 'team');
  const path = `teams/${cleanTeamId}/messages`;
  const q = query(
    collection(firestoreDb, 'teams', cleanTeamId, 'messages'),
    where('teamId', '==', cleanTeamId),
    where('memberIds', 'array-contains', uid)
  );

  return onSnapshot(
    q,
    (snap) => {
      const convId = `conv_${cleanTeamId}`;
      const list: ChatMessage[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            messageId: String(d.messageId || docSnap.id),
            conversationId: convId,
            senderId: String(d.senderId || ''),
            messageType: d.attachmentName ? ('attachment' as const) : ('text' as const),
            textContent: String(d.text || ''),
            attachment: d.attachmentName
              ? { name: String(d.attachmentName), sizeLabel: 'Cloud File' }
              : undefined,
            createdAt: timestampToIso(d.createdAt),
          };
        })
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
