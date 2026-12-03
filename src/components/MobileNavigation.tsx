import React from 'react';
import { motion } from 'motion/react';
import { Calendar, Clock, Bell, User, Menu } from 'lucide-react';
import { NavigationTab } from './Sidebar';

interface MobileNavProps {
  currentTab: NavigationTab;
  onSelectTab: (tab: NavigationTab) => void;
  onOpenMenu: () => void;
  counts?: {
    interrogationsCount?: number;
    noticesCount?: number;
    surveysCount?: number;
    newProfilesCount?: number;
  };
}

export const MobileNavigation: React.FC<MobileNavProps> = ({
  currentTab,
  onSelectTab,
  onOpenMenu,
  counts
}) => {
  const isOtherActive = [
    'orario',
    'materiali',
    'sondaggi',
    'rappresentanza',
    'studenti',
    'controllo',
    'account'
  ].includes(currentTab);

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] z-40 select-none">
      <div className="grid grid-cols-5 items-center max-w-lg mx-auto gap-1">
        {/* Tab 1: Calendario */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => onSelectTab('calendario')}
          className={`relative flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl transition-colors duration-150 cursor-pointer ${
            currentTab === 'calendario'
              ? 'text-[#2563EB] font-semibold'
              : 'text-slate-500 hover:text-slate-900'
          }`}
          aria-label="Calendario scolastico"
        >
          {currentTab === 'calendario' && (
            <motion.span
              layoutId="mobile-tab-active"
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="absolute inset-0 bg-blue-50/80 rounded-xl"
            />
          )}
          <Calendar className={`relative z-10 w-5 h-5 ${currentTab === 'calendario' ? 'text-[#2563EB]' : 'text-slate-400'}`} />
          <span className="relative z-10 text-[10px] tracking-tight mt-1 leading-none">Calendario</span>
        </motion.button>

        {/* Tab 2: Volontari / Interrogazioni */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => onSelectTab('interrogazioni')}
          className={`relative flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl transition-colors duration-150 cursor-pointer ${
            currentTab === 'interrogazioni'
              ? 'text-[#2563EB] font-semibold'
              : 'text-slate-500 hover:text-slate-900'
          }`}
          aria-label="Interrogazioni e Volontari"
        >
          {currentTab === 'interrogazioni' && (
            <motion.span
              layoutId="mobile-tab-active"
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="absolute inset-0 bg-blue-50/80 rounded-xl"
            />
          )}
          <div className="relative z-10">
            <Clock className={`w-5 h-5 ${currentTab === 'interrogazioni' ? 'text-[#2563EB]' : 'text-slate-400'}`} />
            {Boolean(counts?.interrogationsCount && counts.interrogationsCount > 0) && (
              <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 bg-[#2563EB] text-white rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums">
                {counts!.interrogationsCount}
              </span>
            )}
          </div>
          <span className="relative z-10 text-[10px] tracking-tight mt-1 leading-none">Volontari</span>
        </motion.button>

        {/* Tab 3: Avvisi */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => onSelectTab('avvisi')}
          className={`relative flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl transition-colors duration-150 cursor-pointer ${
            currentTab === 'avvisi'
              ? 'text-[#2563EB] font-semibold'
              : 'text-slate-500 hover:text-slate-900'
          }`}
          aria-label="Avvisi e Circolari"
        >
          {currentTab === 'avvisi' && (
            <motion.span
              layoutId="mobile-tab-active"
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="absolute inset-0 bg-blue-50/80 rounded-xl"
            />
          )}
          <div className="relative z-10">
            <Bell className={`w-5 h-5 ${currentTab === 'avvisi' ? 'text-[#2563EB]' : 'text-slate-400'}`} />
            {Boolean(counts?.noticesCount && counts.noticesCount > 0) && (
              <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 bg-rose-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums">
                {counts!.noticesCount}
              </span>
            )}
          </div>
          <span className="relative z-10 text-[10px] tracking-tight mt-1 leading-none">Avvisi</span>
        </motion.button>

        {/* Tab 4: Profilo */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => onSelectTab('profilo')}
          className={`relative flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl transition-colors duration-150 cursor-pointer ${
            currentTab === 'profilo'
              ? 'text-[#2563EB] font-semibold'
              : 'text-slate-500 hover:text-slate-900'
          }`}
          aria-label="Profilo Studente"
        >
          {currentTab === 'profilo' && (
            <motion.span
              layoutId="mobile-tab-active"
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="absolute inset-0 bg-blue-50/80 rounded-xl"
            />
          )}
          <User className={`relative z-10 w-5 h-5 ${currentTab === 'profilo' ? 'text-[#2563EB]' : 'text-slate-400'}`} />
          <span className="relative z-10 text-[10px] tracking-tight mt-1 leading-none">Profilo</span>
        </motion.button>

        {/* Tab 5: Menu Altro */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={onOpenMenu}
          className={`relative flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-xl transition-colors duration-150 cursor-pointer ${
            isOtherActive
              ? 'text-slate-900 font-semibold'
              : 'text-slate-500 hover:text-slate-900'
          }`}
          aria-label="Tutti gli spazi di classe"
        >
          {isOtherActive && (
            <motion.span
              layoutId="mobile-tab-active"
              transition={{ type: 'spring', stiffness: 360, damping: 30 }}
              className="absolute inset-0 bg-slate-100 rounded-xl"
            />
          )}
          <div className="relative z-10">
            <Menu className={`w-5 h-5 ${isOtherActive ? 'text-slate-900' : 'text-slate-400'}`} />
            {(() => {
              const hiddenBadgeCount =
                (counts?.surveysCount || 0) + (counts?.newProfilesCount || 0);
              if (hiddenBadgeCount <= 0) return null;
              return (
                <span
                  className={`absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 text-white rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white ${
                    counts?.newProfilesCount && counts.newProfilesCount > 0
                      ? 'bg-emerald-600'
                      : 'bg-amber-500'
                  }`}
                >
                  {hiddenBadgeCount > 99 ? '99+' : hiddenBadgeCount}
                </span>
              );
            })()}
          </div>
          <span className="relative z-10 text-[10px] tracking-tight mt-1 leading-none">Altro</span>
        </motion.button>
      </div>
    </nav>
  );
};
