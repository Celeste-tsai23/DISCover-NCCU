import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Compass,
  House,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { BrandLogo } from '../BrandLogo';
import { MascotAvatar } from '../MascotIllustration';
import { LanguageSwitcher, ToastContainer } from './Primitives';

const HIDE_NAV_PATTERNS = [
  /^\/login/,
  /^\/register/,
  /^\/verify-email/,
  /^\/onboarding/,
  /^\/assessment/,
  /^\/profile\/skills/,
  /^\/profile\/complete/,
  /^\/teams\/[^/]+\/chat/,
  /^\/teams\/[^/]+\/success/,
  /^\/conversations\//,
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    currentUser,
    currentProfile,
    selectedCourseId,
    unreadRequestsCount,
    toasts,
    dismissToast,
  } = useApp();
  const { t } = useI18n();

  const isChatRoute = /^\/teams\/[^/]+\/chat/.test(location.pathname);
  const hideMainNav =
    !currentUser ||
    !currentUser.profileCompleted ||
    HIDE_NAV_PATTERNS.some((regex) => regex.test(location.pathname));

  const navItems = [
    {
      key: 'home',
      label: t('nav.home'),
      icon: House,
      to: '/courses',
      isActive: location.pathname === '/courses',
    },
    {
      key: 'explore',
      label: t('nav.explore'),
      icon: Compass,
      to: selectedCourseId ? `/courses/${selectedCourseId}/hub` : '/courses',
      isActive:
        location.pathname.includes('/hub') ||
        location.pathname.includes('/candidates') ||
        location.pathname.includes('/teams/create') ||
        (location.pathname.includes('/courses/') && location.pathname.includes('/teams')),
    },
    {
      key: 'requests',
      label: t('nav.requests'),
      icon: Bell,
      to: '/requests',
      badge: unreadRequestsCount,
      isActive: location.pathname.startsWith('/requests'),
    },
    {
      key: 'teams',
      label: t('nav.teams'),
      icon: UsersRound,
      to: '/my-teams',
      isActive:
        location.pathname === '/my-teams' ||
        (location.pathname.startsWith('/teams/') && !location.pathname.includes('/create')),
    },
    {
      key: 'profile',
      label: t('nav.profile'),
      icon: UserRound,
      to: '/profile',
      isActive: location.pathname === '/profile' || location.pathname.startsWith('/passport'),
    },
  ];

  return (
    <div className="min-h-[100dvh] bg-[#FAF7F2] text-[#1E1917] flex flex-col lg:flex-row">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Desktop Left Navigation Rail (lg+) */}
      {!hideMainNav && (
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E8E2D8] px-4 py-5 z-30">
          <div className="px-2 mb-6">
            <button type="button" onClick={() => navigate('/courses')} className="cursor-pointer text-left">
              <BrandLogo variant="nav" />
            </button>
          </div>

          <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.to)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-[14px] font-semibold transition-colors cursor-pointer ${
                    item.isActive
                      ? 'bg-[#FAE8E8] text-[#C05252]'
                      : 'text-[#6E665E] hover:bg-[#FAF7F2] hover:text-[#1E1917]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#DF7373] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Bottom sidebar user card + language + demo button */}
          <div className="pt-4 border-t border-[#E8E2D8] space-y-3">
            {currentUser && (
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#F6EEE0] transition-colors cursor-pointer text-left"
              >
                <MascotAvatar type={currentProfile?.primaryDISC ?? null} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-[#1E1917] truncate">{currentUser.fullName}</p>
                  <p className="text-[11px] text-[#6E665E] truncate">{currentUser.anonymousId}</p>
                </div>
              </button>
            )}
            <div className="flex items-center justify-between gap-2">
              <LanguageSwitcher compact />
            </div>
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <main
        className={`flex-1 min-w-0 ${
          !hideMainNav
            ? 'lg:pl-64 pb-24 lg:pb-10'
            : isChatRoute
            ? 'p-0 sm:pb-6'
            : 'pb-10'
        }`}
      >
        <div
          className={`mx-auto w-full ${
            isChatRoute
              ? 'max-w-2xl p-0 sm:px-6 sm:pt-5 lg:px-8 lg:pt-7'
              : `${hideMainNav ? 'max-w-2xl' : 'max-w-5xl'} px-4 pt-4 sm:px-6 sm:pt-5 lg:px-8 lg:pt-7`
          }`}
        >
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (5 Tabs) */}
      {!hideMainNav && (
        <nav
          aria-label="Bottom navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E8E2D8] pb-safe"
        >
          <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigate(item.to)}
                  className="flex flex-col items-center justify-center gap-1 relative cursor-pointer"
                >
                  <div
                    className={`w-12 h-8 rounded-full flex items-center justify-center transition-colors relative ${
                      item.isActive ? 'bg-[#FAE8E8] text-[#C05252]' : 'text-[#736B63]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {item.badge && item.badge > 0 ? (
                      <span className="absolute -top-0.5 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#DF7373] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                        {item.badge}
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`text-[10px] leading-none truncate max-w-full px-1 ${
                      item.isActive ? 'font-bold text-[#C05252]' : 'font-medium text-[#736B63]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

    </div>
  );
};
