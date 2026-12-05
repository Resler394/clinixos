import React, { useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  User,
  Stethoscope,
  FileText,
  FolderOpen,
  Calendar,
  Wallet,
  Plus,
} from 'lucide-react';
import {
  calculateAge,
  formatCurrencyDA,
  formatDateFR,
  getBMICategory,
  getInitials,
} from '../../utils/clinicalLogic';
import type {
  Appointment,
  Consultation,
  MedicoLegalDocument,
  Ordonnance,
  Patient,
  Payment,
  UserRole,
} from '../../types/clinixos';

interface PatientDetailViewProps {
  patient: Patient;
  role: UserRole;
  consultations: Consultation[];
  ordonnances: Ordonnance[];
  documents: MedicoLegalDocument[];
  appointments: Appointment[];
  payments: Payment[];
  onBack: () => void;
  onAddBiometry: (patientId: string, heightCm: number, weightKg: number) => Promise<void>;
  onUpdatePatient: (id: string, payload: Partial<Patient>) => Promise<void>;
}

type DetailTab = 'info' | 'consultations' | 'ordonnances' | 'documents' | 'planning' | 'caisse';

export const PatientDetailView: React.FC<PatientDetailViewProps> = ({
  patient,
  role,
  consultations,
  ordonnances,
  documents,
  appointments,
  payments,
  onBack,
  onAddBiometry,
  onUpdatePatient,
}) => {
  const [activeTab, setActiveTab] = useState<DetailTab>('info');
  const [bioFormOpen, setBioFormOpen] = useState(false);
  const [heightCm, setHeightCm] = useState(String(patient.heightCm || '175'));
  const [weightKg, setWeightKg] = useState(String(patient.weightKg || '70'));
  const [editingNote, setEditingNote] = useState(false);
  const [antecedents, setAntecedents] = useState(patient.antecedents ?? '');
  const [allergies, setAllergies] = useState(patient.allergies ?? '');

  const age = calculateAge(patient.birthDate);
  const bmiCategory = getBMICategory(patient.bmi);

  const patientConsults = consultations.filter((c) => c.patientId === patient.id);
  const patientOrds = ordonnances.filter((o) => o.patientId === patient.id);
  const patientDocs = documents.filter((d) => d.patientId === patient.id);
  const patientAppts = appointments.filter((a) => a.patientId === patient.id);
  const patientPayments = payments.filter((p) => p.patientId === patient.id);

  const tabs: Array<{ id: DetailTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'info', label: 'Informations', icon: User },
    ...(role === 'medecin'
      ? [
          { id: 'consultations' as DetailTab, label: 'Consultations', icon: Stethoscope },
          { id: 'ordonnances' as DetailTab, label: 'Ordonnances', icon: FileText },
          { id: 'documents' as DetailTab, label: 'Documents', icon: FolderOpen },
        ]
      : []),
    { id: 'planning', label: 'Planning', icon: Calendar },
    { id: 'caisse', label: 'Caisse', icon: Wallet },
  ];

  const handleSaveBio = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(heightCm);
    const w = Number(weightKg);
    if (h > 0 && w > 0) {
      await onAddBiometry(patient.id, h, w);
      setBioFormOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Patients
      </button>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2563EB] text-sm font-bold text-white">
            {getInitials(patient.firstName, patient.lastName)}
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {patient.lastName} {patient.firstName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="rounded bg-blue-50 px-2 py-0.5 font-medium text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300">
                {patient.sex}
              </span>
              <span>{age != null ? `${age} ans` : '—'}</span>
              <span className="font-mono-tabular">{patient.code}</span>
              <span className="font-mono-tabular">{patient.phone}</span>
              {patient.bloodGroup && (
                <span className="rounded bg-rose-50 px-1.5 py-0.5 font-semibold text-rose-600 dark:bg-rose-950/60">
                  {patient.bloodGroup}
                </span>
              )}
              {patient.bmi != null && (
                <span className="rounded bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  IMC {patient.bmi} — {bmiCategory}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditingNote((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <Edit3 className="h-3.5 w-3.5" />
          Modifier
        </button>
      </div>

      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'info' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Left Column: Identité, Contact, Médical */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-6 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Identité
              </h2>
              <div className="grid grid-cols-2 gap-y-3 text-xs">
                <div>
                  <div className="text-[11px] uppercase text-slate-400">Nom</div>
                  <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                    {patient.lastName}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase text-slate-400">Prénom</div>
                  <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                    {patient.firstName}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase text-slate-400">Date de naissance</div>
                  <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                    {formatDateFR(patient.birthDate)} ({age ?? '—'} ans)
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase text-slate-400">Sexe</div>
                  <div className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                    {patient.sex}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Contact
              </h2>
              <div className="grid grid-cols-2 gap-y-3 text-xs">
                <div>
                  <div className="text-[11px] uppercase text-slate-400">Téléphone</div>
                  <div className="font-mono-tabular mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {patient.phone}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase text-slate-400">Téléphone 2</div>
                  <div className="font-mono-tabular mt-0.5 text-slate-700 dark:text-slate-300">
                    {patient.phone2 || '—'}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-[11px] uppercase text-slate-400">E-mail</div>
                  <div className="mt-0.5 text-slate-700 dark:text-slate-300">
                    {patient.email || '—'}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-[11px] uppercase text-slate-400">Adresse</div>
                  <div className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {patient.address || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase text-slate-400">Ville</div>
                  <div className="mt-0.5 text-slate-700 dark:text-slate-300">
                    {patient.city || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase text-slate-400">Wilaya</div>
                  <div className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {patient.wilaya}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-[11px] uppercase text-slate-400">Commune</div>
                  <div className="mt-0.5 text-slate-700 dark:text-slate-300">
                    {patient.commune || '—'}
                  </div>
                </div>
              </div>
            </div>

            {role === 'medecin' && (
              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Médical
                </h2>
                {editingNote ? (
                  <div className="space-y-2.5 text-xs">
                    <div>
                      <label className="mb-1 block text-slate-500">Allergies</label>
                      <input
                        type="text"
                        value={allergies}
                        onChange={(e) => setAllergies(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-slate-500">Antécédents</label>
                      <textarea
                        rows={2}
                        value={antecedents}
                        onChange={(e) => setAntecedents(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await onUpdatePatient(patient.id, { allergies, antecedents });
                        setEditingNote(false);
                      }}
                      className="rounded-lg bg-[#2563EB] px-3 py-1.5 font-semibold text-white"
                    >
                      Enregistrer
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-y-3 text-xs">
                    <div>
                      <div className="text-[11px] uppercase text-slate-400">Groupe sanguin</div>
                      <div className="mt-0.5 font-bold text-rose-600">
                        {patient.bloodGroup || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] uppercase text-slate-400">Taille / Poids</div>
                      <div className="font-mono-tabular mt-0.5 text-slate-800 dark:text-slate-200">
                        {patient.heightCm ? `${patient.heightCm} cm` : '—'} ·{' '}
                        {patient.weightKg ? `${patient.weightKg} kg` : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] uppercase text-slate-400">N° Sécurité sociale</div>
                      <div className="font-mono-tabular mt-0.5 text-slate-800 dark:text-slate-200">
                        {patient.socialSecurityNumber || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] uppercase text-slate-400">Mutuelle</div>
                      <div className="mt-0.5 text-slate-800 dark:text-slate-200">
                        {patient.mutuelle || '—'}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[11px] uppercase text-slate-400">Allergies</div>
                      <div className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                        {patient.allergies || 'Aucune connue'}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[11px] uppercase text-slate-400">Antécédents</div>
                      <div className="mt-0.5 text-slate-700 dark:text-slate-300">
                        {patient.antecedents || '—'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Biométrie */}
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Biométrie
              </h2>
              {role === 'medecin' && (
                <button
                  type="button"
                  onClick={() => setBioFormOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Mesurer
                </button>
              )}
            </div>

            {bioFormOpen && (
              <form
                onSubmit={handleSaveBio}
                className="mb-4 flex flex-wrap items-end gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">Taille (cm)</label>
                  <input
                    type="number"
                    required
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-24 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">Poids (kg)</label>
                  <input
                    type="number"
                    required
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-24 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-md bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Ajouter
                </button>
              </form>
            )}

            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400 dark:border-slate-800">
                  <th className="py-2">Date</th>
                  <th className="py-2">Taille</th>
                  <th className="py-2">Poids</th>
                  <th className="py-2">IMC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(!patient.biometryHistory || patient.biometryHistory.length === 0) ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      Aucune donnée biométrique enregistrée.
                    </td>
                  </tr>
                ) : (
                  patient.biometryHistory.map((b) => (
                    <tr key={b.id}>
                      <td className="py-2.5 font-mono-tabular text-slate-700 dark:text-slate-300">
                        {formatDateFR(b.date)}
                      </td>
                      <td className="py-2.5 font-mono-tabular text-slate-700 dark:text-slate-300">
                        {b.heightCm} cm
                      </td>
                      <td className="py-2.5 font-mono-tabular text-slate-700 dark:text-slate-300">
                        {b.weightKg} kg
                      </td>
                      <td className="py-2.5">
                        <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                          {b.bmi}
                        </span>{' '}
                        <span className="ml-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {b.category}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'consultations' && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {patientConsults.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Aucune consultation pour ce patient.</p>
          ) : (
            <div className="space-y-3">
              {patientConsults.map((c) => (
                <div
                  key={c.id}
                  className="rounded-lg border border-slate-100 p-4 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {c.motif}
                    </span>
                    <span className="font-mono-tabular text-xs text-slate-400">
                      {formatDateFR(c.date)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    <strong>Diagnostic :</strong> {c.diagnosis || '—'}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    <strong>Conduite :</strong> {c.conduct || '—'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'ordonnances' && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {patientOrds.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Aucune ordonnance pour ce patient.</p>
          ) : (
            <div className="space-y-3">
              {patientOrds.map((o) => (
                <div
                  key={o.id}
                  className="rounded-lg border border-slate-100 p-4 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {o.type} ({o.items.length} médicament{o.items.length > 1 ? 's' : ''})
                    </span>
                    <span className="font-mono-tabular text-xs text-slate-400">
                      {formatDateFR(o.date)}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {o.items.map((it) => (
                      <li key={it.id}>
                        • {it.medicationName} — {it.posology} ({it.duration})
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {patientDocs.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Aucun document médico-légal.</p>
          ) : (
            <div className="space-y-2.5">
              {patientDocs.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {d.type} — {d.docNumber}
                    </div>
                    <div className="text-slate-500">{d.subject}</div>
                  </div>
                  <span className="font-mono-tabular text-slate-400">{formatDateFR(d.date)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'planning' && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {patientAppts.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Aucun rendez-vous planifié.</p>
          ) : (
            <div className="space-y-2.5">
              {patientAppts.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{a.motif}</div>
                    <div className="font-mono-tabular text-slate-500">
                      {formatDateFR(a.date)} à {a.startTime}
                    </div>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'caisse' && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {patientPayments.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">Aucun règlement enregistré.</p>
          ) : (
            <div className="space-y-2.5">
              {patientPayments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-slate-100 p-3.5 text-xs dark:border-slate-800"
                >
                  <div>
                    <div className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {p.receiptNumber} · {p.actName}
                    </div>
                    <div className="text-slate-500">
                      {formatDateFR(p.date)} · {p.method}
                    </div>
                  </div>
                  <div className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                    {formatCurrencyDA(p.amountDa)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
