import React, { useCallback, useEffect, useState } from 'react';
import {
  api,
  fetchBootstrap,
  initSession,
  switchRole,
  type BootstrapData,
} from './lib/api';
import type { AppRoute, UserRole } from './types/clinixos';
import { Sidebar } from './components/layout/Sidebar';
import { QuickSearchModal } from './components/layout/QuickSearchModal';
import { NotificationsDrawer } from './components/layout/NotificationsDrawer';
import { ToastContainer, type ToastMessage } from './components/ui/Toast';
import { DashboardView } from './components/views/DashboardView';
import { PatientsView } from './components/views/PatientsView';
import { PatientDetailView } from './components/views/PatientDetailView';
import { ConsultationsView } from './components/views/ConsultationsView';
import { OrdonnancesView } from './components/views/OrdonnancesView';
import { MedicationsView } from './components/views/MedicationsView';
import { PlanningView } from './components/views/PlanningView';
import { QueueView } from './components/views/QueueView';
import { CaisseView } from './components/views/CaisseView';
import { StatisticsView } from './components/views/StatisticsView';
import { DocumentsView } from './components/views/DocumentsView';
import { PosologyView } from './components/views/PosologyView';
import { MessagesView } from './components/views/MessagesView';
import { DataImportView } from './components/views/DataImportView';
import { SettingsView } from './components/views/SettingsView';

const SECRETARY_ALLOWED_ROUTES: AppRoute[] = [
  'dashboard',
  'patients',
  'patient-detail',
  'planning',
  'queue',
  'caisse',
  'messages',
];

