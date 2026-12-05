import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvExport,
  calculateAge,
  calculateBMI,
  computeCashSummary,
  formatCurrencyDA,
  formatDateFR,
  formatOrdonnancePreviewLine,
  generateNextTicketCode,
  generatePatientCode,
  generateReceiptNumber,
  getBMICategory,
  parseAndValidatePatientCSV,
  selectCurrentCalledTicket,
} from './clinicalLogic';
import type { Expense, Payment, QueueTicket } from '../types/clinixos';

test('BMI calculation and categorization match clinical thresholds', () => {
  const bmi = calculateBMI(70, 175);
  assert.equal(bmi, 22.9);
  assert.equal(getBMICategory(bmi), 'Normal');
  assert.equal(getBMICategory(17.2), 'Insuffisance pondérale');
  assert.equal(getBMICategory(27.5), 'Surpoids');
  assert.equal(getBMICategory(32.1), 'Obésité');
  assert.equal(calculateBMI(0, 175), null);
});

test('Age calculation handles birthday before and after reference date', () => {
  const ref = new Date('2026-09-29T12:00:00Z');
  assert.equal(calculateAge('2003-02-22', ref), 23);
  assert.equal(calculateAge('2003-11-15', ref), 22);
});

test('Algerian currency and French date formatting', () => {
  assert.equal(formatCurrencyDA(3500), '3 500 DA');
  assert.equal(formatCurrencyDA(125000), '125 000 DA');
  assert.equal(formatDateFR('2026-09-29'), '29/09/2026');
});

test('Code generators produce sequential Clinixos identifiers', () => {
  assert.equal(generatePatientCode(24, new Date('2026-09-29')), 'P-202609-00024');
  assert.equal(generateReceiptNumber(3, '2026-09-28'), 'REC-20260928-0003');
  assert.equal(
    generateNextTicketCode([{ ticketCode: 'A001' }, { ticketCode: 'A003' }]),
    'A004',
  );
  assert.equal(generateNextTicketCode([]), 'A001');
});

test('CSV import parser validates rows and quarantines invalid or duplicate entries', () => {
  const csv = [
    'Nom;Prenom;Telephone;Sexe;Wilaya',
    'Benali;Yacine;0550112233;M;Alger',
    'Khelifi;Nadia;0550112233;F;Oran', // duplicate phone
    ';Amel;0770998877;F;Blida', // missing last name
    'Mansouri;Karim;123;M;Setif', // invalid phone
    'Ziani;Meriem;0661223344;F;Constantine',
  ].join('\n');

  const result = parseAndValidatePatientCSV(csv, {
    lastName: 0,
    firstName: 1,
    phone: 2,
    sex: 3,
    wilaya: 4,
  });

  assert.equal(result.validRows.length, 2);
  assert.equal(result.validRows[0].lastName, 'Benali');
  assert.equal(result.validRows[1].sex, 'Féminin');
  assert.equal(result.quarantinedRows.length, 3);
});

test('Cash register summary aggregates active payments by method and deducts expenses', () => {
  const payments: Payment[] = [
    {
      id: '1',
      receiptNumber: 'REC-1',
      patientName: 'Amrani Hiba',
      actName: 'Consultation',
      amountDa: 2000,
      method: 'Espèces',
      status: 'Encaissé',
      date: '2026-09-29',
      createdAt: '2026-09-29T10:00:00Z',
    },
    {
      id: '2',
      receiptNumber: 'REC-2',
      patientName: 'Benali Ahmed',
      actName: 'Certificat',
      amountDa: 1500,
      method: 'CIB',
      status: 'Encaissé',
      date: '2026-09-29',
      createdAt: '2026-09-29T11:00:00Z',
    },
    {
      id: '3',
      receiptNumber: 'REC-3',
      patientName: 'Test',
      actName: 'Annulé',
      amountDa: 3000,
      method: 'Edahabia',
      status: 'Annulé',
      date: '2026-09-29',
      createdAt: '2026-09-29T12:00:00Z',
    },
  ];
  const expenses: Expense[] = [
    {
      id: 'e1',
      category: 'Fournitures',
      description: 'Papier A5',
      amountDa: 500,
      method: 'Espèces',
      date: '2026-09-29',
      createdAt: '2026-09-29T09:00:00Z',
    },
  ];

  const summary = computeCashSummary(payments, expenses, '2026-09-29');
  assert.equal(summary.totalRevenueDa, 3500);
  assert.equal(summary.especes, 2000);
  assert.equal(summary.cib, 1500);
  assert.equal(summary.edahabia, 0);
  assert.equal(summary.totalExpensesDa, 500);
  assert.equal(summary.netBalanceDa, 3000);
  assert.equal(summary.transactionCount, 2);
});

test('CSV export builder properly quotes special characters', () => {
  const csv = buildCsvExport(['Date', 'Note'], [['2026-09-29', 'Consultation, suivi; OK']]);
  assert.equal(csv, 'Date;Note\n2026-09-29;"Consultation, suivi; OK"');
});

test('Ordonnance preview formatter avoids duplicate dosage and duplicate duration', () => {
  const doliprane = formatOrdonnancePreviewLine({
    medicationName: 'Doliprane 500 mg',
    dosage: '500mg',
    posology: '1 comprimé matin et soir',
    duration: '7 jours',
    qsp: '1 boîte',
  });
  assert.equal(doliprane.title, 'Doliprane 500 mg');
  assert.equal(
    doliprane.subtitle,
    '— Posologie : 1 comprimé matin et soir pendant 7 jours (QSP : 1 boîte)',
  );

  const amoxypen = formatOrdonnancePreviewLine({
    medicationName: 'Amoxypen 500 mg',
    dosage: '500mg',
    posology: '1 gélule 2 fois par jour pendant 10 jours',
    duration: '10 jours',
    qsp: '1 boîte',
  });
  assert.equal(amoxypen.title, 'Amoxypen 500 mg');
  assert.equal(
    amoxypen.subtitle,
    '— Posologie : 1 gélule 2 fois par jour pendant 10 jours (QSP : 1 boîte)',
  );

  const augmentin = formatOrdonnancePreviewLine({
    medicationName: 'AUGMENTIN',
    dosage: '1g',
    posology: '1 sachet matin et soir',
    duration: '8 jours',
  });
  assert.equal(augmentin.title, 'AUGMENTIN 1g');
  assert.equal(augmentin.subtitle, '— Posologie : 1 sachet matin et soir pendant 8 jours');
});

test('selectCurrentCalledTicket prioritizes most recently called ticket for Écran TV', () => {
  const tickets: QueueTicket[] = [
    {
      id: 'q-1',
      ticketCode: 'A001',
      patientName: 'Amrani Hiba',
      motif: 'Contrôle',
      status: 'appele',
      arrivedAt: '14:15',
      calledAt: '14:20',
      calledSeq: 1,
      createdAt: '2026-09-29T14:15:00Z',
    },
    {
      id: 'q-2',
      ticketCode: 'A002',
      patientName: 'Khelifi Nadia',
      motif: 'Consultation',
      status: 'appele',
      arrivedAt: '14:22',
      calledAt: '14:20',
      calledSeq: 2,
      createdAt: '2026-09-29T14:22:00Z',
    },
    {
      id: 'q-3',
      ticketCode: 'A003',
      patientName: 'Mansouri Karim',
      motif: 'Contrôle',
      status: 'en_attente',
      arrivedAt: '14:28',
      createdAt: '2026-09-29T14:28:00Z',
    },
  ];
  assert.equal(selectCurrentCalledTicket(tickets)?.ticketCode, 'A002');
});
