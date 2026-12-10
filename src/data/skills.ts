import { AcademicYear, BadgeId, CommitmentLevel, CourseGoalCode, SkillDefinition } from '../types';

export const HARD_SKILLS: SkillDefinition[] = [
  { id: 'stat_r_spss', category: 'hard', radarCategory: 'business', nameZh: '統計分析（R/SPSS）', nameEn: 'Statistical Analysis (R/SPSS)' },
  { id: 'canva_slides', category: 'hard', radarCategory: 'design', nameZh: 'Canva／簡報設計', nameEn: 'Canva / Slide Design' },
  { id: 'excel_finance', category: 'hard', radarCategory: 'business', nameZh: 'Excel 財務建模', nameEn: 'Excel / Financial Modeling' },
  { id: 'python_coding', category: 'hard', radarCategory: 'dev', nameZh: 'Python 程式設計', nameEn: 'Python / Coding' },
  { id: 'fastapi_backend', category: 'hard', radarCategory: 'dev', nameZh: 'FastAPI 後端開發', nameEn: 'FastAPI / Backend' },
  { id: 'frontend_dev', category: 'hard', radarCategory: 'dev', nameZh: '網頁前端開發', nameEn: 'Frontend Development' },
  { id: 'db_sql', category: 'hard', radarCategory: 'dev', nameZh: '資料庫與 SQL', nameEn: 'Database & SQL' },
  { id: 'system_uml', category: 'hard', radarCategory: 'dev', nameZh: '系統分析與 UML', nameEn: 'System Analysis & UML' },
  { id: 'ui_ux', category: 'hard', radarCategory: 'design', nameZh: 'UI/UX 設計', nameEn: 'UI/UX Design' },
  { id: 'figma_proto', category: 'hard', radarCategory: 'design', nameZh: 'Figma 原型設計', nameEn: 'Figma Prototyping' },
  { id: 'biz_analysis', category: 'hard', radarCategory: 'business', nameZh: '商業分析', nameEn: 'Business Analysis' },
  { id: 'market_research', category: 'hard', radarCategory: 'business', nameZh: '市場研究', nameEn: 'Market Research' },
  { id: 'user_research', category: 'hard', radarCategory: 'design', nameZh: '使用者調研', nameEn: 'User Research' },
  { id: 'data_viz', category: 'hard', radarCategory: 'business', nameZh: '資料視覺化', nameEn: 'Data Visualization' },
  { id: 'financial_analysis', category: 'hard', radarCategory: 'business', nameZh: '財務分析', nameEn: 'Financial Analysis' },
  { id: 'project_mgmt', category: 'hard', radarCategory: 'execution', nameZh: '專案管理', nameEn: 'Project Management' },
  { id: 'copywriting', category: 'hard', radarCategory: 'design', nameZh: '文案撰寫', nameEn: 'Copywriting' },
  { id: 'video_editing', category: 'hard', radarCategory: 'design', nameZh: '影片剪輯', nameEn: 'Video Editing' },
  { id: 'ai_tools', category: 'hard', radarCategory: 'dev', nameZh: 'AI 工具應用', nameEn: 'AI Tools' },
  { id: 'foreign_lang', category: 'hard', radarCategory: 'design', nameZh: '外語能力', nameEn: 'Foreign Languages' },
];

export const SOFT_SKILLS: SkillDefinition[] = [
  { id: 'team_comm', category: 'soft', radarCategory: 'execution', nameZh: '團隊溝通', nameEn: 'Team Communication' },
  { id: 'time_mgmt', category: 'soft', radarCategory: 'execution', nameZh: '時間管理', nameEn: 'Time Management' },
  { id: 'stress_resilience', category: 'soft', radarCategory: 'execution', nameZh: '抗壓韌性', nameEn: 'Stress Resilience' },
  { id: 'conflict_res', category: 'soft', radarCategory: 'execution', nameZh: '衝突協調', nameEn: 'Conflict Resolution' },
  { id: 'logical_solving', category: 'soft', radarCategory: 'business', nameZh: '邏輯解題', nameEn: 'Logical Problem Solving' },
  { id: 'teamwork_empathy', category: 'soft', radarCategory: 'execution', nameZh: '團隊合作與同理心', nameEn: 'Teamwork & Empathy' },
  { id: 'leadership', category: 'soft', radarCategory: 'execution', nameZh: '領導能力', nameEn: 'Leadership' },
  { id: 'presentation_pitch', category: 'soft', radarCategory: 'design', nameZh: '簡報與提案', nameEn: 'Presentation & Pitching' },
  { id: 'creative_thinking', category: 'soft', radarCategory: 'design', nameZh: '創意思考', nameEn: 'Creative Thinking' },
  { id: 'org_planning', category: 'soft', radarCategory: 'execution', nameZh: '組織規劃', nameEn: 'Organization & Planning' },
  { id: 'self_learning', category: 'soft', radarCategory: 'dev', nameZh: '自主學習', nameEn: 'Self-Directed Learning' },
  { id: 'detail_quality', category: 'soft', radarCategory: 'business', nameZh: '細節與品質管理', nameEn: 'Attention to Detail & Quality' },
];

