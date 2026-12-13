import {
  AcademicYear,
  BadgeCount,
  CommitmentLevel,
  Course,
  CourseEnrollment,
  CourseGoalCode,
  DemoDatabase,
  DISCScores,
  DISCType,
  PublicProfile,
  Team,
  TeamMembership,
  UserAccount,
} from '../types';

const nowIso = () => new Date().toISOString();
const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600 * 1000).toISOString();
const daysFromNow = (d: number) => new Date(Date.now() + d * 24 * 3600 * 1000).toISOString();

function makeNorm(primary: DISCType, secondary: DISCType): DISCScores {
  const base: DISCScores = { D: 18, I: 18, S: 18, C: 18 };
  base[primary] = 38;
  base[secondary] = 26;
  const others = (['D', 'I', 'S', 'C'] as DISCType[]).filter((t) => t !== primary && t !== secondary);
  base[others[0]] = 20;
  base[others[1]] = 16;
  return base;
}

export function createInitialSeedDatabase(): DemoDatabase {
  const users: Record<string, UserAccount> = {};
  const profiles: Record<string, PublicProfile> = {};
  const enrollments: CourseEnrollment[] = [];
  const teams: Record<string, Team> = {};
  const memberships: TeamMembership[] = [];

  const created = '2026-09-15T09:00:00.000Z';

  // Helper to register a student into MIS 302001
  const addStudent = (cfg: {
    userId: string;
    fullName: string;
    email: string;
    studentId: string;
    anonymousId: string;
    department: string;
    academicYear: AcademicYear;
    primaryDISC: DISCType;
    secondaryDISC: DISCType;
    hardSkillIds: string[];
    softSkillIds: string[];
    topSkillIds?: string[];
    weeklyCommitment: CommitmentLevel;
    primaryGoal: CourseGoalCode;
    openToInvitations: boolean;
    currentTeamId: string | null;
    completedProjectCount?: number;
    positiveBadges?: BadgeCount[];
    portfolioTitle?: string;
    portfolioUrl?: string;
    points?: number;
  }) => {
    users[cfg.userId] = {
      userId: cfg.userId,
      email: cfg.email,
      emailVerified: true,
      fullName: cfg.fullName,
      studentId: cfg.studentId,
      department: cfg.department,
      academicYear: cfg.academicYear,
      anonymousId: cfg.anonymousId,
      preferredLanguage: 'zh-TW',
      profileCompleted: true,
      accountStatus: 'active',
      points: cfg.points ?? 120,
      blockedUserIds: [],
      createdAt: created,
      updatedAt: created,
    };

    profiles[cfg.userId] = {
      userId: cfg.userId,
      anonymousId: cfg.anonymousId,
      department: cfg.department,
      academicYear: cfg.academicYear,
      primaryDISC: cfg.primaryDISC,
      secondaryDISC: cfg.secondaryDISC,
      isMixedDISC: false,
      discNormalized: makeNorm(cfg.primaryDISC, cfg.secondaryDISC),
      hardSkillIds: cfg.hardSkillIds,
      softSkillIds: cfg.softSkillIds,
      topSkillIds: cfg.topSkillIds ?? [...cfg.hardSkillIds, ...cfg.softSkillIds].slice(0, 4),
      customSkills: [],
      languageCertificates: cfg.userId === 'u_mary' ? [{ id: 'cert_1', label: 'TOEIC 900+', score: '935', selfReported: true }] : [],
      portfolioLinks: cfg.portfolioUrl
        ? [
            {
              id: `port_${cfg.userId}`,
              title: cfg.portfolioTitle || 'Campus Analytics Portfolio',
              url: cfg.portfolioUrl,
              platform: cfg.portfolioUrl.includes('github') ? 'GitHub' : 'Notion',
              description: 'Course projects and data modeling case studies.',
              visibility: 'public_matching',
            },
          ]
        : [],
      coursework:
        cfg.userId === 'u_mary'
          ? [{ id: 'cw_1', courseName: 'MIS System Analysis', achievement: 'A+ Final Architecture Project', grade: 'A+' }]
          : [],
      positiveBadges: cfg.positiveBadges ?? [],
      completedProjectCount: cfg.completedProjectCount ?? 0,
    };

    enrollments.push({
      enrollmentId: `enr_mis302_${cfg.userId}`,
      courseId: 'course_mis302',
      userId: cfg.userId,
      enrollmentVerified: true,
      weeklyCommitment: cfg.weeklyCommitment,
      primaryGoal: cfg.primaryGoal,
      preferredMeetingTimes: ['weekday_evening'],
      preferredMeetingType: 'hybrid',
      openToInvitations: cfg.openToInvitations,
      preferencesCompleted: true,
      currentTeamId: cfg.currentTeamId,
    });
  };

  // =========================================================================
  // COURSES
  // =========================================================================
  const courses: Record<string, Course> = {
    course_mis302: {
      courseId: 'course_mis302',
      courseCode: 'MIS 302001',
      courseNameZh: '資訊管理',
      courseNameEn: 'Management Information Systems',
      professorNameZh: '李怡慧 教授',
      professorNameEn: 'Prof. Yi-Hui Lee',
      semester: '115-1',
      credits: 3,
      minTeamSize: 4,
      maxTeamSize: 5,
      teamingDeadline: daysFromNow(5),
      peerReviewOpen: false,
      midtermPulseOpen: true,
      status: 'active',
    },
    course_mis301: {
      courseId: 'course_mis301',
      courseCode: 'MIS 301001',
      courseNameZh: '系統分析與設計',
      courseNameEn: 'Systems Analysis and Design',
      professorNameZh: '杜雨儒 教授',
      professorNameEn: 'Prof. Yu-Ju Tu',
      semester: '115-1',
      credits: 3,
      minTeamSize: 4,
      maxTeamSize: 6,
      teamingDeadline: daysFromNow(12),
      peerReviewOpen: false,
      midtermPulseOpen: false,
      status: 'upcoming',
      totalEnrolledCount: 55,
    },
    course_mis306: {
      courseId: 'course_mis306',
      courseCode: 'MIS 306001',
      courseNameZh: '電子商務',
      courseNameEn: 'Electronic Commerce',
      professorNameZh: '張欣綠 教授',
      professorNameEn: 'Prof. Hsin-Lu Chang',
      semester: '115-1',
      credits: 3,
      minTeamSize: 4,
      maxTeamSize: 5,
      teamingDeadline: daysFromNow(9),
      peerReviewOpen: false,
      midtermPulseOpen: false,
      status: 'active',
      totalEnrolledCount: 48,
    },
    course_fin204: {
      courseId: 'course_fin204',
      courseCode: 'FIN 204001',
      courseNameZh: '金融科技導論',
      courseNameEn: 'Introduction to FinTech',
      professorNameZh: '陳明賢 教授',
      professorNameEn: 'Prof. Ming-Hsien Chen',
      semester: '114-2',
      credits: 3,
      minTeamSize: 4,
      maxTeamSize: 4,
      teamingDeadline: '2026-03-10T23:59:00.000Z',
      peerReviewOpen: true,
      midtermPulseOpen: false,
      status: 'archived',
      totalEnrolledCount: 52,
    },
    course_ba105: {
      courseId: 'course_ba105',
      courseCode: 'BA 105002',
      courseNameZh: '行銷管理專題',
      courseNameEn: 'Marketing Management Practicum',
      professorNameZh: '別蓮蒂 教授',
      professorNameEn: 'Prof. Lien-Ti Bei',
      semester: 'archive',
      credits: 3,
      minTeamSize: 4,
      maxTeamSize: 5,
      teamingDeadline: '2025-10-15T23:59:00.000Z',
      peerReviewOpen: false,
      midtermPulseOpen: false,
      status: 'archived',
      totalEnrolledCount: 64,
    },
  };

  // =========================================================================
  // PART 25.4: EXACT 60 STUDENTS IN MIS 302001
  // 1) 18 Unassigned Open-to-Invitations Students:
  //    Owl: 4, Tiger: 3, Peacock: 5, Koala: 6  (Total = 18)
  // =========================================================================

  // 1. Mary Lu (#A82) - Owl #1 (Primary Demo Student)
  addStudent({
    userId: 'u_mary',
    fullName: 'Mary Lu',
    email: '111306082@nccu.edu.tw',
    studentId: '111306082',
    anonymousId: 'Candidate #A82',
    department: 'MIS',
    academicYear: 'junior',
    primaryDISC: 'C',
    secondaryDISC: 'S',
    hardSkillIds: ['stat_r_spss', 'excel_finance', 'system_uml', 'db_sql', 'canva_slides'],
    softSkillIds: ['logical_solving', 'time_mgmt', 'detail_quality'],
    topSkillIds: ['stat_r_spss', 'excel_finance', 'system_uml', 'logical_solving'],
    weeklyCommitment: 3, // 6-8 hours
    primaryGoal: 'A', // Aim for A+
    openToInvitations: true,
    currentTeamId: null,
    completedProjectCount: 1,
    positiveBadges: [
      { badgeId: 'logical_architecture', count: 2 },
      { badgeId: 'time_management_hero', count: 3 },
    ],
    portfolioTitle: 'MIS Data Modeling & Case Studies',
    portfolioUrl: 'https://github.com/marylu-nccu/mis-analytics',
    points: 180,
  });

  // 2. Candidate #B14 - Tiger #1 (Part 25.2 Showcase Candidate)
  addStudent({
    userId: 'u_b14',
    fullName: 'Kevin Wu',
    email: '110306014@nccu.edu.tw',
    studentId: '110306014',
    anonymousId: 'Candidate #B14',
    department: 'MIS',
    academicYear: 'senior',
    primaryDISC: 'D',
    secondaryDISC: 'C',
    hardSkillIds: ['python_coding', 'fastapi_backend', 'db_sql', 'system_uml'],
    softSkillIds: ['leadership', 'time_mgmt', 'logical_solving'],
    topSkillIds: ['python_coding', 'fastapi_backend', 'db_sql', 'system_uml'],
    weeklyCommitment: 3, // 6-8 hours -> aligns with FinTech Horizon
    primaryGoal: 'B', // Build Portfolio -> 100% with FinTech Horizon
    openToInvitations: true,
    currentTeamId: null,
    completedProjectCount: 2,
    positiveBadges: [
      { badgeId: 'time_management_hero', count: 4 },
      { badgeId: 'problem_solving', count: 2 },
    ],
    portfolioTitle: 'FastAPI Microservices & NCCU Course API',
    portfolioUrl: 'https://github.com/kevinwu-dev/fastapi-campus',
  });

  // Remaining 16 Unassigned Students (3 Owls, 2 Tigers, 5 Peacocks, 6 Koalas)
  const extraUnassigned: Array<{
    id: string;
    name: string;
    code: string;
    dept: string;
    year: AcademicYear;
    p: DISCType;
    s: DISCType;
    hard: string[];
    soft: string[];
    comm: CommitmentLevel;
    goal: CourseGoalCode;
    projects?: number;
    badges?: BadgeCount[];
  }> = [
    // Owls (3 more -> total 4)
    { id: 'u_un_03', name: 'Sarah Lin', code: 'Candidate #D42', dept: 'STAT', year: 'junior', p: 'C', s: 'D', hard: ['stat_r_spss', 'data_viz', 'python_coding'], soft: ['detail_quality', 'logical_solving'], comm: 3, goal: 'E', projects: 1, badges: [{ badgeId: 'logical_architecture', count: 2 }] },
    { id: 'u_un_04', name: 'Derek Hsu', code: 'Candidate #C08', dept: 'MIS', year: 'junior', p: 'C', s: 'S', hard: ['db_sql', 'system_uml', 'excel_finance'], soft: ['detail_quality', 'org_planning'], comm: 3, goal: 'A', projects: 1 },
    { id: 'u_un_05', name: 'Vivian Tsai', code: 'Candidate #E19', dept: 'FIN', year: 'senior', p: 'C', s: 'I', hard: ['financial_analysis', 'excel_finance', 'biz_analysis'], soft: ['logical_solving', 'time_mgmt'], comm: 2, goal: 'B', projects: 2, badges: [{ badgeId: 'logical_architecture', count: 3 }] },
    // Tigers (2 more -> total 3)
    { id: 'u_un_06', name: 'Ryan Chang', code: 'Candidate #F03', dept: 'BA', year: 'senior', p: 'D', s: 'I', hard: ['biz_analysis', 'project_mgmt', 'market_research'], soft: ['leadership', 'stress_resilience'], comm: 4, goal: 'E', projects: 2, badges: [{ badgeId: 'problem_solving', count: 3 }] },
    { id: 'u_un_07', name: 'Eric Yeh', code: 'Candidate #G11', dept: 'CS', year: 'junior', p: 'D', s: 'C', hard: ['frontend_dev', 'python_coding', 'ai_tools'], soft: ['self_learning', 'time_mgmt'], comm: 3, goal: 'B', projects: 1 },
    // Peacocks (5 -> total 5)
    { id: 'u_un_08', name: 'Chloe Wang', code: 'Candidate #C27', dept: 'BA', year: 'junior', p: 'I', s: 'S', hard: ['canva_slides', 'ui_ux', 'figma_proto'], soft: ['presentation_pitch', 'creative_thinking'], comm: 3, goal: 'A', projects: 2, badges: [{ badgeId: 'visual_pitch', count: 4 }] },
    { id: 'u_un_09', name: 'Leo Kuo', code: 'Candidate #H05', dept: 'COMM', year: 'sophomore', p: 'I', s: 'D', hard: ['video_editing', 'copywriting', 'canva_slides'], soft: ['creative_thinking', 'team_comm'], comm: 2, goal: 'D', projects: 1 },
    { id: 'u_un_10', name: 'Nina Chou', code: 'Candidate #J21', dept: 'IB', year: 'junior', p: 'I', s: 'C', hard: ['market_research', 'foreign_lang', 'canva_slides'], soft: ['presentation_pitch', 'team_comm'], comm: 3, goal: 'E', projects: 1, badges: [{ badgeId: 'visual_pitch', count: 2 }] },
    { id: 'u_un_11', name: 'Oscar Liu', code: 'Candidate #K17', dept: 'DCT', year: 'junior', p: 'I', s: 'S', hard: ['ui_ux', 'figma_proto', 'user_research'], soft: ['creative_thinking', 'teamwork_empathy'], comm: 2, goal: 'B', projects: 0 },
    { id: 'u_un_12', name: 'Bella Pan', code: 'Candidate #M09', dept: 'MIS', year: 'sophomore', p: 'I', s: 'D', hard: ['canva_slides', 'ai_tools', 'biz_analysis'], soft: ['presentation_pitch', 'leadership'], comm: 2, goal: 'D', projects: 0 },
    // Koalas (6 -> total 6)
    { id: 'u_un_13', name: 'Grace Ho', code: 'Candidate #N12', dept: 'MIS', year: 'junior', p: 'S', s: 'C', hard: ['user_research', 'project_mgmt', 'excel_finance'], soft: ['teamwork_empathy', 'conflict_res', 'org_planning'], comm: 3, goal: 'A', projects: 2, badges: [{ badgeId: 'teamwork_empathy', count: 3 }] },
    { id: 'u_un_14', name: 'Daniel Wu', code: 'Candidate #P04', dept: 'ECON', year: 'junior', p: 'S', s: 'I', hard: ['stat_r_spss', 'market_research', 'copywriting'], soft: ['team_comm', 'teamwork_empathy'], comm: 2, goal: 'C', projects: 1 },
    { id: 'u_un_15', name: 'Emily Su', code: 'Candidate #Q18', dept: 'PSY', year: 'senior', p: 'S', s: 'C', hard: ['user_research', 'stat_r_spss', 'canva_slides'], soft: ['teamwork_empathy', 'conflict_res'], comm: 2, goal: 'D', projects: 2, badges: [{ badgeId: 'teamwork_empathy', count: 2 }] },
    { id: 'u_un_16', name: 'Sammy Liao', code: 'Candidate #R29', dept: 'ACCT', year: 'junior', p: 'S', s: 'C', hard: ['excel_finance', 'financial_analysis', 'db_sql'], soft: ['time_mgmt', 'detail_quality'], comm: 3, goal: 'A', projects: 1 },
    { id: 'u_un_17', name: 'Hannah Kao', code: 'Candidate #T07', dept: 'MIS', year: 'sophomore', p: 'S', s: 'I', hard: ['frontend_dev', 'figma_proto', 'canva_slides'], soft: ['team_comm', 'org_planning'], comm: 2, goal: 'B', projects: 0 },
    { id: 'u_un_18', name: 'Victor Cheng', code: 'Candidate #V33', dept: 'RMI', year: 'junior', p: 'S', s: 'D', hard: ['biz_analysis', 'excel_finance', 'project_mgmt'], soft: ['stress_resilience', 'teamwork_empathy'], comm: 1, goal: 'C', projects: 1 },
  ];

  extraUnassigned.forEach((s, idx) => {
    addStudent({
      userId: s.id,
      fullName: s.name,
      email: `111306${110 + idx}@nccu.edu.tw`,
      studentId: `111306${110 + idx}`,
      anonymousId: s.code,
      department: s.dept,
      academicYear: s.year,
      primaryDISC: s.p,
      secondaryDISC: s.s,
      hardSkillIds: s.hard,
      softSkillIds: s.soft,
      weeklyCommitment: s.comm,
      primaryGoal: s.goal,
      openToInvitations: true,
      currentTeamId: null,
      completedProjectCount: s.projects ?? 0,
      positiveBadges: s.badges ?? [],
    });
  });

  // =========================================================================
  // 2) 5 RECRUITING TEAMS (10 Confirmed Members: 3 + 3 + 2 + 1 + 1 = 10)
  // =========================================================================

  // Team A: DataSphere AI (3/4 confirmed) — Leader: Jason Lin (Tiger)
  teams['team_datasphere'] = {
    teamId: 'team_datasphere',
    courseId: 'course_mis302',
    teamName: 'DataSphere AI',
    projectTopicZh: '校園智慧選課與學習數據分析平台',
    projectTopicEn: 'Campus Smart Course & Learning Analytics Platform',
    descriptionZh: '結合數據分析與系統原型實作，打造能解決政大學生選課痛點的資料驅動資訊系統，目標衝刺學期 A+ 與期末專題發表。',
    descriptionEn: 'Building a data-driven course analytics system prototype for NCCU students, aiming for an A+ grade and standout final showcase.',
    leaderId: 'u_jason',
    capacity: 4,
    weeklyCommitment: 3, // 6-8 hrs/wk
    primaryGoal: 'A', // Aim for A+
    requiredSkills: [
      { skillId: 'stat_r_spss', weight: 2 },
      { skillId: 'excel_finance', weight: 2 },
      { skillId: 'system_uml', weight: 1 },
    ],
    openRoles: ['data_analyst', 'uml_planner'],
    meetingPreferencesZh: '每週二 18:30（政大達賢圖書館／線上混合）',
    meetingPreferencesEn: 'Weekly Tuesdays 18:30 (NCCU Dah Hsian Library / Hybrid)',
    collaborationNormsZh: '使用 GitHub + Notion 追蹤進度，每週衝刺對齊任務與交付標準。',
    collaborationNormsEn: 'Track sprints via GitHub + Notion with clear weekly deliverables and open feedback.',
    recruitingStatus: 'RECRUITING',
    projectStatus: 'ACTIVE',
    pendingRegisteredMembers: [],
    teamsLink: 'https://meet.google.com/ncc-data-sph',
    driveLink: 'https://drive.google.com/drive/folders/demo-datasphere',
    nextMeetingText: 'Tue 18:30 · Dah Hsian Library 4F',
    createdAt: '2026-09-20T10:00:00.000Z',
  };

  addStudent({
    userId: 'u_jason',
    fullName: 'Jason Lin',
    email: '111306002@nccu.edu.tw',
    studentId: '111306002',
    anonymousId: 'Candidate #A02',
    department: 'MIS',
    academicYear: 'junior',
    primaryDISC: 'D',
    secondaryDISC: 'C',
    hardSkillIds: ['system_uml', 'project_mgmt', 'python_coding', 'db_sql'],
    softSkillIds: ['leadership', 'time_mgmt', 'org_planning'],
    topSkillIds: ['system_uml', 'project_mgmt', 'leadership', 'time_mgmt'],
    weeklyCommitment: 3,
    primaryGoal: 'A',
    openToInvitations: false,
    currentTeamId: 'team_datasphere',
    completedProjectCount: 2,
    positiveBadges: [{ badgeId: 'time_management_hero', count: 3 }, { badgeId: 'problem_solving', count: 2 }],
    portfolioTitle: 'Scrum Sprint & System Design Portfolio',
    portfolioUrl: 'https://github.com/jasonlin-mis/nccu-systems',
  });
  addStudent({
    userId: 'u_alex',
    fullName: 'Alex Chen',
    email: '110306019@nccu.edu.tw',
    studentId: '110306019',
    anonymousId: 'Candidate #A19',
    department: 'MIS',
    academicYear: 'senior',
    primaryDISC: 'I',
    secondaryDISC: 'D',
    hardSkillIds: ['python_coding', 'fastapi_backend', 'db_sql', 'canva_slides'],
    softSkillIds: ['presentation_pitch', 'creative_thinking', 'team_comm'],
    weeklyCommitment: 3,
    primaryGoal: 'A',
    openToInvitations: false,
    currentTeamId: 'team_datasphere',
    completedProjectCount: 2,
    positiveBadges: [{ badgeId: 'visual_pitch', count: 3 }],
  });
  addStudent({
    userId: 'u_tina',
    fullName: 'Tina Huang',
    email: '111703005@nccu.edu.tw',
    studentId: '111703005',
    anonymousId: 'Candidate #C05',
    department: 'CS',
    academicYear: 'junior',
    primaryDISC: 'S',
    secondaryDISC: 'I',
    hardSkillIds: ['figma_proto', 'ui_ux', 'frontend_dev', 'user_research'],
    softSkillIds: ['teamwork_empathy', 'conflict_res', 'team_comm'],
    weeklyCommitment: 3,
    primaryGoal: 'A',
    openToInvitations: false,
    currentTeamId: 'team_datasphere',
    completedProjectCount: 1,
    positiveBadges: [{ badgeId: 'teamwork_empathy', count: 4 }],
  });

  memberships.push(
    { membershipId: 'mem_ds_1', teamId: 'team_datasphere', courseId: 'course_mis302', userId: 'u_jason', membershipStatus: 'CONFIRMED', isLeader: true, assignedRoles: ['scrum_pm'], growthRole: 'scrum_pm', roleGrowthPrompted: true, joinedAt: '2026-09-20T10:00:00.000Z' },
    { membershipId: 'mem_ds_2', teamId: 'team_datasphere', courseId: 'course_mis302', userId: 'u_alex', membershipStatus: 'CONFIRMED', isLeader: false, assignedRoles: ['backend_arch', 'visual_pitch'], growthRole: 'visual_design', roleGrowthPrompted: true, joinedAt: '2026-09-21T11:00:00.000Z' },
    { membershipId: 'mem_ds_3', teamId: 'team_datasphere', courseId: 'course_mis302', userId: 'u_tina', membershipStatus: 'CONFIRMED', isLeader: false, assignedRoles: ['user_research'], growthRole: 'user_research', roleGrowthPrompted: true, joinedAt: '2026-09-22T14:00:00.000Z' }
  );

  // Team B: FinTech Horizon (3/4 confirmed) — Leader: Sophie Lin (Koala)
  teams['team_fintech'] = {
    teamId: 'team_fintech',
    courseId: 'course_mis302',
    teamName: 'FinTech Horizon',
    projectTopicZh: '智慧理財風險評估與量化回測原型',
    projectTopicEn: 'Smart Personal Finance Risk & Backtesting Prototype',
    descriptionZh: '以實際金融資料建立風險評估後端與視覺化儀表板，打造可直接放進求職作品集的專案成果。',
    descriptionEn: 'Developing a real-data portfolio risk API and dashboard designed to become a standout resume project.',
    leaderId: 'u_sophie',
    capacity: 4,
    weeklyCommitment: 3, // 6-8 hrs/wk
    primaryGoal: 'B', // Build Portfolio
    requiredSkills: [
      { skillId: 'python_coding', weight: 2 },
      { skillId: 'fastapi_backend', weight: 2 },
      { skillId: 'db_sql', weight: 2 },
      { skillId: 'system_uml', weight: 1 },
    ],
    openRoles: ['backend_arch', 'uml_planner'],
    meetingPreferencesZh: '每週三 19:00 線上為主、期中期末前實體討論',
    meetingPreferencesEn: 'Weekly Wednesdays 19:00 Online, in-person before milestones',
    collaborationNormsZh: '提前 24 小時同步議程，重視程式碼品質與分工透明。',
    collaborationNormsEn: 'Share meeting agendas 24h prior; value clean code and transparent ownership.',
    recruitingStatus: 'RECRUITING',
    projectStatus: 'ACTIVE',
    pendingRegisteredMembers: [],
    nextMeetingText: 'Wed 19:00 · Online Sync',
    createdAt: '2026-09-21T09:00:00.000Z',
  };

  addStudent({
    userId: 'u_sophie',
    fullName: 'Sophie Lin',
    email: '111306041@nccu.edu.tw',
    studentId: '111306041',
    anonymousId: 'Candidate #F41',
    department: 'FIN',
    academicYear: 'junior',
    primaryDISC: 'S',
    secondaryDISC: 'C',
    hardSkillIds: ['financial_analysis', 'excel_finance', 'biz_analysis', 'project_mgmt'],
    softSkillIds: ['teamwork_empathy', 'org_planning', 'time_mgmt'],
    weeklyCommitment: 3,
    primaryGoal: 'B',
    openToInvitations: false,
    currentTeamId: 'team_fintech',
    completedProjectCount: 2,
    positiveBadges: [{ badgeId: 'teamwork_empathy', count: 3 }],
  });
  addStudent({
    userId: 'u_ethan',
    fullName: 'Ethan Chou',
    email: '111306042@nccu.edu.tw',
    studentId: '111306042',
    anonymousId: 'Candidate #F42',
    department: 'MIS',
    academicYear: 'junior',
    primaryDISC: 'I',
    secondaryDISC: 'S',
    hardSkillIds: ['figma_proto', 'canva_slides', 'frontend_dev'],
    softSkillIds: ['presentation_pitch', 'creative_thinking'],
    weeklyCommitment: 3,
    primaryGoal: 'B',
    openToInvitations: false,
    currentTeamId: 'team_fintech',
  });
  addStudent({
    userId: 'u_maggie',
    fullName: 'Maggie Wu',
    email: '111306043@nccu.edu.tw',
    studentId: '111306043',
    anonymousId: 'Candidate #F43',
    department: 'STAT',
    academicYear: 'junior',
    primaryDISC: 'C',
    secondaryDISC: 'S',
    hardSkillIds: ['stat_r_spss', 'data_viz', 'excel_finance'],
    softSkillIds: ['detail_quality', 'logical_solving'],
    weeklyCommitment: 3,
    primaryGoal: 'B',
    openToInvitations: false,
    currentTeamId: 'team_fintech',
  });

  memberships.push(
    { membershipId: 'mem_ft_1', teamId: 'team_fintech', courseId: 'course_mis302', userId: 'u_sophie', membershipStatus: 'CONFIRMED', isLeader: true, assignedRoles: ['biz_analyst'], roleGrowthPrompted: true, joinedAt: '2026-09-21T09:00:00.000Z' },
    { membershipId: 'mem_ft_2', teamId: 'team_fintech', courseId: 'course_mis302', userId: 'u_ethan', membershipStatus: 'CONFIRMED', isLeader: false, assignedRoles: ['visual_pitch'], roleGrowthPrompted: true, joinedAt: '2026-09-21T14:00:00.000Z' },
    { membershipId: 'mem_ft_3', teamId: 'team_fintech', courseId: 'course_mis302', userId: 'u_maggie', membershipStatus: 'CONFIRMED', isLeader: false, assignedRoles: ['data_analyst'], roleGrowthPrompted: true, joinedAt: '2026-09-22T10:00:00.000Z' }
  );

  // Team C: Campus Insight Lab (2/4 confirmed)
  teams['team_insight'] = {
    teamId: 'team_insight',
    courseId: 'course_mis302',
    teamName: 'Campus Insight Lab',
    projectTopicZh: '政大校園生活圈消費與空間使用洞察',
    projectTopicEn: 'NCCU Campus Lifestyle & Space Utilization Insights',
    descriptionZh: '歡迎跨系夥伴一起做質性訪談、互動介面設計與校園生活痛點研究，重視愉快交流與創意發想。',
    descriptionEn: 'Welcoming cross-disciplinary teammates for user interviews, visual design, and campus lifestyle research.',
    leaderId: 'u_ci_1',
    capacity: 4,
    weeklyCommitment: 2, // 3-5 hrs
    primaryGoal: 'D', // Networking
    requiredSkills: [
      { skillId: 'user_research', weight: 2 },
      { skillId: 'canva_slides', weight: 2 },
      { skillId: 'figma_proto', weight: 1 },
    ],
    openRoles: ['user_research', 'visual_pitch'],
    meetingPreferencesZh: '每週四 16:00 商院咖啡廳或線上',
    meetingPreferencesEn: 'Weekly Thursdays 16:00 Commerce Building Cafe or Online',
    collaborationNormsZh: '尊重多元背景，定期互相回饋。',
    collaborationNormsEn: 'Respect diverse backgrounds with supportive weekly check-ins.',
    recruitingStatus: 'RECRUITING',
    projectStatus: 'ACTIVE',
    pendingRegisteredMembers: [],
    createdAt: '2026-09-22T11:00:00.000Z',
  };
  addStudent({ userId: 'u_ci_1', fullName: 'Iris Chen', email: '111306051@nccu.edu.tw', studentId: '111306051', anonymousId: 'Candidate #I51', department: 'COMM', academicYear: 'junior', primaryDISC: 'I', secondaryDISC: 'S', hardSkillIds: ['copywriting', 'market_research'], softSkillIds: ['creative_thinking', 'team_comm'], weeklyCommitment: 2, primaryGoal: 'D', openToInvitations: false, currentTeamId: 'team_insight' });
  addStudent({ userId: 'u_ci_2', fullName: 'Lucas Tsai', email: '111306052@nccu.edu.tw', studentId: '111306052', anonymousId: 'Candidate #I52', department: 'MIS', academicYear: 'sophomore', primaryDISC: 'S', secondaryDISC: 'C', hardSkillIds: ['db_sql', 'stat_r_spss'], softSkillIds: ['teamwork_empathy', 'org_planning'], weeklyCommitment: 2, primaryGoal: 'D', openToInvitations: false, currentTeamId: 'team_insight' });
  memberships.push(
    { membershipId: 'mem_ci_1', teamId: 'team_insight', courseId: 'course_mis302', userId: 'u_ci_1', membershipStatus: 'CONFIRMED', isLeader: true, assignedRoles: ['visual_pitch'], joinedAt: '2026-09-22T11:00:00.000Z' },
    { membershipId: 'mem_ci_2', teamId: 'team_insight', courseId: 'course_mis302', userId: 'u_ci_2', membershipStatus: 'CONFIRMED', isLeader: false, assignedRoles: ['data_analyst'], joinedAt: '2026-09-22T12:00:00.000Z' }
  );

  // Team D: EcoCampus Solutions (1/4 confirmed)
  teams['team_eco'] = {
    teamId: 'team_eco',
    courseId: 'course_mis302',
    teamName: 'EcoCampus Solutions',
    projectTopicZh: '校園循環餐具與減碳激勵資訊系統',
    projectTopicEn: 'Campus Reusable Container & Carbon Reduction System',
    descriptionZh: '聚焦永續校園 ESG 應用，誠徵重視邏輯分析與視覺提案的夥伴，一起打造高分專題！',
    descriptionEn: 'Focusing on campus ESG sustainability. Looking for partners strong in business analysis and slide design for an A+ project.',
    leaderId: 'u_eco_1',
    capacity: 4,
    weeklyCommitment: 3, // 6-8 hrs
    primaryGoal: 'A', // Aim for A+
    requiredSkills: [
      { skillId: 'biz_analysis', weight: 2 },
      { skillId: 'canva_slides', weight: 2 },
      { skillId: 'stat_r_spss', weight: 1 },
    ],
    openRoles: ['biz_analyst', 'visual_pitch', 'data_analyst'],
    meetingPreferencesZh: '每週一 19:30 線上會議',
    meetingPreferencesEn: 'Weekly Mondays 19:30 Online',
    collaborationNormsZh: '提前一天上傳草稿，準時開會不拖延。',
    collaborationNormsEn: 'Upload drafts 1 day prior and start meetings punctually.',
    recruitingStatus: 'RECRUITING',
    projectStatus: 'ACTIVE',
    pendingRegisteredMembers: [],
    createdAt: '2026-09-23T09:00:00.000Z',
  };
  addStudent({ userId: 'u_eco_1', fullName: 'Howard Wu', email: '111306061@nccu.edu.tw', studentId: '111306061', anonymousId: 'Candidate #E61', department: 'MIS', academicYear: 'junior', primaryDISC: 'D', secondaryDISC: 'S', hardSkillIds: ['python_coding', 'project_mgmt'], softSkillIds: ['leadership', 'time_mgmt'], weeklyCommitment: 3, primaryGoal: 'A', openToInvitations: false, currentTeamId: 'team_eco' });
  memberships.push({ membershipId: 'mem_eco_1', teamId: 'team_eco', courseId: 'course_mis302', userId: 'u_eco_1', membershipStatus: 'CONFIRMED', isLeader: true, assignedRoles: ['scrum_pm'], joinedAt: '2026-09-23T09:00:00.000Z' });

  // Team E: Startup Blueprint (1/4 confirmed)
  teams['team_startup'] = {
    teamId: 'team_startup',
    courseId: 'course_mis302',
    teamName: 'Startup Blueprint',
    projectTopicZh: 'AI 驅動微商供應鏈 SaaS 商業競賽提案',
    projectTopicEn: 'AI Micro-Commerce Supply Chain SaaS Pitch',
    descriptionZh: '以商業競賽與創業孵化為目標，需要扎實財務建模與專案管理能力，一起衝刺全國商競！',
    descriptionEn: 'Aiming for national business case competitions with rigorous financial modeling and execution.',
    leaderId: 'u_sb_1',
    capacity: 4,
    weeklyCommitment: 4, // 8+ hrs
    primaryGoal: 'E', // Case Competition / Startup
    requiredSkills: [
      { skillId: 'excel_finance', weight: 2 },
      { skillId: 'project_mgmt', weight: 2 },
      { skillId: 'market_research', weight: 1 },
    ],
    openRoles: ['biz_analyst', 'scrum_pm', 'visual_pitch'],
    meetingPreferencesZh: '每週五晚上及週末彈性衝刺',
    meetingPreferencesEn: 'Friday evenings & flexible weekend sprints',
    collaborationNormsZh: '高標準交付、數據佐證所有假設。',
    collaborationNormsEn: 'High-bar deliverables with evidence-backed assumptions.',
    recruitingStatus: 'RECRUITING',
    projectStatus: 'ACTIVE',
    pendingRegisteredMembers: [],
    createdAt: '2026-09-24T10:00:00.000Z',
  };
  addStudent({ userId: 'u_sb_1', fullName: 'Rachel Liao', email: '111306071@nccu.edu.tw', studentId: '111306071', anonymousId: 'Candidate #S71', department: 'BA', academicYear: 'senior', primaryDISC: 'I', secondaryDISC: 'D', hardSkillIds: ['biz_analysis', 'canva_slides'], softSkillIds: ['presentation_pitch', 'leadership'], weeklyCommitment: 4, primaryGoal: 'E', openToInvitations: false, currentTeamId: 'team_startup' });
  memberships.push({ membershipId: 'mem_sb_1', teamId: 'team_startup', courseId: 'course_mis302', userId: 'u_sb_1', membershipStatus: 'CONFIRMED', isLeader: true, assignedRoles: ['visual_pitch'], joinedAt: '2026-09-24T10:00:00.000Z' });

  // =========================================================================
  // 3) 8 FULL TEAMS × 4 MEMBERS = 32 CONFIRMED STUDENTS
  // Total = 18 + 10 + 32 = 60 Students!
  // =========================================================================
  const fullTeamNames = [
    ['CloudPulse', '雲端脈動智慧校園排課系統', 'CloudPulse Smart Scheduling'],
    ['NexusPay', '政大商圈無現金點數聯盟', 'NexusPay Campus Rewards'],
    ['MedBridge', '高齡智慧用藥提醒平台', 'MedBridge Senior Health'],
    ['GreenRoute', '木柵共乘減碳路線優化', 'GreenRoute Muzha Carpool'],
    ['EduSpark', '大學生個人化學習路徑推薦', 'EduSpark Learning Path'],
    ['RetailLens', '實體零售客流視覺分析', 'RetailLens Store Analytics'],
    ['AgriChain', '台灣小農產銷履歷區塊鏈', 'AgriChain Farm Traceability'],
    ['CivicFlow', '校園空間即時人流儀表板', 'CivicFlow Campus Occupancy'],
  ];

  const discCycle: DISCType[] = ['D', 'I', 'S', 'C'];
  fullTeamNames.forEach(([tName, topicZh, topicEn], tIdx) => {
    const teamId = `team_full_${tIdx + 1}`;
    const leaderId = `u_full_${tIdx + 1}_1`;
    teams[teamId] = {
      teamId,
      courseId: 'course_mis302',
      teamName: tName,
      projectTopicZh: topicZh,
      projectTopicEn: topicEn,
      descriptionZh: `${topicZh} — 4 人滿編專案小組。`,
      descriptionEn: `${topicEn} — Full 4-member project team.`,
      leaderId,
      capacity: 4,
      weeklyCommitment: 3,
      primaryGoal: tIdx % 2 === 0 ? 'A' : 'B',
      requiredSkills: [
        { skillId: 'python_coding', weight: 2 },
        { skillId: 'biz_analysis', weight: 2 },
      ],
      openRoles: [],
      meetingPreferencesZh: '每週固定討論',
      meetingPreferencesEn: 'Weekly team sync',
      collaborationNormsZh: '分工明確、準時交付。',
      collaborationNormsEn: 'Clear ownership and punctual milestones.',
      recruitingStatus: 'FULL',
      projectStatus: 'ACTIVE',
      pendingRegisteredMembers: [],
      createdAt: '2026-09-18T10:00:00.000Z',
    };

    for (let m = 0; m < 4; m++) {
      const uid = `u_full_${tIdx + 1}_${m + 1}`;
      const pType = discCycle[m];
      const sType = discCycle[(m + 1) % 4];
      const numCode = 200 + tIdx * 4 + m;
      addStudent({
        userId: uid,
        fullName: `Student ${tName} ${m + 1}`,
        email: `111306${numCode}@nccu.edu.tw`,
        studentId: `111306${numCode}`,
        anonymousId: `Candidate #X${numCode}`,
        department: m % 2 === 0 ? 'MIS' : 'BA',
        academicYear: 'junior',
        primaryDISC: pType,
        secondaryDISC: sType,
        hardSkillIds: m === 0 ? ['python_coding', 'project_mgmt'] : m === 1 ? ['canva_slides', 'ui_ux'] : m === 2 ? ['user_research', 'biz_analysis'] : ['stat_r_spss', 'db_sql'],
        softSkillIds: ['team_comm', 'time_mgmt'],
        weeklyCommitment: 3,
        primaryGoal: tIdx % 2 === 0 ? 'A' : 'B',
        openToInvitations: false,
        currentTeamId: teamId,
      });

      memberships.push({
        membershipId: `mem_${teamId}_${m + 1}`,
        teamId,
        courseId: 'course_mis302',
        userId: uid,
        membershipStatus: 'CONFIRMED',
        isLeader: m === 0,
        assignedRoles: [m === 0 ? 'scrum_pm' : m === 1 ? 'visual_pitch' : m === 2 ? 'biz_analyst' : 'data_analyst'],
        joinedAt: '2026-09-18T10:00:00.000Z',
      });
    }
  });

  // Also enroll Mary in Spring 2026 FinTech archived course for Digital Project Passport showcase
  enrollments.push({
    enrollmentId: 'enr_fin204_u_mary',
    courseId: 'course_fin204',
    userId: 'u_mary',
    enrollmentVerified: true,
    weeklyCommitment: 3,
    primaryGoal: 'A',
    preferredMeetingTimes: ['weekday_evening'],
    preferredMeetingType: 'hybrid',
    openToInvitations: false,
    preferencesCompleted: true,
    currentTeamId: 'team_fin_past',
  });

  teams['team_fin_past'] = {
    teamId: 'team_fin_past',
    courseId: 'course_fin204',
    teamName: 'QuantBridge Lab',
    projectTopicZh: '智慧 ETF 資產配置視覺化儀表板',
    projectTopicEn: 'Smart ETF Asset Allocation Dashboard',
    descriptionZh: '114-2 學期金融科技導論專案成果。',
    descriptionEn: 'Spring 2026 Introduction to FinTech completed project.',
    leaderId: 'u_mary',
    capacity: 4,
    weeklyCommitment: 3,
    primaryGoal: 'A',
    requiredSkills: [
      { skillId: 'stat_r_spss', weight: 2 },
      { skillId: 'excel_finance', weight: 2 },
    ],
    openRoles: [],
    meetingPreferencesZh: '每週四晚上',
    meetingPreferencesEn: 'Thursday evenings',
    collaborationNormsZh: '已完成專案結案。',
    collaborationNormsEn: 'Completed term project.',
    recruitingStatus: 'FULL',
    projectStatus: 'COMPLETED',
    pendingRegisteredMembers: [],
    createdAt: '2026-02-20T10:00:00.000Z',
  };

  memberships.push({
    membershipId: 'mem_fin_past_mary',
    teamId: 'team_fin_past',
    courseId: 'course_fin204',
    userId: 'u_mary',
    membershipStatus: 'CONFIRMED',
    isLeader: true,
    assignedRoles: ['data_analyst'],
    growthRole: 'biz_analysis',
    roleGrowthPrompted: true,
    joinedAt: '2026-02-20T10:00:00.000Z',
  });

  // =========================================================================
  // INITIAL REQUESTS (Demo bilateral invitations for Mary & Jason/Sophie)
  // =========================================================================
  const requests = [
    {
      requestId: 'req_init_1',
      requestType: 'INVITATION' as const,
      courseId: 'course_mis302',
      teamId: 'team_datasphere',
      senderId: 'u_jason',
      recipientId: 'u_mary',
      candidateUserId: 'u_mary',
      proposedRoles: ['data_analyst'],
      contributedSkillIds: ['stat_r_spss', 'excel_finance'],
      message: '我們正在尋找重視數據分析與品質把關的夥伴，你的統計分析與 Excel 建模專長非常符合 DataSphere AI 的專案規劃！',
      matchScoreSnapshot: 96,
      status: 'PENDING' as const,
      isReadByRecipient: false,
      isReadBySender: true,
      createdAt: hoursFromNow(-3),
      expiresAt: hoursFromNow(21),
    },
    {
      requestId: 'req_init_2',
      requestType: 'INVITATION' as const,
      courseId: 'course_mis302',
      teamId: 'team_fintech',
      senderId: 'u_sophie',
      recipientId: 'u_mary',
      candidateUserId: 'u_mary',
      proposedRoles: ['uml_planner'],
      contributedSkillIds: ['db_sql', 'system_uml'],
      message: '我們正在做金融風險回測系統，希望邀請你協助資料庫與 UML 系統規劃，一起累積履歷作品集！',
      matchScoreSnapshot: 85,
      status: 'PENDING' as const,
      isReadByRecipient: false,
      isReadBySender: true,
      createdAt: hoursFromNow(-5),
      expiresAt: hoursFromNow(19),
    },
  ];

  // =========================================================================
  // CONVERSATIONS, MESSAGES, POLLS, PULSE CHECKS
  // =========================================================================
  const conversations = {
    conv_team_datasphere: {
      conversationId: 'conv_team_datasphere',
      conversationType: 'team' as const,
      teamId: 'team_datasphere',
      participantIds: ['u_jason', 'u_alex', 'u_tina'],
      createdAt: '2026-09-22T14:00:00.000Z',
    },
    conv_team_fintech: {
      conversationId: 'conv_team_fintech',
      conversationType: 'team' as const,
      teamId: 'team_fintech',
      participantIds: ['u_sophie', 'u_ethan', 'u_maggie'],
      createdAt: '2026-09-22T10:00:00.000Z',
    },
  };

  const messages = {
    conv_team_datasphere: [
      {
        messageId: 'msg_ds_1',
        conversationId: 'conv_team_datasphere',
        senderId: 'system',
        messageType: 'system' as const,
        systemKey: 'chat.system.teamCreated',
        systemParams: { teamName: 'DataSphere AI' },
        createdAt: '2026-09-22T14:00:00.000Z',
      },
      {
        messageId: 'msg_ds_2',
        conversationId: 'conv_team_datasphere',
        senderId: 'u_jason',
        messageType: 'text' as const,
        textContent: '大家好！我已經先建立好 Notion 與 GitHub 資料夾，等第四位資料分析夥伴加入後我們就可以敲定第一次開會時間！',
        createdAt: '2026-09-22T14:15:00.000Z',
      },
      {
        messageId: 'msg_ds_3',
        conversationId: 'conv_team_datasphere',
        senderId: 'u_tina',
        messageType: 'attachment' as const,
        textContent: '我先上傳了專案企劃書範本與初步 ERD 草圖，大家可以先看看。',
        attachment: {
          name: 'MIS_Project_Charter_v1.docx',
          sizeLabel: '1.2 MB',
        },
        createdAt: '2026-09-22T14:25:00.000Z',
      },
      {
        messageId: 'msg_ds_4',
        conversationId: 'conv_team_datasphere',
        senderId: 'u_alex',
        messageType: 'text' as const,
        textContent: '太讚了！我會先準備 PostgreSQL Schema 與 FastAPI 測試端點。',
        createdAt: '2026-09-22T14:40:00.000Z',
      },
    ],
    conv_team_fintech: [
      {
        messageId: 'msg_ft_1',
        conversationId: 'conv_team_fintech',
        senderId: 'u_sophie',
        messageType: 'text' as const,
        textContent: 'Welcome to FinTech Horizon! Let us lock down our backend teammate this week.',
        createdAt: '2026-09-22T10:30:00.000Z',
      },
    ],
  };

  const polls = {
    team_datasphere: [
      {
        pollId: 'poll_ds_1',
        teamId: 'team_datasphere',
        creatorId: 'u_jason',
        meetingTitle: '第一次專案啟動會議 / Kickoff Meeting',
        dates: ['2026-10-13', '2026-10-14', '2026-10-15', '2026-10-16', '2026-10-17'],
        hours: [14, 15, 16, 17, 18, 19, 20, 21],
        durationHours: 1,
        deadline: daysFromNow(3),
        meetingType: 'hybrid' as const,
        availabilities: {
          u_jason: ['2026-10-13_18', '2026-10-13_19', '2026-10-15_19', '2026-10-15_20'],
          u_alex: ['2026-10-13_18', '2026-10-13_19', '2026-10-15_19', '2026-10-16_15'],
          u_tina: ['2026-10-13_18', '2026-10-14_19', '2026-10-15_19', '2026-10-15_20'],
        },
        status: 'OPEN' as const,
        createdAt: hoursFromNow(-12),
      },
    ],
  };

  const pulseCampaigns = {
    team_datasphere: {
      campaignId: 'pulse_ds_midterm',
      teamId: 'team_datasphere',
      aggregationThreshold: 3,
      submittedUserIds: ['u_jason', 'u_alex'],
      responses: [
        {
          responseId: 'pr_1',
          campaignId: 'pulse_ds_midterm',
          progressResponse: 'on_track' as const,
          communicationResponse: 'very_smooth' as const,
          optionalSuggestion: 'Keep our Tuesday check-ins concise and action-focused.',
          submittedAt: hoursFromNow(-18),
        },
        {
          responseId: 'pr_2',
          campaignId: 'pulse_ds_midterm',
          progressResponse: 'on_track' as const,
          communicationResponse: 'still_adjusting' as const,
          submittedAt: hoursFromNow(-10),
        },
      ],
      status: 'OPEN' as const,
    },
  };

  // =========================================================================
  // PRE-SEEDED PAST PASSPORT + ENTERPRISE CONSENT DEMO
  // =========================================================================
  const passports = {
    pass_mary_fin204: {
      passportId: 'pass_mary_fin204',
      userId: 'u_mary',
      projectId: 'proj_fin204_quant',
      teamId: 'team_fin_past',
      courseId: 'course_fin204',
      projectTitleZh: '智慧 ETF 資產配置視覺化儀表板',
      projectTitleEn: 'Smart ETF Asset Allocation Dashboard',
      roleSnapshotZh: '資料分析與架構師',
      roleSnapshotEn: 'Data Analyst & Architect',
      growthRoleSnapshot: 'biz_analysis',
      skillSnapshotIds: ['stat_r_spss', 'excel_finance', 'system_uml', 'logical_solving'],
      badgeSnapshot: [
        { badgeId: 'time_management_hero' as const, count: 3 },
        { badgeId: 'logical_architecture' as const, count: 2 },
      ],
      milestones: [
        {
          milestoneId: 'ms_1',
          titleZh: '期中市場數據回測分析',
          titleEn: 'Midterm Market Backtest Analysis',
          completedAt: '2026-04-20',
          recordSource: 'system_recorded' as const,
        },
        {
          milestoneId: 'ms_2',
          titleZh: '期末互動儀表板原型發表',
          titleEn: 'Final Interactive Dashboard Prototype',
          completedAt: '2026-06-15',
          recordSource: 'system_recorded' as const,
        },
      ],
      portfolioLinks: [
        {
          id: 'port_pass_1',
          title: 'QuantBridge Dashboard Repo',
          url: 'https://github.com/marylu-nccu/quantbridge-etf',
          platform: 'GitHub' as const,
          description: 'Interactive R/Excel backtesting models.',
          visibility: 'public_matching' as const,
        },
      ],
      completionDate: '2026-06-18',
      sharingVisibility: 'private' as const,
      shareToken: 'nccu-pass-a82-fin204',
      createdAt: '2026-06-18T12:00:00.000Z',
    },
    pass_b14_demo: {
      passportId: 'pass_b14_demo',
      userId: 'u_b14',
      projectId: 'proj_b14_api',
      teamId: 'team_fin_past',
      courseId: 'course_fin204',
      projectTitleZh: '校園高併發選課通知微服務引擎',
      projectTitleEn: 'High-Concurrency Campus Course Alert Microservice',
      roleSnapshotZh: '系統架構與後端負責人',
      roleSnapshotEn: 'System Architecture & Backend Lead',
      growthRoleSnapshot: 'scrum_pm',
      skillSnapshotIds: ['python_coding', 'fastapi_backend', 'db_sql', 'system_uml'],
      badgeSnapshot: [
        { badgeId: 'time_management_hero' as const, count: 4 },
        { badgeId: 'problem_solving' as const, count: 2 },
      ],
      milestones: [
        {
          milestoneId: 'ms_b14_1',
          titleZh: 'API 架構與資料庫正規化設計',
          titleEn: 'API Architecture & Database Normalization',
          completedAt: '2026-04-18',
          recordSource: 'system_recorded' as const,
        },
        {
          milestoneId: 'ms_b14_2',
          titleZh: '壓力測試與雲端部署實作',
          titleEn: 'Load Testing & Cloud Deployment',
          completedAt: '2026-06-12',
          recordSource: 'system_recorded' as const,
        },
      ],
      portfolioLinks: [
        {
          id: 'port_b14_1',
          title: 'FastAPI Campus Service',
          url: 'https://github.com/kevinwu-dev/fastapi-campus',
          platform: 'GitHub' as const,
          description: 'Production-style Python FastAPI backend.',
          visibility: 'public_matching' as const,
        },
      ],
      completionDate: '2026-06-18',
      sharingVisibility: 'public_link' as const,
      shareToken: 'nccu-pass-b14-demo',
      createdAt: '2026-06-18T12:00:00.000Z',
    },
  };

  const enterpriseConsents = {};

  const defaultCoupons = [
    {
      couponId: 'cpn_aptcafe_01',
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
    },
  ];

  return {
    version: 4,
    currentUserId: null,
    users,
    profiles,
    assessments: {
      u_mary: {
        assessmentId: 'assess_u_mary_init',
        userId: 'u_mary',
        version: 'v2.0',
        answers: {},
        rankings: {},
        rawScores: { D: 16, I: 14, S: 20, C: 30 },
        normalizedScores: { D: 20, I: 18, S: 25, C: 37 },
        primaryType: 'C',
        secondaryType: 'S',
        isMixed: false,
        completedAt: '2026-09-16T08:00:00.000Z',
      },
      u_jason: {
        assessmentId: 'assess_u_jason_init',
        userId: 'u_jason',
        version: 'v2.0',
        answers: {},
        rankings: {},
        rawScores: { D: 32, I: 16, S: 12, C: 20 },
        normalizedScores: { D: 40, I: 20, S: 15, C: 25 },
        primaryType: 'D',
        secondaryType: 'C',
        isMixed: false,
        completedAt: '2026-09-16T08:00:00.000Z',
      },
    },
    assessmentDrafts: {},
    courses,
    enrollments,
    teams,
    memberships,
    requests,
    conversations,
    messages,
    polls,
    pulseCampaigns,
    peerReviews: [],
    privatePeerFeedbacks: [],
    rewardClaimedKeys: [],
    passports,
    enterpriseConsents,
    enterpriseSavedPassportIds: [],
    enterpriseInterestsSent: [],
    coupons: {
      u_mary: defaultCoupons,
      u_jason: defaultCoupons.map((c) => ({ ...c, couponId: `${c.couponId}_j` })),
      u_sophie: defaultCoupons.map((c) => ({ ...c, couponId: `${c.couponId}_s` })),
    },
    reports: [],
    decisionPolls: {},
    decisionBattles: {},
    teamTreasuries: {
      team_datasphere: {
        teamId: 'team_datasphere',
        balance: 0,
        totalBattleContributions: 0,
        transactions: [],
        redeemedPerkIds: [],
      },
      team_fintech: {
        teamId: 'team_fintech',
        balance: 0,
        totalBattleContributions: 0,
        transactions: [],
        redeemedPerkIds: [],
      },
    },
    aiChatConsentByTeam: {},
    dpTransactions: {
      u_mary: [
        {
          txId: 'dp_welcome_mary',
          userId: 'u_mary',
          type: 'WELCOME_BONUS',
          amount: 100,
          descriptionZh: '首次註冊登入贈送初始 DP（僅限首次）',
          descriptionEn: 'One-time welcome bonus on first sign-up',
          createdAt: '2026-09-01T08:00:00.000Z',
        },
      ],
      u_jason: [
        {
          txId: 'dp_welcome_jason',
          userId: 'u_jason',
          type: 'WELCOME_BONUS',
          amount: 100,
          descriptionZh: '首次註冊登入贈送初始 DP（僅限首次）',
          descriptionEn: 'One-time welcome bonus on first sign-up',
          createdAt: '2026-09-01T08:00:00.000Z',
        },
      ],
    },
    unlockedMatchingCourseIds: {},
  };
}

export const DEMO_STORAGE_KEY = 'discover_nccu_demo_db_v2';
export const LANG_STORAGE_KEY = 'discover_nccu_lang_v2';
export const DEMO_ADAPTER_NOTICE_TIME = nowIso();
