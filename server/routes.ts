import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { db, getTodayIso } from './db';
import {
  calculateBMI,
  generateNextTicketCode,
  generatePatientCode,
  generateReceiptNumber,
  getBMICategory,
} from '../src/utils/clinicalLogic';
import type {
  Appointment,
  ClinicSettings,
  Consultation,
  Medication,
  Ordonnance,
  Patient,
  Payment,
  QueueTicket,
  UserRole,
} from '../src/types/clinixos';

interface SessionInfo {
  token: string;
  role: UserRole;
  displayName: string;
  createdAt: number;
}

const activeSessions = new Map<string, SessionInfo>();

function getSessionFromRequest(req: Request): SessionInfo | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return activeSessions.get(token) ?? null;
}

function requireSession(req: Request, res: Response, next: NextFunction) {
  const session = getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: 'Session expirée ou non authentifiée' });
    return;
  }
  (req as Request & { session: SessionInfo }).session = session;
  next();
}

function requireDoctor(req: Request, res: Response, next: NextFunction) {
  const session = (req as Request & { session?: SessionInfo }).session;
  if (!session || session.role !== 'medecin') {
    res.status(403).json({ error: 'Accès réservé au profil Médecin' });
    return;
  }
  next();
}

function mapPatientRow(row: Record<string, unknown>): Patient {
  const biometryRows = db
    .prepare(
      'SELECT id, patient_id, date, height_cm, weight_kg, bmi, category FROM biometry_entries WHERE patient_id = ? ORDER BY date DESC',
    )
    .all(row.id as string) as Array<Record<string, unknown>>;

  return {
    id: String(row.id),
    code: String(row.code),
    lastName: String(row.last_name),
    firstName: String(row.first_name),
    birthDate: String(row.birth_date),
    sex: row.sex as Patient['sex'],
    phone: String(row.phone),
    phone2: row.phone2 ? String(row.phone2) : '',
    email: row.email ? String(row.email) : '',
    address: row.address ? String(row.address) : '',
    city: row.city ? String(row.city) : '',
    wilaya: String(row.wilaya),
    commune: row.commune ? String(row.commune) : '',
    bloodGroup: row.blood_group ? String(row.blood_group) : '',
    socialSecurityNumber: row.social_security_number ? String(row.social_security_number) : '',
    mutuelle: row.mutuelle ? String(row.mutuelle) : '',
    allergies: row.allergies ? String(row.allergies) : '',
    antecedents: row.antecedents ? String(row.antecedents) : '',
    heightCm: row.height_cm != null ? Number(row.height_cm) : undefined,
    weightKg: row.weight_kg != null ? Number(row.weight_kg) : undefined,
    bmi: row.bmi != null ? Number(row.bmi) : undefined,
    createdAt: String(row.created_at),
    lastVisit: row.last_visit ? String(row.last_visit) : undefined,
    biometryHistory: biometryRows.map((b) => ({
      id: String(b.id),
      patientId: String(b.patient_id),
      date: String(b.date),
      heightCm: Number(b.height_cm),
      weightKg: Number(b.weight_kg),
      bmi: Number(b.bmi),
      category: String(b.category),
    })),
  };
}

function mapConsultationRow(row: Record<string, unknown>): Consultation {
  return {
    id: String(row.id),
    patientId: String(row.patient_id),
    patientName: String(row.patient_name),
    patientCode: row.patient_code ? String(row.patient_code) : undefined,
    date: String(row.date),
    motif: String(row.motif),
    systolicBp: row.systolic_bp != null ? Number(row.systolic_bp) : undefined,
    diastolicBp: row.diastolic_bp != null ? Number(row.diastolic_bp) : undefined,
    weightKg: row.weight_kg != null ? Number(row.weight_kg) : undefined,
    heightCm: row.height_cm != null ? Number(row.height_cm) : undefined,
    bmi: row.bmi != null ? Number(row.bmi) : undefined,
    temperatureC: row.temperature_c != null ? Number(row.temperature_c) : undefined,
    glycemiaGL: row.glycemia_gl != null ? Number(row.glycemia_gl) : undefined,
    heartRateBpm: row.heart_rate_bpm != null ? Number(row.heart_rate_bpm) : undefined,
    spo2Percent: row.spo2_percent != null ? Number(row.spo2_percent) : undefined,
    clinicalExam: String(row.clinical_exam),
    diagnosis: String(row.diagnosis),
    conduct: String(row.conduct),
    notes: row.notes ? String(row.notes) : '',
    createdAt: String(row.created_at),
  };
}

function mapOrdonnanceRow(row: Record<string, unknown>): Ordonnance {
  let items = [];
  try {
    items = JSON.parse(String(row.items_json));
  } catch {
    items = [];
  }
  return {
    id: String(row.id),
    patientId: String(row.patient_id),
    patientName: String(row.patient_name),
    patientAge: row.patient_age != null ? Number(row.patient_age) : undefined,
    patientPhone: row.patient_phone ? String(row.patient_phone) : undefined,
    date: String(row.date),
    type: row.type as Ordonnance['type'],
    items,
    notes: row.notes ? String(row.notes) : '',
    createdAt: String(row.created_at),
  };
}

function mapMedicationRow(row: Record<string, unknown>): Medication {
  return {
    id: String(row.id),
    commercialName: String(row.commercial_name),
    dci: String(row.dci),
    form: String(row.form),
    dosage: String(row.dosage),
    packaging: String(row.packaging),
    list: row.list as Medication['list'],
    laboratory: String(row.laboratory),
    registrationNumber: String(row.registration_number),
    isCustom: Boolean(row.is_custom),
  };
}

function mapAppointmentRow(row: Record<string, unknown>): Appointment {
  return {
    id: String(row.id),
    patientId: row.patient_id ? String(row.patient_id) : undefined,
    patientName: String(row.patient_name),
    patientPhone: row.patient_phone ? String(row.patient_phone) : undefined,
    date: String(row.date),
    startTime: String(row.start_time),
    durationMin: Number(row.duration_min),
    motif: String(row.motif),
    status: row.status as Appointment['status'],
    notes: row.notes ? String(row.notes) : '',
    paid: Boolean(row.paid),
  };
}