export const ALL_SKILLS: SkillDefinition[] = [...HARD_SKILLS, ...SOFT_SKILLS];

export const SKILL_MAP: Record<string, SkillDefinition> = Object.fromEntries(
  ALL_SKILLS.map((s) => [s.id, s])
);

export const LANGUAGE_CERT_PRESETS = [
  'TOEIC 900+',
  'TOEFL iBT 100+',
  'JLPT N1',
  'IELTS 7.5+',
];

export const NCCU_DEPARTMENTS = [
  { code: 'MIS', zh: '資訊管理學系', en: 'Management Information Systems (MIS)' },
  { code: 'CS', zh: '資訊科學系', en: 'Computer Science (CS)' },
  { code: 'BA', zh: '企業管理學系', en: 'Business Administration (BA)' },
  { code: 'FIN', zh: '財務管理學系', en: 'Finance' },
  { code: 'IB', zh: '國際經營與貿易學系', en: 'International Business' },
  { code: 'STAT', zh: '統計學系', en: 'Statistics' },
  { code: 'ACCT', zh: '會計學系', en: 'Accounting' },
  { code: 'RMI', zh: '風險管理與保險學系', en: 'Risk Management & Insurance' },
  { code: 'ECON', zh: '經濟學系', en: 'Economics' },
  { code: 'COMM', zh: '傳播學院大一大二不分系', en: 'College of Communication' },
  { code: 'DCT', zh: '數位內容學士學位學程', en: 'Digital Content & Technologies' },
  { code: 'LAW', zh: '法律學系', en: 'Law' },
  { code: 'DIP', zh: '外交學系', en: 'Diplomacy' },
  { code: 'PSY', zh: '心理學系', en: 'Psychology' },
];

export const ACADEMIC_YEARS: Array<{ value: AcademicYear; zh: string; en: string }> = [
  { value: 'freshman', zh: '大一', en: 'Freshman' },
  { value: 'sophomore', zh: '大二', en: 'Sophomore' },
  { value: 'junior', zh: '大三', en: 'Junior' },
  { value: 'senior', zh: '大四', en: 'Senior' },
  { value: 'graduate', zh: '研究生', en: 'Graduate Student' },
  { value: 'other', zh: '其他', en: 'Other' },
];

export const COMMITMENT_OPTIONS: Array<{ level: CommitmentLevel; zh: string; en: string; shortZh: string; shortEn: string }> = [
  { level: 1, zh: '少於 3 小時／週', en: 'Less than 3 hours / week', shortZh: '< 3 小時/週', shortEn: '< 3 hrs/wk' },
  { level: 2, zh: '3–5 小時／週', en: '3–5 hours / week', shortZh: '3–5 小時/週', shortEn: '3–5 hrs/wk' },
  { level: 3, zh: '6–8 小時／週', en: '6–8 hours / week', shortZh: '6–8 小時/週', shortEn: '6–8 hrs/wk' },
  { level: 4, zh: '超過 8 小時／週', en: 'More than 8 hours / week', shortZh: '8+ 小時/週', shortEn: '8+ hrs/wk' },
];

export const COURSE_GOAL_OPTIONS: Array<{ code: CourseGoalCode; zh: string; en: string }> = [
  { code: 'A', zh: '學期成績衝刺 90 分以上', en: 'Aim for A+' },
  { code: 'B', zh: '累積實戰作品集', en: 'Build a Portfolio for My Resume' },
  { code: 'C', zh: '平穩修過、取得學分即可', en: 'Pass Smoothly / Credit Only' },
  { code: 'D', zh: '結交跨系人脈與探索新領域', en: 'Cross-Disciplinary Networking' },
  { code: 'E', zh: '為商業競賽或創業提案做準備', en: 'Case Competition / Startup Preparation' },
  { code: 'F', zh: '自訂其他目標', en: 'Other' },
];

export const PROJECT_ROLE_OPTIONS = [
  { id: 'backend_arch', zh: '系統架構與後端負責人', en: 'System Architecture & Backend Lead' },
  { id: 'data_analyst', zh: '資料分析與品質架構', en: 'Data Analyst & Quality Architect' },
  { id: 'biz_analyst', zh: '商業分析', en: 'Business Analysis' },
  { id: 'visual_pitch', zh: '簡報視覺與提案', en: 'Presentation & Visual Design' },
  { id: 'scrum_pm', zh: 'Scrum 時程管理', en: 'Scrum Project Management' },
  { id: 'user_research', zh: '使用者調研', en: 'User Research' },
  { id: 'uml_planner', zh: 'UML 系統規劃', en: 'UML System Planner' },
];

