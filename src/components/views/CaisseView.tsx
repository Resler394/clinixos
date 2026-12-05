import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CreditCard,
  Smartphone,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  Download,
} from 'lucide-react';
import {
  buildCsvExport,
  computeCashSummary,
  formatCurrencyDA,
  formatDateFR,
  formatLongDateFR,
  generateReceiptNumber,
} from '../../utils/clinicalLogic';
import type {
  CashClosure,
  ClinicSettings,
  Expense,
  MedicalAct,
  Patient,
  Payment,
  PaymentMethod,
} from '../../types/clinixos';

interface CaisseViewProps {
  today: string;
  payments: Payment[];
  expenses: Expense[];
  acts: MedicalAct[];
  closures: CashClosure[];
  patients: Patient[];
  settings: ClinicSettings;
  onCreatePayment: (payload: Partial<Payment>) => Promise<void>;
  onCancelPayment: (id: string) => Promise<void>;
  onCreateExpense: (payload: Partial<Expense>) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  onCreateAct: (payload: Partial<MedicalAct>) => Promise<void>;
  onDeleteAct: (id: string) => Promise<void>;
  onCreateClosure: (payload: Partial<CashClosure>) => Promise<void>;
}

type CaisseTab = 'encaissements' | 'depenses' | 'actes' | 'cloture' | 'rapports';

