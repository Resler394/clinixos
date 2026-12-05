import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { ANPP_SEED_MEDICATIONS } from './anppSeed';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'clinixos.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    json_data TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS patients (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    last_name TEXT NOT NULL,
    first_name TEXT NOT NULL,
    birth_date TEXT NOT NULL,
    sex TEXT NOT NULL,
    phone TEXT NOT NULL,
    phone2 TEXT,
    email TEXT,
    address TEXT,
    city TEXT,
    wilaya TEXT NOT NULL,
    commune TEXT,
    blood_group TEXT,
    social_security_number TEXT,
    mutuelle TEXT,
    allergies TEXT,
    antecedents TEXT,
    height_cm REAL,
    weight_kg REAL,
    bmi REAL,
    created_at TEXT NOT NULL,
    last_visit TEXT
  );

  CREATE TABLE IF NOT EXISTS biometry_entries (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    date TEXT NOT NULL,
    height_cm REAL NOT NULL,
    weight_kg REAL NOT NULL,
    bmi REAL NOT NULL,
    category TEXT NOT NULL,
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS consultations (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    patient_code TEXT,
    date TEXT NOT NULL,
    motif TEXT NOT NULL,
    systolic_bp REAL,
    diastolic_bp REAL,
    weight_kg REAL,
    height_cm REAL,
    bmi REAL,
    temperature_c REAL,
    glycemia_gl REAL,
    heart_rate_bpm REAL,
    spo2_percent REAL,
    clinical_exam TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    conduct TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS ordonnances (
    id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    patient_age INTEGER,
    patient_phone TEXT,
    date TEXT NOT NULL,
    type TEXT NOT NULL,
    items_json TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS medications (
    id TEXT PRIMARY KEY,
    commercial_name TEXT NOT NULL,
    dci TEXT NOT NULL,
    form TEXT NOT NULL,
    dosage TEXT NOT NULL,
    packaging TEXT NOT NULL,
    list TEXT NOT NULL,
    laboratory TEXT NOT NULL,
    registration_number TEXT NOT NULL,
    is_custom INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    patient_id TEXT,
    patient_name TEXT NOT NULL,
    patient_phone TEXT,
    date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    motif TEXT NOT NULL,
    status TEXT NOT NULL,
    notes TEXT,
    paid INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS queue_tickets (
    id TEXT PRIMARY KEY,
    ticket_code TEXT NOT NULL,
    patient_id TEXT,
    patient_name TEXT NOT NULL,
    motif TEXT NOT NULL,
    status TEXT NOT NULL,
    arrived_at TEXT NOT NULL,
    called_at TEXT,
    called_seq INTEGER DEFAULT 0,
    started_at TEXT,
    finished_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    receipt_number TEXT NOT NULL,
    patient_id TEXT,
    patient_name TEXT NOT NULL,
    act_name TEXT NOT NULL,
    amount_da REAL NOT NULL,
    method TEXT NOT NULL,
    note TEXT,
    status TEXT NOT NULL,
    date TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    amount_da REAL NOT NULL,
    method TEXT NOT NULL,
    date TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS medical_acts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    price_da REAL NOT NULL,
    category TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cash_closures (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    expected_cash_da REAL NOT NULL,
    counted_cash_da REAL NOT NULL,
    variance_da REAL NOT NULL,
    total_revenue_da REAL NOT NULL,
    total_expenses_da REAL NOT NULL,
    note TEXT,
    closed_by TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    doc_number TEXT NOT NULL,
    type TEXT NOT NULL,
    patient_id TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    date TEXT NOT NULL,
    subject TEXT NOT NULL,
    duration_days INTEGER,
    recipient TEXT,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS posologies (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    category TEXT
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    channel TEXT NOT NULL,
    sender_role TEXT NOT NULL,
    sender_name TEXT NOT NULL,
    category TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS import_logs (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    source TEXT NOT NULL,
    filename TEXT NOT NULL,
    total_rows INTEGER NOT NULL,
    imported_rows INTEGER NOT NULL,
    quarantined_rows INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS appointment_motifs (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    color TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS backups (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    filename TEXT NOT NULL,
    size_label TEXT NOT NULL,
    source TEXT NOT NULL,
    integrity_hash TEXT NOT NULL,
    snapshot_json TEXT NOT NULL
  );
`);

const queueCols = db.prepare('PRAGMA table_info(queue_tickets)').all() as Array<{ name: string }>;
if (!queueCols.some((c) => c.name === 'called_seq')) {
  db.exec('ALTER TABLE queue_tickets ADD COLUMN called_seq INTEGER DEFAULT 0');
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function seedDatabaseIfEmpty() {
  const settingsRow = db.prepare('SELECT id FROM settings WHERE id = 1').get();
  if (!settingsRow) {
    const defaultSettings = {
      clinicName: 'Cabinet Démo',
      doctorName: 'Dr. Amine Yacine — Médecin généraliste',
      specialty: 'Médecine Générale',
      phone: '0555 12 34 56',
      wilaya: '16 - Alger',
      email: 'contact@cabinet-alger.dz',
      address: '1 Rue de la Liberté, Alger',
      darkMode: false,
      alarmMode: 'single',
      prescriptionTemplate: 'Classique',
      watermarkEnabled: true,
      dailyRevenueGoalDa: 15000,
      autoBackupFrequency: 'Quotidienne',
      workingDays: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Samedi'],
      openTime: '08:00',
      closeTime: '18:00',
      licenseKey: 'CLX-PRO-2026-DZ-8841',
      licenseActivatedAt: '2026-09-28',
    };
    db.prepare('INSERT INTO settings (id, json_data) VALUES (1, ?)').run(
      JSON.stringify(defaultSettings),
    );
  }

  const medCount = db.prepare('SELECT COUNT(*) as cnt FROM medications').get() as { cnt: number };
  if (medCount.cnt === 0) {
    const insertMed = db.prepare(`
      INSERT INTO medications (id, commercial_name, dci, form, dosage, packaging, list, laboratory, registration_number, is_custom)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);
    for (const m of ANPP_SEED_MEDICATIONS) {
      insertMed.run(
        m.id,
        m.commercialName,
        m.dci,
        m.form,
        m.dosage,
        m.packaging,
        m.list,
        m.laboratory,
        m.registrationNumber,
      );
    }
  }

  const patientCount = db.prepare('SELECT COUNT(*) as cnt FROM patients').get() as { cnt: number };
  if (patientCount.cnt === 0) {
    const today = getTodayIso();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = yesterdayDate.toISOString().slice(0, 10);

    const seedPatients = [
      {
        id: 'pat-1',
        code: 'P-202609-00024',
        lastName: 'Amrani',
        firstName: 'Hiba',
        birthDate: '2003-02-22',
        sex: 'Féminin',
        phone: '0773456789',
        phone2: '',
        email: 'hiba.amrani@exemple.dz',
        address: 'Rue des Frères, Aïn Bénian',
        city: 'Aïn Bénian',
        wilaya: 'Alger',
        commune: 'Aïn Bénian',
        bloodGroup: 'O+',
        socialSecurityNumber: '1900220300412',
        mutuelle: 'CNAS Alger',
        allergies: 'Aucune connue',
        antecedents: 'Aucun antécédent particulier',
        heightCm: 175,
        weightKg: 70,
        bmi: 22.9,
        createdAt: today,
        lastVisit: today,
      },
      {
        id: 'pat-2',
        code: 'P-202609-00023',
        lastName: 'Benali',
        firstName: 'Ahmed',
        birthDate: '1984-06-14',
        sex: 'Masculin',
        phone: '0550234567',
        phone2: '023445566',
        email: 'ahmed.benali@exemple.dz',
        address: '14 Boulevard Mohamed V',
        city: 'Alger Centre',
        wilaya: 'Alger',
        commune: 'Alger Centre',
        bloodGroup: 'A+',
        socialSecurityNumber: '1984061401122',
        mutuelle: 'CNAS',
        allergies: 'Pénicilline',
        antecedents: 'HTA légère sous surveillance',
        heightCm: 178,
        weightKg: 81,
        bmi: 25.6,
        createdAt: today,
        lastVisit: today,
      },
      {
        id: 'pat-3',
        code: 'P-202609-00022',
        lastName: 'Boumediene',
        firstName: 'Yacine',
        birthDate: '1991-11-05',
        sex: 'Masculin',
        phone: '0661987654',
        phone2: '',
        email: '',
        address: 'Cité 200 Logements, Kouba',
        city: 'Kouba',
        wilaya: 'Alger',
        commune: 'Kouba',
        bloodGroup: 'B+',
        socialSecurityNumber: '1991110500891',
        mutuelle: 'CASNOS',
        allergies: 'Aucune connue',
        antecedents: 'Asthme intermittent',
        heightCm: 180,
        weightKg: 75,
        bmi: 23.1,
        createdAt: yesterday,
        lastVisit: today,
      },
      {
        id: 'pat-4',
        code: 'P-202609-00021',
        lastName: 'Khelifi',
        firstName: 'Nadia',
        birthDate: '1979-03-18',
        sex: 'Féminin',
        phone: '0771889900',
        phone2: '',
        email: 'nadia.khelifi@exemple.dz',
        address: 'Résidence Les Pins, Hydra',
        city: 'Hydra',
        wilaya: 'Alger',
        commune: 'Hydra',
        bloodGroup: 'A-',
        socialSecurityNumber: '1979031800442',
        mutuelle: 'CNAS',
        allergies: 'Aspirine',
        antecedents: 'Hypothyroïdie substituée',
        heightCm: 164,
        weightKg: 62,
        bmi: 23.1,
        createdAt: yesterday,
        lastVisit: yesterday,
      },
      {
        id: 'pat-5',
        code: 'P-202609-00020',
        lastName: 'Mansouri',
        firstName: 'Karim',
        birthDate: '1968-08-30',
        sex: 'Masculin',
        phone: '0551445566',
        phone2: '',
        email: '',
        address: 'Rue Didouche Mourad',
        city: 'Bab El Oued',
        wilaya: 'Alger',
        commune: 'Bab El Oued',
        bloodGroup: 'O+',
        socialSecurityNumber: '1968083000199',
        mutuelle: 'CNAS',
        allergies: 'Aucune connue',
        antecedents: 'Diabète type 2',
        heightCm: 174,
        weightKg: 84,
        bmi: 27.7,
        createdAt: yesterday,
        lastVisit: yesterday,
      },
      {
        id: 'pat-6',
        code: 'P-202609-00019',
        lastName: 'Ziani',
        firstName: 'Meriem',
        birthDate: '1996-05-11',
        sex: 'Féminin',
        phone: '0662334455',
        phone2: '',
        email: '',
        address: 'Cité El Bahia',
        city: 'Oran',
        wilaya: 'Oran',
        commune: 'Oran',
        bloodGroup: 'AB+',
        socialSecurityNumber: '1996051100771',
        mutuelle: 'CNAS',
        allergies: 'Aucune connue',
        antecedents: '',
        heightCm: 168,
        weightKg: 59,
        bmi: 20.9,
        createdAt: yesterday,
        lastVisit: yesterday,
      },
    ];

    const insertPatient = db.prepare(`
      INSERT INTO patients (
        id, code, last_name, first_name, birth_date, sex, phone, phone2, email,
        address, city, wilaya, commune, blood_group, social_security_number, mutuelle,
        allergies, antecedents, height_cm, weight_kg, bmi, created_at, last_visit
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertBiometry = db.prepare(`
      INSERT INTO biometry_entries (id, patient_id, date, height_cm, weight_kg, bmi, category)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of seedPatients) {
      insertPatient.run(
        p.id, p.code, p.lastName, p.firstName, p.birthDate, p.sex, p.phone, p.phone2, p.email,
        p.address, p.city, p.wilaya, p.commune, p.bloodGroup, p.socialSecurityNumber, p.mutuelle,
        p.allergies, p.antecedents, p.heightCm, p.weightKg, p.bmi, p.createdAt, p.lastVisit,
      );
      insertBiometry.run(
        `bio-${p.id}`,
        p.id,
        p.createdAt,
        p.heightCm,
        p.weightKg,
        p.bmi,
        p.bmi >= 25 ? 'Surpoids' : 'Normal',
      );
    }

    // Consultations
    const insertConsult = db.prepare(`
      INSERT INTO consultations (
        id, patient_id, patient_name, patient_code, date, motif,
        systolic_bp, diastolic_bp, weight_kg, height_cm, bmi, temperature_c,
        glycemia_gl, heart_rate_bpm, spo2_percent, clinical_exam, diagnosis, conduct, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertConsult.run(
      'cons-1', 'pat-3', 'Boumediene Yacine', 'P-202609-00022', today, 'Consultation de contrôle',
      120, 80, 75, 180, 23.1, 37.0, 0.96, 72, 99,
      'Auscultation cardio-pulmonaire normale, absence de sibilants.',
      'État respiratoire stable',
      'Poursuite du traitement de fond, contrôle dans 3 mois.', '', `${today}T09:15:00Z`,
    );
    insertConsult.run(
      'cons-2', 'pat-2', 'Benali Ahmed', 'P-202609-00023', today, 'Consultation de contrôle',
      135, 85, 81, 178, 25.6, 36.8, 1.05, 76, 98,
      'Examen cardiovasculaire satisfaisant, tension légèrement élevée au repos.',
      'HTA grade 1 équilibrée',
      'Régime hyposodé, automesure tensionnelle matinale et vespérale.', '', `${today}T10:00:00Z`,
    );
    insertConsult.run(
      'cons-3', 'pat-1', 'Amrani Hiba', 'P-202609-00024', today, 'Consultation de contrôle',
      115, 75, 70, 175, 22.9, 37.1, 0.92, 70, 99,
      'Gorge légèrement érythémateuse, apyrétique, examen général sans particularité.',
      'Rhino-pharyngite bénigne',
      'Traitement symptomatique 7 jours et hydratation.', '', `${today}T11:20:00Z`,
    );

    // Ordonnances
    const insertOrd = db.prepare(`
      INSERT INTO ordonnances (id, patient_id, patient_name, patient_age, patient_phone, date, type, items_json, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertOrd.run(
      'ord-1',
      'pat-1',
      'Amrani Hiba',
      23,
      '0773456789',
      today,
      'Ordonnance standard',
      JSON.stringify([
        {
          id: 'oi-1',
          medicationName: 'Doliprane 500 mg',
          dci: 'PARACETAMOL',
          isFreeText: false,
          dosage: '500mg',
          duration: '7 jours',
          renewals: 0,
          qsp: '1 boîte',
          posology: '1 comprimé matin et soir',
        },
        {
          id: 'oi-2',
          medicationName: 'Amoxypen 500 mg',
          dci: 'AMOXICILLINE',
          isFreeText: false,
          dosage: '500mg',
          duration: '10 jours',
          renewals: 0,
          qsp: '1 boîte',
          posology: '1 gélule 2 fois par jour pendant 10 jours',
        },
      ]),
      'Prendre les comprimés au milieu des repas.',
      `${today}T11:25:00Z`,
    );

    // Medical acts
    const insertAct = db.prepare('INSERT INTO medical_acts (id, name, price_da, category) VALUES (?, ?, ?, ?)');
    insertAct.run('act-1', 'Consultation générale', 2000, 'Consultation');
    insertAct.run('act-2', 'Consultation de suivi', 1500, 'Consultation');
    insertAct.run('act-3', 'Certificat médical', 1500, 'Document');
    insertAct.run('act-4', 'ECG de repos', 2500, 'Acte technique');
    insertAct.run('act-5', 'Visite à domicile', 4000, 'Consultation');

    // Appointment motifs
    const insertMotif = db.prepare('INSERT INTO appointment_motifs (id, label, duration_min, color) VALUES (?, ?, ?, ?)');
    insertMotif.run('mot-1', 'Consultation générale', 30, '#2563EB');
    insertMotif.run('mot-2', 'Contrôle', 20, '#0D9488');
    insertMotif.run('mot-3', 'Consultation de suivi', 20, '#6366F1');
    insertMotif.run('mot-4', 'Certificat médical', 15, '#D97706');

    // Appointments today
    const insertAppt = db.prepare(`
      INSERT INTO appointments (id, patient_id, patient_name, patient_phone, date, start_time, duration_min, motif, status, notes, paid)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertAppt.run('appt-1', 'pat-3', 'Boumediene Yacine', '0661987654', today, '09:00', 30, 'Contrôle', 'confirmé', '', 1);
    insertAppt.run('appt-2', 'pat-2', 'Benali Ahmed', '0550234567', today, '10:00', 30, 'Contrôle', 'confirmé', '', 1);
    insertAppt.run('appt-3', 'pat-1', 'Amrani Hiba', '0773456789', today, '11:00', 30, 'Contrôle', 'confirmé', '', 1);
    insertAppt.run('appt-4', 'pat-4', 'Khelifi Nadia', '0771889900', today, '14:30', 30, 'Consultation générale', 'planifié', 'Bilan thyroïdien à vérifier', 0);
    insertAppt.run('appt-5', 'pat-5', 'Mansouri Karim', '0551445566', today, '16:00', 30, 'Consultation de suivi', 'en attente', 'Contrôle glycémique', 0);

    // Queue tickets
    const insertQueue = db.prepare(`
      INSERT INTO queue_tickets (id, ticket_code, patient_id, patient_name, motif, status, arrived_at, called_at, called_seq, started_at, finished_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertQueue.run('q-1', 'A001', 'pat-1', 'Amrani Hiba', 'Contrôle', 'appele', '14:15', '14:20', 1, null, null, `${today}T14:15:00Z`);
    insertQueue.run('q-2', 'A002', 'pat-4', 'Khelifi Nadia', 'Consultation générale', 'en_attente', '14:22', null, 0, null, null, `${today}T14:22:00Z`);
    insertQueue.run('q-3', 'A003', 'pat-5', 'Mansouri Karim', 'Contrôle', 'en_attente', '14:28', null, 0, null, null, `${today}T14:28:00Z`);

    // Payments
    const compactToday = today.replace(/-/g, '');
    const insertPayment = db.prepare(`
      INSERT INTO payments (id, receipt_number, patient_id, patient_name, act_name, amount_da, method, note, status, date, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertPayment.run('pay-1', `REC-${compactToday}-0001`, 'pat-1', 'Amrani Hiba', 'Consultation générale', 2000, 'Espèces', '', 'Encaissé', today, `${today}T11:30:00Z`);
    insertPayment.run('pay-2', `REC-${compactToday}-0002`, 'pat-2', 'Benali Ahmed', 'Certificat médical', 1500, 'CIB', '', 'Encaissé', today, `${today}T10:15:00Z`);

    // Posologies
    const insertPoso = db.prepare('INSERT INTO posologies (id, label, category) VALUES (?, ?, ?)');
    const defaultPosos = [
      ['pos-1', '1 cp matin et soir', 'Comprimé'],
      ['pos-2', '1 cp le matin', 'Comprimé'],
      ['pos-3', '1 cp le soir', 'Comprimé'],
      ['pos-4', '1 cp à midi', 'Comprimé'],
      ['pos-5', '1 cp toutes les 8 heures', 'Comprimé'],
      ['pos-6', '1 gélule 2 fois par jour', 'Gélule'],
      ['pos-7', '1 sachet matin et soir', 'Sachet'],
      ['pos-8', '10 gouttes 3 fois par jour', 'Gouttes'],
      ['pos-9', '1 cuillère à café 3 fois par jour', 'Sirop'],
      ['pos-10', '2 bouffées en cas de besoin', 'Inhalateur'],
    ];
    for (const [id, label, category] of defaultPosos) {
      insertPoso.run(id, label, category);
    }

    // Documents
    const insertDoc = db.prepare(`
      INSERT INTO documents (id, doc_number, type, patient_id, patient_name, date, subject, duration_days, recipient, content, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertDoc.run(
      'doc-1',
      'CM-2026-001',
      'Certificat médical',
      'pat-1',
      'Amrani Hiba',
      today,
      'Atteste un état de santé compatible avec la reprise des activités universitaires.',
      null,
      null,
      'Je soussigné Dr. Amine Yacine certifie avoir examiné ce jour Amrani Hiba et atteste que son état de santé est compatible avec la reprise de ses activités.',
      `${today}T11:32:00Z`,
    );

    // Messages
    const insertMsg = db.prepare(`
      INSERT INTO messages (id, channel, sender_role, sender_name, category, content, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertMsg.run('msg-1', 'reception', 'medecin', 'Dr. Amine Yacine', 'Message', 'Bonjour, la salle d\'attente est-elle prête pour les rendez-vous de l\'après-midi ?', '09:05');
    insertMsg.run('msg-2', 'reception', 'secretaire', 'Réception', 'Rapide', 'Oui docteur, les 3 premiers dossiers sont préparés.', '09:07');

    // Notifications
    const insertNotif = db.prepare(`
      INSERT INTO notifications (id, title, message, type, read, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertNotif.run('notif-1', 'Patient en attente', 'Khelifi Nadia (Ticket A002) vient d\'arriver à l\'accueil.', 'info', 0, `${today}T14:22:00Z`);
    insertNotif.run('notif-2', 'Rendez-vous confirmé', 'Amrani Hiba a confirmé son passage pour 11:00.', 'info', 0, `${today}T08:45:00Z`);

    // Import Logs
    const insertImport = db.prepare(`
      INSERT INTO import_logs (id, date, source, filename, total_rows, imported_rows, quarantined_rows)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertImport.run('imp-1', `${yesterday} 16:40`, 'MedWin', 'patients-cabinet-2026.csv', 6, 6, 0);

    // Backups
    const insertBackup = db.prepare(`
      INSERT INTO backups (id, date, filename, size_label, source, integrity_hash, snapshot_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    insertBackup.run(
      'bak-1',
      `${today} 08:00`,
      `sauvegarde-${today}.clxbak`,
      '1.4 Mo',
      'Automatique',
      'SHA256:9f84b2...c1a9',
      JSON.stringify({ version: 1, date: today }),
    );
  }
}
