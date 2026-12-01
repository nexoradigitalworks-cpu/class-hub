import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  ChevronRight,
  Lock,
  Phone,
  Sparkles,
  User,
  Users,
  Calendar
} from 'lucide-react';
import { ProfileCompletionSummary, ProfileSectionKey } from '../../types';
import {
  isPlaceholderFirstName,
  isPlaceholderLastName,
  ProfileModuleStep
} from '../../utils/profileCompletion';

export interface CompletionMilestone {
  step: ProfileModuleStep;
  section: ProfileSectionKey;
  title: string;
  shortTitle: string;
  description: string;
  completed: boolean;
  optional?: boolean;
  filledCount?: number;
  totalCount?: number;
  icon: React.ReactNode;
}

interface InteractiveCompletionBarProps {
  completion: ProfileCompletionSummary;
  milestones: CompletionMilestone[];
  activeStep?: ProfileModuleStep;
  variant?: 'wizard' | 'overview' | 'compact';
  onSelectStep?: (step: ProfileModuleStep) => void;
  onSelectSection?: (section: ProfileSectionKey) => void;
  onActionClick?: () => void;
  actionLabel?: string;
  onDismiss?: () => void;
  isRequired?: boolean;
  disabled?: boolean;
}

export const InteractiveCompletionBar: React.FC<InteractiveCompletionBarProps> = ({
  completion,
  milestones,
  activeStep,
  variant = 'overview',
  onSelectStep,
  onSelectSection,
  onActionClick,
  actionLabel,
  onDismiss,
  isRequired = false,
  disabled = false
}) => {
  const [hoveredStep, setHoveredStep] = useState<ProfileModuleStep | null>(null);
  const [expandedMissing, setExpandedMissing] = useState(variant !== 'compact');

  const isComplete = completion.percentage === 100;
  const requiredMilestones = milestones.filter((m) => !m.optional);
  const completedMilestonesCount = requiredMilestones.filter((m) => m.completed).length;

  // Ring math
  const ringSize = variant === 'compact' ? 46 : 56;
  const strokeWidth = variant === 'compact' ? 4.5 : 5;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (completion.percentage / 100) * circumference;

  const focusedMilestone =
    milestones.find((m) => m.step === hoveredStep) ||
    milestones.find((m) => m.step === activeStep) ||
    milestones.find((m) => !m.completed && !m.optional) ||
    milestones[0];

  const handleMilestoneClick = (m: CompletionMilestone) => {
    if (disabled) return;
    if (onSelectStep) {
      onSelectStep(m.step);
    } else if (onSelectSection) {
      onSelectSection(m.section);
    } else if (onActionClick) {
      onActionClick();
    }
  };

  // Compact variant (used in Home reminder strip)
  if (variant === 'compact') {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-white via-[#F9FBFF] to-blue-50/40 px-4 py-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3 transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Interactive Progress Ring */}
            <button
              type="button"
              onClick={onActionClick}
              disabled={disabled}
              className="relative shrink-0 flex items-center justify-center group cursor-pointer active:scale-95 transition-transform"
              title="Apri completamento profilo"
              aria-label={`Profilo completo al ${completion.percentage}%`}
            >
              <svg width={ringSize} height={ringSize} className="-rotate-90">
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth={strokeWidth}
                />
                <motion.circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  fill="none"
                  stroke={isComplete ? '#10B981' : '#2563EB'}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  initial={false}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ type: 'spring', stiffness: 180, damping: 24 }}
                />
              </svg>
              <span className="absolute text-[11px] font-bold tabular-nums text-slate-900 group-hover:text-blue-600 transition-colors">
                {completion.percentage}%
              </span>
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-bold text-slate-900">
                  {isComplete ? 'Profilo ClassHub completo' : 'Completa il tuo profilo'}
                </span>
                {isRequired && !isComplete && (
                  <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md">
                    Obbligatorio
                  </span>
                )}
                <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                  {completion.completedCount}/{completion.totalCount} campi essenziali
                </span>
              </div>

              {/* Interactive Segmented Track */}
              <div className="flex items-center gap-1.5 pt-0.5" role="group" aria-label="Tappe profilo">
                {requiredMilestones.map((m) => {
                  const isHovered = hoveredStep === m.step;
                  return (
                    <button
                      key={m.step}
                      type="button"
                      disabled={disabled}
                      onMouseEnter={() => setHoveredStep(m.step)}
                      onMouseLeave={() => setHoveredStep(null)}
                      onFocus={() => setHoveredStep(m.step)}
                      onBlur={() => setHoveredStep(null)}
                      onClick={() => handleMilestoneClick(m)}
                      className="group relative flex-1 py-1.5 cursor-pointer focus:outline-none"
                      title={`${m.title}: ${m.completed ? 'Completato' : 'Da completare'}`}
                    >
                      <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden transition-transform duration-150 group-hover:scale-y-125">
                        <motion.div
                          initial={false}
                          animate={{
                            scaleX: m.completed ? 1 : 0,
                            opacity: m.completed ? 1 : 0.25
                          }}
                          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                          style={{ originX: 0 }}
                          className={`h-full w-full rounded-full ${
                            isComplete
                              ? 'bg-emerald-500'
                              : isHovered
                                ? 'bg-blue-500'
                                : 'bg-[#2563EB]'
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Hover / Next Hint */}
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 min-h-[16px]">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={focusedMilestone?.step || 'hint'}
                    initial={{ opacity: 0, y: 2 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -2 }}
                    transition={{ duration: 0.14 }}
                    className="truncate"
                  >
                    {hoveredStep && focusedMilestone
                      ? `${focusedMilestone.title} · ${focusedMilestone.completed ? 'Completato' : 'Tocca per compilare'}`
                      : completion.missingItems.length > 0
                        ? `Prossimo passo: ${completion.missingItems[0].label}`
                        : 'Tutti i dati essenziali sono stati inseriti.'}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            {completion.missingItems.length > 0 && (
              <button
                type="button"
                onClick={() => setExpandedMissing((v) => !v)}
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-600 transition cursor-pointer"
              >
                {expandedMissing ? 'Nascondi' : `Cosa manca (${completion.missingItems.length})`}
              </button>
            )}

            {onActionClick && (
              <button
                type="button"
                onClick={onActionClick}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-[0.98] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 shadow-[0_1px_2px_rgba(37,99,235,0.25)]"
              >
                <span>{actionLabel || (completion.hasStartedModule ? 'Continua' : 'Completa')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}

            {!isRequired && onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                aria-label="Nascondi promemoria profilo"
              >
                <span className="text-sm leading-none">×</span>
              </button>
            )}
          </div>
        </div>

        {/* Expandable Interactive Missing Chips */}
        <AnimatePresence initial={false}>
          {expandedMissing && completion.missingItems.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                {completion.missingItems.map((item) => {
                  const targetMilestone = milestones.find((m) => m.section === item.section);
                  return (
                    <motion.button
                      key={item.key}
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        if (targetMilestone) handleMilestoneClick(targetMilestone);
                        else onActionClick?.();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200/90 hover:border-blue-300 text-[11px] font-semibold text-slate-700 hover:text-blue-700 transition cursor-pointer shadow-[0_1px_1px_rgba(15,23,42,0.02)]"
                    >
                      <span>+ {item.label}</span>
                      <ChevronRight className="w-3 h-3 opacity-60" />
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Full Interactive Completion Card (used in StudentProfileModule Wizard & Profile Overview)
  return (
    <div className="space-y-4">
      {/* Top Row: Ring + Animated Headline + Live Stats */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {/* Interactive Progress Ring */}
          <div className="relative shrink-0 flex items-center justify-center">
            <svg width={ringSize} height={ringSize} className="-rotate-90">
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth={strokeWidth}
              />
              <motion.circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={isComplete ? '#10B981' : '#2563EB'}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={false}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ type: 'spring', stiffness: 170, damping: 24 }}
              />
            </svg>
            <AnimatePresence mode="wait">
              {isComplete ? (
                <motion.div
                  key="ring-done"
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                  className="absolute w-7 h-7 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"
                >
                  <Check className="w-4 h-4 stroke-[2.75]" />
                </motion.div>
              ) : (
                <motion.span
                  key="ring-pct"
                  initial={{ opacity: 0.6 }}
                  animate={{ opacity: 1 }}
                  className="absolute text-xs font-bold tabular-nums text-slate-900"
                >
                  {completion.percentage}%
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-sm font-bold text-slate-900 tabular-nums">
                {isComplete
                  ? 'Profilo completato al 100%'
                  : `Profilo al ${completion.percentage}%`}
              </p>
              {isComplete && (
                <motion.span
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Pronto
                </motion.span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate">
              {hoveredStep && focusedMilestone
                ? `${focusedMilestone.title} — ${focusedMilestone.description}`
                : isComplete
                  ? 'Tutte le informazioni essenziali della scheda sono presenti.'
                  : `${completion.completedCount} di ${completion.totalCount} informazioni essenziali · ${completedMilestonesCount}/${requiredMilestones.length} sezioni complete`}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex flex-col items-end shrink-0 tabular-nums">
          <span className="text-xs font-bold text-slate-800">
            {completion.completedCount}/{completion.totalCount}
          </span>
          <span className="text-[11px] text-slate-400">campi essenziali</span>
        </div>
      </div>

      {/* Continuous Smooth Animated Progress Bar with Milestone Nodes */}
      <div className="relative pt-1 pb-1">
        <div className="h-2.5 w-full rounded-full bg-slate-100 border border-slate-200/60 overflow-hidden relative">
          <motion.div
            initial={false}
            animate={{ width: `${completion.percentage}%` }}
            transition={{ type: 'spring', stiffness: 160, damping: 24 }}
            className={`h-full rounded-full relative overflow-hidden ${
              isComplete
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                : 'bg-gradient-to-r from-[#2563EB] to-[#3B82F6]'
            }`}
          >
            {/* Subtle Apple-like sheen */}
            <motion.div
              aria-hidden="true"
              animate={{ x: ['-100%', '200%'] }}
              transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut', repeatDelay: 1.5 }}
              className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent"
            />
          </motion.div>
        </div>
      </div>

      {/* Interactive Milestone Selector Cards */}
      <div
        className={`grid gap-2 ${
          milestones.length === 5 ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'
        }`}
        role={variant === 'wizard' ? 'tablist' : 'group'}
        aria-label="Sezioni completamento profilo"
      >
        {milestones.map((m) => {
          const isActive = activeStep === m.step;
          const isHovered = hoveredStep === m.step;

          return (
            <motion.button
              key={m.step}
              type="button"
              role={variant === 'wizard' ? 'tab' : undefined}
              aria-selected={variant === 'wizard' ? isActive : undefined}
              disabled={disabled}
              whileHover={disabled ? undefined : { y: -1 }}
              whileTap={disabled ? undefined : { scale: 0.98 }}
              onMouseEnter={() => setHoveredStep(m.step)}
              onMouseLeave={() => setHoveredStep(null)}
              onFocus={() => setHoveredStep(m.step)}
              onBlur={() => setHoveredStep(null)}
              onClick={() => handleMilestoneClick(m)}
              className={`relative min-h-[54px] px-2.5 py-2 rounded-xl border text-left transition-colors duration-150 flex flex-col justify-between gap-1 cursor-pointer select-none ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : m.completed
                    ? 'bg-emerald-50/70 text-emerald-950 border-emerald-200/80 hover:bg-emerald-50 hover:border-emerald-300'
                    : isHovered
                      ? 'bg-blue-50/60 text-blue-950 border-blue-200'
                      : 'bg-slate-50/80 text-slate-700 border-slate-200/80 hover:bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 w-full">
                <span
                  className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : m.completed
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-white text-slate-500 border border-slate-200/70'
                  }`}
                >
                  {m.completed && !isActive ? (
                    <Check className="w-3 h-3 stroke-[2.75]" />
                  ) : (
                    m.icon
                  )}
                </span>

                <span
                  className={`text-[10px] font-semibold tabular-nums ${
                    isActive
                      ? 'text-slate-300'
                      : m.completed
                        ? 'text-emerald-700'
                        : m.optional
                          ? 'text-slate-400'
                          : 'text-slate-400'
                  }`}
                >
                  {m.optional
                    ? m.completed
                      ? 'Inserite'
                      : 'Opz.'
                    : m.filledCount !== undefined && m.totalCount !== undefined
                      ? `${m.filledCount}/${m.totalCount}`
                      : `0${m.step}`}
                </span>
              </div>

              <div className="flex items-center justify-between gap-1 w-full">
                <span className="text-[11px] sm:text-xs font-semibold truncate">
                  {m.shortTitle}
                </span>
                {!isActive && (
                  <ChevronRight
                    className={`w-3 h-3 shrink-0 transition-transform duration-150 ${
                      isHovered ? 'translate-x-0.5 opacity-90' : 'opacity-40'
                    }`}
                  />
                )}
              </div>

              {/* Active step bottom highlight bar */}
              {isActive && (
                <motion.div
                  layoutId="profile-wizard-active-step"
                  className="absolute inset-x-2.5 bottom-0.5 h-0.5 rounded-full bg-blue-400"
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                />
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Interactive Missing Items Quick-Jump Strip */}
      <AnimatePresence>
        {completion.missingItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-wrap items-center gap-1.5 pt-1"
          >
            <span className="text-[11px] font-medium text-slate-400 mr-1">
              Da completare:
            </span>
            <AnimatePresence>
              {completion.missingItems.map((item) => {
                const targetMilestone = milestones.find((m) => m.section === item.section);
                return (
                  <motion.button
                    key={item.key}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      if (targetMilestone) handleMilestoneClick(targetMilestone);
                      else onSelectSection?.(item.section);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200/80 hover:border-blue-300 text-[11px] font-semibold text-slate-700 hover:text-blue-700 transition-colors cursor-pointer"
                  >
                    <span>+ {item.label}</span>
                    <ChevronRight className="w-3 h-3 opacity-60" />
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export function buildProfileMilestones(params: {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  birthDate?: string | null;
  birthPlace?: string | null;
  phone?: string | null;
  hasFamilyContact: boolean;
  hasSensitiveInfo: boolean;
}): CompletionMilestone[] {
  const idFilled =
    (!isPlaceholderFirstName(params.firstName) ? 1 : 0) +
    (!isPlaceholderLastName(params.lastName) ? 1 : 0);
  const anaFilled =
    (params.birthDate?.trim() ? 1 : 0) + (params.birthPlace?.trim() ? 1 : 0);
  const contactsFilled =
    (params.email?.trim() ? 1 : 0) +
    (params.phone && params.phone.trim().length >= 5 ? 1 : 0);

  return [
    {
      step: 1,
      section: 'identity',
      title: 'Identità',
      shortTitle: 'Identità',
      description: 'Nome, cognome e avatar di classe',
      completed: idFilled === 2,
      filledCount: idFilled,
      totalCount: 2,
      icon: <User className="w-3 h-3" />
    },
    {
      step: 2,
      section: 'anagrafica',
      title: 'Anagrafica',
      shortTitle: 'Anagrafica',
      description: 'Data e luogo di nascita',
      completed: anaFilled === 2,
      filledCount: anaFilled,
      totalCount: 2,
      icon: <Calendar className="w-3 h-3" />
    },
    {
      step: 3,
      section: 'contacts',
      title: 'Contatti',
      shortTitle: 'Contatti',
      description: 'Email account e numero di telefono',
      completed: contactsFilled === 2,
      filledCount: contactsFilled,
      totalCount: 2,
      icon: <Phone className="w-3 h-3" />
    },
    {
      step: 4,
      section: 'family',
      title: 'Referenti familiari',
      shortTitle: 'Famiglia',
      description: 'Genitori, tutori o referenti autorizzati',
      completed: params.hasFamilyContact,
      filledCount: params.hasFamilyContact ? 1 : 0,
      totalCount: 1,
      icon: <Users className="w-3 h-3" />
    },
    {
      step: 5,
      section: 'sensitive',
      title: 'Informazioni riservate',
      shortTitle: 'Riservate',
      description: 'Allergie e note importanti (facoltativo)',
      completed: params.hasSensitiveInfo,
      optional: true,
      icon: <Lock className="w-3 h-3" />
    }
  ];
}
