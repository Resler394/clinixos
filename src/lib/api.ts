import type {
  Appointment,
  AppointmentMotif,
  BackupEntry,
  CashClosure,
  ChatMessage,
  ClinicSettings,
  Consultation,
  Expense,
  ImportLog,
  MedicalAct,
  Medication,
  MedicoLegalDocument,
  NotificationItem,
  Ordonnance,
  Patient,
  Payment,
  PosologyTemplate,
  QueueTicket,
  UserRole,
} from '../types/clinixos';

let sessionToken: string | null = null;

export interface BootstrapData {
  role: UserRole;
  displayName: string;
  today: string;
  settings: ClinicSettings;
  patients: Patient[];
  consultations: Consultation[];
  ordonnances: Ordonnance[];
  medications: Medication[];
  appointments: Appointment[];
  queue: QueueTicket[];
  payments: Payment[];
  expenses: Expense[];
  acts: MedicalAct[];
  closures: CashClosure[];
  documents: MedicoLegalDocument[];
  posologies: PosologyTemplate[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  importLogs: ImportLog[];
  appointmentMotifs: AppointmentMotif[];
  backups: BackupEntry[];
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (sessionToken) {
    headers.Authorization = `Bearer ${sessionToken}`;
  }
  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erreur serveur (${res.status})`);
  }
  return data as T;
}

export async function initSession(role: UserRole = 'medecin'): Promise<{ token: string; role: UserRole }> {
  const data = await request<{ token: string; role: UserRole }>('/auth/session', {
    method: 'POST',
    body: JSON.stringify({ role }),
  });
  sessionToken = data.token;
  return data;
}

export async function switchRole(role: UserRole): Promise<{ role: UserRole; displayName: string }> {
  return request('/auth/role', {
    method: 'POST',
    body: JSON.stringify({ role }),
  });
}

export async function fetchBootstrap(): Promise<BootstrapData> {
  return request<BootstrapData>('/bootstrap');
}

export async function globalSearch(q: string): Promise<{
  patients: Patient[];
  consultations: Consultation[];
  medications: Medication[];
}> {
  return request(`/search?q=${encodeURIComponent(q)}`);
}

export const api = {
  createPatient: (payload: Partial<Patient>) =>
    request<Patient>('/patients', { method: 'POST', body: JSON.stringify(payload) }),
  updatePatient: (id: string, payload: Partial<Patient>) =>
    request<Patient>(`/patients/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deletePatient: (id: string) =>
    request<{ deleted: boolean }>(`/patients/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  addBiometry: (patientId: string, payload: { heightCm: number; weightKg: number; date: string }) =>
    request<Patient>(`/patients/${encodeURIComponent(patientId)}/biometry`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createConsultation: (payload: Partial<Consultation>) =>
    request<Consultation>('/consultations', { method: 'POST', body: JSON.stringify(payload) }),
  deleteConsultation: (id: string) =>
    request<{ deleted: boolean }>(`/consultations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createOrdonnance: (payload: Partial<Ordonnance>) =>
    request<Ordonnance>('/ordonnances', { method: 'POST', body: JSON.stringify(payload) }),
  updateOrdonnance: (id: string, payload: Partial<Ordonnance>) =>
    request<Ordonnance>(`/ordonnances/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteOrdonnance: (id: string) =>
    request<{ deleted: boolean }>(`/ordonnances/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createMedication: (payload: Partial<Medication>) =>
    request<Medication>('/medications', { method: 'POST', body: JSON.stringify(payload) }),

  createAppointment: (payload: Partial<Appointment>) =>
    request<Appointment>('/appointments', { method: 'POST', body: JSON.stringify(payload) }),
  updateAppointment: (id: string, payload: Partial<Appointment>) =>
    request<Appointment>(`/appointments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteAppointment: (id: string) =>
    request<{ deleted: boolean }>(`/appointments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createQueueTicket: (payload: { patientId?: string; patientName: string; motif: string }) =>
    request<QueueTicket>('/queue', { method: 'POST', body: JSON.stringify(payload) }),
  updateQueueStatus: (id: string, status: QueueTicket['status']) =>
    request<QueueTicket>(`/queue/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  callNextTicket: () => request<QueueTicket>('/queue/call-next', { method: 'POST' }),

  createPayment: (payload: Partial<Payment>) =>
    request<Payment>('/payments', { method: 'POST', body: JSON.stringify(payload) }),
  cancelPayment: (id: string) =>
    request<Payment>(`/payments/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' }),

  createExpense: (payload: Partial<Expense>) =>
    request<Expense>('/expenses', { method: 'POST', body: JSON.stringify(payload) }),
  deleteExpense: (id: string) =>
    request<{ deleted: boolean }>(`/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createAct: (payload: Partial<MedicalAct>) =>
    request<MedicalAct>('/acts', { method: 'POST', body: JSON.stringify(payload) }),
  deleteAct: (id: string) =>
    request<{ deleted: boolean }>(`/acts/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createClosure: (payload: Partial<CashClosure>) =>
    request<CashClosure>('/closures', { method: 'POST', body: JSON.stringify(payload) }),

  createDocument: (payload: Partial<MedicoLegalDocument>) =>
    request<MedicoLegalDocument>('/documents', { method: 'POST', body: JSON.stringify(payload) }),
  deleteDocument: (id: string) =>
    request<{ deleted: boolean }>(`/documents/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createPosology: (payload: { label: string; category?: string }) =>
    request<PosologyTemplate>('/posologies', { method: 'POST', body: JSON.stringify(payload) }),
  deletePosology: (id: string) =>
    request<{ deleted: boolean }>(`/posologies/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  sendMessage: (payload: { channel: 'diffusion' | 'reception'; category: string; content: string }) =>
    request<ChatMessage>('/messages', { method: 'POST', body: JSON.stringify(payload) }),

  executeImport: (payload: {
    filename: string;
    source: string;
    validRows: unknown[];
    quarantinedCount: number;
  }) =>
    request<{ log: ImportLog; importedPatients: Patient[] }>('/imports/execute', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateSettings: (payload: Partial<ClinicSettings>) =>
    request<ClinicSettings>('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  createMotif: (payload: { label: string; durationMin: number; color: string }) =>
    request<AppointmentMotif>('/motifs', { method: 'POST', body: JSON.stringify(payload) }),
  deleteMotif: (id: string) =>
    request<{ deleted: boolean }>(`/motifs/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createBackup: () =>
    request<{ entry: BackupEntry; snapshotJson: string }>('/backups/create', { method: 'POST' }),

  callSecretary: () =>
    request<{ notification: NotificationItem; chatMessage: ChatMessage }>(
      '/notifications/call-secretary',
      { method: 'POST' },
    ),
  markNotificationRead: (id: string) =>
    request<{ ok: boolean }>(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request<{ ok: boolean }>('/notifications/read-all', { method: 'POST' }),
};
