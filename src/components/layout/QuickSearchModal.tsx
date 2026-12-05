import React, { useEffect, useState } from 'react';
import { Search, User, Stethoscope, Pill, X } from 'lucide-react';
import { globalSearch } from '../../lib/api';
import type { Consultation, Medication, Patient } from '../../types/clinixos';

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectPatient: (patient: Patient) => void;
  onSelectConsultation: () => void;
  onSelectMedication: () => void;
}

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  open,
  onClose,
  onSelectPatient,
  onSelectConsultation,
  onSelectMedication,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<{
    patients: Patient[];
    consultations: Consultation[];
    medications: Medication[];
  }>({ patients: [], consultations: [], medications: [] });

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults({ patients: [], consultations: [], medications: [] });
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ patients: [], consultations: [], medications: [] });
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await globalSearch(trimmed);
        setResults(res);
      } catch {
        // ignore transient search error
      } finally {
        setLoading(false);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 px-4 pt-20 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Recherche rapide"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un patient, téléphone, consultation ou médicament ANPP..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la recherche"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3">
          {!query.trim() && (
            <p className="py-8 text-center text-xs text-slate-400">
              Tapez un nom, un numéro de téléphone, un code patient ou un médicament (ex : Amrani, Doliprane)...
            </p>
          )}
          {query.trim() && loading && (
            <p className="py-6 text-center text-xs text-slate-400">Recherche en cours...</p>
          )}
          {query.trim() &&
            !loading &&
            results.patients.length === 0 &&
            results.consultations.length === 0 &&
            results.medications.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">Aucun résultat trouvé.</p>
            )}

          {results.patients.length > 0 && (
            <div className="mb-3">
              <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">Patients</div>
              {results.patients.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSelectPatient(p);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-blue-50 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <User className="h-4 w-4 text-blue-600" />
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {p.lastName} {p.firstName}
                    </span>
                  </span>
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {p.code} · {p.phone}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.consultations.length > 0 && (
            <div className="mb-3">
              <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">
                Consultations
              </div>
              {results.consultations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSelectConsultation();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-blue-50 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Stethoscope className="h-4 w-4 text-teal-600" />
                    <span className="text-slate-900 dark:text-slate-100">
                      {c.patientName} — {c.motif}
                    </span>
                  </span>
                  <span className="font-mono-tabular text-xs text-slate-400">{c.date}</span>
                </button>
              ))}
            </div>
          )}

          {results.medications.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[11px] font-semibold text-slate-400">
                Médicaments ANPP
              </div>
              {results.medications.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSelectMedication();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-blue-50 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-2.5">
                    <Pill className="h-4 w-4 text-indigo-600" />
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {m.commercialName}
                    </span>
                  </span>
                  <span className="text-xs text-slate-400">{m.dci}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