function mapQueueRow(row: Record<string, unknown>): QueueTicket {
  return {
    id: String(row.id),
    ticketCode: String(row.ticket_code),
    patientId: row.patient_id ? String(row.patient_id) : undefined,
    patientName: String(row.patient_name),
    motif: String(row.motif),
    status: row.status as QueueTicket['status'],
    arrivedAt: String(row.arrived_at),
    calledAt: row.called_at ? String(row.called_at) : undefined,
    calledSeq: row.called_seq != null ? Number(row.called_seq) : 0,
    startedAt: row.started_at ? String(row.started_at) : undefined,
    finishedAt: row.finished_at ? String(row.finished_at) : undefined,
    createdAt: String(row.created_at),
  };
}

function mapPaymentRow(row: Record<string, unknown>): Payment {
  return {
    id: String(row.id),
    receiptNumber: String(row.receipt_number),
    patientId: row.patient_id ? String(row.patient_id) : undefined,
    patientName: String(row.patient_name),
    actName: String(row.act_name),
    amountDa: Number(row.amount_da),
    method: row.method as Payment['method'],
    note: row.note ? String(row.note) : '',
    status: row.status as Payment['status'],
    date: String(row.date),
    createdAt: String(row.created_at),
  };
}

export function createApiRouter() {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', date: getTodayIso() });
  });

  // Session creation & role switching
  router.post('/auth/session', (req, res) => {
    const requestedRole: UserRole =
      req.body?.role === 'secretaire' ? 'secretaire' : 'medecin';
    const token = crypto.randomBytes(24).toString('hex');
    const displayName = requestedRole === 'medecin' ? 'Administrateur' : 'Réception';
    const info: SessionInfo = {
      token,
      role: requestedRole,
      displayName,
      createdAt: Date.now(),
    };
    activeSessions.set(token, info);
    res.json({ token, role: info.role, displayName: info.displayName });
  });

  router.post('/auth/role', requireSession, (req, res) => {
    const session = (req as Request & { session: SessionInfo }).session;
    const role: UserRole = req.body?.role === 'secretaire' ? 'secretaire' : 'medecin';
    session.role = role;
    session.displayName = role === 'medecin' ? 'Administrateur' : 'Réception';
    res.json({ role: session.role, displayName: session.displayName });
  });

  // Bootstrap entire workspace according to role
  router.get('/bootstrap', requireSession, (req, res) => {
    const session = (req as Request & { session: SessionInfo }).session;
    const settingsRow = db.prepare('SELECT json_data FROM settings WHERE id = 1').get() as {
      json_data: string;
    };
    const settings: ClinicSettings = JSON.parse(settingsRow.json_data);

    const patients = (
      db.prepare('SELECT * FROM patients ORDER BY created_at DESC, code DESC').all() as Array<
        Record<string, unknown>
      >
    ).map((row) => {
      const p = mapPatientRow(row);
      if (session.role === 'secretaire') {
        // Strip clinical history details for secretary privacy
        return {
          ...p,
          allergies: undefined,
          antecedents: undefined,
          biometryHistory: [],
        };
      }
      return p;
    });

    const appointments = (
      db.prepare('SELECT * FROM appointments ORDER BY date ASC, start_time ASC').all() as Array<
        Record<string, unknown>
      >
    ).map(mapAppointmentRow);

    const queue = (
      db.prepare('SELECT * FROM queue_tickets ORDER BY created_at ASC').all() as Array<
        Record<string, unknown>
      >
    ).map(mapQueueRow);

    const payments = (
      db.prepare('SELECT * FROM payments ORDER BY created_at DESC').all() as Array<
        Record<string, unknown>
      >
    ).map(mapPaymentRow);

    const expenses = (
      db.prepare('SELECT * FROM expenses ORDER BY created_at DESC').all() as Array<
        Record<string, unknown>
      >
    ).map((r) => ({
      id: String(r.id),
      category: String(r.category),
      description: String(r.description),
      amountDa: Number(r.amount_da),
      method: r.method,
      date: String(r.date),
      createdAt: String(r.created_at),
    }));

    const acts = (
      db.prepare('SELECT * FROM medical_acts ORDER BY name ASC').all() as Array<
        Record<string, unknown>
      >
    ).map((r) => ({
      id: String(r.id),
      name: String(r.name),
      priceDa: Number(r.price_da),
      category: String(r.category),
    }));

    const closures = (
      db.prepare('SELECT * FROM cash_closures ORDER BY created_at DESC').all() as Array<
        Record<string, unknown>
      >
    ).map((r) => ({
      id: String(r.id),
      date: String(r.date),
      expectedCashDa: Number(r.expected_cash_da),
      countedCashDa: Number(r.counted_cash_da),
      varianceDa: Number(r.variance_da),
      totalRevenueDa: Number(r.total_revenue_da),
      totalExpensesDa: Number(r.total_expenses_da),
      note: r.note ? String(r.note) : '',
      closedBy: String(r.closed_by),
      createdAt: String(r.created_at),
    }));

    const messages = (
      db.prepare('SELECT * FROM messages ORDER BY rowid ASC').all() as Array<Record<string, unknown>>
    ).map((r) => ({
      id: String(r.id),
      channel: r.channel,
      senderRole: r.sender_role,
      senderName: String(r.sender_name),
      category: r.category,
      content: String(r.content),
      timestamp: String(r.timestamp),
    }));

    const notifications = (
      db.prepare('SELECT * FROM notifications ORDER BY created_at DESC').all() as Array<
        Record<string, unknown>
      >
    ).map((r) => ({
      id: String(r.id),
      title: String(r.title),
      message: String(r.message),
      type: r.type,
      read: Boolean(r.read),
      createdAt: String(r.created_at),
    }));

    const appointmentMotifs = (
      db.prepare('SELECT * FROM appointment_motifs ORDER BY label ASC').all() as Array<
        Record<string, unknown>
      >
    ).map((r) => ({
      id: String(r.id),
      label: String(r.label),
      durationMin: Number(r.duration_min),
      color: String(r.color),
    }));

    // Doctor-only collections
    const isDoctor = session.role === 'medecin';
    const consultations = isDoctor
      ? (
          db.prepare('SELECT * FROM consultations ORDER BY date DESC, created_at DESC').all() as Array<
            Record<string, unknown>
          >
        ).map(mapConsultationRow)
      : [];

    const ordonnances = isDoctor
      ? (
          db.prepare('SELECT * FROM ordonnances ORDER BY date DESC, created_at DESC').all() as Array<
            Record<string, unknown>
          >
        ).map(mapOrdonnanceRow)
      : [];

    const medications = isDoctor
      ? (
          db.prepare('SELECT * FROM medications ORDER BY commercial_name ASC').all() as Array<
            Record<string, unknown>
          >
        ).map(mapMedicationRow)
      : [];

    const documents = isDoctor
      ? (
          db.prepare('SELECT * FROM documents ORDER BY date DESC, created_at DESC').all() as Array<
            Record<string, unknown>
          >
        ).map((r) => ({
          id: String(r.id),
          docNumber: String(r.doc_number),
          type: r.type,
          patientId: String(r.patient_id),
          patientName: String(r.patient_name),
          date: String(r.date),
          subject: String(r.subject),
          durationDays: r.duration_days != null ? Number(r.duration_days) : undefined,
          recipient: r.recipient ? String(r.recipient) : undefined,
          content: String(r.content),
          createdAt: String(r.created_at),
        }))
      : [];

    const posologies = isDoctor
      ? (
          db.prepare('SELECT * FROM posologies ORDER BY rowid ASC').all() as Array<
            Record<string, unknown>
          >
        ).map((r) => ({
          id: String(r.id),
          label: String(r.label),
          category: r.category ? String(r.category) : undefined,
        }))
      : [];

    const importLogs = isDoctor
      ? (
          db.prepare('SELECT * FROM import_logs ORDER BY rowid DESC').all() as Array<
            Record<string, unknown>
          >
        ).map((r) => ({
          id: String(r.id),
          date: String(r.date),
          source: String(r.source),
          filename: String(r.filename),
          totalRows: Number(r.total_rows),
          importedRows: Number(r.imported_rows),
          quarantinedRows: Number(r.quarantined_rows),
        }))
      : [];

    const backups = isDoctor
      ? (
          db
            .prepare(
              'SELECT id, date, filename, size_label, source, integrity_hash FROM backups ORDER BY rowid DESC',
            )
            .all() as Array<Record<string, unknown>>
        ).map((r) => ({
          id: String(r.id),
          date: String(r.date),
          filename: String(r.filename),
          sizeLabel: String(r.size_label),
          source: r.source,
          integrityHash: String(r.integrity_hash),
        }))
      : [];

    res.json({
      role: session.role,
      displayName: session.displayName,
      today: getTodayIso(),
      settings,
      patients,
      consultations,
      ordonnances,
      medications,
      appointments,
      queue,
      payments,
      expenses,
      acts,
      closures,
      documents,
      posologies,
      messages,
      notifications,
      importLogs,
      appointmentMotifs,
      backups,
    });
  });

  // Global Quick Search (Ctrl+K)
  router.get('/search', requireSession, (req, res) => {
    const session = (req as Request & { session: SessionInfo }).session;
    const q = String(req.query.q ?? '').trim();
    if (!q) {
      res.json({ patients: [], consultations: [], medications: [] });
      return;
    }
    const like = `%${q}%`;
    const patients = (
      db
        .prepare(
          'SELECT * FROM patients WHERE last_name LIKE ? OR first_name LIKE ? OR phone LIKE ? OR code LIKE ? LIMIT 8',
        )
        .all(like, like, like, like) as Array<Record<string, unknown>>
    ).map(mapPatientRow);

    const consultations =
      session.role === 'medecin'
        ? (
            db
              .prepare(
                'SELECT * FROM consultations WHERE patient_name LIKE ? OR motif LIKE ? OR diagnosis LIKE ? LIMIT 6',
              )
              .all(like, like, like) as Array<Record<string, unknown>>
          ).map(mapConsultationRow)
        : [];

    const medications =
      session.role === 'medecin'
        ? (
            db
              .prepare(
                'SELECT * FROM medications WHERE commercial_name LIKE ? OR dci LIKE ? LIMIT 6',
              )
              .all(like, like) as Array<Record<string, unknown>>
          ).map(mapMedicationRow)
        : [];

    res.json({ patients, consultations, medications });
  });

  // PATIENTS CRUD
  router.post('/patients', requireSession, (req, res) => {
    const b = req.body ?? {};
    const lastName = String(b.lastName ?? '').trim();
    const firstName = String(b.firstName ?? '').trim();
    const phone = String(b.phone ?? '').trim();
    const birthDate = String(b.birthDate ?? '1990-01-01').trim();
    const sex = b.sex === 'Féminin' ? 'Féminin' : 'Masculin';
    const wilaya = String(b.wilaya ?? 'Alger').trim();

    if (!lastName || !firstName || !phone) {
      res.status(400).json({ error: 'Nom, prénom et téléphone sont obligatoires.' });
      return;
    }

    const countRow = db.prepare('SELECT COUNT(*) as cnt FROM patients').get() as { cnt: number };
    const id = `pat-${crypto.randomUUID().slice(0, 8)}`;
    const code = generatePatientCode(countRow.cnt + 25);
    const today = getTodayIso();
    const heightCm = b.heightCm ? Number(b.heightCm) : null;
    const weightKg = b.weightKg ? Number(b.weightKg) : null;
    const bmi = heightCm && weightKg ? calculateBMI(weightKg, heightCm) : null;

    db.prepare(`
      INSERT INTO patients (
        id, code, last_name, first_name, birth_date, sex, phone, phone2, email,
        address, city, wilaya, commune, blood_group, social_security_number, mutuelle,
        allergies, antecedents, height_cm, weight_kg, bmi, created_at, last_visit
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      code,
      lastName,
      firstName,
      birthDate,
      sex,
      phone,
      String(b.phone2 ?? ''),
      String(b.email ?? ''),
      String(b.address ?? ''),
      String(b.city ?? ''),
      wilaya,
      String(b.commune ?? ''),
      String(b.bloodGroup ?? ''),
      String(b.socialSecurityNumber ?? ''),
      String(b.mutuelle ?? ''),
      String(b.allergies ?? 'Aucune connue'),
      String(b.antecedents ?? ''),
      heightCm,
      weightKg,
      bmi,
      today,
      today,
    );

    if (heightCm && weightKg && bmi) {
      db.prepare(
        'INSERT INTO biometry_entries (id, patient_id, date, height_cm, weight_kg, bmi, category) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ).run(`bio-${crypto.randomUUID().slice(0, 8)}`, id, today, heightCm, weightKg, bmi, getBMICategory(bmi));
    }

    const created = db.prepare('SELECT * FROM patients WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.status(201).json(mapPatientRow(created));
  });

  router.put('/patients/:id', requireSession, (req, res) => {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM patients WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Patient introuvable' });
      return;
    }

    const b = req.body ?? {};
    const lastName = String(b.lastName ?? existing.last_name).trim();
    const firstName = String(b.firstName ?? existing.first_name).trim();
    const phone = String(b.phone ?? existing.phone).trim();
    if (!lastName || !firstName || !phone) {
      res.status(400).json({ error: 'Nom, prénom et téléphone sont obligatoires.' });
      return;
    }

    const heightCm = b.heightCm != null && b.heightCm !== '' ? Number(b.heightCm) : (existing.height_cm as number | null);
    const weightKg = b.weightKg != null && b.weightKg !== '' ? Number(b.weightKg) : (existing.weight_kg as number | null);
    const bmi = heightCm && weightKg ? calculateBMI(weightKg, heightCm) : (existing.bmi as number | null);

    db.prepare(`
      UPDATE patients SET
        last_name = ?, first_name = ?, birth_date = ?, sex = ?, phone = ?, phone2 = ?,
        email = ?, address = ?, city = ?, wilaya = ?, commune = ?, blood_group = ?,
        social_security_number = ?, mutuelle = ?, allergies = ?, antecedents = ?,
        height_cm = ?, weight_kg = ?, bmi = ?
      WHERE id = ?
    `).run(
      lastName,
      firstName,
      String(b.birthDate ?? existing.birth_date),
      b.sex === 'Féminin' ? 'Féminin' : 'Masculin',
      phone,
      String(b.phone2 ?? existing.phone2 ?? ''),
      String(b.email ?? existing.email ?? ''),
      String(b.address ?? existing.address ?? ''),
      String(b.city ?? existing.city ?? ''),
      String(b.wilaya ?? existing.wilaya),
      String(b.commune ?? existing.commune ?? ''),
      String(b.bloodGroup ?? existing.blood_group ?? ''),
      String(b.socialSecurityNumber ?? existing.social_security_number ?? ''),
      String(b.mutuelle ?? existing.mutuelle ?? ''),
      String(b.allergies ?? existing.allergies ?? ''),
      String(b.antecedents ?? existing.antecedents ?? ''),
      heightCm,
      weightKg,
      bmi,
      id,
    );

    const updated = db.prepare('SELECT * FROM patients WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json(mapPatientRow(updated));
  });

  router.delete('/patients/:id', requireSession, (req, res) => {
    db.prepare('DELETE FROM patients WHERE id = ?').run(req.params.id);
    res.json({ deleted: true });
  });

  router.post('/patients/:id/biometry', requireSession, requireDoctor, (req, res) => {
    const id = req.params.id;
    const heightCm = Number(req.body?.heightCm);
    const weightKg = Number(req.body?.weightKg);
    const date = String(req.body?.date ?? getTodayIso());
    const bmi = calculateBMI(weightKg, heightCm);
    if (!bmi) {
      res.status(400).json({ error: 'Taille et poids valides requis.' });
      return;
    }
    const bioId = `bio-${crypto.randomUUID().slice(0, 8)}`;
    const category = getBMICategory(bmi);
    db.prepare(
      'INSERT INTO biometry_entries (id, patient_id, date, height_cm, weight_kg, bmi, category) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(bioId, id, date, heightCm, weightKg, bmi, category);
    db.prepare('UPDATE patients SET height_cm = ?, weight_kg = ?, bmi = ? WHERE id = ?').run(
      heightCm,
      weightKg,
      bmi,
      id,
    );
    const updated = db.prepare('SELECT * FROM patients WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.status(201).json(mapPatientRow(updated));
  });

  // CONSULTATIONS CRUD (Médecin only)
  router.post('/consultations', requireSession, requireDoctor, (req, res) => {
    const b = req.body ?? {};
    const patientId = String(b.patientId ?? '').trim();
    const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(patientId) as
      | Record<string, unknown>
      | undefined;
    if (!patient) {
      res.status(400).json({ error: 'Veuillez sélectionner un patient valide.' });
      return;
    }
    const id = `cons-${crypto.randomUUID().slice(0, 8)}`;
    const date = String(b.date ?? getTodayIso());
    const motif = String(b.motif ?? 'Consultation générale').trim() || 'Consultation générale';
    const patientName = `${patient.last_name} ${patient.first_name}`;
    const weightKg = b.weightKg ? Number(b.weightKg) : null;
    const heightCm = b.heightCm ? Number(b.heightCm) : null;
    const bmi = weightKg && heightCm ? calculateBMI(weightKg, heightCm) : null;
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO consultations (
        id, patient_id, patient_name, patient_code, date, motif,
        systolic_bp, diastolic_bp, weight_kg, height_cm, bmi, temperature_c,
        glycemia_gl, heart_rate_bpm, spo2_percent, clinical_exam, diagnosis, conduct, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      patientId,
      patientName,
      String(patient.code),
      date,
      motif,
      b.systolicBp ? Number(b.systolicBp) : null,
      b.diastolicBp ? Number(b.diastolicBp) : null,
      weightKg,
      heightCm,
      bmi,
      b.temperatureC ? Number(b.temperatureC) : null,
      b.glycemiaGL ? Number(b.glycemiaGL) : null,
      b.heartRateBpm ? Number(b.heartRateBpm) : null,
      b.spo2Percent ? Number(b.spo2Percent) : null,
      String(b.clinicalExam ?? ''),
      String(b.diagnosis ?? ''),
      String(b.conduct ?? ''),
      String(b.notes ?? ''),
      createdAt,
    );

    db.prepare('UPDATE patients SET last_visit = ? WHERE id = ?').run(date, patientId);
    if (weightKg && heightCm && bmi) {
      db.prepare(
        'INSERT INTO biometry_entries (id, patient_id, date, height_cm, weight_kg, bmi, category) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ).run(`bio-${crypto.randomUUID().slice(0, 8)}`, patientId, date, heightCm, weightKg, bmi, getBMICategory(bmi));
      db.prepare('UPDATE patients SET height_cm = ?, weight_kg = ?, bmi = ? WHERE id = ?').run(
        heightCm,
        weightKg,
        bmi,
        patientId,
      );
    }

    const row = db.prepare('SELECT * FROM consultations WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.status(201).json(mapConsultationRow(row));
  });

  router.delete('/consultations/:id', requireSession, requireDoctor, (req, res) => {
    db.prepare('DELETE FROM consultations WHERE id = ?').run(req.params.id);
    res.json({ deleted: true });
  });

  // ORDONNANCES CRUD (Médecin only)
  router.post('/ordonnances', requireSession, requireDoctor, (req, res) => {
    const b = req.body ?? {};
    const patientId = String(b.patientId ?? '').trim();
    const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(patientId) as
      | Record<string, unknown>
      | undefined;
    if (!patient) {
      res.status(400).json({ error: 'Veuillez sélectionner un patient.' });
      return;
    }
    const items = Array.isArray(b.items) ? b.items : [];
    if (items.length === 0) {
      res.status(400).json({ error: 'Ajoutez au moins un médicament.' });
      return;
    }

    const id = `ord-${crypto.randomUUID().slice(0, 8)}`;
    const patientName = `${patient.last_name} ${patient.first_name}`;
    const birthYear = Number(String(patient.birth_date).slice(0, 4)) || 1990;
    const patientAge = Math.max(0, new Date().getFullYear() - birthYear);

    db.prepare(`
      INSERT INTO ordonnances (id, patient_id, patient_name, patient_age, patient_phone, date, type, items_json, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      patientId,
      patientName,
      patientAge,
      String(patient.phone ?? ''),
      String(b.date ?? getTodayIso()),
      String(b.type ?? 'Ordonnance standard'),
      JSON.stringify(items),
      String(b.notes ?? ''),
      new Date().toISOString(),
    );

    const row = db.prepare('SELECT * FROM ordonnances WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.status(201).json(mapOrdonnanceRow(row));
  });

  router.put('/ordonnances/:id', requireSession, requireDoctor, (req, res) => {
    const id = req.params.id;
    const b = req.body ?? {};
    const patientId = String(b.patientId ?? '').trim();
    const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(patientId) as
      | Record<string, unknown>
      | undefined;
    if (!patient) {
      res.status(400).json({ error: 'Patient invalide.' });
      return;
    }
    const items = Array.isArray(b.items) ? b.items : [];
    const patientName = `${patient.last_name} ${patient.first_name}`;
    const birthYear = Number(String(patient.birth_date).slice(0, 4)) || 1990;
    const patientAge = Math.max(0, new Date().getFullYear() - birthYear);

    db.prepare(`
      UPDATE ordonnances SET patient_id = ?, patient_name = ?, patient_age = ?, patient_phone = ?, date = ?, type = ?, items_json = ?, notes = ?
      WHERE id = ?
    `).run(
      patientId,
      patientName,
      patientAge,
      String(patient.phone ?? ''),
      String(b.date ?? getTodayIso()),
      String(b.type ?? 'Ordonnance standard'),
      JSON.stringify(items),
      String(b.notes ?? ''),
      id,
    );

    const row = db.prepare('SELECT * FROM ordonnances WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json(mapOrdonnanceRow(row));
  });

  router.delete('/ordonnances/:id', requireSession, requireDoctor, (req, res) => {
    db.prepare('DELETE FROM ordonnances WHERE id = ?').run(req.params.id);
    res.json({ deleted: true });
  });

  // MEDICATIONS (ANPP)
  router.post('/medications', requireSession, requireDoctor, (req, res) => {
    const b = req.body ?? {};
    const commercialName = String(b.commercialName ?? '').trim().toUpperCase();
    const dci = String(b.dci ?? '').trim().toUpperCase();
    if (!commercialName || !dci) {
      res.status(400).json({ error: 'Nom commercial et DCI requis.' });
      return;
    }
    const id = `anpp-custom-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(`
      INSERT INTO medications (id, commercial_name, dci, form, dosage, packaging, list, laboratory, registration_number, is_custom)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      id,
      commercialName,
      dci,
      String(b.form ?? 'COMPRIME').toUpperCase(),
      String(b.dosage ?? '').toUpperCase(),
      String(b.packaging ?? 'BOITE').toUpperCase(),
      String(b.list ?? 'Liste I'),
      String(b.laboratory ?? 'CABINET').toUpperCase(),
      String(b.registrationNumber ?? `CUSTOM-${Date.now().toString().slice(-6)}`),
    );
    const row = db.prepare('SELECT * FROM medications WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.status(201).json(mapMedicationRow(row));
  });

  // APPOINTMENTS (Planning)
  router.post('/appointments', requireSession, (req, res) => {
    const b = req.body ?? {};
    const patientName = String(b.patientName ?? '').trim();
    if (!patientName || !b.date || !b.startTime) {
      res.status(400).json({ error: 'Patient, date et heure sont requis.' });
      return;
    }
    const id = `appt-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(`
      INSERT INTO appointments (id, patient_id, patient_name, patient_phone, date, start_time, duration_min, motif, status, notes, paid)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `).run(
      id,
      b.patientId ? String(b.patientId) : null,
      patientName,
      String(b.patientPhone ?? ''),
      String(b.date),
      String(b.startTime),
      Number(b.durationMin ?? 30),
      String(b.motif ?? 'Consultation générale'),
      String(b.status ?? 'planifié'),
      String(b.notes ?? ''),
    );
    const row = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.status(201).json(mapAppointmentRow(row));
  });

  router.patch('/appointments/:id', requireSession, (req, res) => {
    const id = req.params.id;
    const b = req.body ?? {};
    const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Rendez-vous introuvable' });
      return;
    }
    db.prepare(
      'UPDATE appointments SET status = ?, date = ?, start_time = ?, paid = ?, notes = ? WHERE id = ?',
    ).run(
      String(b.status ?? existing.status),
      String(b.date ?? existing.date),
      String(b.startTime ?? existing.start_time),
      b.paid !== undefined ? (b.paid ? 1 : 0) : Number(existing.paid),
      String(b.notes ?? existing.notes ?? ''),
      id,
    );
    const row = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json(mapAppointmentRow(row));
  });

  router.delete('/appointments/:id', requireSession, (req, res) => {
    db.prepare('DELETE FROM appointments WHERE id = ?').run(req.params.id);
    res.json({ deleted: true });
  });

  // QUEUE (File d'attente)
  router.post('/queue', requireSession, (req, res) => {
    const b = req.body ?? {};
    const patientName = String(b.patientName ?? '').trim();
    if (!patientName) {
      res.status(400).json({ error: 'Nom du patient requis.' });
      return;
    }
    const existingTickets = (
      db.prepare('SELECT ticket_code FROM queue_tickets').all() as Array<{ ticket_code: string }>
    ).map((r) => ({ ticketCode: r.ticket_code }));
    const ticketCode = generateNextTicketCode(existingTickets);
    const now = new Date();
    const arrivedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const id = `q-${crypto.randomUUID().slice(0, 8)}`;

    db.prepare(`
      INSERT INTO queue_tickets (id, ticket_code, patient_id, patient_name, motif, status, arrived_at, created_at)
      VALUES (?, ?, ?, ?, ?, 'en_attente', ?, ?)
    `).run(
      id,
      ticketCode,
      b.patientId ? String(b.patientId) : null,
      patientName,
      String(b.motif ?? 'Consultation générale'),
      arrivedAt,
      now.toISOString(),
    );

    const row = db.prepare('SELECT * FROM queue_tickets WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.status(201).json(mapQueueRow(row));
  });

  router.patch('/queue/:id', requireSession, (req, res) => {
    const id = req.params.id;
    const status = String(req.body?.status ?? '');
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const existing = db.prepare('SELECT * FROM queue_tickets WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Ticket introuvable' });
      return;
    }

    let calledAt = existing.called_at as string | null;
    let calledSeq = Number(existing.called_seq ?? 0);
    let startedAt = existing.started_at as string | null;
    let finishedAt = existing.finished_at as string | null;

    if (status === 'appele') {
      calledAt = hhmm;
      const maxRow = db
        .prepare('SELECT COALESCE(MAX(called_seq), 0) as max_seq FROM queue_tickets')
        .get() as { max_seq: number };
      calledSeq = maxRow.max_seq + 1;
    }
    if (status === 'en_cours') startedAt = hhmm;
    if (status === 'termine') finishedAt = hhmm;

    db.prepare(
      'UPDATE queue_tickets SET status = ?, called_at = ?, called_seq = ?, started_at = ?, finished_at = ? WHERE id = ?',
    ).run(status, calledAt, calledSeq, startedAt, finishedAt, id);

    const row = db.prepare('SELECT * FROM queue_tickets WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.json(mapQueueRow(row));
  });

  router.post('/queue/call-next', requireSession, (_req, res) => {
    const nextTicket = db
      .prepare(
        "SELECT * FROM queue_tickets WHERE status = 'en_attente' ORDER BY created_at ASC LIMIT 1",
      )
      .get() as Record<string, unknown> | undefined;
    if (!nextTicket) {
      res.status(404).json({ error: 'Aucun ticket en attente' });
      return;
    }
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const maxRow = db
      .prepare('SELECT COALESCE(MAX(called_seq), 0) as max_seq FROM queue_tickets')
      .get() as { max_seq: number };
    const nextSeq = maxRow.max_seq + 1;
    db.prepare(
      "UPDATE queue_tickets SET status = 'appele', called_at = ?, called_seq = ? WHERE id = ?",
    ).run(hhmm, nextSeq, nextTicket.id as string);
    const updated = db
      .prepare('SELECT * FROM queue_tickets WHERE id = ?')
      .get(nextTicket.id as string) as Record<string, unknown>;
    res.json(mapQueueRow(updated));
  });

  // CAISSE: Payments, Expenses, Acts, Closures
  router.post('/payments', requireSession, (req, res) => {
    const b = req.body ?? {};
    const amountDa = Number(b.amountDa);
    if (!amountDa || amountDa <= 0) {
      res.status(400).json({ error: 'Le montant en DA doit être supérieur à 0.' });
      return;
    }
    const today = getTodayIso();
    const countRow = db.prepare('SELECT COUNT(*) as cnt FROM payments WHERE date = ?').get(today) as {
      cnt: number;
    };
    const receiptNumber = generateReceiptNumber(countRow.cnt + 1, today);
    const id = `pay-${crypto.randomUUID().slice(0, 8)}`;

    db.prepare(`
      INSERT INTO payments (id, receipt_number, patient_id, patient_name, act_name, amount_da, method, note, status, date, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Encaissé', ?, ?)
    `).run(
      id,
      receiptNumber,
      b.patientId ? String(b.patientId) : null,
      String(b.patientName || 'Patient de passage'),
      String(b.actName || 'Acte libre'),
      amountDa,
      String(b.method || 'Espèces'),
      String(b.note || ''),
      today,
      new Date().toISOString(),
    );

    const row = db.prepare('SELECT * FROM payments WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;
    res.status(201).json(mapPaymentRow(row));
  });

  router.patch('/payments/:id/cancel', requireSession, (req, res) => {
    db.prepare("UPDATE payments SET status = 'Annulé' WHERE id = ?").run(req.params.id);
    const row = db.prepare('SELECT * FROM payments WHERE id = ?').get(req.params.id) as Record<
      string,
      unknown
    >;
    res.json(mapPaymentRow(row));
  });

  router.post('/expenses', requireSession, (req, res) => {
    const b = req.body ?? {};
    const amountDa = Number(b.amountDa);
    if (!amountDa || amountDa <= 0 || !b.description) {
      res.status(400).json({ error: 'Description et montant valide requis.' });
      return;
    }
    const id = `exp-${crypto.randomUUID().slice(0, 8)}`;
    const today = getTodayIso();
    const createdAt = new Date().toISOString();
    db.prepare(
      'INSERT INTO expenses (id, category, description, amount_da, method, date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(
      id,
      String(b.category || 'Fournitures'),
      String(b.description),
      amountDa,
      String(b.method || 'Espèces'),
      today,
      createdAt,
    );
    res.status(201).json({
      id,
      category: String(b.category || 'Fournitures'),
      description: String(b.description),
      amountDa,
      method: String(b.method || 'Espèces'),
      date: today,
      createdAt,
    });
  });

  router.delete('/expenses/:id', requireSession, (req, res) => {
    db.prepare('DELETE FROM expenses WHERE id = ?').run(req.params.id);
    res.json({ deleted: true });
  });

  router.post('/acts', requireSession, (req, res) => {
    const b = req.body ?? {};
    const name = String(b.name ?? '').trim();
    const priceDa = Number(b.priceDa);
    if (!name || Number.isNaN(priceDa) || priceDa < 0) {
      res.status(400).json({ error: 'Nom et tarif valides requis.' });
      return;
    }
    const id = `act-${crypto.randomUUID().slice(0, 8)}`;
    const category = String(b.category || 'Consultation');
    db.prepare('INSERT INTO medical_acts (id, name, price_da, category) VALUES (?, ?, ?, ?)').run(
      id,
      name,
      priceDa,
      category,
    );
    res.status(201).json({ id, name, priceDa, category });
  });

  router.delete('/acts/:id', requireSession, (req, res) => {
    db.prepare('DELETE FROM medical_acts WHERE id = ?').run(req.params.id);
    res.json({ deleted: true });
  });

  router.post('/closures', requireSession, (req, res) => {
    const session = (req as Request & { session: SessionInfo }).session;
    const b = req.body ?? {};
    const id = `clo-${crypto.randomUUID().slice(0, 8)}`;
    const date = getTodayIso();
    const expectedCashDa = Number(b.expectedCashDa ?? 0);
    const countedCashDa = Number(b.countedCashDa ?? 0);
    const varianceDa = countedCashDa - expectedCashDa;
    const totalRevenueDa = Number(b.totalRevenueDa ?? 0);
    const totalExpensesDa = Number(b.totalExpensesDa ?? 0);
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO cash_closures (id, date, expected_cash_da, counted_cash_da, variance_da, total_revenue_da, total_expenses_da, note, closed_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      date,
      expectedCashDa,
      countedCashDa,
      varianceDa,
      totalRevenueDa,
      totalExpensesDa,
      String(b.note ?? ''),
      session.displayName,
      createdAt,
    );

    res.status(201).json({
      id,
      date,
      expectedCashDa,
      countedCashDa,
      varianceDa,
      totalRevenueDa,
      totalExpensesDa,
      note: String(b.note ?? ''),
      closedBy: session.displayName,
      createdAt,
    });
  });

  // DOCUMENTS MEDICO-LEGAUX (Médecin only)
  router.post('/documents', requireSession, requireDoctor, (req, res) => {
    const b = req.body ?? {};
    const patientId = String(b.patientId ?? '').trim();
    const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(patientId) as
      | Record<string, unknown>
      | undefined;
    if (!patient || !b.subject) {
      res.status(400).json({ error: 'Patient et objet du document requis.' });
      return;
    }
    const countRow = db.prepare('SELECT COUNT(*) as cnt FROM documents').get() as { cnt: number };
    const id = `doc-${crypto.randomUUID().slice(0, 8)}`;
    const docNumber = `CM-${new Date().getFullYear()}-${String(countRow.cnt + 1).padStart(3, '0')}`;
    const patientName = `${patient.last_name} ${patient.first_name}`;
    const date = String(b.date ?? getTodayIso());
    const createdAt = new Date().toISOString();

    db.prepare(`
      INSERT INTO documents (id, doc_number, type, patient_id, patient_name, date, subject, duration_days, recipient, content, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      docNumber,
      String(b.type || 'Certificat médical'),
      patientId,
      patientName,
      date,
      String(b.subject),
      b.durationDays ? Number(b.durationDays) : null,
      b.recipient ? String(b.recipient) : null,
      String(b.content || b.subject),
      createdAt,
    );

    res.status(201).json({
      id,
      docNumber,
      type: String(b.type || 'Certificat médical'),
      patientId,
      patientName,
      date,
      subject: String(b.subject),
      durationDays: b.durationDays ? Number(b.durationDays) : undefined,
      recipient: b.recipient ? String(b.recipient) : undefined,
      content: String(b.content || b.subject),
      createdAt,
    });
  });

  router.delete('/documents/:id', requireSession, requireDoctor, (req, res) => {
    db.prepare('DELETE FROM documents WHERE id = ?').run(req.params.id);
    res.json({ deleted: true });
  });

  // POSOLOGIES (Médecin only)
  router.post('/posologies', requireSession, requireDoctor, (req, res) => {
    const label = String(req.body?.label ?? '').trim();
    if (!label) {
      res.status(400).json({ error: 'Libellé de posologie requis.' });
      return;
    }
    const id = `pos-${crypto.randomUUID().slice(0, 8)}`;
    const category = String(req.body?.category ?? 'Général');
    db.prepare('INSERT INTO posologies (id, label, category) VALUES (?, ?, ?)').run(
      id,
      label,
      category,
    );
    res.status(201).json({ id, label, category });
  });

  router.delete('/posologies/:id', requireSession, requireDoctor, (req, res) => {
    db.prepare('DELETE FROM posologies WHERE id = ?').run(req.params.id);
    res.json({ deleted: true });
  });

  // MESSAGES (Internal Clinic Chat)
  router.post('/messages', requireSession, (req, res) => {
    const session = (req as Request & { session: SessionInfo }).session;
    const b = req.body ?? {};
    const content = String(b.content ?? '').trim();
    if (!content) {
      res.status(400).json({ error: 'Message vide.' });
      return;
    }
    const id = `msg-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date();
    const timestamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const channel = b.channel === 'diffusion' ? 'diffusion' : 'reception';
    const category = String(b.category || 'Message');
    const senderName = session.role === 'medecin' ? 'Dr. Amine Yacine' : 'Réception';

    db.prepare(
      'INSERT INTO messages (id, channel, sender_role, sender_name, category, content, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(id, channel, session.role, senderName, category, content, timestamp);

    res.status(201).json({
      id,
      channel,
      senderRole: session.role,
      senderName,
      category,
      content,
      timestamp,
    });
  });

  // DATA IMPORT (Reprise de données — Médecin only)
  router.post('/imports/execute', requireSession, requireDoctor, (req, res) => {
    const b = req.body ?? {};
    const validRows = Array.isArray(b.validRows) ? b.validRows : [];
    const quarantinedCount = Number(b.quarantinedCount ?? 0);
    const filename = String(b.filename ?? 'import.csv');
    const source = String(b.source ?? 'MedWin');

    const countRow = db.prepare('SELECT COUNT(*) as cnt FROM patients').get() as { cnt: number };
    let seq = countRow.cnt + 25;
    const today = getTodayIso();

    const insertPatient = db.prepare(`
      INSERT INTO patients (
        id, code, last_name, first_name, birth_date, sex, phone, address, wilaya, allergies, created_at, last_visit
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Aucune connue', ?, ?)
    `);

    const importedPatients: Patient[] = [];
    for (const row of validRows) {
      const id = `pat-${crypto.randomUUID().slice(0, 8)}`;
      const code = generatePatientCode(seq++);
      insertPatient.run(
        id,
        code,
        String(row.lastName),
        String(row.firstName),
        String(row.birthDate || '1990-01-01'),
        row.sex === 'Féminin' ? 'Féminin' : 'Masculin',
        String(row.phone),
        String(row.address || ''),
        String(row.wilaya || 'Alger'),
        today,
        today,
      );
      const pRow = db.prepare('SELECT * FROM patients WHERE id = ?').get(id) as Record<
        string,
        unknown
      >;
      importedPatients.push(mapPatientRow(pRow));
    }

    const logId = `imp-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date();
    const logDate = `${today} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const totalRows = validRows.length + quarantinedCount;
    db.prepare(
      'INSERT INTO import_logs (id, date, source, filename, total_rows, imported_rows, quarantined_rows) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(logId, logDate, source, filename, totalRows, validRows.length, quarantinedCount);

    res.status(201).json({
      log: {
        id: logId,
        date: logDate,
        source,
        filename,
        totalRows,
        importedRows: validRows.length,
        quarantinedRows: quarantinedCount,
      },
      importedPatients,
    });
  });

  // SETTINGS & APPOINTMENT MOTIFS
  router.put('/settings', requireSession, (req, res) => {
    const session = (req as Request & { session: SessionInfo }).session;
    const existingRow = db.prepare('SELECT json_data FROM settings WHERE id = 1').get() as {
      json_data: string;
    };
    const current: ClinicSettings = JSON.parse(existingRow.json_data);
    const incoming = req.body ?? {};

    // Secretary can only toggle darkMode on their view, doctor updates clinic settings
    const merged: ClinicSettings =
      session.role === 'medecin'
        ? { ...current, ...incoming }
        : { ...current, darkMode: incoming.darkMode ?? current.darkMode };

    db.prepare('UPDATE settings SET json_data = ? WHERE id = 1').run(JSON.stringify(merged));
    res.json(merged);
  });

  router.post('/motifs', requireSession, requireDoctor, (req, res) => {
    const label = String(req.body?.label ?? '').trim();
    if (!label) {
      res.status(400).json({ error: 'Libellé requis.' });
      return;
    }
    const id = `mot-${crypto.randomUUID().slice(0, 8)}`;
    const durationMin = Number(req.body?.durationMin ?? 20);
    const color = String(req.body?.color ?? '#2563EB');
    db.prepare('INSERT INTO appointment_motifs (id, label, duration_min, color) VALUES (?, ?, ?, ?)').run(
      id,
      label,
      durationMin,
      color,
    );
    res.status(201).json({ id, label, durationMin, color });
  });

  router.delete('/motifs/:id', requireSession, requireDoctor, (req, res) => {
    db.prepare('DELETE FROM appointment_motifs WHERE id = ?').run(req.params.id);
    res.json({ deleted: true });
  });

  // BACKUPS (Médecin only)
  router.post('/backups/create', requireSession, requireDoctor, (_req, res) => {
    const today = getTodayIso();
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const id = `bak-${crypto.randomUUID().slice(0, 8)}`;
    const filename = `sauvegarde-${today}-${hhmm.replace(':', '')}.clxbak`;

    const snapshot = {
      exportedAt: now.toISOString(),
      patients: db.prepare('SELECT * FROM patients').all(),
      consultations: db.prepare('SELECT * FROM consultations').all(),
      ordonnances: db.prepare('SELECT * FROM ordonnances').all(),
      payments: db.prepare('SELECT * FROM payments').all(),
    };
    const snapshotJson = JSON.stringify(snapshot);
    const hash = crypto.createHash('sha256').update(snapshotJson).digest('hex').slice(0, 12);
    const sizeKb = Math.max(12, Math.round(Buffer.byteLength(snapshotJson, 'utf8') / 1024));
    const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} Mo` : `${sizeKb} Ko`;

    db.prepare(
      'INSERT INTO backups (id, date, filename, size_label, source, integrity_hash, snapshot_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(id, `${today} ${hhmm}`, filename, sizeLabel, 'Manuelle', `SHA256:${hash}`, snapshotJson);

    res.status(201).json({
      entry: {
        id,
        date: `${today} ${hhmm}`,
        filename,
        sizeLabel,
        source: 'Manuelle',
        integrityHash: `SHA256:${hash}`,
      },
      snapshotJson,
    });
  });

  // NOTIFICATIONS & CALL SECRETARY
  router.post('/notifications/call-secretary', requireSession, (_req, res) => {
    const id = `notif-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const title = 'Appel du cabinet médical';
    const message = `Le médecin demande la présence ou l'assistance de la secrétaire (${hhmm}).`;

    db.prepare(
      'INSERT INTO notifications (id, title, message, type, read, created_at) VALUES (?, ?, ?, ?, 0, ?)',
    ).run(id, title, message, 'call', now.toISOString());

    // Also post quick alert to clinic chat
    const msgId = `msg-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      'INSERT INTO messages (id, channel, sender_role, sender_name, category, content, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).run(msgId, 'reception', 'medecin', 'Dr. Amine Yacine', 'Alerte', 'Appel du médecin : merci de passer au bureau ou de vérifier l\'accueil.', hhmm);

    res.status(201).json({
      notification: { id, title, message, type: 'call', read: false, createdAt: now.toISOString() },
      chatMessage: {
        id: msgId,
        channel: 'reception',
        senderRole: 'medecin',
        senderName: 'Dr. Amine Yacine',
        category: 'Alerte',
        content: 'Appel du médecin : merci de passer au bureau ou de vérifier l\'accueil.',
        timestamp: hhmm,
      },
    });
  });

  router.patch('/notifications/:id/read', requireSession, (req, res) => {
    db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  router.post('/notifications/read-all', requireSession, (_req, res) => {
    db.prepare('UPDATE notifications SET read = 1').run();
    res.json({ ok: true });
  });

  return router;
}
