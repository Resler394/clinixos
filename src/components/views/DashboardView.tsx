import React from 'react';
import {
  Users,
  UserPlus,
  Stethoscope,
  Wallet,
  Plus,
  FileText,
  CreditCard,
  ChevronRight,
} from 'lucide-react';
import {
  computeCashSummary,
  computeStatistics,
  formatCurrencyDA,
  formatDateFR,
  formatLongDateFR,
  getInitials,
} from '../../utils/clinicalLogic';
import type {
  Appointment,
  AppRoute,
  Consultation,
  Expense,
  Patient,
  Payment,
  UserRole,
} from '../../types/clinixos';
import { RevenueBarChart } from '../ui/Charts';

interface DashboardViewProps {
  role: UserRole;
  today: string;
  patients: Patient[];
  consultations: Consultation[];
  appointments: Appointment[];
  payments: Payment[];
  expenses: Expense[];
  onNavigate: (route: AppRoute) => void;
  onOpenNewPatient: () => void;
  onOpenNewConsultation: () => void;
  onOpenNewOrdonnance: () => void;
  onSelectPatient: (patientId: string) => void;
}

const AVATAR_COLORS = ['bg-[#DC2626]', 'bg-[#0891B2]', 'bg-[#2563EB]', 'bg-[#0D9488]', 'bg-[#7C3AED]'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  role,
  today,
  patients,
  consultations,
  appointments,
  payments,
  expenses,
  onNavigate,
  onOpenNewPatient,
  onOpenNewConsultation,
  onOpenNewOrdonnance,
  onSelectPatient,
}) => {
  const isDoctor = role === 'medecin';
  const todayConsultations = consultations.filter((c) => c.date === today);
  const todayAppointments = appointments.filter((a) => a.date === today && a.status !== 'annulé');
  const cashSummary = computeCashSummary(payments, expenses, today);

  const sevenDaysAgo = new Date(`${today}T12:00:00`);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const newLast7Days = patients.filter((p) => new Date(`${p.createdAt}T12:00:00`) >= sevenDaysAgo).length;

  const stats30 = computeStatistics(consultations, payments, patients, 30, today);
  const revenueSeries = stats30.dailySeries.map((d) => ({
    label: d.label,
    value: d.revenue,
    date: d.date,
  }));

  const recentConsultations = consultations.slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Tableau de bord
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          {formatLongDateFR(new Date(`${today}T12:00:00`))}
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
              {patients.length}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Patients suivis</div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
              {newLast7Days}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Nouveaux (7 j)</div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
              {isDoctor ? todayConsultations.length : todayAppointments.length}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isDoctor ? "Consultations aujourd'hui" : "RDV aujourd'hui"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-slate-900 dark:text-white">
              {formatCurrencyDA(cashSummary.totalRevenueDa)}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Chiffre d&apos;affaires du jour
            </div>
          </div>
        </div>
      </div>

      {/* Actions rapides */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3.5 text-sm font-semibold text-slate-900 dark:text-white">
          Actions rapides
        </h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenNewPatient}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Nouveau patient
          </button>

          {isDoctor && (
            <>
              <button
                type="button"
                onClick={onOpenNewConsultation}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Stethoscope className="h-3.5 w-3.5 text-slate-500" />
                Nouvelle consultation
              </button>
              <button
                type="button"
                onClick={onOpenNewOrdonnance}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <FileText className="h-3.5 w-3.5 text-slate-500" />
                Nouvelle ordonnance
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onNavigate('caisse')}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <CreditCard className="h-3.5 w-3.5 text-slate-500" />
            Encaisser
          </button>

          {!isDoctor && (
            <button
              type="button"
              onClick={() => onNavigate('queue')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              File d&apos;attente
            </button>
          )}
        </div>
      </div>

      {/* 2-Column Mid Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* RDV du jour */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">RDV du jour</h2>
              <p className="text-xs text-slate-400">
                {todayAppointments.length} rendez-vous
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planning')}
              className="text-xs font-medium text-[#2563EB] hover:underline dark:text-blue-400"
            >
              Voir le planning
            </button>
          </div>

          {todayAppointments.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Journée libre
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Aucun rendez-vous prévu aujourd&apos;hui.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {todayAppointments.slice(0, 5).map((appt) => (
                <button
                  key={appt.id}
                  type="button"
                  onClick={() => onNavigate('planning')}
                  className="flex w-full items-center justify-between py-3 text-left transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {appt.startTime}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {appt.patientName}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {appt.motif}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                      appt.status === 'confirmé'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : appt.status === 'en attente'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {appt.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Chiffre d'affaires — 30 jours */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-start justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Chiffre d&apos;affaires — 30 jours
              </h2>
              <p className="font-mono-tabular mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {formatCurrencyDA(stats30.totalRevenue)}
              </p>
            </div>
            {isDoctor && (
              <button
                type="button"
                onClick={() => onNavigate('statistics')}
                className="text-xs font-medium text-[#2563EB] hover:underline dark:text-blue-400"
              >
                Statistiques
              </button>
            )}
          </div>

          {stats30.totalRevenue === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                Aucune recette sur 30 jours
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Les encaissements de la caisse alimenteront ce graphique.
              </p>
            </div>
          ) : (
            <RevenueBarChart data={revenueSeries} height={190} barColor="#0D9488" />
          )}
        </div>
      </div>

      {/* Dernières consultations (Médecin only) */}
      {isDoctor && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Dernières consultations
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('consultations')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline dark:text-blue-400"
            >
              Tout voir
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentConsultations.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400">
              Aucune consultation enregistrée pour le moment.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {recentConsultations.map((c, idx) => {
                const parts = c.patientName.split(' ');
                const initials = getInitials(parts[1], parts[0]);
                const colorClass = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectPatient(c.patientId)}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 text-left transition-colors hover:border-slate-200 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:bg-slate-800"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${colorClass}`}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {c.patientName}
                      </div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {formatDateFR(c.date)} · {c.motif}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
