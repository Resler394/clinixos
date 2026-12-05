import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Download,
  FolderOpen,
  Edit3,
  Trash2,
  FileDown,
} from 'lucide-react';
import { ALGERIAN_WILAYAS } from '../../../server/anppSeed';
import {
  buildCsvExport,
  calculateAge,
  formatDateFR,
  getInitials,
} from '../../utils/clinicalLogic';
import type { Patient, Sex } from '../../types/clinixos';
import { Modal } from '../ui/Modal';

interface PatientsViewProps {
  patients: Patient[];
  onOpenDetail: (patientId: string) => void;
  onCreatePatient: (payload: Partial<Patient>) => Promise<void>;
  onUpdatePatient: (id: string, payload: Partial<Patient>) => Promise<void>;
  onDeletePatient: (id: string) => Promise<void>;
  externalModalOpen: boolean;
  onCloseExternalModal: () => void;
}

const EMPTY_FORM = {
  lastName: '',
  firstName: '',
  birthDate: '1990-01-01',
  sex: 'Masculin' as Sex,
  phone: '',
  phone2: '',
  email: '',
  address: '',
  city: '',
  wilaya: 'Alger',
  commune: '',
  bloodGroup: 'O+',
  socialSecurityNumber: '',
  mutuelle: 'CNAS',
  allergies: 'Aucune connue',
  antecedents: '',
  heightCm: '',
  weightKg: '',
};

