import React, { useState } from 'react';
import { Plus, Trash2, Pill } from 'lucide-react';
import type { PosologyTemplate } from '../../types/clinixos';

interface PosologyViewProps {
  posologies: PosologyTemplate[];
  medicationCount: number;
  onCreatePosology: (label: string, category: string) => Promise<void>;
  onDeletePosology: (id: string) => Promise<void>;
}

export const PosologyView: React.FC<PosologyViewProps> = ({
  posologies,
  medicationCount,
  onCreatePosology,
  onDeletePosology,
}) => {
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('Comprimé');
  const [adding, setAdding] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    setAdding(true);
    try {
      await onCreatePosology(label.trim(), category);
      setLabel('');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Posologie &amp; ANPP
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Standardisez vos prescriptions sans fautes de frappe et gérez le référentiel ANPP.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Posologies proposées */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Posologies proposées ({posologies.length})
            </h2>
            <p className="text-xs text-slate-400">
              Utilisées dans le sélecteur « Posologie prédéfinie » des ordonnances.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="ex : 1 comprimé matin, midi et soir"
              className="flex-1 min-w-[220px] rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="Comprimé">Comprimé</option>
              <option value="Gélule">Gélule</option>
              <option value="Sirop">Sirop</option>
              <option value="Sachet">Sachet</option>
              <option value="Gouttes">Gouttes</option>
              <option value="Inhalateur">Inhalateur</option>
            </select>
            <button
              type="submit"
              disabled={adding}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Ajouter
            </button>
          </form>

          <div className="divide-y divide-slate-100 rounded-lg border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
            {posologies.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{p.label}</span>
                  {p.category && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      {p.category}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeletePosology(p.id)}
                  aria-label={`Supprimer ${p.label}`}
                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Référentiel ANPP Summary */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-950/60">
              <Pill className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Référentiel ANPP
              </h2>
              <p className="text-xs text-slate-400">Nomenclature officielle verrouillée</p>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 p-3.5 text-xs space-y-1.5 dark:bg-slate-800/60">
            <div className="flex justify-between">
              <span className="text-slate-500">Version</span>
              <span className="font-mono-tabular font-semibold">ANPP 2021 - 2026</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Spécialités indexées</span>
              <span className="font-mono-tabular font-semibold">{medicationCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Statut</span>
              <span className="font-semibold text-emerald-600">À jour (hors ligne)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
