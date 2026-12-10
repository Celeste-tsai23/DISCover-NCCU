import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AcademicYear } from '../types';
import { ACADEMIC_YEARS, NCCU_DEPARTMENTS } from '../data/skills';
import { useApp } from '../context/AppContext';
import { useI18n } from '../i18n/I18nContext';
import { BrandLogo } from '../components/BrandLogo';
import {
  Card,
  LanguageSwitcher,
  Modal,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
} from '../components/ui/Primitives';

/** A1: Login Page (/login) */
export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginWithEmail, signInWithGoogle, cloudSyncing, setQuickDemoMode, pushToast } = useApp();
  const { lang, t } = useI18n();

  const [email, setEmail] = useState('111306082@nccu.edu.tw');
  const [password, setPassword] = useState('nccu2026demo');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  const isValidDomain = /^[^\s@]+@nccu\.edu\.tw$/i.test(email.trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !isValidDomain) {
      setError(t('auth.emailInvalid'));
      return;
    }
    if (!password.trim()) {
      setError(t('auth.passwordTooShort'));
      return;
    }

    const res = loginWithEmail(email);
    if (!res.ok || !res.data) {
      setError(t(res.errorKey || 'auth.emailInvalid'));
      return;
    }
    if (!res.data.emailVerified) {
      navigate('/verify-email');
    } else if (!res.data.profileCompleted) {
      navigate('/onboarding');
    } else {
      navigate('/courses');
    }
  };

  return (
    <div className="min-h-[88dvh] flex flex-col justify-center py-4">
      <div className="flex justify-end mb-6">
        <LanguageSwitcher />
      </div>

      <div className="mb-6">
        <BrandLogo variant="wordmark" size={42} />
        <p className="font-tagline text-[17px] text-[#6E665E] mt-2 leading-relaxed">{t('brand.tagline')}</p>
      </div>

      <Card className="p-6">
        {typeof navigator !== 'undefined' &&
          /\b(Line|FBAN|FBAV|Instagram|MicroMessenger)\b/i.test(navigator.userAgent) && (
            <div className="mb-4 p-3 rounded-xl bg-[#FFF6EB] border border-[#F2D3A8] text-[12px] text-[#8A530B] leading-relaxed">
              {lang === 'zh-TW'
                ? '偵測到你正在 LINE / IG 內建瀏覽器中開啟，若要使用 Google 登入，請點選右上角選單選擇「以預設瀏覽器（Safari / Chrome）開啟」。'
                : 'Opened in an in-app browser (LINE/IG/FB). For Google Sign-In, please open this link in Safari or Chrome.'}
            </div>
          )}
        <button
          type="button"
          disabled={cloudSyncing}
          onClick={async () => {
            setError('');
            const res = await signInWithGoogle();
            if (!res.ok || !res.data) {
              if (res.errorKey === 'auth.googlePopupBlocked') {
                setError(
                  lang === 'zh-TW'
                    ? '瀏覽器阻擋了 Google 登入彈出視窗，請允許彈出視窗或改用 Safari / Chrome 開啟後再試。'
                    : 'Your browser blocked the Google Sign-In popup. Please allow popups or open in Safari/Chrome.'
                );
              } else if (res.errorKey === 'auth.googleUnauthorizedDomain') {
                setError(
                  lang === 'zh-TW'
                    ? '目前的網域尚未加入 Firebase 授權網域，請從分享頁連結開啟或檢查 Firebase Auth 設定。'
                    : 'This domain is not authorized for Google Sign-In in Firebase Auth settings.'
                );
              } else {
                setError(
                  lang === 'zh-TW'
                    ? 'Google 登入未完成或已取消；若使用 LINE / IG 開啟，請先切換到 Safari / Chrome 再試一次。'
                    : 'Google Sign-In was cancelled or failed. If using an in-app browser, please open in Safari or Chrome.'
                );
              }
              return;
            }
            pushToast(
              lang === 'zh-TW'
                ? '已透過 Google 帳號登入並連線至雲端資料庫！'
                : 'Signed in with Google and synced to Cloud Firestore!',
              'success'
            );
            navigate(res.data.profileCompleted ? '/courses' : '/onboarding');
          }}
          className="w-full min-h-[48px] px-4 py-2.5 rounded-[14px] bg-white hover:bg-[#FAF7F2] border border-[#E8E2D8] hover:border-[#C05252]/40 shadow-sm flex items-center justify-center gap-3 text-[15px] font-bold text-[#1E1917] transition-colors cursor-pointer disabled:opacity-60"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          <span>
            {cloudSyncing
              ? lang === 'zh-TW'
                ? '正在連線雲端資料庫…'
                : 'Connecting to cloud database...'
              : lang === 'zh-TW'
              ? '使用 Google 帳號登入（雲端同步）'
              : 'Continue with Google (Cloud Sync)'}
          </span>
        </button>

        <div className="flex items-center gap-3 my-5">
          <div className="h-px flex-1 bg-[#E8E2D8]" />
          <span className="text-[12px] font-semibold text-[#736B63]">
            {lang === 'zh-TW' ? '或使用政大校園信箱登入' : 'or sign in with NCCU email'}
          </span>
          <div className="h-px flex-1 bg-[#E8E2D8]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
              {t('auth.email')}
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              placeholder={t('auth.emailPlaceholder')}
              className="w-full min-h-[46px] px-4 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[16px] text-[#1E1917]"
            />
            {isValidDomain && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#33994D]">
                <Check className="w-3.5 h-3.5" />
                <span>{t('auth.emailValid')}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
              {t('auth.password')}
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder={t('auth.passwordPlaceholder')}
                className="w-full min-h-[46px] pl-4 pr-12 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[16px] text-[#1E1917]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-[#6E665E] hover:text-[#1E1917] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <label className="inline-flex items-center gap-2 text-[13px] text-[#6E665E] cursor-pointer">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="w-4 h-4 accent-[#DF7373] rounded"
              />
              <span>{t('auth.remember')}</span>
            </label>
            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="text-[13px] font-semibold text-[#C05252] hover:underline cursor-pointer"
            >
              {t('auth.forgot')}
            </button>
          </div>

          {error && (
            <p className="text-[13px] font-medium text-[#B93838] bg-[#FDF1F1] px-3.5 py-2.5 rounded-xl">
              {error}
            </p>
          )}

          <PrimaryButton type="submit" fullWidth>
            <span>{t('auth.login')}</span>
            <ArrowRight className="w-4 h-4" />
          </PrimaryButton>
        </form>
      </Card>

      <div className="mt-5 text-center">
        <button
          type="button"
          onClick={() => navigate('/register')}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#F6EEE0] hover:bg-[#EDE2CF] text-[14px] font-semibold text-[#C05252] transition-colors cursor-pointer"
        >
          <span>{t('auth.noAccount')}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Demo Persona Entry */}
      <div className="mt-7 p-4 rounded-2xl bg-white/85 border border-[#E8E2D8] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[12px] font-bold text-[#6E665E]">{t('auth.quickDemoTitle')}</p>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FAE8E8] text-[#C05252] text-[10px] font-bold">
            <Zap className="w-3 h-3" />
            {lang === 'zh-TW' ? '免手打自動帶入' : 'Auto-Fill Ready'}
          </span>
        </div>

        {/* Auto-Fill Login into Form so user can experience the Login step without typing */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setQuickDemoMode(true);
              setEmail('111306082@nccu.edu.tw');
              setPassword('nccu2026demo');
              setError('');
              pushToast(
                lang === 'zh-TW'
                  ? '已自動帶入學生帳號（Mary Lu），直接點選「登入」即可！'
                  : 'Student account (Mary Lu) auto-filled — click Log In to enter!',
                'success'
              );
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#FAE8E8] border border-[#E8E2D8] text-[13px] font-semibold text-[#1E1917] text-left cursor-pointer transition-colors"
          >
            {t('auth.quickDemoStudent')}
          </button>
          <button
            type="button"
            onClick={() => {
              setQuickDemoMode(true);
              setEmail('111306010@nccu.edu.tw');
              setPassword('nccu2026demo');
              setError('');
              pushToast(
                lang === 'zh-TW'
                  ? '已自動帶入組長帳號（Jason Lin），直接點選「登入」即可！'
                  : 'Team Leader account (Jason Lin) auto-filled — click Log In to enter!',
                'success'
              );
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#FAE8E8] border border-[#E8E2D8] text-[13px] font-semibold text-[#1E1917] text-left cursor-pointer transition-colors"
          >
            {t('auth.quickDemoLeader')}
          </button>
        </div>
      </div>

      <Modal open={forgotOpen} onClose={() => setForgotOpen(false)} title={t('auth.forgot')} maxWidthClass="max-w-sm">
        <p className="text-[14px] text-[#6E665E] leading-relaxed mb-5">{t('auth.forgotDesc')}</p>
        <PrimaryButton fullWidth type="button" onClick={() => setForgotOpen(false)}>
          {t('common.close')}
        </PrimaryButton>
      </Modal>
    </div>
  );
};

/** A2: Register Page (/register) */
export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { registerAccount, setQuickDemoMode, pushToast } = useApp();
  const { lang, t } = useI18n();

  const isQuickParam = searchParams.get('quickDemo') === '1';

  const [isSampleFilled, setIsSampleFilled] = useState(isQuickParam);
  const [fullName, setFullName] = useState(isQuickParam ? (lang === 'zh-TW' ? '陳星宇' : 'Alex Chen') : '');
  const [studentId, setStudentId] = useState(isQuickParam ? '112306095' : '');
  const [department, setDepartment] = useState('MIS');
  const [deptSearch, setDeptSearch] = useState('');
  const [deptDropdownOpen, setDeptDropdownOpen] = useState(false);
  const [academicYear, setAcademicYear] = useState<AcademicYear>('junior');
  const [email, setEmail] = useState(isQuickParam ? '112306095@nccu.edu.tw' : '');
  const [password, setPassword] = useState(isQuickParam ? 'nccu2026demo' : '');
  const [confirmPassword, setConfirmPassword] = useState(isQuickParam ? 'nccu2026demo' : '');
  const [agreed, setAgreed] = useState(isQuickParam);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isQuickParam) {
      setQuickDemoMode(true);
    }
  }, [isQuickParam, setQuickDemoMode]);

  const handleToggleAutoFillDemo = () => {
    if (isSampleFilled) {
      setIsSampleFilled(false);
      setQuickDemoMode(false);
      setFullName('');
      setStudentId('');
      setDepartment('MIS');
      setAcademicYear('junior');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setAgreed(false);
      setError('');
      pushToast(
        lang === 'zh-TW'
          ? '已恢復為空白表單，可以自行填寫註冊資料。'
          : 'Restored blank form — you can now enter your own details.',
        'info'
      );
      return;
    }

    setIsSampleFilled(true);
    setQuickDemoMode(true);
    setFullName(lang === 'zh-TW' ? '陳星宇' : 'Alex Chen');
    setStudentId('112306095');
    setDepartment('MIS');
    setAcademicYear('junior');
    setEmail('112306095@nccu.edu.tw');
    setPassword('nccu2026demo');
    setConfirmPassword('nccu2026demo');
    setAgreed(true);
    setError('');
    pushToast(
      lang === 'zh-TW'
        ? '已自動帶入範例註冊資料，再點一次即可變回空白自行填寫！'
        : 'Sample info auto-filled — click again to clear and fill manually!',
      'success'
    );
  };

  const isValidDomain = /^[^\s@]+@nccu\.edu\.tw$/i.test(email.trim());

  const filteredDepts = NCCU_DEPARTMENTS.filter((d) => {
    const q = deptSearch.trim().toLowerCase();
    if (!q) return true;
    return d.code.toLowerCase().includes(q) || d.zh.toLowerCase().includes(q) || d.en.toLowerCase().includes(q);
  });

  const selectedDeptObj = NCCU_DEPARTMENTS.find((d) => d.code === department);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !studentId.trim()) {
      setError(t('assessment.incompleteError'));
      return;
    }
    if (!isValidDomain) {
      setError(t('auth.emailInvalid'));
      return;
    }
    if (password.length < 8) {
      setError(t('auth.passwordTooShort'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.passwordMismatch'));
      return;
    }
    if (!agreed) {
      setError(t('auth.agreeTerms'));
      return;
    }

    const res = registerAccount({
      fullName,
      studentId,
      department,
      academicYear,
      email,
    });
    if (!res.ok) {
      setError(t(res.errorKey || 'auth.emailInvalid'));
      return;
    }
    navigate('/verify-email');
  };

  return (
    <div className="py-2">
      <PageHeader backTo="/login" backLabel={t('auth.login')} rightSlot={<LanguageSwitcher compact />} />
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h1 className="text-[24px] font-bold text-[#1E1917]">{t('auth.register')}</h1>
        <button
          type="button"
          onClick={handleToggleAutoFillDemo}
          className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full border text-[12px] font-bold cursor-pointer transition-colors ${
            isSampleFilled
              ? 'bg-white hover:bg-[#FAF7F2] border-[#C05252] text-[#C05252]'
              : 'bg-[#FAE8E8] hover:bg-[#F6D7D7] border-[#F08B8B] text-[#C05252]'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>
            {isSampleFilled
              ? lang === 'zh-TW'
                ? '取消帶入（自行填寫）'
                : 'Clear Sample (Fill Manually)'
              : lang === 'zh-TW'
                ? '自動帶入範例資料'
                : 'Auto-Fill Sample Info'}
          </span>
        </button>
      </div>

      {isSampleFilled && (
        <div className="mb-4 p-3.5 rounded-2xl bg-[#FAE8E8]/75 border border-[#F08B8B]/60 flex items-center gap-2.5 text-[13px] font-medium text-[#C05252]">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'zh-TW'
              ? '已帶入範例資料，直接按「繼續」即可，或再點一下上方按鈕恢復空白自行填寫。'
              : 'Sample details filled — tap Continue, or click the button above again to clear and fill manually.'}
          </span>
        </div>
      )}

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
                {t('auth.fullNamePrivate')}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t('auth.fullNamePlaceholder')}
                className="w-full min-h-[46px] px-3.5 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[16px]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
                {t('auth.studentId')}
              </label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder={t('auth.studentIdPlaceholder')}
                className="w-full min-h-[46px] px-3.5 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[16px] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Searchable Department Dropdown */}
            <div className="relative">
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
                {t('auth.department')}
              </label>
              <button
                type="button"
                onClick={() => setDeptDropdownOpen((o) => !o)}
                className="w-full min-h-[46px] px-3.5 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] text-left text-[15px] text-[#1E1917] flex items-center justify-between cursor-pointer"
              >
                <span className="truncate">
                  {selectedDeptObj ? (lang === 'zh-TW' ? selectedDeptObj.zh : selectedDeptObj.en) : department}
                </span>
                <span className="text-[#736B63] text-xs ml-2">▾</span>
              </button>
              {deptDropdownOpen && (
                <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-[#E8E2D8] rounded-xl shadow-modal p-2">
                  <div className="relative mb-2">
                    <Search className="w-4 h-4 text-[#736B63] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={deptSearch}
                      onChange={(e) => setDeptSearch(e.target.value)}
                      placeholder={t('auth.departmentSearch')}
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#E8E2D8] text-[14px] focus:outline-none focus:border-[#F08B8B]"
                    />
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-0.5">
                    {filteredDepts.map((d) => (
                      <button
                        key={d.code}
                        type="button"
                        onClick={() => {
                          setDepartment(d.code);
                          setDeptDropdownOpen(false);
                          setDeptSearch('');
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-[13px] cursor-pointer ${
                          department === d.code ? 'bg-[#FAE8E8] text-[#C05252] font-semibold' : 'hover:bg-[#FAF7F2]'
                        }`}
                      >
                        {lang === 'zh-TW' ? d.zh : d.en}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
                {t('auth.academicYear')}
              </label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value as AcademicYear)}
                className="w-full min-h-[46px] px-3.5 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[15px] text-[#1E1917]"
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y.value} value={y.value}>
                    {lang === 'zh-TW' ? y.zh : y.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
              {t('auth.email')}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('auth.emailPlaceholder')}
              className="w-full min-h-[46px] px-3.5 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[16px]"
            />
            {isValidDomain && (
              <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#33994D]">
                <Check className="w-3.5 h-3.5" />
                <span>{t('auth.emailValid')}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
                {t('auth.password')}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.passwordPlaceholder')}
                className="w-full min-h-[46px] px-3.5 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[16px]"
              />
            </div>
            <div>
              <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
                {t('auth.confirmPassword')}
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t('auth.confirmPasswordPlaceholder')}
                className="w-full min-h-[46px] px-3.5 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[16px]"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] flex items-start gap-2.5 text-[12px] text-[#6E665E]">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#736B63]" />
            <span>{t('auth.privacyNoteRegister')}</span>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF7F2] cursor-pointer">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#DF7373]"
            />
            <span className="text-[13px] text-[#1E1917]">{t('auth.agreeTerms')}</span>
          </label>

          {error && (
            <p className="text-[13px] font-medium text-[#B93838] bg-[#FDF1F1] px-3.5 py-2.5 rounded-xl">
              {error}
            </p>
          )}

          <PrimaryButton type="submit" fullWidth>
            <span>{t('auth.continue')}</span>
            <ArrowRight className="w-4 h-4" />
          </PrimaryButton>
        </form>
      </Card>

      <div className="mt-4 text-center">
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="text-[13px] font-semibold text-[#C05252] hover:underline cursor-pointer"
        >
          {t('auth.hasAccount')}
        </button>
      </div>
    </div>
  );
};

/** A3: Email Verification Page (/verify-email) */
export const VerifyEmailPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentUser, verifyCurrentUserEmailDemo, quickDemoMode, pushToast } = useApp();
  const { t } = useI18n();
  const [resent, setResent] = useState(false);

  const email = currentUser?.email || '111306000@nccu.edu.tw';

  const handleProceed = () => {
    verifyCurrentUserEmailDemo();
    navigate(quickDemoMode ? '/assessment/intro' : '/onboarding');
  };

  return (
    <div className="py-2">
      <PageHeader backTo="/login" backLabel={t('auth.login')} rightSlot={<LanguageSwitcher compact />} />
      <h1 className="text-[24px] font-bold text-[#1E1917] mb-5">{t('auth.verifyTitle')}</h1>

      <Card className="p-6 text-center">
        <div className="w-20 h-20 rounded-3xl bg-[#EAF7EE] text-[#33994D] flex items-center justify-center mx-auto mb-5 relative">
          <Mail className="w-9 h-9" />
          <CheckCircle2 className="w-7 h-7 fill-[#33994D] text-white absolute -top-2 -right-2" />
        </div>
        <h2 className="text-[20px] font-bold text-[#1E1917]">{t('auth.verifyHeading')}</h2>
        <p className="text-[14px] text-[#6E665E] mt-2 leading-relaxed">
          {t('auth.verifyDesc', { email })}
        </p>

        <div className="mt-6 text-left space-y-3 bg-[#FAF7F2] rounded-2xl p-4 border border-[#E8E2D8]">
          {[t('auth.verifyStep1'), t('auth.verifyStep2'), t('auth.verifyStep3')].map((step, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="w-6 h-6 rounded-full bg-[#FAE8E8] text-[#C05252] text-[12px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                {i + 1}
              </span>
              <span className="text-[13px] font-medium text-[#1E1917]">{step}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-3">
          <PrimaryButton fullWidth type="button" onClick={handleProceed}>
            <span>{t('auth.verifyProceed')}</span>
            <ArrowRight className="w-4 h-4" />
          </PrimaryButton>
          <SecondaryButton
            fullWidth
            type="button"
            onClick={() => {
              setResent(true);
              pushToast(t('auth.resentSuccess'), 'info');
            }}
          >
            {resent ? t('auth.resentSuccess') : t('auth.resendEmail')}
          </SecondaryButton>
        </div>
      </Card>
    </div>
  );
};
