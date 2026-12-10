import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Globe,
  Sparkles,
  X,
  AlertCircle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { DISCType, Language, MatchResult } from '../../types';
import { DISC_ARCHETYPES } from '../../data/discQuestions';
import { useI18n } from '../../i18n/I18nContext';
import { ToastItem } from '../../context/AppContext';

export const LanguageSwitcher: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const options: Array<{ code: Language; label: string }> = [
    { code: 'zh-TW', label: '繁體中文' },
    { code: 'en-US', label: 'English' },
  ];

  const currentLabel = lang === 'zh-TW' ? '繁體中文' : 'English';

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Language"
        className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-full bg-[#F6EEE0] hover:bg-[#EFE4D2] border border-[#E8E2D8] text-[13px] font-medium text-[#1E1917] transition-colors cursor-pointer whitespace-nowrap"
      >
        <Globe className="w-4 h-4 text-[#6E665E]" />
        <span>{compact ? (lang === 'zh-TW' ? '中文' : 'EN') : currentLabel}</span>
        <ChevronDown className="w-3.5 h-3.5 text-[#6E665E]" />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-36 rounded-xl bg-white border border-[#E8E2D8] shadow-modal py-1 z-50 animate-modal-in">
          {options.map((opt) => (
            <button
              key={opt.code}
              type="button"
              onClick={() => {
                setLang(opt.code);
                setOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 text-[13px] text-left transition-colors cursor-pointer ${
                lang === opt.code
                  ? 'bg-[#FAE8E8] text-[#C05252] font-semibold'
                  : 'text-[#1E1917] hover:bg-[#FAF7F2]'
              }`}
            >
              <span>{opt.label}</span>
              {lang === opt.code && <Check className="w-4 h-4" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const PageHeader: React.FC<{
  title?: string;
  backTo?: string | number;
  backLabel?: string;
  rightSlot?: React.ReactNode;
}> = ({ title, backTo, backLabel, rightSlot }) => {
  const navigate = useNavigate();
  const { t } = useI18n();

  const handleBack = () => {
    if (typeof backTo === 'number') {
      navigate(backTo);
    } else if (typeof backTo === 'string') {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 mb-5 min-h-[44px]">
      <div className="flex items-center gap-3 min-w-0">
        {backTo !== undefined && (
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#F6EEE0] hover:bg-[#EDE3D2] text-[13px] font-semibold text-[#1E1917] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{backLabel || t('common.back')}</span>
          </button>
        )}
        {title && (
          <h1 className="text-[20px] sm:text-[22px] font-bold text-[#1E1917] truncate">
            {title}
          </h1>
        )}
      </div>
      {rightSlot && <div className="shrink-0 flex items-center gap-2">{rightSlot}</div>}
    </div>
  );
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  fullWidth?: boolean;
  loading?: boolean;
}

export const PrimaryButton: React.FC<ButtonProps> = ({
  children,
  fullWidth = false,
  loading = false,
  disabled,
  className = '',
  ...rest
}) => (
  <button
    disabled={disabled || loading}
    className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-[12px] bg-[#DF7373] hover:bg-[#D16262] active:bg-[#C05252] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-[14px] shadow-primary-btn transition-all cursor-pointer whitespace-nowrap ${
      fullWidth ? 'w-full' : ''
    } ${className}`}
    {...rest}
  >
    {loading ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : null}
    {children}
  </button>
);

export const SecondaryButton: React.FC<ButtonProps> = ({
  children,
  fullWidth = false,
  className = '',
  ...rest
}) => (
  <button
    className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-[12px] bg-white hover:bg-[#FAF7F2] active:bg-[#F6EEE0] border border-[#E8E2D8] disabled:opacity-50 disabled:cursor-not-allowed text-[#1E1917] font-semibold text-[14px] transition-colors cursor-pointer whitespace-nowrap ${
      fullWidth ? 'w-full' : ''
    } ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const SuccessButton: React.FC<ButtonProps> = ({
  children,
  fullWidth = false,
  className = '',
  ...rest
}) => (
  <button
    className={`inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-[12px] bg-[#33994D] hover:bg-[#2B8542] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-[14px] transition-colors cursor-pointer whitespace-nowrap ${
      fullWidth ? 'w-full' : ''
    } ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const DangerButton: React.FC<ButtonProps> = ({
  children,
  fullWidth = false,
  className = '',
  ...rest
}) => (
  <button
    className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-[12px] bg-[#FDF1F1] hover:bg-[#FCE3E3] border border-[#F2C6C6] text-[#B93838] font-semibold text-[14px] transition-colors cursor-pointer whitespace-nowrap ${
      fullWidth ? 'w-full' : ''
    } ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = '', onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white rounded-[16px] border border-[#E8E2D8]/80 shadow-card p-5 ${
      onClick ? 'cursor-pointer hover:border-[#F08B8B] transition-colors' : ''
    } ${className}`}
  >
    {children}
  </div>
);

export const SkillChip: React.FC<{
  label: string;
  selected?: boolean;
  onClick?: () => void;
  removable?: boolean;
  starred?: boolean;
  onStar?: (e: React.MouseEvent) => void;
  badgeText?: string;
}> = ({ label, selected = false, onClick, badgeText }) => {
  const interactive = Boolean(onClick);
  const baseClass = selected
    ? 'bg-[#FAE8E8] border-[#F08B8B] text-[#C05252] font-semibold'
    : 'bg-[#FAF7F2] border-[#E8E2D8] text-[#1E1917] font-medium hover:border-[#D5CBBF]';

  if (interactive) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full border text-[13px] transition-all cursor-pointer ${baseClass}`}
      >
        {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
        <span>{label}</span>
        {badgeText && (
          <span className="ml-1 text-[11px] px-1.5 py-0.5 rounded-full bg-white/80 text-[#C05252]">
            {badgeText}
          </span>
        )}
      </button>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[12px] ${baseClass}`}
    >
      {selected && <Check className="w-3 h-3 shrink-0" />}
      <span>{label}</span>
      {badgeText && <span className="text-[11px] opacity-80">· {badgeText}</span>}
    </span>
  );
};

export const DISCBadge: React.FC<{
  type: DISCType;
  showFullTitle?: boolean;
  size?: 'sm' | 'md';
}> = ({ type, showFullTitle = false, size = 'sm' }) => {
  const { lang } = useI18n();
  const meta = DISC_ARCHETYPES[type];
  const animal = lang === 'zh-TW' ? meta.animalZh : meta.animalEn;
  const title = lang === 'zh-TW' ? meta.titleZh : meta.titleEn;

  return (
    <span
      style={{ backgroundColor: meta.lightBg, color: meta.color }}
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap ${
        size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3.5 py-1.5 text-[13px]'
      }`}
    >
      <span aria-hidden="true">{meta.emoji}</span>
      <span>
        {type}-{animal}
        {showFullTitle ? ` · ${title}` : ''}
      </span>
    </span>
  );
};

export const MatchScoreBadge: React.FC<{ result: MatchResult }> = ({ result }) => {
  const { t } = useI18n();
  if (result.insufficientData || result.score === null) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F6EEE0] text-[#736B63] text-[12px] font-semibold tabular-nums whitespace-nowrap">
        {t('match.insufficient')}
      </span>
    );
  }
  const high = result.score >= 90;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-bold tabular-nums whitespace-nowrap ${
        high
          ? 'bg-[#FAE8E8] text-[#C05252]'
          : result.score >= 75
          ? 'bg-[#F5EDFC] text-[#6B28C7]'
          : 'bg-[#F6EEE0] text-[#6E665E]'
      }`}
    >
      {high && <Sparkles className="w-3.5 h-3.5" />}
      <span>{t('match.scoreLabel', { score: result.score })}</span>
    </span>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, children, maxWidthClass = 'max-w-lg' }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E1917]/45 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90dvh] overflow-y-auto bg-white rounded-[24px] shadow-modal p-6 animate-modal-in`}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-[18px] font-bold text-[#1E1917]">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 rounded-full bg-[#FAF7F2] hover:bg-[#F6EEE0] flex items-center justify-center text-[#6E665E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
};

export const ActionSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#1E1917]/45 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full sm:max-w-md max-h-[85dvh] flex flex-col bg-white rounded-t-[24px] sm:rounded-[24px] shadow-modal overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 pt-4 pb-3 border-b border-[#F1ECE4] shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-[#E8E2D8] mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[16px] font-bold text-[#1E1917]">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full bg-[#FAF7F2] hover:bg-[#F6EEE0] flex items-center justify-center text-[#6E665E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 pb-8 sm:pb-6">
          {children}
        </div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <Card className="text-center py-10 px-6 flex flex-col items-center">
    <div className="w-14 h-14 rounded-2xl bg-[#FAF7F2] border border-[#E8E2D8] flex items-center justify-center text-[#6E665E] mb-4">
      {icon}
    </div>
    <h3 className="text-[16px] font-bold text-[#1E1917] mb-1.5">{title}</h3>
    {description && <p className="text-[13px] text-[#6E665E] max-w-sm mb-5 leading-relaxed">{description}</p>}
    {action}
  </Card>
);

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: string;
  confirmLabel?: string;
  danger?: boolean;
}> = ({ open, onClose, onConfirm, title, body, confirmLabel, danger = false }) => {
  const { t } = useI18n();
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <p className="text-[14px] text-[#6E665E] leading-relaxed mb-6">{body}</p>
      <div className="flex items-center justify-end gap-3">
        <SecondaryButton type="button" onClick={onClose}>
          {t('common.cancel')}
        </SecondaryButton>
        {danger ? (
          <DangerButton
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel || t('common.confirm')}
          </DangerButton>
        ) : (
          <PrimaryButton
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel || t('common.confirm')}
          </PrimaryButton>
        )}
      </div>
    </Modal>
  );
};

export const ToastContainer: React.FC<{ toasts: ToastItem[]; onDismiss: (id: string) => void }> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[60] flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-[#E8E2D8] shadow-modal animate-modal-in"
        >
          {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-[#33994D] shrink-0" />}
          {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-[#B93838] shrink-0" />}
          {toast.type === 'info' && <Info className="w-5 h-5 text-[#2E73BF] shrink-0" />}
          <p className="text-[13px] font-medium text-[#1E1917] flex-1">{toast.message}</p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="text-[#736B63] hover:text-[#1E1917] p-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