export const PatientsView: React.FC<PatientsViewProps> = ({
  patients,
  onOpenDetail,
  onCreatePatient,
  onUpdatePatient,
  onDeletePatient,
  externalModalOpen,
  onCloseExternalModal,
}) => {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(patients[0]?.id ?? null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isModalVisible = modalOpen || externalModalOpen;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        `${p.lastName} ${p.firstName}`.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.wilaya.toLowerCase().includes(q),
    );
  }, [patients, search]);

  const selectedPatient = useMemo(
    () => patients.find((p) => p.id === selectedId) ?? filtered[0] ?? null,
    [patients, selectedId, filtered],
  );

  const openCreate = () => {
    setEditingPatient(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (p: Patient) => {
    setEditingPatient(p);
    setForm({
      lastName: p.lastName,
      firstName: p.firstName,
      birthDate: p.birthDate,
      sex: p.sex,
      phone: p.phone,
      phone2: p.phone2 ?? '',
      email: p.email ?? '',
      address: p.address ?? '',
      city: p.city ?? '',
      wilaya: p.wilaya,
      commune: p.commune ?? '',
      bloodGroup: p.bloodGroup ?? '',
      socialSecurityNumber: p.socialSecurityNumber ?? '',
      mutuelle: p.mutuelle ?? '',
      allergies: p.allergies ?? '',
      antecedents: p.antecedents ?? '',
      heightCm: p.heightCm ? String(p.heightCm) : '',
      weightKg: p.weightKg ? String(p.weightKg) : '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    onCloseExternalModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.lastName.trim() || !form.firstName.trim() || !form.phone.trim()) {
      setFormError('Le nom, le prénom et le téléphone sont obligatoires.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const payload: Partial<Patient> = {
        ...form,
        heightCm: form.heightCm ? Number(form.heightCm) : undefined,
        weightKg: form.weightKg ? Number(form.weightKg) : undefined,
      };
      if (editingPatient) {
        await onUpdatePatient(editingPatient.id, payload);
      } else {
        await onCreatePatient(payload);
      }
      closeModal();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildCsvExport(
      ['Code', 'Nom', 'Prénom', 'Téléphone', 'Wilaya', 'Sexe', 'Date de naissance', 'Dernière visite'],
      filtered.map((p) => [
        p.code,
        p.lastName,
        p.firstName,
        p.phone,
        p.wilaya,
        p.sex,
        p.birthDate,
        p.lastVisit || '',
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'patients-clinixos.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Patients
          </h1>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {filtered.length} patient{filtered.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            Exporter CSV
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Nouveau patient
          </button>
        </div>
      </div>

      {/* Main Split: Table + Quick Preview Drawer */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8 rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 p-4 dark:border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher par nom, prénom ou téléphone..."
                aria-label="Rechercher un patient"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Téléphone</th>
                  <th className="px-4 py-3">Wilaya</th>
                  <th className="px-4 py-3">Âge</th>
                  <th className="px-4 py-3">Sexe</th>
                  <th className="px-4 py-3">Dernière visite</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-400">
                      Aucun patient ne correspond à votre recherche.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const active = selectedPatient?.id === p.id;
                    const age = calculateAge(p.birthDate);
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedId(p.id)}
                        onDoubleClick={() => onOpenDetail(p.id)}
                        className={`cursor-pointer transition-colors ${
                          active
                            ? 'bg-blue-50/70 dark:bg-blue-950/30'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-[#2563EB] dark:bg-blue-900/60 dark:text-blue-300">
                              {getInitials(p.firstName, p.lastName)}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900 dark:text-slate-100">
                                {p.lastName} {p.firstName}
                              </div>
                              <div className="font-mono-tabular text-[11px] text-slate-400">
                                {p.code}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono-tabular text-slate-700 dark:text-slate-300">
                          {p.phone}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.wilaya}</td>
                        <td className="px-4 py-3 font-mono-tabular text-slate-600 dark:text-slate-300">
                          {age != null ? `${age} ans` : '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.sex}</td>
                        <td className="px-4 py-3 font-mono-tabular text-slate-500 dark:text-slate-400">
                          {formatDateFR(p.lastVisit)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Patient Quick Card */}
        <div className="xl:col-span-4">
          {selectedPatient ? (
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-sm font-bold text-white">
                  {getInitials(selectedPatient.firstName, selectedPatient.lastName)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-base font-bold text-slate-900 dark:text-white">
                    {selectedPatient.lastName} {selectedPatient.firstName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedPatient.sex} · {calculateAge(selectedPatient.birthDate)} ans ·{' '}
                    {selectedPatient.wilaya}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onOpenDetail(selectedPatient.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Dossier complet
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(selectedPatient)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Modifier
                </button>
                {confirmDeleteId === selectedPatient.id ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeletePatient(selectedPatient.id);
                      setConfirmDeleteId(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Confirmer suppression
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selectedPatient.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Supprimer
                  </button>
                )}
              </div>

              <div className="mt-5 space-y-4 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Informations
                  </div>
                  <div className="grid grid-cols-2 gap-y-2">
                    <div>
                      <div className="text-[11px] text-slate-400">Date de naissance</div>
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {formatDateFR(selectedPatient.birthDate)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Sexe</div>
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {selectedPatient.sex}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-[11px] text-slate-400">Adresse</div>
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {selectedPatient.address || '—'}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Contact
                  </div>
                  <div className="grid grid-cols-2 gap-y-2">
                    <div>
                      <div className="text-[11px] text-slate-400">Téléphone</div>
                      <div className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
                        {selectedPatient.phone}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Mutuelle</div>
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {selectedPatient.mutuelle || '—'}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Médical
                  </div>
                  <div className="grid grid-cols-2 gap-y-2">
                    <div>
                      <div className="text-[11px] text-slate-400">Groupe sanguin</div>
                      <div className="font-semibold text-rose-600">
                        {selectedPatient.bloodGroup || '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">Allergies</div>
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {selectedPatient.allergies || 'Aucune connue'}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  Exporter la fiche
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200/80 bg-white p-8 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900">
              Sélectionnez un patient pour afficher son résumé.
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Patient Modal */}
      <Modal
        open={isModalVisible}
        onClose={closeModal}
        title={editingPatient ? 'Modifier le patient' : 'Nouveau patient'}
        subtitle="Renseignez les informations d'identité, de contact et médicales du patient."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Nom *
              </label>
              <input
                type="text"
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                placeholder="ex : Amrani"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Prénom *
              </label>
              <input
                type="text"
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                placeholder="ex : Hiba"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Date de naissance
              </label>
              <input
                type="date"
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Sexe
              </label>
              <select
                value={form.sex}
                onChange={(e) => setForm({ ...form, sex: e.target.value as Sex })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Masculin">Masculin</option>
                <option value="Féminin">Féminin</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Téléphone *
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0550 00 00 00"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Wilaya
              </label>
              <select
                value={form.wilaya}
                onChange={(e) => setForm({ ...form, wilaya: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Alger">Alger</option>
                {ALGERIAN_WILAYAS.map((w) => (
                  <option key={w} value={w.split(' - ')[1] || w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Adresse
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Rue, cité, commune..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Groupe sanguin
              </label>
              <select
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                N° Sécurité sociale (CHIFA)
              </label>
              <input
                type="text"
                value={form.socialSecurityNumber}
                onChange={(e) => setForm({ ...form, socialSecurityNumber: e.target.value })}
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
                placeholder="175"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Poids (kg)
              </label>
              <input
                type="number"
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                placeholder="70"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Allergies
              </label>
              <input
                type="text"
                value={form.allergies}
                onChange={(e) => setForm({ ...form, allergies: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={closeModal}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Enregistrement...' : editingPatient ? 'Enregistrer' : 'Créer le patient'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
