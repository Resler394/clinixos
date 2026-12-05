import React, { useMemo, useState } from 'react';
import { Printer, Save, Trash2 } from 'lucide-react';
import { formatDateFR } from '../../utils/clinicalLogic';
import type {
  ClinicSettings,
  DocumentType,
  MedicoLegalDocument,
  Patient,
} from '../../types/clinixos';

interface DocumentsViewProps {
  today: string;
  documents: MedicoLegalDocument[];
  patients: Patient[];
  settings: ClinicSettings;
  onCreateDocument: (payload: Partial<MedicoLegalDocument>) => Promise<void>;
  onDeleteDocument: (id: string) => Promise<void>;
}

const DOC_TABS: DocumentType[] = [
  'Certificat médical',
  "Certificat d'aptitude",
  'Arrêt de travail',
  'CGV',
  'Bon de mutuelle',
  'Courrier médical',
  'Compte rendu',
];

export const DocumentsView: React.FC<DocumentsViewProps> = ({
  today,
  documents,
  patients,
  settings,
  onCreateDocument,
  onDeleteDocument,
}) => {
  const [docType, setDocType] = useState<DocumentType>('Certificat médical');
  const [patientId, setPatientId] = useState(patients[0]?.id ?? '');
  const [date, setDate] = useState(today);
  const [subject, setSubject] = useState(
    'Atteste un état de santé compatible avec la reprise des activités professionnelles.',
  );
  const [durationDays, setDurationDays] = useState('3');
  const [recipient, setRecipient] = useState('');
  const [saving, setSaving] = useState(false);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === patientId) ?? patients[0] ?? null,
    [patients, patientId],
  );

  const nextNumber = `CM-${new Date().getFullYear()}-${String(documents.length + 1).padStart(3, '0')}`;

  const generatedBody = useMemo(() => {
    const pName = selectedPatient
      ? `${selectedPatient.lastName} ${selectedPatient.firstName}`
      : '—';
    if (docType === 'Arrêt de travail') {
      return `Je soussigné ${settings.doctorName}, certifie que l'état de santé de ${pName} nécessite un arrêt de travail de ${durationDays || '3'} jour(s) à compter du ${formatDateFR(date)}. ${subject}`;
    }
    if (docType === 'Courrier médical') {
      return `Cher(e) confrère${recipient ? ` (${recipient})` : ''},\n\nJe vous adresse le patient ${pName} pour avis et prise en charge complémentaire concernant : ${subject}`;
    }
    return `Je soussigné ${settings.doctorName}, certifie avoir examiné ce jour le patient ${pName} et atteste : ${subject}`;
  }, [docType, selectedPatient, settings.doctorName, durationDays, date, subject, recipient]);

  const handleSave = async (shouldPrint: boolean) => {
    if (!patientId || !subject.trim()) return;
    setSaving(true);
    try {
      await onCreateDocument({
        type: docType,
        patientId,
        date,
        subject,
        durationDays: docType === 'Arrêt de travail' ? Number(durationDays) : undefined,
        recipient: recipient || undefined,
        content: generatedBody,
      });
      if (shouldPrint) {
        setTimeout(() => window.print(), 150);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Documents médico-légaux
        </h1>
      </div>

      {/* Document Type Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {DOC_TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setDocType(t)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              docType === t
                ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Form + Saved Archive */}
        <div className="space-y-4 xl:col-span-7">
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{docType}</h2>
              <span className="font-mono-tabular text-xs text-slate-400">
                Prochain numéro : {nextNumber}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Patient *
                </label>
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.lastName} {p.firstName} ({p.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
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

            {docType === 'Arrêt de travail' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Durée (jours)
                </label>
                <input
                  type="number"
                  min={1}
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                  className="w-32 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            )}

            {docType === 'Courrier médical' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Destinataire
                </label>
                <input
                  type="text"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="Dr. Spécialiste / Service hospitalier..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Objet du document *
              </label>
              <textarea
                rows={3}
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="ex : atteste d'un état de santé compatible avec la reprise du travail..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                <Save className="h-3.5 w-3.5" />
                Enregistrer
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Printer className="h-3.5 w-3.5" />
                Enregistrer &amp; imprimer A5
              </button>
            </div>
          </div>

          {/* Saved Archive */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Documents enregistrés ({documents.length})
            </h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {documents.map((d) => (
                <div key={d.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {d.type} · {d.patientName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {d.docNumber} · {formatDateFR(d.date)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteDocument(d.id)}
                    aria-label="Supprimer document"
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Live A5 Preview */}
        <div className="xl:col-span-5">
          <div className="mb-2 text-xs text-slate-500">
            Aperçu A5 — {docType.toLowerCase()} — identique à l&apos;impression
          </div>
          <div
            id="a5-print-area"
            className="mx-auto flex min-h-[520px] w-full max-w-[430px] flex-col justify-between rounded-sm border border-amber-200/70 bg-[#FAF7EE] p-7 text-slate-900 shadow-md"
          >
            <div>
              <div className="border-b-2 border-slate-800 pb-3">
                <div className="font-serif text-base font-bold">{settings.clinicName}</div>
                <div className="text-[11px] font-semibold text-slate-700">{settings.doctorName}</div>
                <div className="text-[10px] text-slate-600">
                  {settings.address} · {settings.phone}
                </div>
              </div>

              <div className="my-6 text-center font-serif text-sm font-bold tracking-[0.2em] uppercase">
                {docType}
              </div>

              <p className="whitespace-pre-line text-xs leading-relaxed text-slate-800">
                {generatedBody}
              </p>
            </div>

            <div className="mt-10 text-right text-[11px] text-slate-700">
              Fait à {settings.wilaya.split(' - ')[1] || settings.wilaya}, le {formatDateFR(date)}
              <div className="mt-8 text-[10px] text-slate-500">Signature &amp; cachet du médecin</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
