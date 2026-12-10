import React from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from 'recharts';
import { TeamRadarSummary } from '../../services/matchingEngine';
import { useI18n } from '../../i18n/I18nContext';

export const SkillRadarChart: React.FC<{ summary: TeamRadarSummary }> = ({ summary }) => {
  const { lang, t } = useI18n();

  const chartData = summary.data.map((d) => ({
    subject: lang === 'zh-TW' ? d.labelZh : d.labelEn,
    value: d.assessed && d.coverage !== null ? d.coverage : 0,
    assessed: d.assessed,
  }));

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-[15px] font-bold text-[#1E1917]">{t('teams.radarTitle')}</h3>
        {summary.overallCoverage !== null ? (
          <span className="px-3 py-1 rounded-full bg-[#FAE8E8] text-[#C05252] text-[12px] font-bold tabular-nums">
            {t('teams.radarOverall', { percent: summary.overallCoverage })}
          </span>
        ) : (
          <span className="px-3 py-1 rounded-full bg-[#F6EEE0] text-[#736B63] text-[12px] font-medium">
            {t('teams.radarNotAssessed')}
          </span>
        )}
      </div>

      <div className="w-full h-64">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="72%" data={chartData}>
            <PolarGrid stroke="#E8E2D8" />
            <PolarAngleAxis
              dataKey="subject"
              tick={{ fill: '#1E1917', fontSize: 12, fontWeight: 600 }}
            />
            <PolarRadiusAxis
              angle={45}
              domain={[0, 100]}
              tick={{ fill: '#736B63', fontSize: 10 }}
              tickCount={5}
            />
            <Radar
              name="Coverage"
              dataKey="value"
              stroke="#C05252"
              strokeWidth={2}
              fill="#F08B8B"
              fillOpacity={0.36}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
        {summary.data.map((d) => (
          <div key={d.category} className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D8] text-center">
            <p className="text-[11px] text-[#6E665E] font-medium truncate">
              {lang === 'zh-TW' ? d.labelZh : d.labelEn}
            </p>
            <p className="text-[15px] font-bold text-[#1E1917] tabular-nums mt-0.5">
              {d.assessed && d.coverage !== null ? `${d.coverage}%` : t('teams.radarNotAssessed')}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
