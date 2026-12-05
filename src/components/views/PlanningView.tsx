import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  X,
  Clock,
  Wallet,
} from 'lucide-react';
import { formatDateFR } from '../../utils/clinicalLogic';
import type {
  Appointment,
  AppointmentMotif,
  AppointmentStatus,
  Patient,
} from '../../types/clinixos';
import { Modal } from '../ui/Modal';

interface PlanningViewProps {
  today: string;
  appointments: Appointment[];
  patients: Patient[];
  motifs: AppointmentMotif[];
  onCreateAppointment: (payload: Partial<Appointment>) => Promise<void>;
  onUpdateAppointment: (id: string, payload: Partial<Appointment>) => Promise<void>;
  onDeleteAppointment: (id: string) => Promise<void>;
  onSendToQueue: (appt: Appointment) => Promise<void>;
  onGoToCaisse: () => void;
}

const HOURS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
const DAY_SHORT = ['DIM', 'LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM'];

function addDays(iso: string, delta: number): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + delta);
  return d.toISOString().slice(0, 10);
}

function getWeekStart(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  const day = d.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

export const PlanningView: React.FC<PlanningViewProps> = ({
  today,
  appointments,
  patients,
  motifs,
  onCreateAppointment,
  onUpdateAppointment,
  onDeleteAppointment,
  onSendToQueue,
  onGoToCaisse,
}) => {
  const [viewMode, setViewMode] = useState<'jour' | '7jours' | 'mois'>('7jours');
  const [anchorDate, setAnchorDate] = useState<string>(today);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);

  const [form, setForm] = useState({
    patientId: patients[0]?.id ?? '',
    patientName: patients[0] ? `${patients[0].lastName} ${patients[0].firstName}` : '',
    patientPhone: patients[0]?.phone ?? '',
    date: today,
    startTime: '09:00',
    durationMin: 30,
    motif: motifs[0]?.label ?? 'Consultation générale',
    status: 'planifié' as AppointmentStatus,
    notes: '',
  });

  const weekStart = getWeekStart(anchorDate);
  const daysToShow = useMemo(() => {
    if (viewMode === 'jour') return [anchorDate];
    if (viewMode === '7jours') return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
    return Array.from({ length: 28 }, (_, i) => addDays(weekStart, i));
  }, [viewMode, anchorDate, weekStart]);

  const todayQueueAppts = appointments.filter((a) => a.date === today && a.status !== 'annulé');
  const pendingCount = appointments.filter((a) => a.status === 'en attente' || a.status === 'planifié').length;

  const openNewModal = (date: string, time = '09:00') => {
    const firstP = patients[0];
    setForm({
      patientId: firstP?.id ?? '',
      patientName: firstP ? `${firstP.lastName} ${firstP.firstName}` : '',
      patientPhone: firstP?.phone ?? '',
      date,
      startTime: time,
      durationMin: 30,
      motif: motifs[0]?.label ?? 'Consultation générale',
      status: 'planifié',
      notes: '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientName.trim()) return;
    await onCreateAppointment(form);
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Planning
          </h1>
          <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            {pendingCount} en attente
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('jour')}
              className={`rounded-md px-3 py-1.5 font-medium ${
                viewMode === 'jour'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Jour
            </button>
            <button
              type="button"
              onClick={() => setViewMode('7jours')}
              className={`rounded-md px-3 py-1.5 font-medium ${
                viewMode === '7jours'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              7 jours
            </button>
            <button
              type="button"
              onClick={() => setViewMode('mois')}
              className={`rounded-md px-3 py-1.5 font-medium ${
                viewMode === 'mois'
                  ? 'bg-[#2563EB] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Mois
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAnchorDate(today)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Aujourd&apos;hui
          </button>

          <button
            type="button"
            onClick={() => openNewModal(anchorDate, '09:00')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Nouveau RDV
          </button>
        </div>
      </div>

      {/* Period Navigation Bar */}
      <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAnchorDate((d) => addDays(d, viewMode === 'jour' ? -1 : -7))}
            aria-label="Période précédente"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-mono-tabular text-xs font-semibold text-slate-800 dark:text-slate-200">
            {viewMode === 'jour'
              ? formatDateFR(anchorDate)
              : `${formatDateFR(daysToShow[0])} - ${formatDateFR(daysToShow[daysToShow.length - 1])}`}
          </span>
          <button
            type="button"
            onClick={() => setAnchorDate((d) => addDays(d, viewMode === 'jour' ? 1 : 7))}
            aria-label="Période suivante"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <span className="text-[11px] text-slate-400">
          Cliquez sur un créneau vide pour planifier un rendez-vous
        </span>
      </div>

      {/* Calendar + File du jour Sidebar */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-9 rounded-xl border border-slate-200/80 bg-white shadow-xs overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          {viewMode === 'mois' ? (
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800">
              {daysToShow.map((dStr) => {
                const dayAppts = appointments.filter((a) => a.date === dStr && a.status !== 'annulé');
                const isToday = dStr === today;
                return (
                  <div
                    key={dStr}
                    onClick={() => openNewModal(dStr, '09:00')}
                    className="min-h-[96px] cursor-pointer p-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <div
                      className={`mb-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                        isToday ? 'bg-[#2563EB] text-white' : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {Number(dStr.slice(8, 10))}
                    </div>
                    <div className="space-y-1">
                      {dayAppts.slice(0, 3).map((a) => (
                        <div
                          key={a.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAppt(a);
                          }}
                          className="truncate rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300"
                        >
                          {a.startTime} {a.patientName}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                {/* Day Header */}
                <div
                  className="grid border-b border-slate-100 dark:border-slate-800"
                  style={{
                    gridTemplateColumns: `64px repeat(${daysToShow.length}, minmax(0, 1fr))`,
                  }}
                >
                  <div className="p-2" />
                  {daysToShow.map((dStr) => {
                    const dObj = new Date(`${dStr}T12:00:00`);
                    const isToday = dStr === today;
                    const dayCount = appointments.filter(
                      (a) => a.date === dStr && a.status !== 'annulé',
                    ).length;
                    return (
                      <div
                        key={dStr}
                        className="border-l border-slate-100 py-2.5 text-center dark:border-slate-800"
                      >
                        <div className="text-[10px] font-semibold text-slate-400">
                          {DAY_SHORT[dObj.getDay()]}
                        </div>
                        <div
                          className={`mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                            isToday
                              ? 'bg-[#2563EB] text-white'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {dObj.getDate()}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-400">
                          {dayCount > 0 ? `${dayCount} RDV` : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Time Slots */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      className="grid min-h-[54px]"
                      style={{
                        gridTemplateColumns: `64px repeat(${daysToShow.length}, minmax(0, 1fr))`,
                      }}
                    >
                      <div className="px-2 py-2 text-right font-mono-tabular text-[11px] text-slate-400">
                        {hour}
                      </div>
                      {daysToShow.map((dStr) => {
                        const slotAppts = appointments.filter(
                          (a) =>
                            a.date === dStr &&
                            a.startTime.slice(0, 2) === hour.slice(0, 2) &&
                            a.status !== 'annulé',
                        );
                        return (
                          <div
                            key={`${dStr}-${hour}`}
                            onClick={() => openNewModal(dStr, hour)}
                            className="cursor-pointer border-l border-slate-100 p-1 transition-colors hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/30"
                          >
                            {slotAppts.map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedAppt(a);
                                }}
                                className={`mb-1 block w-full rounded-md border px-2 py-1 text-left text-[11px] transition-colors ${
                                  a.status === 'confirmé'
                                    ? 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200'
                                    : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                                }`}
                              >
                                <div className="font-mono-tabular font-semibold">
                                  {a.startTime} · {a.patientName}
                                </div>
                                <div className="truncate text-[10px] opacity-80">{a.motif}</div>
                              </button>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right File du jour sidebar */}
        <div className="xl:col-span-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">File du jour</h2>
              <p className="text-[11px] text-slate-400">
                {todayQueueAppts.length} rendez-vous
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {todayQueueAppts.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">Aucun RDV aujourd&apos;hui.</p>
            ) : (
              todayQueueAppts.map((a) => (
                <div
                  key={a.id}
                  className="rounded-lg border border-slate-100 p-3 text-xs dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {a.startTime}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        a.status === 'confirmé'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                  <div className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                    {a.patientName}
                  </div>
                  <div className="text-[11px] text-slate-500">{a.motif}</div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {!a.paid && (
                      <button
                        type="button"
                        onClick={onGoToCaisse}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                      >
                        <Wallet className="h-3 w-3" />
                        Encaisser
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSendToQueue(a)}
                      className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-[#2563EB] hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
                    >
                      <Clock className="h-3 w-3" />
                      File d&apos;attente
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Create Appointment Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nouveau rendez-vous"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Patient</label>
            <select
              value={form.patientId}
              onChange={(e) => {
                const p = patients.find((pt) => pt.id === e.target.value);
                setForm({
                  ...form,
                  patientId: e.target.value,
                  patientName: p ? `${p.lastName} ${p.firstName}` : form.patientName,
                  patientPhone: p?.phone ?? '',
                });
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">Saisie libre...</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.lastName} {p.firstName} ({p.phone})
                </option>
              ))}
            </select>
          </div>
          {!form.patientId && (
            <div>
              <label className="mb-1 block text-xs font-medium">Nom complet *</label>
              <input
                type="text"
                required
                value={form.patientName}
                onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Heure *</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Motif</label>
              <select
                value={form.motif}
                onChange={(e) => setForm({ ...form, motif: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {motifs.map((m) => (
                  <option key={m.id} value={m.label}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Statut</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as AppointmentStatus })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="planifié">Planifié</option>
                <option value="confirmé">Confirmé</option>
                <option value="en attente">En attente</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              Planifier
            </button>
          </div>
        </form>
      </Modal>

      {/* Appointment Actions Modal */}
      <Modal
        open={Boolean(selectedAppt)}
        onClose={() => setSelectedAppt(null)}
        title={selectedAppt ? `RDV — ${selectedAppt.patientName}` : ''}
        maxWidthClass="max-w-md"
      >
        {selectedAppt && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
              <div className="font-mono-tabular font-semibold">
                {formatDateFR(selectedAppt.date)} à {selectedAppt.startTime}
              </div>
              <div className="mt-1 text-slate-500">{selectedAppt.motif}</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onUpdateAppointment(selectedAppt.id, { status: 'confirmé' });
                  setSelectedAppt(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white"
              >
                <Check className="h-3.5 w-3.5" />
                Confirmer
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onSendToQueue(selectedAppt);
                  setSelectedAppt(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-2 font-semibold text-white"
              >
                <Clock className="h-3.5 w-3.5" />
                Envoyer en file d&apos;attente
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteAppointment(selectedAppt.id);
                  setSelectedAppt(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 font-semibold text-rose-600 hover:bg-rose-50"
              >
                <X className="h-3.5 w-3.5" />
                Annuler le RDV
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