export default function App() {
  const [data, setData] = useState<BootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  // Quick action triggers
  const [newPatientModal, setNewPatientModal] = useState(false);
  const [newConsultationModal, setNewConsultationModal] = useState(false);
  const [openNewOrdonnance, setOpenNewOrdonnance] = useState(false);

  // Overlays
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [callingSecretary, setCallingSecretary] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const loadWorkspace = useCallback(async (ensureSessionRole?: UserRole) => {
    try {
      if (ensureSessionRole) {
        await initSession(ensureSessionRole);
      }
      const boot = await fetchBootstrap();
      setData(boot);
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace('medecin');
  }, [loadWorkspace]);

  // Sync dark mode class on <html>
  useEffect(() => {
    if (data?.settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [data?.settings.darkMode]);

  // Ctrl+K shortcut for Quick Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSwitchRole = async (newRole: UserRole) => {
    await switchRole(newRole);
    const boot = await fetchBootstrap();
    setData(boot);
    if (newRole === 'secretaire' && !SECRETARY_ALLOWED_ROUTES.includes(route)) {
      setRoute('dashboard');
    }
    pushToast(
      newRole === 'medecin'
        ? 'Profil basculé : Administrateur (Médecin)'
        : 'Profil basculé : Réception (Secrétaire)',
      'info',
    );
  };

  const handleToggleDarkMode = async () => {
    if (!data) return;
    const nextDark = !data.settings.darkMode;
    const updated = await api.updateSettings({ darkMode: nextDark });
    setData((prev) => (prev ? { ...prev, settings: updated } : prev));
  };

  const handleCallSecretary = async () => {
    setCallingSecretary(true);
    try {
      const res = await api.callSecretary();
      setData((prev) =>
        prev
          ? {
              ...prev,
              notifications: [res.notification, ...prev.notifications],
              messages: [...prev.messages, res.chatMessage],
            }
          : prev,
      );
      pushToast('Secrétaire appelée à l\'accueil', 'info');
    } finally {
      setCallingSecretary(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F9] dark:bg-[#0B1120]">
        <div className="text-center">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-[#2563EB]" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Chargement de Clinixos...
          </p>
        </div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F9] p-6">
        <div className="max-w-md rounded-xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">Erreur de connexion</h1>
          <p className="mt-2 text-sm text-slate-600">{loadError}</p>
          <button
            type="button"
            onClick={() => loadWorkspace('medecin')}
            className="mt-4 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  const unreadCount = data.notifications.filter((n) => !n.read).length;
  const activePatient =
    data.patients.find((p) => p.id === selectedPatientId) ?? data.patients[0] ?? null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6F9] text-slate-900 lg:flex-row dark:bg-[#0B1120] dark:text-slate-100">
      <Sidebar
        activeRoute={route}
        onNavigate={(r) => setRoute(r)}
        role={data.role}
        onSwitchRole={handleSwitchRole}
        darkMode={data.settings.darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        unreadNotifications={unreadCount}
        onOpenNotifications={() => setNotifOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onCallSecretary={handleCallSecretary}
        callingSecretary={callingSecretary}
      />

      <main className="min-w-0 flex-1 p-5 lg:p-7">
        <div className="mx-auto max-w-[1280px]">
          {route === 'dashboard' && (
            <DashboardView
              role={data.role}
              today={data.today}
              patients={data.patients}
              consultations={data.consultations}
              appointments={data.appointments}
              payments={data.payments}
              expenses={data.expenses}
              onNavigate={setRoute}
              onOpenNewPatient={() => {
                setRoute('patients');
                setNewPatientModal(true);
              }}
              onOpenNewConsultation={() => {
                setRoute('consultations');
                setNewConsultationModal(true);
              }}
              onOpenNewOrdonnance={() => {
                setOpenNewOrdonnance(true);
                setRoute('ordonnances');
              }}
              onSelectPatient={(id) => {
                setSelectedPatientId(id);
                setRoute('patient-detail');
              }}
            />
          )}

          {route === 'patients' && (
            <PatientsView
              patients={data.patients}
              onOpenDetail={(id) => {
                setSelectedPatientId(id);
                setRoute('patient-detail');
              }}
              onCreatePatient={async (payload) => {
                const created = await api.createPatient(payload);
                setData((prev) =>
                  prev ? { ...prev, patients: [created, ...prev.patients] } : prev,
                );
                pushToast(`Patient ${created.lastName} ${created.firstName} créé`);
              }}
              onUpdatePatient={async (id, payload) => {
                const updated = await api.updatePatient(id, payload);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        patients: prev.patients.map((p) => (p.id === id ? updated : p)),
                      }
                    : prev,
                );
                pushToast('Fiche patient mise à jour');
              }}
              onDeletePatient={async (id) => {
                await api.deletePatient(id);
                setData((prev) =>
                  prev
                    ? { ...prev, patients: prev.patients.filter((p) => p.id !== id) }
                    : prev,
                );
                pushToast('Patient supprimé');
              }}
              externalModalOpen={newPatientModal}
              onCloseExternalModal={() => setNewPatientModal(false)}
            />
          )}

          {route === 'patient-detail' && activePatient && (
            <PatientDetailView
              patient={activePatient}
              role={data.role}
              consultations={data.consultations}
              ordonnances={data.ordonnances}
              documents={data.documents}
              appointments={data.appointments}
              payments={data.payments}
              onBack={() => setRoute('patients')}
              onAddBiometry={async (pid, heightCm, weightKg) => {
                const updated = await api.addBiometry(pid, {
                  heightCm,
                  weightKg,
                  date: data.today,
                });
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        patients: prev.patients.map((p) => (p.id === pid ? updated : p)),
                      }
                    : prev,
                );
                pushToast('Biométrie enregistrée');
              }}
              onUpdatePatient={async (id, payload) => {
                const updated = await api.updatePatient(id, payload);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        patients: prev.patients.map((p) => (p.id === id ? updated : p)),
                      }
                    : prev,
                );
                pushToast('Informations médicales mises à jour');
              }}
            />
          )}

          {route === 'consultations' && data.role === 'medecin' && (
            <ConsultationsView
              today={data.today}
              consultations={data.consultations}
              patients={data.patients}
              onCreateConsultation={async (payload) => {
                const created = await api.createConsultation(payload);
                const refreshed = await fetchBootstrap();
                setData(refreshed);
                pushToast(`Consultation enregistrée pour ${created.patientName}`);
              }}
              onDeleteConsultation={async (id) => {
                await api.deleteConsultation(id);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        consultations: prev.consultations.filter((c) => c.id !== id),
                      }
                    : prev,
                );
                pushToast('Consultation supprimée');
              }}
              externalModalOpen={newConsultationModal}
              onCloseExternalModal={() => setNewConsultationModal(false)}
            />
          )}

          {route === 'ordonnances' && data.role === 'medecin' && (
            <OrdonnancesView
              today={data.today}
              ordonnances={data.ordonnances}
              patients={data.patients}
              medications={data.medications}
              posologies={data.posologies}
              settings={data.settings}
              initialEditorOpen={openNewOrdonnance}
              onConsumeInitialEditor={() => setOpenNewOrdonnance(false)}
              onCreateOrdonnance={async (payload) => {
                const created = await api.createOrdonnance(payload);
                setData((prev) =>
                  prev ? { ...prev, ordonnances: [created, ...prev.ordonnances] } : prev,
                );
                pushToast('Ordonnance enregistrée');
              }}
              onUpdateOrdonnance={async (id, payload) => {
                const updated = await api.updateOrdonnance(id, payload);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        ordonnances: prev.ordonnances.map((o) => (o.id === id ? updated : o)),
                      }
                    : prev,
                );
                pushToast('Ordonnance mise à jour');
              }}
              onDeleteOrdonnance={async (id) => {
                await api.deleteOrdonnance(id);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        ordonnances: prev.ordonnances.filter((o) => o.id !== id),
                      }
                    : prev,
                );
                pushToast('Ordonnance supprimée');
              }}
            />
          )}

          {route === 'medications' && data.role === 'medecin' && (
            <MedicationsView
              medications={data.medications}
              onCreateMedication={async (payload) => {
                const created = await api.createMedication(payload);
                setData((prev) =>
                  prev
                    ? { ...prev, medications: [created, ...prev.medications] }
                    : prev,
                );
                pushToast(`${created.commercialName} ajouté au référentiel`);
              }}
            />
          )}

          {route === 'planning' && (
            <PlanningView
              today={data.today}
              appointments={data.appointments}
              patients={data.patients}
              motifs={data.appointmentMotifs}
              onCreateAppointment={async (payload) => {
                const created = await api.createAppointment(payload);
                setData((prev) =>
                  prev ? { ...prev, appointments: [...prev.appointments, created] } : prev,
                );
                pushToast('Rendez-vous planifié');
              }}
              onUpdateAppointment={async (id, payload) => {
                const updated = await api.updateAppointment(id, payload);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        appointments: prev.appointments.map((a) => (a.id === id ? updated : a)),
                      }
                    : prev,
                );
                pushToast('Rendez-vous mis à jour');
              }}
              onDeleteAppointment={async (id) => {
                await api.deleteAppointment(id);
                setData((prev) =>
                  prev
                    ? { ...prev, appointments: prev.appointments.filter((a) => a.id !== id) }
                    : prev,
                );
                pushToast('Rendez-vous annulé');
              }}
              onSendToQueue={async (appt) => {
                const ticket = await api.createQueueTicket({
                  patientId: appt.patientId,
                  patientName: appt.patientName,
                  motif: appt.motif,
                });
                setData((prev) =>
                  prev ? { ...prev, queue: [...prev.queue, ticket] } : prev,
                );
                pushToast(`Ticket ${ticket.ticketCode} créé en file d'attente`);
              }}
              onGoToCaisse={() => setRoute('caisse')}
            />
          )}

          {route === 'queue' && (
            <QueueView
              today={data.today}
              queue={data.queue}
              patients={data.patients}
              settings={data.settings}
              onCreateTicket={async (payload) => {
                const ticket = await api.createQueueTicket(payload);
                setData((prev) =>
                  prev ? { ...prev, queue: [...prev.queue, ticket] } : prev,
                );
                pushToast(`Ticket ${ticket.ticketCode} attribué`);
              }}
              onUpdateStatus={async (id, status) => {
                const updated = await api.updateQueueStatus(id, status);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        queue: prev.queue.map((q) => (q.id === id ? updated : q)),
                      }
                    : prev,
                );
              }}
              onCallNext={async () => {
                const updated = await api.callNextTicket();
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        queue: prev.queue.map((q) => (q.id === updated.id ? updated : q)),
                      }
                    : prev,
                );
                pushToast(`Ticket ${updated.ticketCode} appelé`);
              }}
            />
          )}

          {route === 'caisse' && (
            <CaisseView
              today={data.today}
              payments={data.payments}
              expenses={data.expenses}
              acts={data.acts}
              closures={data.closures}
              patients={data.patients}
              settings={data.settings}
              onCreatePayment={async (payload) => {
                const created = await api.createPayment(payload);
                setData((prev) =>
                  prev ? { ...prev, payments: [created, ...prev.payments] } : prev,
                );
                pushToast(`Reçu ${created.receiptNumber} encaissé`);
              }}
              onCancelPayment={async (id) => {
                const updated = await api.cancelPayment(id);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        payments: prev.payments.map((p) => (p.id === id ? updated : p)),
                      }
                    : prev,
                );
                pushToast('Encaissement annulé', 'info');
              }}
              onCreateExpense={async (payload) => {
                const created = await api.createExpense(payload);
                setData((prev) =>
                  prev ? { ...prev, expenses: [created, ...prev.expenses] } : prev,
                );
                pushToast('Dépense enregistrée');
              }}
              onDeleteExpense={async (id) => {
                await api.deleteExpense(id);
                setData((prev) =>
                  prev
                    ? { ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }
                    : prev,
                );
                pushToast('Dépense supprimée');
              }}
              onCreateAct={async (payload) => {
                const created = await api.createAct(payload);
                setData((prev) => (prev ? { ...prev, acts: [...prev.acts, created] } : prev));
                pushToast('Acte ajouté aux tarifs');
              }}
              onDeleteAct={async (id) => {
                await api.deleteAct(id);
                setData((prev) =>
                  prev ? { ...prev, acts: prev.acts.filter((a) => a.id !== id) } : prev,
                );
              }}
              onCreateClosure={async (payload) => {
                const created = await api.createClosure(payload);
                setData((prev) =>
                  prev ? { ...prev, closures: [created, ...prev.closures] } : prev,
                );
                pushToast('Clôture de caisse validée');
              }}
            />
          )}

          {route === 'statistics' && data.role === 'medecin' && (
            <StatisticsView
              today={data.today}
              consultations={data.consultations}
              payments={data.payments}
              patients={data.patients}
            />
          )}

          {route === 'documents' && data.role === 'medecin' && (
            <DocumentsView
              today={data.today}
              documents={data.documents}
              patients={data.patients}
              settings={data.settings}
              onCreateDocument={async (payload) => {
                const created = await api.createDocument(payload);
                setData((prev) =>
                  prev ? { ...prev, documents: [created, ...prev.documents] } : prev,
                );
                pushToast(`${created.type} enregistré`);
              }}
              onDeleteDocument={async (id) => {
                await api.deleteDocument(id);
                setData((prev) =>
                  prev
                    ? { ...prev, documents: prev.documents.filter((d) => d.id !== id) }
                    : prev,
                );
              }}
            />
          )}

          {route === 'posology' && data.role === 'medecin' && (
            <PosologyView
              posologies={data.posologies}
              medicationCount={data.medications.length}
              onCreatePosology={async (label, category) => {
                const created = await api.createPosology({ label, category });
                setData((prev) =>
                  prev ? { ...prev, posologies: [...prev.posologies, created] } : prev,
                );
                pushToast('Posologie ajoutée');
              }}
              onDeletePosology={async (id) => {
                await api.deletePosology(id);
                setData((prev) =>
                  prev
                    ? { ...prev, posologies: prev.posologies.filter((p) => p.id !== id) }
                    : prev,
                );
              }}
            />
          )}

          {route === 'messages' && (
            <MessagesView
              messages={data.messages}
              role={data.role}
              onSendMessage={async (payload) => {
                const created = await api.sendMessage(payload);
                setData((prev) =>
                  prev ? { ...prev, messages: [...prev.messages, created] } : prev,
                );
              }}
            />
          )}

          {route === 'import' && data.role === 'medecin' && (
            <DataImportView
              patients={data.patients}
              importLogs={data.importLogs}
              onExecuteImport={async (payload) => {
                const res = await api.executeImport(payload);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        patients: [...res.importedPatients, ...prev.patients],
                        importLogs: [res.log, ...prev.importLogs],
                      }
                    : prev,
                );
                pushToast(`${res.importedPatients.length} patient(s) importé(s)`);
              }}
            />
          )}

          {route === 'settings' && data.role === 'medecin' && (
            <SettingsView
              settings={data.settings}
              acts={data.acts}
              motifs={data.appointmentMotifs}
              backups={data.backups}
              onSaveSettings={async (patch) => {
                const updated = await api.updateSettings(patch);
                setData((prev) => (prev ? { ...prev, settings: updated } : prev));
                pushToast('Paramètres enregistrés');
              }}
              onCreateAct={async (payload) => {
                const created = await api.createAct(payload);
                setData((prev) => (prev ? { ...prev, acts: [...prev.acts, created] } : prev));
              }}
              onDeleteAct={async (id) => {
                await api.deleteAct(id);
                setData((prev) =>
                  prev ? { ...prev, acts: prev.acts.filter((a) => a.id !== id) } : prev,
                );
              }}
              onCreateMotif={async (payload) => {
                const created = await api.createMotif(payload);
                setData((prev) =>
                  prev
                    ? { ...prev, appointmentMotifs: [...prev.appointmentMotifs, created] }
                    : prev,
                );
              }}
              onDeleteMotif={async (id) => {
                await api.deleteMotif(id);
                setData((prev) =>
                  prev
                    ? {
                        ...prev,
                        appointmentMotifs: prev.appointmentMotifs.filter((m) => m.id !== id),
                      }
                    : prev,
                );
              }}
              onCreateBackup={async () => {
                const res = await api.createBackup();
                setData((prev) =>
                  prev ? { ...prev, backups: [res.entry, ...prev.backups] } : prev,
                );
                pushToast('Sauvegarde créée avec succès');
                return res.snapshotJson;
              }}
            />
          )}
        </div>
      </main>

      <QuickSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectPatient={(p) => {
          setSelectedPatientId(p.id);
          setRoute('patient-detail');
        }}
        onSelectConsultation={() => setRoute('consultations')}
        onSelectMedication={() => setRoute('medications')}
      />

      <NotificationsDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={data.notifications}
        onMarkRead={async (id) => {
          await api.markNotificationRead(id);
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  notifications: prev.notifications.map((n) =>
                    n.id === id ? { ...n, read: true } : n,
                  ),
                }
              : prev,
          );
        }}
        onMarkAllRead={async () => {
          await api.markAllNotificationsRead();
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  notifications: prev.notifications.map((n) => ({ ...n, read: true })),
                }
              : prev,
          );
        }}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
