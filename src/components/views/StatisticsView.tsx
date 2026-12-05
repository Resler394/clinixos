import React, { useMemo, useState } from 'react';
import { Stethoscope, Banknote, UserPlus, TrendingUp, Download } from 'lucide-react';
import {
  buildCsvExport,
  computeStatistics,
  formatCurrencyDA,
  formatDateFR,
} from '../../utils/clinicalLogic';
import type { Consultation, Patient, Payment } from '../../types/clinixos';
import { AreaLineChart, GenderDonutChart, RevenueBarChart } from '../ui/Charts';

interface StatisticsViewProps {
  today: string;
  consultations: Consultation[];
  payments: Payment[];
  patients: Patient[];
}

export const StatisticsView: React.FC<StatisticsViewProps> = ({
  today,
  consultations,
  payments,
  patients,
}) => {
  const [rangeDays, setRangeDays] = useState<7 | 30 | 365>(30);

  const stats = useMemo(
    () => computeStatistics(consultations, payments, patients, rangeDays, today),
    [consultations, payments, patients, rangeDays, today],
  );

  const startDate = useMemo(() => {
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() - (rangeDays - 1));
    return d.toISOString().slice(0, 10);
  }, [today, rangeDays]);

  const downloadSeriesCsv = (metric: 'revenue' | 'consultations' | 'newPatients') => {
    const labelMap = {
      revenue: ['Date', 'Recettes (DA)'],
      consultations: ['Date', 'Consultations'],
      newPatients: ['Date', 'Nouveaux patients'],
    };
    const csv = buildCsvExport(
      labelMap[metric],
      stats.dailySeries.map((d) => [d.date, d[metric]]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clinixos-${metric}-${rangeDays}j.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header matching image_d77c6144.png */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Statistiques
          </h1>
          <p className="font-mono-tabular mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {formatDateFR(startDate)} — {formatDateFR(today)}
          </p>
        </div>

        <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
          {[
            { days: 7 as const, label: '7 jours' },
            { days: 30 as const, label: '30 jours' },
            { days: 365 as const, label: '12 mois' },
          ].map((opt) => (
            <button
              key={opt.days}
              type="button"
              onClick={() => setRangeDays(opt.days)}
              className={`rounded-md px-3 py-1.5 font-semibold transition-colors ${
                rangeDays === opt.days
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-950/60">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
              {stats.totalConsultations}
            </div>
            <div className="text-xs text-slate-500">Consultations</div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60">
            <Banknote className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
              {formatCurrencyDA(stats.totalRevenue)}
            </div>
            <div className="text-xs text-slate-500">Recettes</div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
              {stats.newPatientsCount}
            </div>
            <div className="text-xs text-slate-500">Nouveaux patients</div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
              {formatCurrencyDA(stats.avgTicket)}
            </div>
            <div className="text-xs text-slate-500">Ticket moyen</div>
          </div>
        </div>
      </div>

      {/* 4 Charts Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recettes</h2>
              <p className="text-xs text-slate-400">Par jour, en dinars</p>
            </div>
            <button
              type="button"
              onClick={() => downloadSeriesCsv('revenue')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          </div>
          <AreaLineChart
            data={stats.dailySeries.map((d) => ({
              label: d.label,
              value: d.revenue,
              date: d.date,
            }))}
          />
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Consultations
              </h2>
              <p className="text-xs text-slate-400">Par jour</p>
            </div>
            <button
              type="button"
              onClick={() => downloadSeriesCsv('consultations')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          </div>
          <RevenueBarChart
            data={stats.dailySeries.map((d) => ({
              label: d.label,
              value: d.consultations,
              date: d.date,
            }))}
            barColor="#0D9488"
            isCurrency={false}
          />
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Nouveaux patients
              </h2>
              <p className="text-xs text-slate-400">Par jour</p>
            </div>
            <button
              type="button"
              onClick={() => downloadSeriesCsv('newPatients')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          </div>
          <RevenueBarChart
            data={stats.dailySeries.map((d) => ({
              label: d.label,
              value: d.newPatients,
              date: d.date,
            }))}
            barColor="#0D9488"
            isCurrency={false}
          />
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Répartition par sexe
            </h2>
            <p className="text-xs text-slate-400">Tous les patients</p>
          </div>
          <GenderDonutChart menCount={stats.menCount} womenCount={stats.womenCount} />
        </div>
      </div>
    </div>
  );
};
