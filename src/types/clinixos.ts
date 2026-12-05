export type UserRole = 'medecin' | 'secretaire';

export type AppRoute =
  | 'dashboard'
  | 'patients'
  | 'patient-detail'
  | 'consultations'
  | 'ordonnances'
  | 'medications'
  | 'planning'
  | 'queue'
  | 'caisse'
  | 'statistics'
  | 'documents'
  | 'posology'
  | 'messages'
  | 'import'
  | 'settings';

export type Sex = 'Masculin' | 'Féminin';

export interface BiometryEntry {
  id: string;
  patientId: string;
  date: string; // YYYY-MM-DD
  heightCm: number;
  weightKg: number;
  bmi: number;
  category: string;
}

export interface Patient {
  id: string;
  code: string; // e.g. P-202609-00024
  lastName: string;
  firstName: string;
  birthDate: string; // YYYY-MM-DD
  sex: Sex;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  city?: string;
  wilaya: string;
  commune?: string;
  bloodGroup?: string;
  socialSecurityNumber?: string;
  mutuelle?: string;
  allergies?: string;
  antecedents?: string;
  heightCm?: number;
  weightKg?: number;
  bmi?: number;
  createdAt: string;
  lastVisit?: string;
  biometryHistory?: BiometryEntry[];
}

export interface Consultation {
  id: string;
  patientId: string;
  patientName: string;
  patientCode?: string;
  date: string; // YYYY-MM-DD
  motif: string;
  systolicBp?: number;
  diastolicBp?: number;
  weightKg?: number;
  heightCm?: number;
  bmi?: number;
  temperatureC?: number;
  glycemiaGL?: number;
  heartRateBpm?: number;
  spo2Percent?: number;
  clinicalExam: string;
  diagnosis: string;
  conduct: string;
  notes?: string;
  createdAt: string;
}

export interface OrdonnanceItem {
  id: string;
  medicationName: string;
  dci?: string;
  isFreeText: boolean;
  dosage: string;
  duration: string;
  renewals: number;
  qsp: string;
  posology: string;
}

export interface Ordonnance {
  id: string;
  patientId: string;
  patientName: string;
  patientAge?: number;
  patientPhone?: string;
  date: string; // YYYY-MM-DD
  type: 'Ordonnance standard' | 'Ordonnance chronique' | 'Ordonnance pédiatrique';
  items: OrdonnanceItem[];
  notes?: string;
  createdAt: string;
}

export interface Medication {
  id: string;
  commercialName: string;
  dci: string;
  form: string;
  dosage: string;
  packaging: string;
  list: 'Liste I' | 'Liste II' | 'Psychotrope' | 'Hors liste';
  laboratory: string;
  registrationNumber: string;
  isCustom?: boolean;
}

export type AppointmentStatus = 'planifié' | 'confirmé' | 'en attente' | 'annulé' | 'terminé';

export interface Appointment {
  id: string;
  patientId?: string;
  patientName: string;
  patientPhone?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMin: number;
  motif: string;
  status: AppointmentStatus;
  notes?: string;
  paid?: boolean;
}

export type QueueStatus = 'en_attente' | 'appele' | 'en_cours' | 'termine' | 'annule';

export interface QueueTicket {
  id: string;
  ticketCode: string; // A001
  patientId?: string;
  patientName: string;
  motif: string;
  status: QueueStatus;
  arrivedAt: string; // HH:mm
  calledAt?: string;
  calledSeq?: number;
  startedAt?: string;
  finishedAt?: string;
  createdAt: string;
}

export type PaymentMethod = 'Espèces' | 'CIB' | 'Edahabia';

export interface Payment {
  id: string;
  receiptNumber: string; // REC-20260929-0001
  patientId?: string;
  patientName: string;
  actName: string;
  amountDa: number;
  method: PaymentMethod;
  note?: string;
  status: 'Encaissé' | 'Annulé';
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface Expense {
  id: string;
  category: string;
  description: string;
  amountDa: number;
  method: PaymentMethod;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface MedicalAct {
  id: string;
  name: string;
  priceDa: number;
  category: string;
}

export interface CashClosure {
  id: string;
  date: string;
  expectedCashDa: number;
  countedCashDa: number;
  varianceDa: number;
  totalRevenueDa: number;
  totalExpensesDa: number;
  note?: string;
  closedBy: string;
  createdAt: string;
}

export type DocumentType =
  | 'Certificat médical'
  | "Certificat d'aptitude"
  | 'Arrêt de travail'
  | 'CGV'
  | 'Bon de mutuelle'
  | 'Courrier médical'
  | 'Compte rendu';

export interface MedicoLegalDocument {
  id: string;
  docNumber: string;
  type: DocumentType;
  patientId: string;
  patientName: string;
  date: string;
  subject: string;
  durationDays?: number;
  recipient?: string;
  content: string;
  createdAt: string;
}

export interface PosologyTemplate {
  id: string;
  label: string;
  category?: string;
}

export interface ChatMessage {
  id: string;
  channel: 'diffusion' | 'reception';
  senderRole: UserRole;
  senderName: string;
  category: 'Message' | 'Alerte' | 'RDV' | 'Rapide';
  content: string;
  timestamp: string;
}

export interface ImportLog {
  id: string;
  date: string;
  source: string;
  filename: string;
  totalRows: number;
  importedRows: number;
  quarantinedRows: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'alert' | 'call';
  read: boolean;
  createdAt: string;
}

export interface AppointmentMotif {
  id: string;
  label: string;
  durationMin: number;
  color: string;
}

export interface ClinicSettings {
  clinicName: string;
  doctorName: string;
  specialty: string;
  phone: string;
  wilaya: string;
  email: string;
  address: string;
  darkMode: boolean;
  alarmMode: 'single' | 'repeat';
  prescriptionTemplate: 'Classique' | 'Moderne' | 'Premium';
  watermarkEnabled: boolean;
  dailyRevenueGoalDa: number;
  autoBackupFrequency: 'Désactivée' | 'Quotidienne' | 'Hebdomadaire';
  workingDays: string[];
  openTime: string;
  closeTime: string;
  licenseKey: string;
  licenseActivatedAt: string;
}

export interface BackupEntry {
  id: string;
  date: string;
  filename: string;
  sizeLabel: string;
  source: 'Manuelle' | 'Automatique';
  integrityHash: string;
}
