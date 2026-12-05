import React, { useEffect, useState } from 'react';
import {
  BellRing,
  Plus,
  Tv,
  RotateCcw,
  Stethoscope,
  CheckCircle2,
  X,
  Volume2,
} from 'lucide-react';
import {
  formatLongDateFR,
  selectCurrentCalledTicket,
  sortCalledTicketsByRecency,
} from '../../utils/clinicalLogic';
import type { ClinicSettings, Patient, QueueStatus, QueueTicket } from '../../types/clinixos';
import { Modal } from '../ui/Modal';

interface QueueViewProps {
  today: string;
  queue: QueueTicket[];
  patients: Patient[];
  settings: ClinicSettings;
  onCreateTicket: (payload: { patientId?: string; patientName: string; motif: string }) => Promise<void>;
  onUpdateStatus: (id: string, status: QueueStatus) => Promise<void>;
  onCallNext: () => Promise<void>;
}

function playDingSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.46);
  } catch {
    // ignore audio restrictions
  }
}

export const QueueView: React.FC<QueueViewProps> = ({
  today,
  queue,
  patients,
  settings,
  onCreateTicket,
  onUpdateStatus,
  onCallNext,
}) => {
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [tvOpen, setTvOpen] = useState(false);
  const [tvLang, setTvLang] = useState<'fr' | 'ar'>('fr');
  const [nowTime, setNowTime] = useState(() => {
    const n = new Date();
    return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
  });

  const [form, setForm] = useState({
    patientId: patients[0]?.id ?? '',
    patientName: patients[0] ? `${patients[0].lastName} ${patients[0].firstName}` : '',
    motif: 'Contrôle',
  });

  useEffect(() => {
    if (!tvOpen) return;
    const id = setInterval(() => {
      const n = new Date();
      setNowTime(`${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`);
    }, 15000);
    return () => clearInterval(id);
  }, [tvOpen]);

  const waiting = queue.filter((q) => q.status === 'en_attente');
  const called = sortCalledTicketsByRecency(queue.filter((q) => q.status === 'appele'));
  const inProgress = queue.filter((q) => q.status === 'en_cours');
  const finished = queue.filter((q) => q.status === 'termine');

  const nextWaiting = waiting[0];
  const currentCalled = selectCurrentCalledTicket(queue);

  const handleCallNext = async () => {
    await onCallNext();
    playDingSound();
  };

  const handleCallSingle = async (id: string, status: QueueStatus) => {
    await onUpdateStatus(id, status);
    if (status === 'appele') playDingSound();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientName.trim()) return;
    await onCreateTicket({
      patientId: form.patientId || undefined,
      patientName: form.patientName,
      motif: form.motif,
    });
    setNewModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header matching image_548c2f3c.png */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            File d&apos;attente
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatLongDateFR(new Date(`${today}T12:00:00`))}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!nextWaiting}
            onClick={handleCallNext}
            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
          >
            <BellRing className="h-3.5 w-3.5" />
            <span>Appeler le suivant</span>
            {nextWaiting && (
              <span className="rounded bg-blue-500/80 px-1.5 py-0.5 font-mono-tabular text-[11px]">
                {nextWaiting.ticketCode}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Plus className="h-4 w-4" />
            Nouveau ticket
          </button>

          <button
            type="button"
            onClick={() => setTvOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Tv className="h-3.5 w-3.5" />
            Écran TV
          </button>
        </div>
      </div>

      {/* Status Summary Bar */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="rounded-md bg-amber-50 px-2.5 py-1 font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
          En attente : <strong className="font-mono-tabular">{waiting.length}</strong>
        </span>
        <span className="rounded-md bg-blue-50 px-2.5 py-1 font-medium text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300">
          Appelé : <strong className="font-mono-tabular">{called.length}</strong>
        </span>
        <span className="rounded-md bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          En consultation : <strong className="font-mono-tabular">{inProgress.length}</strong>
        </span>
        <span className="text-slate-500 dark:text-slate-400">
          Terminés : <strong className="font-mono-tabular">{finished.length}</strong>
        </span>
        <span className="text-slate-500 dark:text-slate-400">
          Attente moyenne : <strong className="font-mono-tabular">6 min</strong>
        </span>
      </div>

      {/* 4-Column Kanban */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Column 1: En attente */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100">
            <span>En attente</span>
            <span className="font-mono-tabular text-slate-400">{waiting.length}</span>
          </div>
          <div className="space-y-2.5">
            {waiting.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">Aucun ticket</p>
            ) : (
              waiting.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="rounded-md bg-blue-50 px-2 py-1 font-mono-tabular text-xs font-bold text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300">
                      {t.ticketCode}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {t.patientName}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-slate-400">
                        Arrivé à {t.arrivedAt}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 text-[11px] text-slate-500">Motif : {t.motif}</div>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                      En attente
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCallSingle(t.id, 'appele')}
                        className="rounded-md bg-[#2563EB] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                      >
                        Appeler
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCallSingle(t.id, 'annule')}
                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-100 dark:border-slate-700"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: Appelé */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100">
            <span>Appelé</span>
            <span className="font-mono-tabular text-slate-400">{called.length}</span>
          </div>
          <div className="space-y-2.5">
            {called.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">Aucun ticket</p>
            ) : (
              called.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-blue-100 bg-blue-50/30 p-3 dark:border-blue-900/50 dark:bg-blue-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="rounded-md bg-blue-100 px-2 py-1 font-mono-tabular text-xs font-bold text-[#2563EB] dark:bg-blue-900/60 dark:text-blue-300">
                      {t.ticketCode}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {t.patientName}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-slate-400">
                        Appelé à {t.calledAt || t.arrivedAt}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 text-[11px] text-slate-500">Motif : {t.motif}</div>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCallSingle(t.id, 'appele')}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Rappeler
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCallSingle(t.id, 'en_cours')}
                      className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                    >
                      <Stethoscope className="h-3 w-3" />
                      Consulter
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCallSingle(t.id, 'annule')}
                      className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-100 dark:border-slate-700"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 3: En cours */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100">
            <span>En cours</span>
            <span className="font-mono-tabular text-slate-400">{inProgress.length}</span>
          </div>
          <div className="space-y-2.5">
            {inProgress.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">Aucun ticket</p>
            ) : (
              inProgress.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="rounded-md bg-emerald-100 px-2 py-1 font-mono-tabular text-xs font-bold text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                      {t.ticketCode}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {t.patientName}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-slate-400">
                        En consultation depuis {t.startedAt || t.arrivedAt}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleCallSingle(t.id, 'termine')}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      Terminer
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 4: Terminés */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100">
            <span>Terminés</span>
            <span className="font-mono-tabular text-slate-400">{finished.length}</span>
          </div>
          <div className="space-y-2.5">
            {finished.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">Aucun ticket</p>
            ) : (
              finished.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-slate-100 p-3 opacity-80 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-xs font-bold text-slate-600 dark:text-slate-300">
                      {t.ticketCode} · {t.patientName}
                    </span>
                    <span className="text-[11px] text-emerald-600">Terminé</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* New Ticket Modal */}
      <Modal
        open={newModalOpen}
        onClose={() => setNewModalOpen(false)}
        title="Nouveau ticket"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Patient</label>
            <select
              value={form.patientId}
              onChange={(e) => {
                const p = patients.find((pt) => pt.id === e.target.value);
                setForm({
                  ...form,
                  patientId: e.target.value,
                  patientName: p ? `${p.lastName} ${p.firstName}` : '',
                });
              }}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">Patient de passage (saisie libre)</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.lastName} {p.firstName} ({p.phone})
                </option>
              ))}
            </select>
          </div>
          {!form.patientId && (
            <div>
              <label className="mb-1 block text-xs font-medium">Nom du patient *</label>
              <input
                type="text"
                required
                value={form.patientName}
                onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium">Motif</label>
            <input
              type="text"
              value={form.motif}
              onChange={(e) => setForm({ ...form, motif: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setNewModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
            >
              Créer le ticket
            </button>
          </div>
        </form>
      </Modal>

      {/* Écran TV Fullscreen Overlay (matching video 00:18 — privacy-safe, NO patient names!) */}
      {tvOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Écran TV Salle d'attente"
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#090F1E] text-white"
        >
          {/* TV Header */}
          <div className="flex items-center justify-between border-b border-slate-800 px-8 py-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                  <path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6V4z" />
                </svg>
              </div>
              <div>
                <div className="font-display text-lg font-bold">{settings.clinicName}</div>
                <div className="text-xs text-slate-400">
                  {tvLang === 'ar' ? 'قاعة الانتظار' : "Salle d'attente"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-5">
              <div className="text-right">
                <div className="font-mono-tabular text-2xl font-bold">{nowTime}</div>
                <div className="text-xs text-slate-400">
                  {formatLongDateFR(new Date(`${today}T12:00:00`))}
                </div>
              </div>
              <button
                type="button"
                onClick={playDingSound}
                aria-label="Tester la sonnerie"
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800"
              >
                <Volume2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setTvLang((l) => (l === 'fr' ? 'ar' : 'fr'))}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                {tvLang === 'fr' ? 'العربية' : 'Français'}
              </button>
              <button
                type="button"
                onClick={() => setTvOpen(false)}
                aria-label="Fermer l'écran TV"
                className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* TV Main Content */}
          <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-8 py-10 lg:grid-cols-12">
            {/* Left: Current Called Ticket (NO NAME SHOWN) */}
            <div className="lg:col-span-7 flex flex-col items-center justify-center rounded-2xl border border-slate-800 bg-[#0F172A] p-12 text-center shadow-2xl">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-400">
                {tvLang === 'ar' ? 'التذكرة المناداة' : 'TICKET APPELÉ'}
              </div>
              <div className="my-6 font-mono-tabular text-8xl font-extrabold tracking-tight text-white">
                {currentCalled ? currentCalled.ticketCode : '—'}
              </div>
              <div className="rounded-full bg-[#B45309] px-6 py-2.5 text-sm font-semibold text-white">
                {tvLang === 'ar'
                  ? 'يرجى التوجه إلى مكتب الطبيب'
                  : 'Veuillez vous présenter au cabinet'}
              </div>
            </div>

            {/* Right: Upcoming Tickets */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0F172A] p-6">
              <div className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-400">
                {tvLang === 'ar' ? 'التذاكر القادمة' : 'TICKETS SUIVANTS'}
              </div>
              <div className="space-y-3">
                {waiting.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500">
                    {tvLang === 'ar' ? 'لا توجد تذاكر في الانتظار' : 'Aucun ticket en attente'}
                  </div>
                ) : (
                  waiting.slice(0, 5).map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-5 py-4"
                    >
                      <span className="font-mono-tabular text-2xl font-bold text-white">
                        {t.ticketCode}
                      </span>
                      <span className="rounded-md bg-slate-800 px-3 py-1 text-xs font-semibold uppercase text-slate-300">
                        {tvLang === 'ar' ? 'التالي' : 'SUIVANT'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* TV Footer */}
          <div className="border-t border-slate-800 bg-slate-950/60 px-8 py-3.5 text-center text-xs text-slate-400">
            {tvLang === 'ar'
              ? 'يرجى إحضار بطاقة الشفاء والوصفات الطبية السابقة · شكراً لانتظاركم'
              : "Pensez à apporter votre carte CHIFA et vos anciennes ordonnances · Merci de patienter jusqu'à l'appel de votre numéro."}
          </div>
        </div>
      )}
    </div>
  );
};
