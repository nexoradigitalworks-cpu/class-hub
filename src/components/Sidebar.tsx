import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar, Clock, Bell, BookOpen,
  Vote, Landmark, GraduationCap,
  CalendarDays, Users, LogOut,
  ChevronDown, PlusCircle, UserPlus, User, Settings
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ClassHubLogo } from './ClassHubLogo';
import { CreateClassModal } from './CreateClassModal';
import { JoinClassModal } from './JoinClassModal';
import { PWAInstallButton } from './PWAInstallButton';

export type NavigationTab =
  | 'calendario'
  | 'interrogazioni'
  | 'orario'
  | 'avvisi'
  | 'materiali'
  | 'sondaggi'
  | 'rappresentanza'
  | 'profilo'
  | 'studenti'
  | 'controllo'
  | 'account';

interface SidebarProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  onActionCloseDrawer?: () => void;
  counts?: {
    interrogationsCount?: number;
    noticesCount?: number;
    surveysCount?: number;
    newProfilesCount?: number;
  };
}

interface NavItemConfig {
  id: NavigationTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | null;
  highlight?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, onActionCloseDrawer, counts }) => {
  const { profile, currentClass, userMemberships, switchActiveClass, isAdmin, logout } = useAuth();
  const [classDropdownOpen, setClassDropdownOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setClassDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const primaryItems: NavItemConfig[] = [
    {
      id: 'calendario',
      label: 'Calendario',
      icon: Calendar,
      badge: null
    },
    {
      id: 'interrogazioni',
      label: 'Interrogazioni & Volontari',
      icon: Clock,
      badge: counts?.interrogationsCount ? `${counts.interrogationsCount}` : null
    },
    {
      id: 'orario',
      label: 'Orario Settimanale',
      icon: CalendarDays,
      badge: null
    },
    {
      id: 'avvisi',
      label: 'Avvisi & Circolari',
      icon: Bell,
      badge: counts?.noticesCount ? `${counts.noticesCount}` : null
    },
    {
      id: 'materiali',
      label: 'Dispense & Materiali',
      icon: BookOpen,
      badge: null
    },
    {
      id: 'sondaggi',
      label: 'Sondaggi di Classe',
      icon: Vote,
      badge: counts?.surveysCount ? `${counts.surveysCount}` : null
    },
    {
      id: 'rappresentanza',
      label: 'Rappresentanza',
      icon: Landmark,
      badge: null
    }
  ];

  const personalItems: NavItemConfig[] = [
    {
      id: 'profilo',
      label: 'Il mio Profilo',
      icon: User,
      badge: null
    },
    ...(isAdmin
      ? [
          {
            id: 'studenti' as NavigationTab,
            label: 'Studenti',
            icon: GraduationCap,
            badge:
              counts?.newProfilesCount && counts.newProfilesCount > 0
                ? `${counts.newProfilesCount} ${counts.newProfilesCount === 1 ? 'nuovo' : 'nuovi'}`
                : 'Admin',
            highlight: Boolean(counts?.newProfilesCount && counts.newProfilesCount > 0)
          }
        ]
      : []),
    {
      id: 'controllo',
      label: 'Classe & Registro',
      icon: Users,
      badge: isAdmin ? 'Admin' : null
    },
    {
      id: 'account',
      label: 'Impostazioni & Account',
      icon: Settings,
      badge: null
    }
  ];

  const classNameDisplay = currentClass?.name || profile?.className || 'Classe';

  const renderNavButton = (item: NavItemConfig) => {
    const isActive = currentTab === item.id;
    const Icon = item.icon;
    return (
      <motion.button
        key={item.id}
        type="button"
        whileTap={{ scale: 0.98 }}
        onClick={() => onSelectTab(item.id)}
        className={`relative w-full min-h-[40px] flex items-center justify-between px-3 py-2 rounded-xl text-[13px] transition-colors duration-150 group cursor-pointer ${
          isActive
            ? 'text-[#2563EB] font-semibold'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="sidebar-active-nav"
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="absolute inset-0 bg-blue-50/90 rounded-xl"
          />
        )}
        <div className="relative z-10 flex items-center gap-2.5 min-w-0">
          <Icon
            className={`w-[17px] h-[17px] transition-colors shrink-0 ${
              isActive ? 'text-[#2563EB]' : 'text-slate-400 group-hover:text-slate-600'
            }`}
          />
          <span className="truncate">{item.label}</span>
        </div>

        {item.badge && (
          <span
            className={`relative z-10 text-[10px] font-semibold px-1.5 py-0.5 rounded-md tabular-nums shrink-0 ${
              item.highlight
                ? 'bg-emerald-100 text-emerald-700'
                : item.badge === 'Admin'
                  ? 'bg-slate-100 text-slate-600'
                  : isActive
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-slate-100 text-slate-600'
            }`}
          >
            {item.badge}
          </span>
        )}
      </motion.button>
    );
  };

  return (
    <>
      <aside className="w-full lg:w-64 bg-white h-full flex flex-col border-r border-slate-200/80 shrink-0 select-none relative">
        {/* Brand Header & Multi-Class Switcher */}
        <div className="px-4 py-4 border-b border-slate-100 relative" ref={dropdownRef}>
          <div className="flex items-center gap-3 min-w-0">
            <ClassHubLogo size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <h1 className="font-bold text-[15px] tracking-tight text-slate-900 leading-tight">
                  ClassHub
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setClassDropdownOpen(!classDropdownOpen)}
                className="text-[11px] font-semibold text-[#2563EB] hover:text-blue-800 flex items-center gap-1 truncate text-left cursor-pointer w-full group mt-0.5"
                title="Gestisci o cambia classe"
              >
                <span className="truncate">{classNameDisplay}</span>
                <ChevronDown className="w-3 h-3 shrink-0 text-slate-400 group-hover:text-blue-700 transition" />
              </button>
            </div>
          </div>

          {/* Multi-Class Dropdown Menu */}
          <AnimatePresence>
            {classDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="absolute left-3 right-3 top-16 bg-white rounded-2xl shadow-lg border border-slate-200/90 p-2 z-50 space-y-1"
              >
                {userMemberships.length > 0 && (
                  <>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-2 py-1 block">
                      Le tue classi ({userMemberships.length})
                    </span>
                    <div className="max-h-44 overflow-y-auto space-y-1">
                      {userMemberships.map((m) => {
                        const isCurrent = m.classId === (profile?.activeClassId || profile?.classId);
                        return (
                          <button
                            key={m.classId}
                            type="button"
                            onClick={async () => {
                              await switchActiveClass(m.classId);
                              setClassDropdownOpen(false);
                            }}
                            className={`w-full p-2 rounded-xl text-left text-xs font-medium flex items-center justify-between transition cursor-pointer ${
                              isCurrent
                                ? 'bg-blue-50 text-blue-700 font-semibold'
                                : 'hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span className="truncate">{m.className}</span>
                            <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-100 font-semibold shrink-0">
                              {m.role}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="border-t border-slate-100 my-1" />
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setClassDropdownOpen(false);
                    onActionCloseDrawer?.();
                    setIsJoinModalOpen(true);
                  }}
                  className="w-full p-2 rounded-xl text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                  <span>Unisciti con codice</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setClassDropdownOpen(false);
                    onActionCloseDrawer?.();
                    setIsCreateModalOpen(true);
                  }}
                  className="w-full p-2 rounded-xl text-left text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-slate-600" />
                  <span>Crea nuova classe</span>
                </button>

                <div className="border-t border-slate-100 my-1" />

                <button
                  type="button"
                  onClick={() => {
                    setClassDropdownOpen(false);
                    logout();
                  }}
                  className="w-full p-2 rounded-xl text-left text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-600" />
                  <span>Esci dall'Account</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          <div className="space-y-0.5">
            <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Spazi di Classe
            </div>
            {primaryItems.map(renderNavButton)}
          </div>

          <div className="space-y-0.5">
            <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Profilo & Gestione
            </div>
            {personalItems.map(renderNavButton)}
          </div>
        </div>

        {/* PWA Install Quick Action */}
        <div className="px-3 pb-2">
          <PWAInstallButton variant="sidebar" />
        </div>

        {/* Privacy & Terms Footer */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/40 flex items-center justify-center gap-2 text-[11px] text-slate-400 font-medium">
          <button
            type="button"
            onClick={() => {
              onActionCloseDrawer?.();
              window.history.pushState({}, '', '/privacy');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="hover:text-slate-600 transition cursor-pointer"
          >
            Privacy
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => {
              onActionCloseDrawer?.();
              window.history.pushState({}, '', '/terms');
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="hover:text-slate-600 transition cursor-pointer"
          >
            Termini
          </button>
        </div>
      </aside>

      <CreateClassModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />

      <JoinClassModal
        isOpen={isJoinModalOpen}
        onClose={() => setIsJoinModalOpen(false)}
      />
    </>
  );
};
