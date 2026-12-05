import React, { useState } from 'react';
import { ShieldCheck, HardDriveDownload, Save, Plus, Trash2 } from 'lucide-react';
import { ALGERIAN_WILAYAS } from '../../../server/anppSeed';
import type {
  AppointmentMotif,
  BackupEntry,
  ClinicSettings,
  MedicalAct,
} from '../../types/clinixos';

interface SettingsViewProps {
  settings: ClinicSettings;
  acts: MedicalAct[];
  motifs: AppointmentMotif[];
  backups: BackupEntry[];
  onSaveSettings: (patch: Partial<ClinicSettings>) => Promise<void>;
  onCreateAct: (payload: Partial<MedicalAct>) => Promise<void>;
  onDeleteAct: (id: string) => Promise<void>;
  onCreateMotif: (payload: { label: string; durationMin: number; color: string }) => Promise<void>;
  onDeleteMotif: (id: string) => Promise<void>;
  onCreateBackup: () => Promise<string>;
}

type SettingsTab =
  | 'general'
  | 'cabinet'
  | 'actes'
  | 'motifs'
  | 'horaires'
  | 'sauvegarde'
  | 'licence';

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  acts,
  motifs,
  backups,
  onSaveSettings,
  onCreateAct,
  onDeleteAct,
  onCreateMotif,
  onDeleteMotif,
  onCreateBackup,
}) => {
  const [tab, setTab] = useState<SettingsTab>('general');
  const [form, setForm] = useState<ClinicSettings>(settings);
  const [motifLabel, setMotifLabel] = useState('');
  const [motifDur, setMotifDur] = useState('20');
  const [actName, setActName] = useState('');
  const [actPrice, setActPrice] = useState('');
  const [saving, setSaving] = useState(false);

  const savePatch = async (patch: Partial<ClinicSettings>) => {
    setSaving(true);
    try {
      await onSaveSettings(patch);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = async () => {
    const json = await onCreateBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clinixos-sauvegarde-${new Date().toISOString().slice(0, 10)}.clxbak`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Paramètres
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Configuration du cabinet : identité, actes, rendez-vous, horaires, sauvegarde et licence.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {[
          { id: 'general', label: 'Général' },
          { id: 'cabinet', label: 'Cabinet' },
          { id: 'actes', label: 'Actes & tarifs' },
          { id: 'motifs', label: 'Motifs RDV' },
          { id: 'horaires', label: 'Horaires' },
          { id: 'sauvegarde', label: 'Sauvegarde' },
          { id: 'licence', label: 'Licence' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as SettingsTab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {tab === 'general' && (
          <div className="max-w-xl space-y-5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Thème sombre
                </div>
                <div className="text-slate-400">Enregistré pour ce poste</div>
              </div>
              <input
                type="checkbox"
                checked={settings.darkMode}
                onChange={(e) => savePatch({ darkMode: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
              />
            </div>

            <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">
                Modèle d&apos;ordonnance
              </div>
              <select
                value={settings.prescriptionTemplate}
                onChange={(e) =>
                  savePatch({
                    prescriptionTemplate: e.target.value as ClinicSettings['prescriptionTemplate'],
                  })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="Classique">Classique</option>
                <option value="Moderne">Moderne</option>
                <option value="Premium">Premium — papier ivoire, serif, logo en filigrane</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">Filigrane</div>
                <div className="text-slate-400">
                  Afficher le nom du cabinet en filigrane sur les impressions A5
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.watermarkEnabled}
                onChange={(e) => savePatch({ watermarkEnabled: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
              />
            </div>
          </div>
        )}

        {tab === 'cabinet' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              savePatch(form);
            }}
            className="max-w-2xl space-y-4 text-xs"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium">Nom du cabinet</label>
                <input
                  type="text"
                  value={form.clinicName}
                  onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Médecin</label>
                <input
                  type="text"
                  value={form.doctorName}
                  onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Spécialité</label>
                <input
                  type="text"
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Téléphone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Wilaya</label>
                <select
                  value={form.wilaya}
                  onChange={(e) => setForm({ ...form, wilaya: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  {ALGERIAN_WILAYAS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-medium">E-mail</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-medium">Adresse</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 font-semibold text-white"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </form>
        )}

        {tab === 'actes' && (
          <div className="space-y-4 text-xs">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!actName.trim()) return;
                await onCreateAct({
                  name: actName,
                  priceDa: Number(actPrice) || 1500,
                  category: 'Consultation',
                });
                setActName('');
                setActPrice('');
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                type="text"
                required
                value={actName}
                onChange={(e) => setActName(e.target.value)}
                placeholder="Nom de l'acte"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="number"
                required
                value={actPrice}
                onChange={(e) => setActPrice(e.target.value)}
                placeholder="Tarif (DA)"
                className="w-36 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-4 py-2 font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter
              </button>
            </form>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {acts.map((a) => (
                <div key={a.id} className="flex items-center justify-between py-2.5">
                  <span className="font-medium">{a.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular font-semibold">{a.priceDa} DA</span>
                    <button
                      type="button"
                      onClick={() => onDeleteAct(a.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'motifs' && (
          <div className="space-y-4 text-xs">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!motifLabel.trim()) return;
                await onCreateMotif({
                  label: motifLabel,
                  durationMin: Number(motifDur) || 20,
                  color: '#2563EB',
                });
                setMotifLabel('');
              }}
              className="flex flex-wrap gap-2"
            >
              <input
                type="text"
                required
                value={motifLabel}
                onChange={(e) => setMotifLabel(e.target.value)}
                placeholder="Nouveau motif de rendez-vous..."
                className="flex-1 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="number"
                value={motifDur}
                onChange={(e) => setMotifDur(e.target.value)}
                className="w-28 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-4 py-2 font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter
              </button>
            </form>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {motifs.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-2.5">
                  <span className="font-medium">{m.label}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular text-slate-400">{m.durationMin} min</span>
                    <button
                      type="button"
                      onClick={() => onDeleteMotif(m.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'horaires' && (
          <div className="max-w-lg space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-medium">Ouverture</label>
                <input
                  type="time"
                  value={form.openTime}
                  onChange={(e) => setForm({ ...form, openTime: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium">Fermeture</label>
                <input
                  type="time"
                  value={form.closeTime}
                  onChange={(e) => setForm({ ...form, closeTime: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => savePatch({ openTime: form.openTime, closeTime: form.closeTime })}
              className="rounded-lg bg-[#2563EB] px-4 py-2 font-semibold text-white"
            >
              Enregistrer les horaires
            </button>
          </div>
        )}

        {tab === 'sauvegarde' && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Sauvegarde manuelle
                </div>
                <div className="text-slate-500">
                  Instantané complet de la base de données (.clxbak) téléchargeable sur clé USB.
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 font-semibold text-white hover:bg-blue-700"
              >
                <HardDriveDownload className="h-4 w-4" />
                Créer une sauvegarde
              </button>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">
                Historique des sauvegardes
              </h3>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] uppercase text-slate-400 dark:border-slate-800">
                    <th className="py-2">Date</th>
                    <th className="py-2">Fichier</th>
                    <th className="py-2">Taille</th>
                    <th className="py-2">Source</th>
                    <th className="py-2">Intégrité</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {backups.map((b) => (
                    <tr key={b.id}>
                      <td className="py-2.5 font-mono-tabular">{b.date}</td>
                      <td className="py-2.5 font-medium">{b.filename}</td>
                      <td className="py-2.5 font-mono-tabular">{b.sizeLabel}</td>
                      <td className="py-2.5">{b.source}</td>
                      <td className="py-2.5 font-mono-tabular text-slate-400">{b.integrityHash}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'licence' && (
          <div className="max-w-lg space-y-4">
            <div className="flex items-start justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Licence à vie — Activée le {settings.licenseActivatedAt}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    Valable à vie sur ce poste, sans abonnement ni renouvellement. Vos données restent accessibles 100 % hors ligne.
                  </p>
                  <div className="mt-2 font-mono-tabular text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    Clé : {settings.licenseKey}
                  </div>
                </div>
              </div>
              <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                Licence à vie
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
