import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Printer,
  Save,
  Trash2,
  FileText,
  BookOpen,
  Edit3,
} from 'lucide-react';
import { calculateAge, formatDateFR, formatOrdonnancePreviewLine } from '../../utils/clinicalLogic';
import type {
  ClinicSettings,
  Medication,
  Ordonnance,
  OrdonnanceItem,
  Patient,
  PosologyTemplate,
} from '../../types/clinixos';

interface OrdonnancesViewProps {
  today: string;
  ordonnances: Ordonnance[];
  patients: Patient[];
  medications: Medication[];
  posologies: PosologyTemplate[];
  settings: ClinicSettings;
  onCreateOrdonnance: (payload: Partial<Ordonnance>) => Promise<void>;
  onUpdateOrdonnance: (id: string, payload: Partial<Ordonnance>) => Promise<void>;
  onDeleteOrdonnance: (id: string) => Promise<void>;
  initialEditorOpen?: boolean;
  onConsumeInitialEditor?: () => void;
}

const PRESET_DURATIONS = ['3 jours', '5 jours', '7 jours', '10 jours', '14 jours', '1 mois', '3 mois'];

const PRESET_MODELS: Array<{ name: string; items: Omit<OrdonnanceItem, 'id'>[] }> = [
  {
    name: 'Syndrome grippal standard',
    items: [
      {
        medicationName: 'DOLIPRANE 1000 MG',
        dci: 'PARACETAMOL',
        isFreeText: false,
        dosage: '1000 mg',
        duration: '5 jours',
        renewals: 0,
        qsp: '1 boîte',
        posology: '1 cp matin et soir',
      },
      {
        medicationName: 'MAXILASE MAUX DE GORGE',
        dci: 'ALPHA-AMYLASE',
        isFreeText: false,
        dosage: '3000 U',
        duration: '5 jours',
        renewals: 0,
        qsp: '1 boîte',
        posology: '1 cp toutes les 8 heures',
      },
    ],
  },
  {
    name: 'Angine bactérienne',
    items: [
      {
        medicationName: 'AMOXYPEN 1G',
        dci: 'AMOXICILLINE',
        isFreeText: false,
        dosage: '1 g',
        duration: '7 jours',
        renewals: 0,
        qsp: '1 boîte',
        posology: '1 cp matin et soir',
      },
      {
        medicationName: 'DOLIPRANE 500 MG',
        dci: 'PARACETAMOL',
        isFreeText: false,
        dosage: '500 mg',
        duration: '5 jours',
        renewals: 0,
        qsp: '1 boîte',
        posology: '1 cp toutes les 8 heures',
      },
    ],
  },
];