export const CaisseView: React.FC<CaisseViewProps> = ({
  today,
  payments,
  expenses,
  acts,
  closures,
  patients,
  settings,
  onCreatePayment,
  onCancelPayment,
  onCreateExpense,
  onDeleteExpense,
  onCreateAct,
  onDeleteAct,
  onCreateClosure,
}) => {
  const [tab, setTab] = useState<CaisseTab>('encaissements');

  // Encaisser form
  const [patientQuery, setPatientQuery] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedActId, setSelectedActId] = useState('LIBRE');
  const [amountDa, setAmountDa] = useState('2000');
  const [note, setNote] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Espèces');
  const [submitting, setSubmitting] = useState(false);

  // Expenses form
  const [expCategory, setExpCategory] = useState('Fournitures');
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expMethod, setExpMethod] = useState<PaymentMethod>('Espèces');

  // Actes form
  const [actName, setActName] = useState('');
  const [actPrice, setActPrice] = useState('');
  const [actCategory, setActCategory] = useState('Consultation');

  // Closure form
  const [countedCash, setCountedCash] = useState('');
  const [closureNote, setClosureNote] = useState('');

  const todayPayments = useMemo(() => payments.filter((p) => p.date === today), [payments, today]);
  const summary = useMemo(() => computeCashSummary(payments, expenses, today), [payments, expenses, today]);

  const matchingPatients = useMemo(() => {
    const q = patientQuery.trim().toLowerCase();
    if (!q) return [];
    return patients
      .filter(
        (p) =>
          `${p.lastName} ${p.firstName}`.toLowerCase().includes(q) ||
          p.phone.includes(q),
      )
      .slice(0, 5);
  }, [patients, patientQuery]);

  const nextReceipt = generateReceiptNumber(todayPayments.length + 1, today);
  const goalPct = Math.min(
    100,
    Math.round((summary.totalRevenueDa / Math.max(1, settings.dailyRevenueGoalDa || 15000)) * 100),
  );

  const handleActChange = (val: string) => {
    setSelectedActId(val);
    if (val === 'LIBRE') return;
    const found = acts.find((a) => a.id === val);
    if (found) setAmountDa(String(found.priceDa));
  };

  const handleEncaisser = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amountDa);
    if (!amt || amt <= 0) return;
    setSubmitting(true);
    try {
      const selectedP = patients.find((p) => p.id === selectedPatientId);
      const selectedAct = acts.find((a) => a.id === selectedActId);
      await onCreatePayment({
        patientId: selectedP?.id,
        patientName: selectedP
          ? `${selectedP.lastName} ${selectedP.firstName}`
          : patientQuery.trim() || 'Patient de passage',
        actName: selectedAct ? selectedAct.name : 'Acte libre',
        amountDa: amt,
        method,
        note,
      });
      setNote('');
      setPatientQuery('');
      setSelectedPatientId('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!amt || amt <= 0 || !expDesc.trim()) return;
    await onCreateExpense({
      category: expCategory,
      description: expDesc,
      amountDa: amt,
      method: expMethod,
    });
    setExpDesc('');
    setExpAmount('');
  };

  const handleAddAct = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(actPrice);
    if (!actName.trim() || Number.isNaN(price)) return;
    await onCreateAct({ name: actName, priceDa: price, category: actCategory });
    setActName('');
    setActPrice('');
  };

  const handleClosure = async (e: React.FormEvent) => {
    e.preventDefault();
    const counted = Number(countedCash || summary.especes);
    await onCreateClosure({
      expectedCashDa: summary.especes,
      countedCashDa: counted,
      totalRevenueDa: summary.totalRevenueDa,
      totalExpensesDa: summary.totalExpensesDa,
      note: closureNote,
    });
    setCountedCash('');
    setClosureNote('');
  };

  const exportCashCsv = () => {
    const csv = buildCsvExport(
      ['Reçu', 'Date', 'Patient', 'Acte', 'Mode', 'Montant (DA)', 'Statut'],
      payments.map((p) => [
        p.receiptNumber,
        p.date,
        p.patientName,
        p.actName,
        p.method,
        p.amountDa,
        p.status,
      ]),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `caisse-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Caisse</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {formatLongDateFR(new Date(`${today}T12:00:00`))}
        </p>
      </div>

      {/* Main Card Container matching image_ec4de0bd.png */}
      <div className="rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {/* Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-slate-100 px-5 pt-3 dark:border-slate-800">
          {[
            { id: 'encaissements', label: 'Encaissements' },
            { id: 'depenses', label: 'Dépenses' },
            { id: 'actes', label: 'Actes & tarifs' },
            { id: 'cloture', label: 'Clôture' },
            { id: 'rapports', label: 'Rapports' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as CaisseTab)}
              className={`border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'border-[#2563EB] text-[#2563EB] dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === 'encaissements' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Left: Encaisser form */}
                <form
                  onSubmit={handleEncaisser}
                  className="lg:col-span-7 rounded-xl border border-slate-200/80 p-5 space-y-4 dark:border-slate-800"
                >
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Encaisser
                    </h2>
                    <p className="text-xs text-slate-400">
                      Enregistre un paiement et génère le ticket de caisse
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    Prochain reçu :{' '}
                    <strong className="font-mono-tabular text-slate-900 dark:text-white">
                      {nextReceipt}
                    </strong>
                  </div>

                  <div className="relative">
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Patient (facultatif)
                    </label>
                    <input
                      type="text"
                      value={patientQuery}
                      onChange={(e) => {
                        setPatientQuery(e.target.value);
                        setSelectedPatientId('');
                      }}
                      placeholder="Rechercher un patient (nom, téléphone)..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                    {matchingPatients.length > 0 && !selectedPatientId && (
                      <div className="absolute left-0 right-0 top-full z-10 mt-1 rounded-lg border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-800">
                        {matchingPatients.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSelectedPatientId(p.id);
                              setPatientQuery(`${p.lastName} ${p.firstName}`);
                            }}
                            className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-700"
                          >
                            <span className="font-medium">
                              {p.lastName} {p.firstName}
                            </span>
                            <span className="font-mono-tabular text-slate-400">{p.phone}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Acte
                    </label>
                    <select
                      value={selectedActId}
                      onChange={(e) => handleActChange(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="LIBRE">Acte libre (montant manuel)</option>
                      {acts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} — {formatCurrencyDA(a.priceDa)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Montant (DA) *
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        value={amountDa}
                        onChange={(e) => setAmountDa(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono-tabular text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Note
                      </label>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Facultatif"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Mode de paiement
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'Espèces', icon: Banknote },
                          { id: 'CIB', icon: CreditCard },
                          { id: 'Edahabia', icon: Smartphone },
                        ] as const
                      ).map((m) => {
                        const Icon = m.icon;
                        const active = method === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setMethod(m.id)}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition-colors ${
                              active
                                ? 'border-[#2563EB] bg-blue-50/70 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-300'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {m.id}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-lg bg-[#2563EB] py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {submitting
                      ? 'Validation...'
                      : `Encaisser ${formatCurrencyDA(Number(amountDa) || 0)}`}
                  </button>
                </form>

                {/* Right: Recettes du jour */}
                <div className="lg:col-span-5 rounded-xl border border-slate-200/80 p-5 space-y-4 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Recettes du jour
                    </h2>
                    <span className="font-mono-tabular text-xs text-slate-400">
                      Objectif : {formatCurrencyDA(settings.dailyRevenueGoalDa)} ({goalPct}%)
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-[#2563EB] transition-all"
                      style={{ width: `${goalPct}%` }}
                    />
                  </div>

                  <div className="space-y-3 pt-1">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB] dark:bg-blue-950/60">
                        <Banknote className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-mono-tabular text-base font-bold text-slate-900 dark:text-white">
                          {formatCurrencyDA(summary.totalRevenueDa)}
                        </div>
                        <div className="text-[11px] text-slate-400">Total du jour</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60">
                        <Banknote className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrencyDA(summary.especes)}
                        </div>
                        <div className="text-[11px] text-slate-400">Espèces</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/60">
                        <CreditCard className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrencyDA(summary.cib)}
                        </div>
                        <div className="text-[11px] text-slate-400">CIB</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60">
                        <Smartphone className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrencyDA(summary.edahabia)}
                        </div>
                        <div className="text-[11px] text-slate-400">Edahabia</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Encaissements du jour table */}
              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
                  Encaissements du jour ({todayPayments.length})
                </h3>
                <div className="overflow-x-auto rounded-lg border border-slate-100 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400 dark:border-slate-800">
                        <th className="px-4 py-2.5">Reçu</th>
                        <th className="px-4 py-2.5">Patient</th>
                        <th className="px-4 py-2.5">Acte</th>
                        <th className="px-4 py-2.5">Mode</th>
                        <th className="px-4 py-2.5">Montant</th>
                        <th className="px-4 py-2.5">Statut</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {todayPayments.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-slate-400">
                            Aucun encaissement aujourd&apos;hui.
                          </td>
                        </tr>
                      ) : (
                        todayPayments.map((p) => (
                          <tr key={p.id}>
                            <td className="px-4 py-3 font-mono-tabular font-medium text-slate-700 dark:text-slate-300">
                              {p.receiptNumber}
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                              {p.patientName}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                              {p.actName}
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                              {p.method}
                            </td>
                            <td className="px-4 py-3 font-mono-tabular font-bold text-slate-900 dark:text-white">
                              {formatCurrencyDA(p.amountDa)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                                  p.status === 'Encaissé'
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                }`}
                              >
                                {p.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => window.print()}
                                  aria-label="Imprimer le reçu"
                                  className="text-slate-400 hover:text-slate-700"
                                >
                                  <Printer className="h-3.5 w-3.5" />
                                </button>
                                {p.status === 'Encaissé' && (
                                  <button
                                    type="button"
                                    onClick={() => onCancelPayment(p.id)}
                                    className="text-[11px] font-medium text-rose-600 hover:underline"
                                  >
                                    Annuler
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'depenses' && (
            <div className="space-y-5">
              <form onSubmit={handleAddExpense} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Fournitures">Fournitures</option>
                  <option value="Loyer & Charges">Loyer &amp; Charges</option>
                  <option value="Matériel médical">Matériel médical</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
                <input
                  type="text"
                  required
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="Description de la dépense..."
                  className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="number"
                  required
                  min={1}
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="Montant (DA)"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter
                </button>
              </form>

              <div className="divide-y divide-slate-100 rounded-lg border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {expenses.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    Aucune dépense enregistrée.
                  </p>
                ) : (
                  expenses.map((ex) => (
                    <div key={ex.id} className="flex items-center justify-between px-4 py-3 text-xs">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {ex.description}
                        </span>
                        <span className="ml-2 text-slate-400">
                          {ex.category} · {formatDateFR(ex.date)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono-tabular font-bold text-rose-600">
                          -{formatCurrencyDA(ex.amountDa)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(ex.id)}
                          aria-label="Supprimer dépense"
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'actes' && (
            <div className="space-y-4">
              <form onSubmit={handleAddAct} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  required
                  value={actName}
                  onChange={(e) => setActName(e.target.value)}
                  placeholder="Nom de l'acte (ex : Échographie)"
                  className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <input
                  type="number"
                  required
                  min={0}
                  value={actPrice}
                  onChange={(e) => setActPrice(e.target.value)}
                  placeholder="Tarif (DA)"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter acte
                </button>
              </form>

              <div className="divide-y divide-slate-100 rounded-lg border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {acts.map((a) => (
                  <div key={a.id} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">{a.name}</span>
                      <span className="ml-2 text-slate-400">{a.category}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono-tabular font-bold text-slate-900 dark:text-white">
                        {formatCurrencyDA(a.priceDa)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteAct(a.id)}
                        aria-label={`Supprimer ${a.name}`}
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

          {tab === 'cloture' && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <form
                onSubmit={handleClosure}
                className="space-y-3 rounded-xl border border-slate-100 p-4 text-xs dark:border-slate-800"
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Clôture de caisse journalière
                </h3>
                <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                  <div>
                    <div className="text-slate-400">Espèces attendues</div>
                    <div className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                      {formatCurrencyDA(summary.especes)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Total recettes</div>
                    <div className="font-mono-tabular text-sm font-bold text-emerald-600">
                      {formatCurrencyDA(summary.totalRevenueDa)}
                    </div>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-medium">Espèces comptées (DA)</label>
                  <input
                    type="number"
                    value={countedCash}
                    onChange={(e) => setCountedCash(e.target.value)}
                    placeholder={String(summary.especes)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium">Observations</label>
                  <input
                    type="text"
                    value={closureNote}
                    onChange={(e) => setClosureNote(e.target.value)}
                    placeholder="RAS"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 font-semibold text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Valider la clôture
                </button>
              </form>

              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Historique des clôtures
                </h3>
                {closures.length === 0 ? (
                  <p className="py-6 text-xs text-slate-400">Aucune clôture enregistrée.</p>
                ) : (
                  closures.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-slate-100 p-3 text-xs dark:border-slate-800"
                    >
                      <div className="flex justify-between font-semibold">
                        <span>{formatDateFR(c.date)}</span>
                        <span className="font-mono-tabular">{formatCurrencyDA(c.totalRevenueDa)}</span>
                      </div>
                      <div className="mt-1 text-slate-500">
                        Espèces comptées : {formatCurrencyDA(c.countedCashDa)} (Écart :{' '}
                        {formatCurrencyDA(c.varianceDa)}) · Par {c.closedBy}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'rapports' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Rapport financier global
                  </h3>
                  <p className="text-xs text-slate-400">
                    Synthèse des encaissements et dépenses enregistrés
                  </p>
                </div>
                <button
                  type="button"
                  onClick={exportCashCsv}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exporter CSV
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                  <div className="text-xs text-slate-400">Total Encaissé</div>
                  <div className="mt-1 font-mono-tabular text-xl font-bold text-emerald-600">
                    {formatCurrencyDA(
                      payments
                        .filter((p) => p.status === 'Encaissé')
                        .reduce((s, p) => s + p.amountDa, 0),
                    )}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                  <div className="text-xs text-slate-400">Total Dépenses</div>
                  <div className="mt-1 font-mono-tabular text-xl font-bold text-rose-600">
                    {formatCurrencyDA(expenses.reduce((s, e) => s + e.amountDa, 0))}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                  <div className="text-xs text-slate-400">Solde Net</div>
                  <div className="mt-1 font-mono-tabular text-xl font-bold text-slate-900 dark:text-white">
                    {formatCurrencyDA(
                      payments
                        .filter((p) => p.status === 'Encaissé')
                        .reduce((s, p) => s + p.amountDa, 0) -
                        expenses.reduce((s, e) => s + e.amountDa, 0),
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
