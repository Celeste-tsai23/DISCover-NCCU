import React, { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { I18nProvider } from './i18n/I18nContext';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/ui/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginPage, RegisterPage, VerifyEmailPage } from './pages/AuthPages';
import {
  AssessmentIntroPage,
  AssessmentQuestionPage,
  AssessmentResultsPage,
  OnboardingPage,
} from './pages/OnboardingDISC';
import { ProfileCompletePage, SkillsInventoryPage } from './pages/SkillsAndComplete';
import { CourseHubPage, CoursePreferencesPage, CoursesHomePage } from './pages/CoursePages';
import {
  CandidateProfilePage,
  CandidatesListPage,
  CreateTeamPage,
  InvitationSentPage,
} from './pages/LeaderMatchingPages';
import {
  ApplicationSentPage,
  RecommendedTeamsPage,
  TeamDetailsPage,
} from './pages/StudentMatchingPages';
import { RequestDeclinedPage, RequestsPage } from './pages/RequestsPages';
import {
  MeetingSchedulerPage,
  MidtermPulsePage,
  MyTeamsPage,
  TeamChatPage,
  TeamMembersPage,
  TeamSuccessPage,
} from './pages/CollaborationPages';
import {
  PeerReviewPage,
  ProjectPassportPage,
} from './pages/PostProjectPages';
import { ProfileHubPage } from './pages/ProfileHubPage';
import { TeamTreasuryPage } from './pages/TeamTreasuryPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const RootRedirect: React.FC = () => {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (!currentUser.emailVerified) return <Navigate to="/verify-email" replace />;
  if (!currentUser.profileCompleted) return <Navigate to="/onboarding" replace />;
  return <Navigate to="/courses" replace />;
};

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const AppRoutes: React.FC = () => (
  <AppShell>
    <ScrollToTop />
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Module A: Authentication */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify-email" element={<RequireAuth><VerifyEmailPage /></RequireAuth>} />

      {/* Module B: Onboarding, DISC 24Q Assessment, Skills & Portfolio */}
      <Route path="/onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
      <Route path="/assessment/intro" element={<RequireAuth><AssessmentIntroPage /></RequireAuth>} />
      <Route path="/assessment/results" element={<RequireAuth><AssessmentResultsPage /></RequireAuth>} />
      <Route path="/assessment/:questionId" element={<RequireAuth><AssessmentQuestionPage /></RequireAuth>} />
      <Route path="/profile/skills" element={<RequireAuth><SkillsInventoryPage /></RequireAuth>} />
      <Route path="/profile/complete" element={<RequireAuth><ProfileCompletePage /></RequireAuth>} />

      {/* Module C: Course Home, Preferences, Hub */}
      <Route path="/courses" element={<RequireAuth><CoursesHomePage /></RequireAuth>} />
      <Route path="/courses/:courseId/preferences" element={<RequireAuth><CoursePreferencesPage /></RequireAuth>} />
      <Route path="/courses/:courseId/hub" element={<RequireAuth><CourseHubPage /></RequireAuth>} />

      {/* Module D1: Leader Create Team, Candidates List, Candidate Profile, Invitation Sent */}
      <Route path="/courses/:courseId/teams/create" element={<RequireAuth><CreateTeamPage /></RequireAuth>} />
      <Route path="/courses/:courseId/candidates" element={<RequireAuth><CandidatesListPage /></RequireAuth>} />
      <Route path="/courses/:courseId/candidates/:candidateId" element={<RequireAuth><CandidateProfilePage /></RequireAuth>} />
      <Route path="/requests/:requestId/invitation-sent" element={<RequireAuth><InvitationSentPage /></RequireAuth>} />

      {/* Module D2: Student Recommended Teams, Team Details, Application Sent */}
      <Route path="/courses/:courseId/teams" element={<RequireAuth><RecommendedTeamsPage /></RequireAuth>} />
      <Route path="/courses/:courseId/teams/:teamId" element={<RequireAuth><TeamDetailsPage /></RequireAuth>} />
      <Route path="/teams/:teamId" element={<RequireAuth><TeamDetailsPage /></RequireAuth>} />
      <Route path="/requests/:requestId/application-sent" element={<RequireAuth><ApplicationSentPage /></RequireAuth>} />

      {/* Module E: Bilateral Requests & Notifications */}
      <Route path="/requests" element={<RequireAuth><RequestsPage /></RequireAuth>} />
      <Route path="/requests/:requestId/declined" element={<RequireAuth><RequestDeclinedPage /></RequireAuth>} />

      {/* Module F: Collaboration Hub */}
      <Route path="/my-teams" element={<RequireAuth><MyTeamsPage /></RequireAuth>} />
      <Route path="/teams/:teamId/success" element={<RequireAuth><TeamSuccessPage /></RequireAuth>} />
      <Route path="/teams/:teamId/members" element={<RequireAuth><TeamMembersPage /></RequireAuth>} />
      <Route path="/teams/:teamId/chat" element={<RequireAuth><TeamChatPage /></RequireAuth>} />
      <Route path="/teams/:teamId/scheduler" element={<RequireAuth><MeetingSchedulerPage /></RequireAuth>} />
      <Route path="/teams/:teamId/pulse-check" element={<RequireAuth><MidtermPulsePage /></RequireAuth>} />
      <Route path="/teams/:teamId/treasury" element={<RequireAuth><TeamTreasuryPage /></RequireAuth>} />

      {/* Module G: Peer Review & Digital Project Passport */}
      <Route path="/teams/:teamId/peer-review" element={<RequireAuth><PeerReviewPage /></RequireAuth>} />
      <Route path="/passport/:passportId" element={<ProjectPassportPage />} />

      {/* Profile Hub */}
      <Route path="/profile" element={<RequireAuth><ProfileHubPage /></RequireAuth>} />

      {/* Fallback */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  </AppShell>
);

export function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <I18nProvider>
          <AppProvider>
            <AppRoutes />
          </AppProvider>
        </I18nProvider>
      </HashRouter>
    </ErrorBoundary>
  );
}

export default App;
