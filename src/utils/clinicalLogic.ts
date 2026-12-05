import type { Consultation, Expense, Patient, Payment, QueueTicket } from '../types/clinixos';

export function calculateBMI(weightKg?: number, heightCm?: number): number | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  return Math.round(bmi * 10) / 10;
}

export function getBMICategory(bmi?: number | null): string {
  if (bmi == null || Number.isNaN(bmi)) return '—';
  if (bmi < 18.5) return 'Insuffisance pondérale';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Surpoids';
  return 'Obésité';
}

export function calculateAge(birthDate?: string, referenceDate?: Date): number | null {
  if (!birthDate) return null;
  const parsed = new Date(birthDate);
  if (Number.isNaN(parsed.getTime())) return null;
  const ref = referenceDate ?? new Date();
  let age = ref.getFullYear() - parsed.getFullYear();
  const monthDiff = ref.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && ref.getDate() < parsed.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : 0;
}

export function formatCurrencyDA(amount: number): string {
  const rounded = Math.round(Number(amount) || 0);
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} DA`;
}

export function formatDateFR(isoDate?: string): string {
  if (!isoDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatLongDateFR(date: Date = new Date()): string {
  const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  const months = [
    'Janvier',
    'Février',
    'Mars',
    'Avril',
    'Mai',
    'Juin',
    'Juillet',
    'Août',
    'Septembre',
    'Octobre',
    'Novembre',
    'Décembre',
  ];
  return `${days[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function getInitials(firstName?: string, lastName?: string): string {
  const a = (lastName || '').trim().charAt(0).toUpperCase();
  const b = (firstName || '').trim().charAt(0).toUpperCase();
  return `${a}${b}` || 'PT';
}

export function generatePatientCode(sequence: number, date: Date = new Date()): string {
  const ym = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
  return `P-${ym}-${String(sequence).padStart(5, '0')}`;
}

export function generateReceiptNumber(sequence: number, isoDate: string): string {
  const compact = isoDate.replace(/-/g, '').slice(0, 8);
  return `REC-${compact}-${String(sequence).padStart(4, '0')}`;
}

export function generateNextTicketCode(tickets: Pick<QueueTicket, 'ticketCode'>[]): string {
  let maxNum = 0;
  for (const t of tickets) {
    const match = /^A(\d+)$/i.exec((t.ticketCode || '').trim());
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `A${String(maxNum + 1).padStart(3, '0')}`;
}

export interface CsvColumnMapping {
  lastName: number;
  firstName: number;
  phone: number;
  sex?: number;
  birthDate?: number;
  wilaya?: number;
  address?: number;
}

export interface CsvRowValidationResult {
  validRows: Array<{
    lastName: string;
    firstName: string;
    phone: string;
    sex: 'Masculin' | 'Féminin';
    birthDate: string;
    wilaya: string;
    address: string;
  }>;
  quarantinedRows: Array<{
    rowNumber: number;
    raw: string[];
    reason: string;
  }>;
}

export function parseCsvLines(csvText: string): string[][] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];
  const delimiter = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';

  return lines.map((line) => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
}

export function parseAndValidatePatientCSV(
  csvText: string,
  mapping: CsvColumnMapping,
  existingPhones: Set<string> = new Set(),
): CsvRowValidationResult {
  const rows = parseCsvLines(csvText);
  if (rows.length <= 1) {
    return { validRows: [], quarantinedRows: [] };
  }

  const validRows: CsvRowValidationResult['validRows'] = [];
  const quarantinedRows: CsvRowValidationResult['quarantinedRows'] = [];
  const seenPhones = new Set<string>(existingPhones);

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const lastName = (row[mapping.lastName] ?? '').trim();
    const firstName = (row[mapping.firstName] ?? '').trim();
    const phone = (row[mapping.phone] ?? '').replace(/\s+/g, '').trim();

    if (!lastName || !firstName) {
      quarantinedRows.push({ rowNumber: i + 1, raw: row, reason: 'Nom ou prénom manquant' });
      continue;
    }
    if (!phone || phone.length < 8) {
      quarantinedRows.push({ rowNumber: i + 1, raw: row, reason: 'Numéro de téléphone invalide' });
      continue;
    }
    if (seenPhones.has(phone)) {
      quarantinedRows.push({ rowNumber: i + 1, raw: row, reason: 'Doublon détecté (téléphone)' });
      continue;
    }
    seenPhones.add(phone);

    const rawSex = mapping.sex !== undefined ? (row[mapping.sex] ?? '').toLowerCase() : '';
    const sex: 'Masculin' | 'Féminin' =
      rawSex.startsWith('f') || rawSex.includes('fem') ? 'Féminin' : 'Masculin';
    const birthDate =
      mapping.birthDate !== undefined && row[mapping.birthDate]
        ? row[mapping.birthDate].trim()
        : '1990-01-01';
    const wilaya =
      mapping.wilaya !== undefined && row[mapping.wilaya] ? row[mapping.wilaya].trim() : 'Alger';
    const address =
      mapping.address !== undefined && row[mapping.address] ? row[mapping.address].trim() : '';

    validRows.push({
      lastName,
      firstName,
      phone,
      sex,
      birthDate,
      wilaya,
      address,
    });
  }

  return { validRows, quarantinedRows };
}

export function computeCashSummary(payments: Payment[], expenses: Expense[], date?: string) {
  const activePayments = payments.filter(
    (p) => p.status === 'Encaissé' && (!date || p.date === date),
  );
  const activeExpenses = expenses.filter((e) => !date || e.date === date);

  let especes = 0;
  let cib = 0;
  let edahabia = 0;
  for (const p of activePayments) {
    if (p.method === 'Espèces') especes += p.amountDa;
    else if (p.method === 'CIB') cib += p.amountDa;
    else if (p.method === 'Edahabia') edahabia += p.amountDa;
  }

  const totalRevenueDa = especes + cib + edahabia;
  const totalExpensesDa = activeExpenses.reduce((acc, e) => acc + e.amountDa, 0);
  const netBalanceDa = totalRevenueDa - totalExpensesDa;

  return {
    totalRevenueDa,
    especes,
    cib,
    edahabia,
    totalExpensesDa,
    netBalanceDa,
    transactionCount: activePayments.length,
  };
}

export function computeStatistics(
  consultations: Consultation[],
  payments: Payment[],
  patients: Patient[],
  rangeDays: number,
  endDateStr: string,
) {
  const end = new Date(`${endDateStr}T23:59:59`);
  const start = new Date(end);
  start.setDate(start.getDate() - (rangeDays - 1));
  start.setHours(0, 0, 0, 0);

  const inRange = (dStr: string) => {
    const d = new Date(`${dStr.slice(0, 10)}T12:00:00`);
    return d >= start && d <= end;
  };

  const filteredConsults = consultations.filter((c) => inRange(c.date));
  const filteredPayments = payments.filter((p) => p.status === 'Encaissé' && inRange(p.date));
  const filteredNewPatients = patients.filter((p) => inRange(p.createdAt));

  const totalRevenue = filteredPayments.reduce((s, p) => s + p.amountDa, 0);
  const avgTicket =
    filteredPayments.length > 0 ? Math.round(totalRevenue / filteredPayments.length) : 0;

  const menCount = patients.filter((p) => p.sex === 'Masculin').length;
  const womenCount = patients.filter((p) => p.sex === 'Féminin').length;

  // Build daily series
  const dailySeries: Array<{
    date: string;
    label: string;
    revenue: number;
    consultations: number;
    newPatients: number;
  }> = [];

  const buckets = rangeDays > 60 ? 12 : rangeDays;
  if (rangeDays > 60) {
    // Monthly buckets for 12 mois
    for (let i = 11; i >= 0; i--) {
      const mDate = new Date(end.getFullYear(), end.getMonth() - i, 1);
      const ym = `${mDate.getFullYear()}-${String(mDate.getMonth() + 1).padStart(2, '0')}`;
      const label = `${String(mDate.getMonth() + 1).padStart(2, '0')}/${String(mDate.getFullYear()).slice(-2)}`;
      dailySeries.push({
        date: ym,
        label,
        revenue: filteredPayments
          .filter((p) => p.date.startsWith(ym))
          .reduce((s, p) => s + p.amountDa, 0),
        consultations: filteredConsults.filter((c) => c.date.startsWith(ym)).length,
        newPatients: filteredNewPatients.filter((p) => p.createdAt.startsWith(ym)).length,
      });
    }
  } else {
    for (let i = buckets - 1; i >= 0; i--) {
      const d = new Date(end);
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      dailySeries.push({
        date: iso,
        label,
        revenue: filteredPayments
          .filter((p) => p.date === iso)
          .reduce((s, p) => s + p.amountDa, 0),
        consultations: filteredConsults.filter((c) => c.date === iso).length,
        newPatients: filteredNewPatients.filter((p) => p.createdAt.slice(0, 10) === iso).length,
      });
    }
  }

  return {
    totalConsultations: filteredConsults.length,
    totalRevenue,
    newPatientsCount: filteredNewPatients.length,
    avgTicket,
    menCount,
    womenCount,
    totalPatients: patients.length,
    dailySeries,
  };
}

export function buildCsvExport(headers: string[], rows: Array<Array<string | number>>): string {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escapeCell).join(';'), ...rows.map((r) => r.map(escapeCell).join(';'))].join(
    '\n',
  );
}

