import React, { useMemo, useState } from 'react';
import { Upload, CheckCircle2, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import {
  parseAndValidatePatientCSV,
  parseCsvLines,
} from '../../utils/clinicalLogic';
import type { ImportLog, Patient } from '../../types/clinixos';

interface DataImportViewProps {
  patients: Patient[];
  importLogs: ImportLog[];
  onExecuteImport: (payload: {
    filename: string;
    source: string;
    validRows: unknown[];
    quarantinedCount: number;
  }) => Promise<void>;
}

const SAMPLE_CSV = [
  'Nom;Prenom;Telephone;Sexe;Wilaya;Adresse',
  'BENALI;YACINE;0555001100;Masculin;Alger;Rue Didouche Mourad',
  'BOUKRI;SARA;0555001101;Féminin;Alger;Hydra',
  'HADDAD;AMEL;0555001102;Féminin;Blida;Centre Ville',
  'MERABAH;RACHID;0555001105;Masculin;Oran;El Bahia',
  'ZIANI;KARIM;0555001108;Masculin;Constantine;Bellevue',
].join('\n');

export const DataImportView: React.FC<DataImportViewProps> = ({
  patients,
  importLogs,
  onExecuteImport,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [source, setSource] = useState('MedWin');
  const [filename, setFilename] = useState('15-patients-test.csv');
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [mapping, setMapping] = useState({
    lastName: 0,
    firstName: 1,
    phone: 2,
    sex: 3,
    wilaya: 4,
    address: 5,
  });
  const [importing, setImporting] = useState(false);
  const [lastResult, setLastResult] = useState<{ imported: number; quarantined: number } | null>(
    null,
  );

  const parsedRows = useMemo(() => parseCsvLines(csvText), [csvText]);
  const headers = parsedRows[0] ?? [];

  const existingPhones = useMemo(() => {
    return new Set(patients.map((p) => p.phone.replace(/\s+/g, '')));
  }, [patients]);

  const simulation = useMemo(
    () => parseAndValidatePatientCSV(csvText, mapping, existingPhones),
    [csvText, mapping, existingPhones],
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFilename(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    setImporting(true);
    try {
      await onExecuteImport({
        filename,
        source,
        validRows: simulation.validRows,
        quarantinedCount: simulation.quarantinedRows.length,
      });
      setLastResult({
        imported: simulation.validRows.length,
        quarantined: simulation.quarantinedRows.length,
      });
      setStep(4);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Reprise de données
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Importez vos anciens patients depuis Excel ou votre ancien logiciel sans repartir de zéro.
        </p>
      </div>

      {/* 4-Step Wizard matching video 01:12 */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-3 text-xs font-medium dark:border-slate-800">
          {[
            { n: 1, label: 'Fichier' },
            { n: 2, label: 'Colonnes' },
            { n: 3, label: 'Simulation' },
            { n: 4, label: 'Import' },
          ].map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => setStep(s.n as 1 | 2 | 3 | 4)}
              className={`flex items-center gap-2 ${
                step === s.n ? 'font-semibold text-[#2563EB]' : 'text-slate-400'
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

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">Logiciel source</label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="MedWin">MedWin</option>
                  <option value="DocSoft">DocSoft</option>
                  <option value="Excel / CSV">Excel / CSV Générique</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Fichier CSV</label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-4 py-2 text-xs font-medium text-slate-600 hover:border-[#2563EB] dark:border-slate-700 dark:text-slate-300">
                  <Upload className="h-4 w-4" />
                  <span>{filename}</span>
                  <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium">Contenu CSV (modifiable pour test)</span>
                <button
                  type="button"
                  onClick={() => {
                    setCsvText(SAMPLE_CSV);
                    setFilename('15-patients-test.csv');
                  }}
                  className="text-[#2563EB] hover:underline"
                >
                  Charger fichier exemple
                </button>
              </div>
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full rounded-lg border border-slate-200 p-3 font-mono-tabular text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
              >
                Continuer vers Colonnes
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { key: 'lastName', label: 'Nom' },
                { key: 'firstName', label: 'Prénom' },
                { key: 'phone', label: 'Téléphone' },
                { key: 'sex', label: 'Sexe' },
                { key: 'wilaya', label: 'Wilaya' },
                { key: 'address', label: 'Adresse' },
              ].map((field) => (
                <div key={field.key}>
                  <label className="mb-1 block text-xs font-medium">{field.label}</label>
                  <select
                    value={mapping[field.key as keyof typeof mapping]}
                    onChange={(e) =>
                      setMapping({ ...mapping, [field.key]: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {headers.map((h, i) => (
                      <option key={h + i} value={i}>
                        Col {i + 1} : {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Retour
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
              >
                Lancer la simulation
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3 text-xs">
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {simulation.validRows.length} ligne(s) valide(s)
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                {simulation.quarantinedRows.length} doublon(s) / quarantaine
              </div>
            </div>

            {simulation.quarantinedRows.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <div className="mb-1 font-semibold">Lignes mises en quarantaine :</div>
                {simulation.quarantinedRows.map((q) => (
                  <div key={q.rowNumber}>
                    Ligne {q.rowNumber} : {q.reason} ({q.raw.join(' · ')})
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Modifier colonnes
              </button>
              <button
                type="button"
                disabled={importing || simulation.validRows.length === 0}
                onClick={handleConfirmImport}
                className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {importing
                  ? 'Importation...'
                  : `Importer ${simulation.validRows.length} patient(s)`}
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs dark:border-emerald-900 dark:bg-emerald-950/30">
              <div className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                Import terminé
              </div>
              <p className="mt-1 text-emerald-700 dark:text-emerald-200">
                {lastResult?.imported ?? 0} importé(s) · {lastResult?.quarantined ?? 0} ignoré(s) / quarantaine.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Nouvel import
            </button>
          </div>
        )}
      </div>

      {/* Historique des imports */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
          Historique des imports
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400 dark:border-slate-800">
                <th className="py-2">Date</th>
                <th className="py-2">Source</th>
                <th className="py-2">Fichier</th>
                <th className="py-2">Lignes</th>
                <th className="py-2">Importées</th>
                <th className="py-2">Quarantaine</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {importLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 font-mono-tabular text-slate-600 dark:text-slate-300">
                    {log.date}
                  </td>
                  <td className="py-2.5 font-medium">{log.source}</td>
                  <td className="py-2.5 inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-slate-400" />
                    {log.filename}
                  </td>
                  <td className="py-2.5 font-mono-tabular">{log.totalRows}</td>
                  <td className="py-2.5 font-mono-tabular font-semibold text-emerald-600">
                    {log.importedRows}
                  </td>
                  <td className="py-2.5 font-mono-tabular text-amber-600">
                    {log.quarantinedRows}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