export const GROWTH_ROLE_OPTIONS = [
  { id: 'biz_analysis', zh: '商業分析', en: 'Business Analysis', descZh: '練習商業模式拆解、市場機會與價值主張評估。', descEn: 'Practice business modeling, market sizing, and value analysis.' },
  { id: 'data_arch', zh: '資料架構', en: 'Data Architecture', descZh: '負責資料清理、統計模型與品質驗證流程。', descEn: 'Lead data structuring, statistical modeling, and quality rigor.' },
  { id: 'visual_design', zh: '簡報視覺', en: 'Presentation & Visual Design', descZh: '主導簡報敘事節奏、視覺美感與提案呈現。', descEn: 'Shape narrative flow, slide aesthetics, and pitching impact.' },
  { id: 'scrum_pm', zh: 'Scrum 進度管理', en: 'Scrum Project Management', descZh: '協調每週衝刺、拆解里程碑與追蹤交付進度。', descEn: 'Coordinate weekly sprints, milestones, and team velocity.' },
  { id: 'user_research', zh: '使用者調研', en: 'User Research', descZh: '規劃訪談與問卷，發掘使用者真實痛點與洞察。', descEn: 'Conduct interviews and surveys to uncover authentic user insights.' },
];

export const POSITIVE_BADGES: Array<{ id: BadgeId; zh: string; en: string; descZh: string; descEn: string }> = [
  { id: 'logical_architecture', zh: '邏輯架構', en: 'Logical Architecture', descZh: '思考清晰，善於釐清系統與問題架構', descEn: 'Clear structured reasoning and system design' },
  { id: 'visual_pitch', zh: '簡報視覺', en: 'Visual & Pitch Design', descZh: '簡報精緻具說服力，口頭表達流暢', descEn: 'Compelling visual storytelling and pitching' },
  { id: 'time_management_hero', zh: '時間管理救星', en: 'Time Management Hero', descZh: '準時交付且有效幫助團隊守住期限', descEn: 'Dependable delivery that keeps the team on schedule' },
  { id: 'teamwork_empathy', zh: '團隊合作與同理心', en: 'Teamwork & Empathy', descZh: '願意傾聽與支援組員，維持良好合作氣氛', descEn: 'Supportive listener who strengthens team harmony' },
  { id: 'problem_solving', zh: '問題解決', en: 'Problem Solving', descZh: '面對卡關能冷靜拆解並提出可行解法', descEn: 'Turns blockers into practical, workable solutions' },
];

export const MEETING_TIME_SLOTS = [
  { id: 'weekday_afternoon', zh: '平日下午', en: 'Weekday Afternoons' },
  { id: 'weekday_evening', zh: '平日晚上', en: 'Weekday Evenings' },
  { id: 'weekend_morning', zh: '週末上午', en: 'Weekend Mornings' },
  { id: 'weekend_afternoon', zh: '週末下午／晚上', en: 'Weekend Afternoons / Evenings' },
];

export function getSkillLabel(skillId: string, lang: 'zh-TW' | 'en-US', customSkills: SkillDefinition[] = []): string {
  const found = SKILL_MAP[skillId] || customSkills.find((s) => s.id === skillId);
  if (!found) return skillId;
  return lang === 'zh-TW' ? found.nameZh : found.nameEn;
}

export function getDepartmentLabel(code: string, lang: 'zh-TW' | 'en-US'): string {
  const found = NCCU_DEPARTMENTS.find((d) => d.code === code);
  if (!found) return code;
  return lang === 'zh-TW' ? found.zh : found.en;
}

export function getAcademicYearLabel(year: AcademicYear, lang: 'zh-TW' | 'en-US'): string {
  const found = ACADEMIC_YEARS.find((y) => y.value === year);
  if (!found) return year;
  return lang === 'zh-TW' ? found.zh : found.en;
}

export function getCommitmentLabel(level: CommitmentLevel, lang: 'zh-TW' | 'en-US', short = false): string {
  const found = COMMITMENT_OPTIONS.find((c) => c.level === level);
  if (!found) return '';
  if (short) return lang === 'zh-TW' ? found.shortZh : found.shortEn;
  return lang === 'zh-TW' ? found.zh : found.en;
}

export function getGoalLabel(code: CourseGoalCode, lang: 'zh-TW' | 'en-US', customGoal?: string): string {
  if (code === 'F' && customGoal?.trim()) return customGoal.trim();
  const found = COURSE_GOAL_OPTIONS.find((g) => g.code === code);
  if (!found) return '';
  return lang === 'zh-TW' ? found.zh : found.en;
}

export function getBadgeLabel(id: BadgeId, lang: 'zh-TW' | 'en-US'): string {
  const found = POSITIVE_BADGES.find((b) => b.id === id);
  if (!found) return id;
  return lang === 'zh-TW' ? found.zh : found.en;
}