export const OrdonnancesView: React.FC<OrdonnancesViewProps> = ({
  today,
  ordonnances,
  patients,
  medications,
  posologies,
  settings,
  onCreateOrdonnance,
  onUpdateOrdonnance,
  onDeleteOrdonnance,
  initialEditorOpen = false,
  onConsumeInitialEditor,
}) => {
  const [editorMode, setEditorMode] = useState<'list' | 'create' | 'edit'>(
    initialEditorOpen ? 'create' : 'list',
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [patientId, setPatientId] = useState<string>(patients[0]?.id ?? '');
  const [date, setDate] = useState<string>(today);
  const [type, setType] = useState<Ordonnance['type']>('Ordonnance standard');
  const [notes, setNotes] = useState<string>('');
  const [items, setItems] = useState<OrdonnanceItem[]>([
    {
      id: 'item-1',
      medicationName: 'DOLIPRANE 500 MG',
      dci: 'PARACETAMOL',
      isFreeText: false,
      dosage: '500mg',
      duration: '7 jours',
      renewals: 0,
      qsp: '1 boîte',
      posology: '1 comprimé matin et soir',
    },
  ]);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (initialEditorOpen) {
      setEditorMode('create');
      setEditingId(null);
      setPatientId(patients[0]?.id ?? '');
      setDate(today);
      onConsumeInitialEditor?.();
    }
  }, [initialEditorOpen, patients, today, onConsumeInitialEditor]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === patientId) ?? patients[0] ?? null,
    [patients, patientId],
  );

  const openNew = () => {
    setEditingId(null);
    setPatientId(patients[0]?.id ?? '');
    setDate(today);
    setType('Ordonnance standard');
    setNotes('');
    setItems([
      {
        id: `item-${Date.now()}`,
        medicationName: 'DOLIPRANE 500 MG',
        dci: 'PARACETAMOL',
        isFreeText: false,
        dosage: '500mg',
        duration: '7 jours',
        renewals: 0,
        qsp: '1 boîte',
        posology: '1 comprimé matin et soir',
      },
    ]);
    setError('');
    setEditorMode('create');
  };

  const openEdit = (ord: Ordonnance) => {
    setEditingId(ord.id);
    setPatientId(ord.patientId);
    setDate(ord.date);
    setType(ord.type);
    setNotes(ord.notes ?? '');
    setItems(ord.items.map((it) => ({ ...it })));
    setError('');
    setEditorMode('edit');
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${prev.length}`,
        medicationName: '',
        isFreeText: false,
        dosage: '',
        duration: '7 jours',
        renewals: 0,
        qsp: '1 boîte',
        posology: posologies[0]?.label ?? '1 cp matin et soir',
      },
    ]);
  };

  const updateItem = (idx: number, patch: Partial<OrdonnanceItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    const validItems = items.filter((it) => it.medicationName.trim().length > 0);
    if (!patientId || validItems.length === 0) {
      setError('Sélectionnez un patient et renseignez au moins un médicament.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editorMode === 'edit' && editingId) {
        await onUpdateOrdonnance(editingId, { patientId, date, type, items: validItems, notes });
      } else {
        await onCreateOrdonnance({ patientId, date, type, items: validItems, notes });
      }
      setEditorMode('list');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  if (editorMode === 'list') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Ordonnances
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ordonnances.length} ordonnance{ordonnances.length > 1 ? 's' : ''} enregistrée{ordonnances.length > 1 ? 's' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Nouvelle ordonnance
          </button>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {ordonnances.length === 0 ? (
            <div className="py-14 text-center">
              <FileText className="mx-auto mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm text-slate-500">Aucune ordonnance créée.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {ordonnances.map((ord) => (
                <div
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {ord.patientName}
                      </span>
                      <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300">
                        {ord.type}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {formatDateFR(ord.date)} · {ord.items.map((i) => i.medicationName).join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(ord)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Modifier / Aperçu A5
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteOrdonnance(ord.id)}
                      aria-label="Supprimer l'ordonnance"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  const patientAge = selectedPatient ? calculateAge(selectedPatient.birthDate) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEditorMode('list')}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour
          </button>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {editorMode === 'edit' ? "Modifier l'ordonnance" : 'Nouvelle ordonnance'}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimer A5
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Split Layout matching image_0999e89b.png */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Form */}
        <div className="space-y-4 xl:col-span-7">
          {/* Patient & Type */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Patient &amp; type
              </h2>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as Ordonnance['type'])}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="Ordonnance standard">Ordonnance standard</option>
                <option value="Ordonnance chronique">Ordonnance chronique</option>
                <option value="Ordonnance pédiatrique">Ordonnance pédiatrique</option>
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Patient *
                </label>
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full rounded-lg border border-blue-200 bg-blue-50/40 px-3 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.lastName} {p.firstName} · {p.phone}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Médicaments */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Médicaments</h2>
                <p className="text-[11px] text-slate-400">Référentiel ou saisie libre</p>
              </div>
              <div className="relative flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModelMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Modèle
                </button>
                {modelMenuOpen && (
                  <div className="absolute right-0 top-full z-20 mt-1 w-60 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800">
                    {PRESET_MODELS.map((m) => (
                      <button
                        key={m.name}
                        type="button"
                        onClick={() => {
                          setItems(
                            m.items.map((it, idx) => ({ ...it, id: `mdl-${Date.now()}-${idx}` })),
                          );
                          setModelMenuOpen(false);
                        }}
                        className="block w-full rounded-md px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {items.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200/80 p-4 space-y-3 dark:border-slate-700"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">Médicament {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    aria-label={`Retirer médicament ${idx + 1}`}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {item.isFreeText ? (
                    <input
                      type="text"
                      value={item.medicationName}
                      onChange={(e) => updateItem(idx, { medicationName: e.target.value })}
                      placeholder="Saisie libre du médicament..."
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  ) : (
                    <select
                      value={item.medicationName}
                      onChange={(e) => {
                        const med = medications.find((m) => m.commercialName === e.target.value);
                        updateItem(idx, {
                          medicationName: e.target.value,
                          dci: med?.dci ?? '',
                          dosage: med?.dosage ?? item.dosage,
                        });
                      }}
                      className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="">Choisir un médicament ANPP...</option>
                      {!medications.some((m) => m.commercialName === item.medicationName) &&
                        item.medicationName && (
                          <option value={item.medicationName}>{item.medicationName}</option>
                        )}
                      {medications.map((m) => (
                        <option key={m.id} value={m.commercialName}>
                          {m.commercialName} ({m.dci})
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() => updateItem(idx, { isFreeText: !item.isFreeText })}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                      item.isFreeText
                        ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] dark:bg-blue-950/60'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Libre
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-500">Dosage</label>
                    <input
                      type="text"
                      value={item.dosage}
                      onChange={(e) => updateItem(idx, { dosage: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-500">Durée</label>
                    <input
                      type="text"
                      value={item.duration}
                      onChange={(e) => updateItem(idx, { duration: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-500">Renouv.</label>
                    <input
                      type="number"
                      min={0}
                      value={item.renewals}
                      onChange={(e) => updateItem(idx, { renewals: Number(e.target.value) || 0 })}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-500">QSP</label>
                    <input
                      type="text"
                      value={item.qsp}
                      onChange={(e) => updateItem(idx, { qsp: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-500">Posologie</label>
                    <input
                      type="text"
                      value={item.posology}
                      onChange={(e) => updateItem(idx, { posology: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-500">
                      Posologie prédéfinie
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) updateItem(idx, { posology: e.target.value });
                      }}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="">Choisir...</option>
                      {posologies.map((p) => (
                        <option key={p.id} value={p.label}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-500">
                      Durée prédéfinie
                    </label>
                    <select
                      value={item.duration}
                      onChange={(e) => updateItem(idx, { duration: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="">Choisir...</option>
                      {PRESET_DURATIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addItem}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 py-2.5 text-xs font-semibold text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:text-slate-300"
            >
              <Plus className="h-4 w-4" />
              Ajouter un médicament
            </button>
          </div>
        </div>

        {/* Right Live A5 Preview */}
        <div className="xl:col-span-5">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Aperçu A5 — ordonnance — identique à l&apos;impression</span>
          </div>

          <div
            id="a5-print-area"
            className="relative mx-auto flex min-h-[560px] w-full max-w-[430px] flex-col justify-between rounded-sm border border-amber-200/70 bg-[#FAF7EE] p-7 text-slate-900 shadow-md"
          >
            {settings.watermarkEnabled && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06] select-none">
                <div className="-rotate-30 text-center font-display text-2xl font-extrabold uppercase tracking-widest text-amber-900">
                  {settings.clinicName}
                </div>
              </div>
            )}

            <div className="relative z-10">
              {/* Clinic Header */}
              <div className="border-b-2 border-slate-800 pb-3">
                <div className="font-serif text-base font-bold text-slate-900">
                  {settings.clinicName}
                </div>
                <div className="text-[11px] font-semibold text-slate-700">
                  {settings.doctorName}
                </div>
                <div className="text-[10px] text-slate-600">
                  {settings.address} · Tél : {settings.phone}
                </div>
              </div>

              {/* Patient Info Row */}
              <div className="mt-3 flex items-baseline justify-between border-b border-slate-300 pb-2 text-[11px]">
                <div>
                  <span className="text-slate-500">Patient : </span>
                  <span className="font-semibold text-slate-900">
                    {selectedPatient
                      ? `${selectedPatient.lastName} ${selectedPatient.firstName}`
                      : '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Âge : </span>
                  <span className="font-semibold">{patientAge != null ? `${patientAge} ans` : '—'}</span>
                </div>
                <div>
                  <span className="text-slate-500">Date : </span>
                  <span className="font-mono-tabular font-semibold">{formatDateFR(date)}</span>
                </div>
              </div>

              {/* Title */}
              <div className="my-5 text-center font-serif text-sm font-bold tracking-[0.28em] text-slate-900">
                ORDONNANCE
              </div>

              {/* Medications List */}
              <div className="space-y-4 text-xs">
                {items
                  .filter((i) => i.medicationName.trim())
                  .map((it, idx) => {
                    const line = formatOrdonnancePreviewLine(it);
                    return (
                      <div key={it.id} className="leading-relaxed">
                        <div className="font-bold text-slate-900">
                          {idx + 1}. {line.title}
                        </div>
                        <div className="pl-4 text-[11px] text-slate-700">{line.subtitle}</div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="relative z-10 mt-10">
              <div className="mb-8 text-right text-[11px] text-slate-700">
                Fait le {formatDateFR(date)}
                <div className="mt-6 text-[10px] text-slate-500">Signature &amp; cachet</div>
              </div>
              <div className="border-t border-slate-300 pt-2 text-[9px] text-slate-500">
                Ne pas dépasser la dose prescrite · Respecter la durée du traitement · Tenir hors de portée des enfants.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
