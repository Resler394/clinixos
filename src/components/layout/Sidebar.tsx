import React, { useState } from 'react';
import {
  LayoutGrid,
  Users,
  Stethoscope,
  FileText,
  Pill,
  Calendar,
  Clock,
  Wallet,
  BarChart2,
  FolderOpen,
  Sliders,
  MessageSquare,
  Database,
  Bell,
  Moon,
  Sun,
  Settings,
  Search,
  ChevronRight,
  Menu,
  X,
} from 'lucide-react';
import type { AppRoute, UserRole } from '../../types/clinixos';

interface SidebarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  role: UserRole;
  onSwitchRole: (role: UserRole) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  onOpenSearch: () => void;
  onCallSecretary: () => void;
  callingSecretary: boolean;
}

interface NavItem {
  id: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Tableau de bord', icon: LayoutGrid, roles: ['medecin', 'secretaire'] },
  { id: 'patients', label: 'Patients', icon: Users, roles: ['medecin', 'secretaire'] },
  { id: 'consultations', label: 'Consultations', icon: Stethoscope, roles: ['medecin'] },
  { id: 'ordonnances', label: 'Ordonnances', icon: FileText, roles: ['medecin'] },
  { id: 'medications', label: 'Médicaments', icon: Pill, roles: ['medecin'] },
  { id: 'planning', label: 'Planning', icon: Calendar, roles: ['medecin', 'secretaire'] },
  { id: 'queue', label: "File d'attente", icon: Clock, roles: ['medecin', 'secretaire'] },
  { id: 'caisse', label: 'Caisse', icon: Wallet, roles: ['medecin', 'secretaire'] },
  { id: 'statistics', label: 'Statistiques', icon: BarChart2, roles: ['medecin'] },
  { id: 'documents', label: 'Documents', icon: FolderOpen, roles: ['medecin'] },
  { id: 'posology', label: 'Posologie & ANPP', icon: Sliders, roles: ['medecin'] },
  { id: 'messages', label: 'Messages', icon: MessageSquare, roles: ['medecin', 'secretaire'] },
  { id: 'import', label: 'Reprise de données', icon: Database, roles: ['medecin'] },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeRoute,
  onNavigate,
  role,
  onSwitchRole,
  darkMode,
  onToggleDarkMode,
  unreadNotifications,
  onOpenNotifications,
  onOpenSearch,
  onCallSecretary,
  callingSecretary,
}) => {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));
  const isNavActive = (id: AppRoute) =>
    activeRoute === id || (id === 'patients' && activeRoute === 'patient-detail');

  const handleNav = (id: AppRoute) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-white px-3 py-4 dark:bg-slate-900">
      <div>
        {/* Brand Logo */}
        <div className="mb-3 flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            aria-label="Clinixos — Tableau de bord"
            className="flex items-center rounded-lg text-left dark:bg-white/95 dark:px-2.5 dark:py-1"
          >
            <img
              src="/assets/aistudio/image_42c39965.png"
              alt="Clinixos"
              className="h-8 w-auto max-w-[164px] object-contain"
            />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Fermer le menu"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Search */}
        <button
          type="button"
          onClick={() => {
            onOpenSearch();
            setMobileOpen(false);
          }}
          className="mb-3 flex w-full items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <span>Recherche rapide</span>
          </span>
          <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300">
            Ctrl+K
          </kbd>
        </button>

        {/* Primary Navigation */}
        <nav aria-label="Navigation principale" className="space-y-0.5">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[#2563EB] dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Utilities */}
      <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 dark:border-slate-800">
        {role === 'medecin' && (
          <button
            type="button"
            disabled={callingSecretary}
            onClick={onCallSecretary}
            className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-slate-700 transition-colors hover:bg-rose-50 dark:text-slate-200 dark:hover:bg-rose-950/40"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#DC2626] text-white shadow-xs">
              <Bell className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">
              {callingSecretary ? 'Appel en cours...' : 'Appeler la secrétaire'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onOpenNotifications();
            setMobileOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <span className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-slate-400" />
            <span>Notifications</span>
          </span>
          {unreadNotifications > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#DC2626] px-1.5 text-[10px] font-bold text-white tabular-nums">
              {unreadNotifications}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleDarkMode}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          {darkMode ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-slate-400" />
          )}
          <span>{darkMode ? 'Thème clair' : 'Thème sombre'}</span>
        </button>

        {role === 'medecin' && (
          <button
            type="button"
            onClick={() => handleNav('settings')}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
              activeRoute === 'settings'
                ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            <Settings className="h-4 w-4 text-slate-400" />
            <span>Réglages</span>
          </button>
        )}

        {/* User Profile & Role Switcher */}
        <div className="relative pt-2">
          {roleMenuOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-800">
              <div className="px-2.5 py-1 text-[11px] font-medium text-slate-400">
                Changer de profil
              </div>
              <button
                type="button"
                onClick={() => {
                  onSwitchRole('medecin');
                  setRoleMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium ${
                  role === 'medecin'
                    ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>Administrateur (Médecin)</span>
                {role === 'medecin' && <span className="text-[10px]">Actif</span>}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSwitchRole('secretaire');
                  setRoleMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium ${
                  role === 'secretaire'
                    ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <span>Réception (Secrétaire)</span>
                {role === 'secretaire' && <span className="text-[10px]">Actif</span>}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setRoleMenuOpen((v) => !v)}
            aria-label="Profil utilisateur et changement de rôle"
            className="flex w-full items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-2.5 py-2 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/70 dark:hover:bg-slate-800"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                {role === 'medecin' ? 'AD' : 'RC'}
              </div>
              <div className="min-w-0 text-left">
                <div className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {role === 'medecin' ? 'Administrateur' : 'Réception'}
                </div>
                <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {role === 'medecin' ? 'Médecin' : 'Secrétaire'}
                </div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Ouvrir le menu de navigation"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            aria-label="Clinixos — Tableau de bord"
            className="inline-flex items-center rounded-md dark:bg-white/95 dark:px-2 dark:py-0.5"
          >
            <img
              src="/assets/aistudio/image_42c39965.png"
              alt="Clinixos"
              className="h-6 w-auto max-w-[130px] object-contain"
            />
          </button>
        </div>
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Recherche rapide"
          className="rounded-lg border border-slate-200 p-2 text-slate-500 dark:border-slate-700 dark:text-slate-300"
        >
          <Search className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-[250px] border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            {sidebarBody}
          </aside>
        </div>
      )}

      {/* Desktop fixed sidebar */}
      <aside className="hidden w-[236px] shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarBody}</div>
      </aside>
    </>
  );
};
