import React, { useState } from 'react';
import { AlertTriangle, Plus, Trash2, Vote } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { isSensitiveDecisionTopic } from '../../services/battleEngine';
import { Modal, PrimaryButton, SecondaryButton } from '../ui/Primitives';

interface CreatePollModalProps {
  open: boolean;
  onClose: () => void;
  teamId: string;
}

const DEADLINE_CHOICES = [
  { minutes: 5, key: 'poll.deadline5m' },
  { minutes: 30, key: 'poll.deadline30m' },
  { minutes: 120, key: 'poll.deadline2h' },
  { minutes: 1440, key: 'poll.deadline24h' },
];

export const CreatePollModal: React.FC<CreatePollModalProps> = ({ open, onClose, teamId }) => {
  const { createDecisionPoll, pushToast } = useApp();
  const { t } = useI18n();

  const [topic, setTopic] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [deadlineMinutes, setDeadlineMinutes] = useState<number>(30);
  const [error, setError] = useState('');

  const sensitive = isSensitiveDecisionTopic(topic);

  const handleOptionChange = (idx: number, val: string) => {
    setOptions((prev) => prev.map((item, i) => (i === idx ? val : item)));
    setError('');
  };

  const handleAddOption = () => {
    if (options.length >= 5) return;
    setOptions((prev) => [...prev, '']);
  };

  const handleRemoveOption = (idx: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createDecisionPoll(teamId, {
      topic,
      options,
      deadlineMinutes,
    });
    if (!res.ok) {
      setError(t(res.errorKey || 'poll.errorMinOptions'));
      return;
    }
    setTopic('');
    setOptions(['', '']);
    setDeadlineMinutes(30);
    setError('');
    pushToast(t('poll.submitCreate'), 'success');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={t('poll.createTitle')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="dpoll-topic" className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
            {t('poll.topicLabel')}
          </label>
          <input
            id="dpoll-topic"
            type="text"
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setError('');
            }}
            placeholder={t('poll.topicPlaceholder')}
            className="w-full min-h-[44px] px-3.5 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[14px] text-[#1E1917]"
          />
        </div>

        {sensitive && (
          <div className="p-3 rounded-xl bg-[#FFF6EB] border border-[#F2D3A8] flex items-start gap-2.5 text-[12px] text-[#8A530B] leading-relaxed">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t('poll.sensitiveWarning')}</span>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-[13px] font-bold text-[#1E1917]">{t('poll.optionsLabel')}</label>
            {options.length < 5 && (
              <button
                type="button"
                onClick={handleAddOption}
                className="inline-flex items-center gap-1 text-[12px] font-bold text-[#C05252] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('poll.addOption')}
              </button>
            )}
          </div>
          {options.map((opt, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={opt}
                onChange={(e) => handleOptionChange(idx, e.target.value)}
                placeholder={t('poll.optionPlaceholder', { num: idx + 1 })}
                className="flex-1 min-h-[42px] px-3.5 rounded-[12px] bg-[#FAF7F2] border border-[#E8E2D8] focus:border-[#F08B8B] focus:outline-none text-[14px] text-[#1E1917]"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemoveOption(idx)}
                  aria-label="Remove option"
                  className="w-10 h-10 rounded-xl bg-[#FAF7F2] hover:bg-[#FDF1F1] text-[#736B63] hover:text-[#B93838] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div>
          <label className="block text-[13px] font-bold text-[#1E1917] mb-1.5">
            {t('poll.deadlineLabel')}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {DEADLINE_CHOICES.map((choice) => {
              const active = deadlineMinutes === choice.minutes;
              return (
                <button
                  key={choice.minutes}
                  type="button"
                  onClick={() => setDeadlineMinutes(choice.minutes)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-[12px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FAE8E8] border-[#F08B8B] text-[#C05252]'
                      : 'bg-[#FAF7F2] border-[#E8E2D8] text-[#6E665E] hover:bg-[#F6EEE0]'
                  }`}
                >
                  {t(choice.key)}
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-[12px] text-[#6E665E] leading-relaxed bg-[#FAF7F2] p-3 rounded-xl border border-[#E8E2D8]">
          {t('poll.privacyNotice')}
        </p>

        {error && (
          <p className="text-[13px] font-medium text-[#B93838] bg-[#FDF1F1] px-3.5 py-2 rounded-xl">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3 pt-1">
          <SecondaryButton type="button" onClick={onClose} className="flex-1">
            {t('common.cancel')}
          </SecondaryButton>
          <PrimaryButton type="submit" className="flex-1">
            <Vote className="w-4 h-4" />
            <span>{t('poll.submitCreate')}</span>
          </PrimaryButton>
        </div>
      </form>
    </Modal>
  );
};
