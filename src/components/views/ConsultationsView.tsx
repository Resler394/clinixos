import React, { useMemo, useState } from 'react';
import { Plus, Search, Stethoscope, Trash2, ChevronRight, ChevronLeft } from 'lucide-react';
import { calculateBMI, formatDateFR, getBMICategory } from '../../utils/clinicalLogic';
import type { Consultation, Patient } from '../../types/clinixos';
import { Modal } from '../ui/Modal';

interface ConsultationsViewProps {
  today: string;
  consultations: Consultation[];
  patients: Patient[];
  onCreateConsultation: (payload: Partial<Consultation>) => Promise<void>;
  onDeleteConsultation: (id: string) => Promise<void>;
  externalModalOpen: boolean;
  onCloseExternalModal: () => void;
}

export const ConsultationsView: React.FC<ConsultationsViewProps> = ({
  today,
  consultations,
  patients,
  onCreateConsultation,
  onDeleteConsultation,
  externalModalOpen,
  onCloseExternalModal,
}) => {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Consultation | null>(consultations[0] ?? null);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    patientId: patients[0]?.id ?? '',
    date: today,
    motif: 'Consultation générale',
    systolicBp: '120',
    diastolicBp: '80',
    weightKg: '75',
    heightCm: '175',
    temperatureC: '37',
    glycemiaGL: '1.10',
    heartRateBpm: '72',
    spo2Percent: '98',
    clinicalExam: '',
    diagnosis: '',
    conduct: '',
    notes: '',
  });

  const isWizardOpen = wizardOpen || externalModalOpen;

  const openWizard = () => {
    setStep(1);
    setError('');
    setForm({
      patientId: patients[0]?.id ?? '',
      date: today,
      motif: 'Consultation générale',
      systolicBp: '120',
      diastolicBp: '80',
      weightKg: '75',
      heightCm: '175',
      temperatureC: '37',
      glycemiaGL: '1.10',
      heartRateBpm: '72',
      spo2Percent: '98',
      clinicalExam: '',
      diagnosis: '',
      conduct: '',
      notes: '',
    });
    setWizardOpen(true);
  };

  const closeWizard = () => {
    setWizardOpen(false);
    onCloseExternalModal();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return consultations;
    return consultations.filter(
      (c) =>
        c.patientName.toLowerCase().includes(q) ||
        c.motif.toLowerCase().includes(q) ||
        c.diagnosis.toLowerCase().includes(q),
    );
  }, [consultations, search]);

  const liveBmi = calculateBMI(Number(form.weightKg), Number(form.heightCm));

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientId) {
      setError('Veuillez sélectionner un patient.');
      setStep(1);
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onCreateConsultation({
        patientId: form.patientId,
        date: form.date,
        motif: form.motif,
        systolicBp: form.systolicBp ? Number(form.systolicBp) : undefined,
        diastolicBp: form.diastolicBp ? Number(form.diastolicBp) : undefined,
        weightKg: form.weightKg ? Number(form.weightKg) : undefined,
        heightCm: form.heightCm ? Number(form.heightCm) : undefined,
        temperatureC: form.temperatureC ? Number(form.temperatureC) : undefined,
        glycemiaGL: form.glycemiaGL ? Number(form.glycemiaGL) : undefined,
        heartRateBpm: form.heartRateBpm ? Number(form.heartRateBpm) : undefined,
        spo2Percent: form.spo2Percent ? Number(form.spo2Percent) : undefined,
        clinicalExam: form.clinicalExam,
        diagnosis: form.diagnosis,
        conduct: form.conduct,
        notes: form.notes,
      });
      closeWizard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Consultations
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {filtered.length} consultation{filtered.length > 1 ? 's' : ''} archivée{filtered.length > 1 ? 's' : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={openWizard}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Nouvelle consultation
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 p-4 dark:border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher par patient, motif ou diagnostic..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">Aucune consultation.</p>
            ) : (
              filtered.map((c) => (
                <div
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className={`flex cursor-pointer items-center justify-between px-4 py-3.5 transition-colors ${
                    selected?.id === c.id
                      ? 'bg-blue-50/70 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {c.patientName}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {c.motif} · {c.diagnosis || 'Sans diagnostic'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-tabular text-xs font-medium text-slate-600 dark:text-slate-300">
                      {formatDateFR(c.date)}
                    </div>
                    {c.systolicBp && c.diastolicBp && (
                      <div className="font-mono-tabular text-[11px] text-slate-400">
                        TA {c.systolicBp}/{c.diastolicBp}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Consultation Detail Panel */}
        <div className="lg:col-span-5">
          {selected ? (
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {selected.patientName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDateFR(selected.date)} · {selected.motif}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteConsultation(selected.id)}
                  aria-label="Supprimer la consultation"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                <div>
                  <div className="text-[11px] text-slate-400">Tension</div>
                  <div className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                    {selected.systolicBp && selected.diastolicBp
                      ? `${selected.systolicBp}/${selected.diastolicBp}`
                      : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">IMC</div>
                  <div className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                    {selected.bmi ? `${selected.bmi} kg/m²` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Température</div>
                  <div className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                    {selected.temperatureC ? `${selected.temperatureC} °C` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Glycémie</div>
                  <div className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                    {selected.glycemiaGL ? `${selected.glycemiaGL} g/L` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">FC</div>
                  <div className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                    {selected.heartRateBpm ? `${selected.heartRateBpm} bpm` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">SpO₂</div>
                  <div className="font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                    {selected.spo2Percent ? `${selected.spo2Percent} %` : '—'}
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="font-semibold text-slate-500">Examen clinique</div>
                  <p className="mt-0.5 text-slate-800 dark:text-slate-200">
                    {selected.clinicalExam || '—'}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-500">Diagnostic</div>
                  <p className="mt-0.5 font-medium text-slate-900 dark:text-white">
                    {selected.diagnosis || '—'}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-slate-500">Conduite à tenir</div>
                  <p className="mt-0.5 text-slate-800 dark:text-slate-200">
                    {selected.conduct || '—'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200/80 bg-white p-10 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900">
              <Stethoscope className="mx-auto mb-2 h-6 w-6 text-slate-300" />
              Sélectionnez une consultation pour consulter les constantes et l&apos;examen clinique.
            </div>
          )}
        </div>
      </div>

      {/* 3-Step Consultation Wizard Modal (matching video 00:40) */}
      <Modal
        open={isWizardOpen}
        onClose={closeWizard}
        title="Nouvelle consultation"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleFinish} className="space-y-4">
          {/* Stepper Indicator */}
          <div className="flex items-center gap-4 border-b border-slate-100 pb-3 text-xs font-medium dark:border-slate-800">
            {[
              { n: 1, label: 'Patient' },
              { n: 2, label: 'Constantes' },
              { n: 3, label: 'Examen & conduite' },
            ].map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => setStep(s.n as 1 | 2 | 3)}
                className={`flex items-center gap-2 ${
                  step === s.n
                    ? 'font-semibold text-[#2563EB]'
                    : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                    step === s.n
                      ? 'bg-[#2563EB] text-white'
                      : step > s.n
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                  }`}
                >
                  {s.n}
                </span>
                <span>{s.label}</span>
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Patient *
                </label>
                <select
                  value={form.patientId}
                  onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.lastName} {p.firstName} ({p.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Date
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Motif
                  </label>
                  <input
                    type="text"
                    value={form.motif}
                    onChange={(e) => setForm({ ...form, motif: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Tension systolique
                  </label>
                  <input
                    type="number"
                    value={form.systolicBp}
                    onChange={(e) => setForm({ ...form, systolicBp: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <span className="text-[11px] text-slate-400">mmHg · 40 à 300</span>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Tension diastolique
                  </label>
                  <input
                    type="number"
                    value={form.diastolicBp}
                    onChange={(e) => setForm({ ...form, diastolicBp: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <span className="text-[11px] text-slate-400">mmHg · 40 à 300</span>
                </div>
              </div>

              {form.systolicBp && form.diastolicBp && (
                <div className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-[#2563EB] dark:bg-blue-950/50 dark:text-blue-300">
                  Tension artérielle : {form.systolicBp}/{form.diastolicBp} mmHg
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Poids (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.weightKg}
                    onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Taille (cm)
                  </label>
                  <input
                    type="number"
                    value={form.heightCm}
                    onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              {liveBmi && (
                <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  IMC calculé : {liveBmi} kg/m² ({getBMICategory(liveBmi)})
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Température (°C)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.temperatureC}
                    onChange={(e) => setForm({ ...form, temperatureC: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Glycémie (g/L)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.glycemiaGL}
                    onChange={(e) => setForm({ ...form, glycemiaGL: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Fréquence cardiaque (bpm)
                  </label>
                  <input
                    type="number"
                    value={form.heartRateBpm}
                    onChange={(e) => setForm({ ...form, heartRateBpm: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Saturation O₂ (%)
                  </label>
                  <input
                    type="number"
                    value={form.spo2Percent}
                    onChange={(e) => setForm({ ...form, spo2Percent: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Examen clinique
                </label>
                <textarea
                  rows={3}
                  value={form.clinicalExam}
                  onChange={(e) => setForm({ ...form, clinicalExam: e.target.value })}
                  placeholder="Observations cliniques, auscultation..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Diagnostic
                </label>
                <input
                  type="text"
                  value={form.diagnosis}
                  onChange={(e) => setForm({ ...form, diagnosis: e.target.value })}
                  placeholder="Diagnostic principal..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Conduite à tenir
                </label>
                <textarea
                  rows={2}
                  value={form.conduct}
                  onChange={(e) => setForm({ ...form, conduct: e.target.value })}
                  placeholder="Traitement, examens complémentaires, suivi..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={closeWizard}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Annuler
            </button>

            <div className="flex items-center gap-2">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Précédent
                </button>
              )}
              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Continuer
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Enregistrement...' : 'Enregistrer la consultation'}
                </button>
              )}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