export function formatOrdonnancePreviewLine(item: {
  medicationName: string;
  dosage?: string;
  posology?: string;
  duration?: string;
  qsp?: string;
}): { title: string; subtitle: string } {
  const name = (item.medicationName || '').trim();
  const dosage = (item.dosage || '').trim();
  const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();
  const showDosage = Boolean(dosage) && !norm(name).includes(norm(dosage));
  const title = showDosage ? `${name} ${dosage}` : name;

  const posology = (item.posology || '').trim();
  const duration = (item.duration || '').trim();
  const qsp = (item.qsp || '').trim();

  const lowerPoso = posology.toLowerCase();
  const hasDuration =
    Boolean(duration) &&
    (lowerPoso.includes(duration.toLowerCase()) ||
      norm(posology).includes(norm(`pendant ${duration}`)));

  let subtitle = posology ? `— Posologie : ${posology}` : '— Posologie : —';
  if (duration && !hasDuration) {
    subtitle += ` pendant ${duration}`;
  }
  if (qsp) {
    subtitle += ` (QSP : ${qsp})`;
  }
  return { title, subtitle };
}

export function sortCalledTicketsByRecency(tickets: QueueTicket[]): QueueTicket[] {
  return [...tickets].sort((a, b) => {
    const seqDiff = (b.calledSeq ?? 0) - (a.calledSeq ?? 0);
    if (seqDiff !== 0) return seqDiff;
    const timeDiff = (b.calledAt ?? '').localeCompare(a.calledAt ?? '');
    if (timeDiff !== 0) return timeDiff;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function selectCurrentCalledTicket(queue: QueueTicket[]): QueueTicket | null {
  const called = sortCalledTicketsByRecency(queue.filter((q) => q.status === 'appele'));
  if (called.length > 0) return called[0];
  const inProgress = sortCalledTicketsByRecency(queue.filter((q) => q.status === 'en_cours'));
  if (inProgress.length > 0) return inProgress[0];
  return null;
}
