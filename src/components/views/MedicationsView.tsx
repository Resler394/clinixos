import React, { useMemo, useState } from 'react';
import { Search, Plus, Pill } from 'lucide-react';
import type { Medication } from '../../types/clinixos';
import { Modal } from '../ui/Modal';

interface MedicationsViewProps {
  medications: Medication[];
  onCreateMedication: (payload: Partial<Medication>) => Promise<void>;
}

export const MedicationsView: React.FC<MedicationsViewProps> = ({
  medications,
  onCreateMedication,
}) => {
  const [search, setSearch] = useState('');
  const [formFilter, setFormFilter] = useState('ALL');
  const [listFilter, setListFilter] = useState('ALL');
  const [psychotropesOnly, setPsychotropesOnly] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const [modalOpen, setModalOpen] = useState(false);
  const [newMed, setNewMed] = useState({
    commercialName: '',
    dci: '',
    form: 'COMPRIME',
    dosage: '',
    packaging: 'B/30 COMPRIMES',
    list: 'Liste I' as Medication['list'],
    laboratory: 'SAIDAL',
    registrationNumber: '',
  });

  const forms = useMemo(() => {
    const set = new Set<string>();
    medications.forEach((m) => set.add(m.form));
    return Array.from(set).sort();
  }, [medications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return medications.filter((m) => {
      if (psychotropesOnly && m.list !== 'Psychotrope') return false;
      if (formFilter !== 'ALL' && m.form !== formFilter) return false;
      if (listFilter !== 'ALL' && m.list !== listFilter) return false;
      if (!q) return true;
      return (
        m.commercialName.toLowerCase().includes(q) ||
        m.dci.toLowerCase().includes(q) ||
        m.dosage.toLowerCase().includes(q) ||
        m.registrationNumber.toLowerCase().includes(q)
      );
    });
  }, [medications, search, formFilter, listFilter, psychotropesOnly]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMed.commercialName.trim() || !newMed.dci.trim()) return;
    await onCreateMedication(newMed);
    setModalOpen(false);
    setNewMed({
      commercialName: '',
      dci: '',
      form: 'COMPRIME',
      dosage: '',
      packaging: 'B/30 COMPRIMES',
      list: 'Liste I',
      laboratory: 'SAIDAL',
      registrationNumber: '',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Médicaments
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Nomenclature nationale — {medications.length} médicaments enregistrés (ANPP 2021 - 2026). Recherche par nom commercial, DCI, dosage ou n° d&apos;enregistrement.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={psychotropesOnly}
              onChange={(e) => {
                setPsychotropesOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded border-slate-300 text-[#2563EB]"
            />
            Psychotropes uniquement
          </label>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Nouveau médicament
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Rechercher par nom commercial, DCI, dosage ou n° d'enregistrement..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <select
            value={formFilter}
            onChange={(e) => {
              setFormFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="ALL">Toutes formes</option>
            {forms.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <select
            value={listFilter}
            onChange={(e) => {
              setListFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="ALL">Toutes listes</option>
            <option value="Liste I">Liste I</option>
            <option value="Liste II">Liste II</option>
            <option value="Psychotrope">Psychotrope</option>
            <option value="Hors liste">Hors liste</option>
          </select>
        </div>
      </div>

      {/* Nomenclature Table */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800">
          <span>
            Page {page} sur {totalPages} — {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-slate-200 px-2.5 py-1 text-xs disabled:opacity-40 dark:border-slate-700"
            >
              Précédent
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-slate-200 px-2.5 py-1 text-xs disabled:opacity-40 dark:border-slate-700"
            >
              Suivant
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400 dark:border-slate-800">
                <th className="px-4 py-3">Nom commercial</th>
                <th className="px-4 py-3">DCI</th>
                <th className="px-4 py-3">Forme</th>
                <th className="px-4 py-3">Dosage</th>
                <th className="px-4 py-3">Conditionnement</th>
                <th className="px-4 py-3">Liste</th>
                <th className="px-4 py-3">Laboratoire</th>
                <th className="px-4 py-3">N° Enreg.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    <Pill className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                    Aucun médicament trouvé.
                  </td>
                </tr>
              ) : (
                paginated.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {m.commercialName}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{m.dci}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{m.form}</td>
                    <td className="px-4 py-3 font-mono-tabular text-slate-700 dark:text-slate-300">
                      {m.dosage}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{m.packaging}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                          m.list === 'Psychotrope'
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : m.list === 'Liste I'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {m.list}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{m.laboratory}</td>
                    <td className="px-4 py-3 font-mono-tabular text-slate-400">
                      {m.registrationNumber}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Ajouter un médicament personnalisé"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">Nom commercial *</label>
              <input
                type="text"
                required
                value={newMed.commercialName}
                onChange={(e) => setNewMed({ ...newMed, commercialName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">DCI *</label>
              <input
                type="text"
                required
                value={newMed.dci}
                onChange={(e) => setNewMed({ ...newMed, dci: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Forme</label>
              <input
                type="text"
                value={newMed.form}
                onChange={(e) => setNewMed({ ...newMed, form: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Dosage</label>
              <input
                type="text"
                value={newMed.dosage}
                onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Liste</label>
              <select
                value={newMed.list}
                onChange={(e) => setNewMed({ ...newMed, list: e.target.value as Medication['list'] })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Liste I">Liste I</option>
                <option value="Liste II">Liste II</option>
                <option value="Psychotrope">Psychotrope</option>
                <option value="Hors liste">Hors liste</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Laboratoire</label>
              <input
                type="text"
                value={newMed.laboratory}
                onChange={(e) => setNewMed({ ...newMed, laboratory: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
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
              Enregistrer
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
