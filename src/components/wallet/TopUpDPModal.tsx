import React, { useState } from 'react';
import { Coins, CreditCard, ShieldCheck, Smartphone, Wallet } from 'lucide-react';
import { PrimaryButton, Modal } from '../ui/Primitives';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { DP_PER_TWD, MIN_TOPUP_TWD } from '../../services/battleEngine';

interface TopUpDPModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (addedDP: number, newBalance: number) => void;
  suggestedMinTwd?: number;
}

const PRESET_TWD_AMOUNTS = [30, 50, 100, 150];

export const TopUpDPModal: React.FC<TopUpDPModalProps> = ({
  open,
  onClose,
  onSuccess,
  suggestedMinTwd,
}) => {
  const { currentUser, topUpDP, pushToast } = useApp();
  const { t } = useI18n();

  const initialTwd = Math.max(MIN_TOPUP_TWD, suggestedMinTwd || MIN_TOPUP_TWD);
  const [amountInput, setAmountInput] = useState<string>(String(initialTwd));
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'linepay' | 'jko'>('card');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parsedTwd = Math.floor(Number(amountInput) || 0);
  const isValid = Number.isFinite(parsedTwd) && parsedTwd >= MIN_TOPUP_TWD;
  const dpPreview = isValid ? parsedTwd * DP_PER_TWD : 0;

  const methodOptions = [
    { id: 'card' as const, label: t('dp.topUpMethodCard'), icon: CreditCard },
    { id: 'linepay' as const, label: t('dp.topUpMethodLinePay'), icon: Smartphone },
    { id: 'jko' as const, label: t('dp.topUpMethodJko'), icon: Wallet },
  ];

  const handleConfirm = () => {
    if (!isValid) {
      setErrorMsg(t('dp.topUpMinError'));
      return;
    }
    const chosenMethod = methodOptions.find((m) => m.id === paymentMethod)?.label || t('dp.topUpMethodCard');
    const res = topUpDP(parsedTwd, chosenMethod);
    if (!res.ok || !res.data) {
      setErrorMsg(t(res.errorKey || 'dp.topUpMinError'));
      return;
    }
    setErrorMsg(null);
    pushToast(
      t('dp.topUpSuccess', { dp: res.data.addedDP, balance: res.data.newBalance }),
      'success'
    );
    onSuccess?.(res.data.addedDP, res.data.newBalance);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={t('dp.topUpTitle')} maxWidthClass="max-w-md">
      <div className="space-y-4">
        {/* Current balance + exchange rate banner */}
        <div className="bg-[#FAF7F2] border border-[#E6DFD3] rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-[#6B655E]">{t('dp.currentBalance')}</p>
            <p className="text-2xl font-extrabold text-[#2B2623] tabular-nums flex items-center gap-1.5">
              <Coins className="w-5 h-5 text-[#C87A14]" />
              {currentUser?.points ?? 0} DP
            </p>
          </div>
          <div className="w-full text-[12px] font-bold text-[#9A5B0C] bg-[#FBF2DF] border border-[#F2DCAD] px-3 py-1.5 rounded-xl text-center leading-snug whitespace-nowrap overflow-x-auto">
            {t('dp.topUpRateBadge')}
          </div>
        </div>

        <p className="text-xs text-[#6B655E] leading-relaxed">{t('dp.topUpSubtitle')}</p>

        {/* Preset TWD packs */}
        <div>
          <p className="text-xs font-bold text-[#2B2623] mb-2">{t('dp.topUpPresets')}</p>
          <div className="grid grid-cols-2 gap-2">
            {PRESET_TWD_AMOUNTS.map((twd) => {
              const selected = parsedTwd === twd;
              const dp = twd * DP_PER_TWD;
              return (
                <button
                  key={twd}
                  type="button"
                  onClick={() => {
                    setAmountInput(String(twd));
                    setErrorMsg(null);
                  }}
                  className={`rounded-2xl p-3 text-left border-2 transition-all cursor-pointer ${
                    selected
                      ? 'border-[#F08B8B] bg-[#FFF5F5]'
                      : 'border-[#E6DFD3] bg-white hover:border-[#F08B8B]/50'
                  }`}
                >
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-extrabold text-[#2B2623] tabular-nums">
                      +{dp} DP
                    </span>
                    <span className="text-xs font-bold text-[#C85A5A] tabular-nums">
                      NT${twd}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom NT$ amount */}
        <div>
          <label className="block text-xs font-bold text-[#2B2623] mb-1.5">
            {t('dp.topUpCustomLabel')}
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#6B655E]">
                NT$
              </span>
              <input
                type="number"
                min={MIN_TOPUP_TWD}
                step={10}
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setErrorMsg(null);
                }}
                className="w-full rounded-xl border border-[#E6DFD3] bg-white pl-12 pr-3 py-2.5 text-sm font-bold text-[#2B2623] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F08B8B]/40 focus:border-[#F08B8B]"
              />
            </div>
            <div className="bg-[#F6EEE0] rounded-xl px-3.5 py-2.5 text-right shrink-0">
              <p className="text-[10px] text-[#6B655E]">{t('dp.topUpWillReceive')}</p>
              <p className="text-sm font-extrabold text-[#2B2623] tabular-nums">
                +{dpPreview} DP
              </p>
            </div>
          </div>
          {!isValid && (
            <p className="text-xs text-[#C85A5A] font-medium mt-1.5">{t('dp.topUpMinError')}</p>
          )}
          {errorMsg && isValid && (
            <p className="text-xs text-[#C85A5A] font-medium mt-1.5">{errorMsg}</p>
          )}
        </div>

        {/* Payment method selector */}
        <div>
          <p className="text-xs font-bold text-[#2B2623] mb-2">{t('dp.topUpPaymentMethod')}</p>
          <div className="grid grid-cols-3 gap-2">
            {methodOptions.map((m) => {
              const Icon = m.icon;
              const active = paymentMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`rounded-xl p-2.5 border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    active
                      ? 'border-[#2B2623] bg-[#2B2623] text-white'
                      : 'border-[#E6DFD3] bg-white text-[#6B655E] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[11px] font-bold leading-tight">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-start gap-2 bg-[#F1F8F3] border border-[#CFE7D5] rounded-xl p-3 text-[11px] text-[#3B7A4B]">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{t('dp.topUpDemoNote')}</span>
        </div>

        <PrimaryButton
          type="button"
          fullWidth
          disabled={!isValid}
          onClick={handleConfirm}
        >
          {t('dp.topUpConfirmBtn', { twd: isValid ? parsedTwd : MIN_TOPUP_TWD, dp: isValid ? dpPreview : MIN_TOPUP_TWD * DP_PER_TWD })}
        </PrimaryButton>
      </div>
    </Modal>
  );
};
